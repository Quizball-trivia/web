/**
 * Socket auth/reconnect reliability tests.
 *
 * Prod incident background: Supabase access tokens expire ~1h after login in
 * cohorts; clients drop + reconnect their sockets en masse. Before the fix,
 * automatic reconnects replayed the stale token ("Token introspection failed"
 * storms) and the auth-recovery path permanently replaced the dynamic auth
 * callback with a frozen static token. These tests pin the fixed behavior.
 */
import { CLIENT_GAME_VERSIONS, CLIENT_ROOM_GAMES } from '../clientGames';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const ioMock = vi.fn();
const getSupabaseAccessTokenMock = vi.fn();
const refreshSessionMock = vi.fn();

vi.mock('socket.io-client', () => ({
  io: (...args: unknown[]) => ioMock(...args),
}));

vi.mock('@/lib/auth/supabase', () => ({
  getSupabaseAccessToken: (...args: unknown[]) => getSupabaseAccessTokenMock(...args),
  getSupabaseClient: () => ({ auth: { refreshSession: refreshSessionMock } }),
}));

vi.mock('@/lib/analytics/game-events', () => ({
  trackSocketConnectionFailed: vi.fn(),
  trackSocketReconnected: vi.fn(),
}));

type FakeSocket = {
  id: string | null;
  connected: boolean;
  active: boolean;
  auth?: unknown;
  connect: ReturnType<typeof vi.fn>;
  disconnect: ReturnType<typeof vi.fn>;
  emit: ReturnType<typeof vi.fn>;
  on: ReturnType<typeof vi.fn>;
  removeAllListeners?: ReturnType<typeof vi.fn>;
  io: { on: ReturnType<typeof vi.fn> };
};

function makeJwt(claims: Record<string, number>): string {
  const payload = Buffer.from(JSON.stringify(claims)).toString('base64url');
  return `header.${payload}.sig`;
}

function createFakeSocket(): { socket: FakeSocket; handlers: Map<string, (...args: unknown[]) => void>; managerHandlers: Map<string, (...args: unknown[]) => void> } {
  const handlers = new Map<string, (...args: unknown[]) => void>();
  const managerHandlers = new Map<string, (...args: unknown[]) => void>();
  const socket: FakeSocket = {
    id: null,
    connected: false,
    active: false,
    connect: vi.fn(),
    disconnect: vi.fn(),
    emit: vi.fn(),
    on: vi.fn((event: string, handler: (...args: unknown[]) => void) => {
      handlers.set(event, handler);
      return socket;
    }),
    io: {
      on: vi.fn((event: string, handler: (...args: unknown[]) => void) => {
        managerHandlers.set(event, handler);
      }),
    },
  };
  return { socket, handlers, managerHandlers };
}

describe('socket-client auth/reconnect reliability', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  async function setup() {
    const fake = createFakeSocket();
    let capturedOptions: { auth?: (cb: (data: { token?: string }) => void) => void } = {};
    ioMock.mockImplementation((_url: string, options: typeof capturedOptions) => {
      capturedOptions = options;
      return fake.socket;
    });
    const mod = await import('../socket-client');
    const socket = mod.getSocket();
    return { ...fake, mod, capturedOptions, returnedSocket: socket };
  }

  it('auth callback refreshes an expiring token before every connection attempt', async () => {
    const expiring = makeJwt({ exp: Math.floor((Date.now() + 10_000) / 1000), iat: Math.floor(Date.now() / 1000) - 600 });
    getSupabaseAccessTokenMock.mockResolvedValue(expiring);
    refreshSessionMock.mockResolvedValue({ data: { session: { access_token: 'fresh-token' } }, error: null });

    const { capturedOptions } = await setup();
    expect(capturedOptions.auth).toBeTypeOf('function');

    const cb = vi.fn();
    capturedOptions.auth!(cb);
    await vi.runAllTimersAsync();

    // The stale-but-expiring token must NOT be replayed; the refreshed one is sent.
    expect(refreshSessionMock).toHaveBeenCalled();
    expect(cb).toHaveBeenCalledWith({ token: 'fresh-token', games: [...CLIENT_ROOM_GAMES, ...CLIENT_GAME_VERSIONS] });
  });

  it('auth recovery after connect_error never replaces the dynamic auth callback with a static token', async () => {
    const healthy = makeJwt({ exp: Math.floor((Date.now() + 3_600_000) / 1000), iat: Math.floor(Date.now() / 1000) - 600 });
    getSupabaseAccessTokenMock.mockResolvedValue(healthy);

    const { socket, handlers } = await setup();
    const connectError = handlers.get('connect_error');
    expect(connectError).toBeTypeOf('function');

    connectError!(new Error('Invalid token'));
    await vi.runAllTimersAsync();

    // Regression: socket.auth = { token } here froze one token into every
    // future automatic reconnect. The property must remain untouched.
    expect(socket.auth).toBeUndefined();
    expect(socket.connect).toHaveBeenCalled();
  });

  it('nudgeSocketReconnectAfterTokenRefresh connects a disconnected socket and no-ops when reconnecting', async () => {
    const healthy = makeJwt({ exp: Math.floor((Date.now() + 3_600_000) / 1000), iat: Math.floor(Date.now() / 1000) - 600 });
    getSupabaseAccessTokenMock.mockResolvedValue(healthy);

    const { socket, mod } = await setup();

    // Disconnected + idle -> nudge connects.
    socket.connected = false;
    socket.active = false;
    mod.nudgeSocketReconnectAfterTokenRefresh();
    await vi.runAllTimersAsync();
    expect(socket.connect).toHaveBeenCalledTimes(1);

    // Already reconnecting (active) -> no extra connect.
    socket.active = true;
    mod.nudgeSocketReconnectAfterTokenRefresh();
    await vi.runAllTimersAsync();
    expect(socket.connect).toHaveBeenCalledTimes(1);
  });

  it('in a Kick Off match: pings at once, every 4 s and on a reconnect, keeps what the server says about late answers, and reports nothing', async () => {
    const { socket, handlers, mod } = await setup();
    const health = await import('../connection-health');
    const pings = () => socket.emit.mock.calls.filter(([event]) => event === 'connection:ping');
    const reply = (result?: object) => (pings().at(-1)![2] as (r?: object) => void)(result);
    socket.connected = true;
    socket.id = 's1';
    handlers.get('connect')!();
    mod.startConnectionQualityMonitor();
    reply({ zoneLateMs: 800 });
    expect(pings()).toHaveLength(1);

    mod.setConnectionQualityInMatch(true, { report: false });
    expect(pings()).toHaveLength(2);
    vi.advanceTimersByTime(300);
    expect(health.getServerReach()).toEqual({ roundTripMs: 300, zoneLateMs: 800 });
    reply({ zoneLateMs: 800 });
    vi.advanceTimersByTime(4_000);
    expect(pings()).toHaveLength(3);

    socket.id = 's2';
    handlers.get('connect')!();
    expect(pings()).toHaveLength(4);
    expect(health.getServerReach()?.zoneLateMs).toBeNull();
    reply({});
    expect(health.getServerReach()?.zoneLateMs).toBe(0);
    expect(socket.emit.mock.calls.some(([event]) => event === 'connection:rtt')).toBe(false);

    mod.setConnectionQualityInMatch(false);
    vi.advanceTimersByTime(14_000);
    expect(pings()).toHaveLength(4);
    mod.stopConnectionQualityMonitor();
  });

  it('keeps counting a check still on its way when an earlier one is answered', async () => {
    const { socket, handlers, mod } = await setup();
    const health = await import('../connection-health');
    const reply = (nth: number) => (socket.emit.mock.calls.filter(([event]) => event === 'connection:ping')[nth]![2] as (r?: object) => void)({ zoneLateMs: 800 });
    socket.connected = true;
    socket.id = 's1';
    handlers.get('connect')!();
    mod.startConnectionQualityMonitor();
    vi.advanceTimersByTime(100);
    mod.setConnectionQualityInMatch(true, { report: false });
    vi.advanceTimersByTime(100);
    reply(0);
    vi.advanceTimersByTime(900);
    expect(health.getServerReach()?.roundTripMs).toBe(1_000);
    reply(1);
    expect(health.getServerReach()?.roundTripMs).toBeLessThan(1_001);
    vi.advanceTimersByTime(1_000);
    expect(health.getServerReach()?.roundTripMs).toBe(1_000);
    mod.stopConnectionQualityMonitor();
  });

  it.each([
    ['given up on', (late: () => void) => { vi.advanceTimersByTime(2_500); late(); }],
    ['answered only after the page was asleep', (late: () => void) => { vi.setSystemTime(Date.now() + 20_000); late(); }],
  ])('a check %s counts as missed, and stops counting with the next answer', async (_, pass) => {
    const { socket, handlers, mod } = await setup();
    const health = await import('../connection-health');
    const reply = () => (socket.emit.mock.calls.filter(([event]) => event === 'connection:ping').at(-1)![2] as (r?: object) => void)({ zoneLateMs: 800 });
    socket.connected = true;
    socket.id = 's1';
    handlers.get('connect')!();
    mod.startConnectionQualityMonitor();
    pass(reply);
    expect(health.getServerReach()).toBeNull();
    mod.setConnectionQualityInMatch(true, { report: false });
    reply();
    vi.advanceTimersByTime(3_000);
    expect(health.getServerReach()).toEqual({ roundTripMs: 0, zoneLateMs: 800 });
    mod.stopConnectionQualityMonitor();
  });
});

describe('reconnect storm protection', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  async function setupStorm() {
    const fake = createFakeSocket();
    ioMock.mockImplementation(() => fake.socket);
    getSupabaseAccessTokenMock.mockResolvedValue(
      makeJwt({ exp: Math.floor(Date.now() / 1000) + 3600, iat: Math.floor(Date.now() / 1000) - 600 }),
    );
    const mod = await import('../socket-client');
    mod.getSocket();
    return { ...fake, mod };
  }

  it('backs off auth-recovery retries exponentially instead of a fixed 1s loop', async () => {
    const { handlers, socket } = await setupStorm();
    const authError = { message: 'Authentication required' };

    // Failure 1: retries after ~1s.
    handlers.get('connect_error')!(authError);
    await vi.advanceTimersByTimeAsync(1_100);
    expect(socket.connect).toHaveBeenCalledTimes(1);

    // Failure 2: the next retry must wait ~2s, NOT fire at 1s again.
    handlers.get('connect_error')!(authError);
    await vi.advanceTimersByTimeAsync(1_100);
    expect(socket.connect).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1_100);
    expect(socket.connect).toHaveBeenCalledTimes(2);

    // Failure 3: ~4s.
    handlers.get('connect_error')!(authError);
    await vi.advanceTimersByTimeAsync(2_200);
    expect(socket.connect).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(2_200);
    expect(socket.connect).toHaveBeenCalledTimes(3);
  });

  it('resets the auth-recovery backoff after a successful connect', async () => {
    const { handlers, socket } = await setupStorm();
    const authError = { message: 'Authentication required' };

    handlers.get('connect_error')!(authError);
    await vi.advanceTimersByTimeAsync(1_100);
    handlers.get('connect_error')!(authError);
    await vi.advanceTimersByTimeAsync(2_200);
    expect(socket.connect).toHaveBeenCalledTimes(2);

    handlers.get('connect')!();

    // Backoff ladder reset: next failure retries at the base ~1s again.
    handlers.get('connect_error')!(authError);
    await vi.advanceTimersByTimeAsync(1_100);
    expect(socket.connect).toHaveBeenCalledTimes(3);
  });
});

describe('socket-client token source (partner view)', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
  });

  it('authenticates only with the token source, bearer-only, and never falls back to Supabase', async () => {
    const { socket, handlers } = createFakeSocket();
    socket.removeAllListeners = vi.fn();
    ioMock.mockReturnValue(socket);
    const client = await import('../socket-client');
    const onAuthRefused = vi.fn();
    client.setRealtimeTokenSource({ getToken: async () => 'partner-token', onAuthRefused });
    client.getSocket();

    const options = ioMock.mock.calls[0]?.[1] as { withCredentials: boolean; auth: (cb: (data: unknown) => void) => void };
    expect(options.withCredentials).toBe(false);
    const auth = await new Promise((resolve) => options.auth(resolve));
    expect(auth).toEqual({ token: 'partner-token', games: [...CLIENT_ROOM_GAMES, ...CLIENT_GAME_VERSIONS] });
    expect(getSupabaseAccessTokenMock).not.toHaveBeenCalled();

    handlers.get('connect_error')?.(new Error('Authentication required'));
    expect(onAuthRefused).toHaveBeenCalledTimes(1);
    expect(refreshSessionMock).not.toHaveBeenCalled();
    expect(client.isTokenSourceRealtime()).toBe(true);

    client.setRealtimeTokenSource(null);
    expect(client.isTokenSourceRealtime()).toBe(false);
    expect(socket.disconnect).toHaveBeenCalled();
  });
});
