import { peekGuestToken } from "@/lib/guest/guestSession";
import { CLIENT_GAME_VERSIONS, CLIENT_ROOM_GAMES } from "./clientGames";
import { io, type Socket } from 'socket.io-client';
import { API_BASE_URL } from '@/lib/config';
import { getSupabaseAccessToken, getSupabaseClient } from '@/lib/auth/supabase';
import { logger } from '@/utils/logger';
import { getGuestPrincipalToken, markGuestPrincipalRefused } from './realtime-principal';
import { trackSocketConnectionFailed, trackSocketReconnected } from '@/lib/analytics/game-events';
import {
  markRealtimeConnected,
  markRealtimeConnecting,
  markRealtimeConnectionError,
  markRealtimeDisconnected,
  markRealtimePingMissed,
  markRealtimePingSent,
  markRealtimeReconnectAttempt,
  recordRealtimeRtt,
} from './connection-health';
import type { ClientToServerEvents, ServerToClientEvents } from './socket.types';
import { installIdleReporter } from './presenceIdle';

let lastDisconnectAtMs: number | null = null;
let connectionPingIntervalId: ReturnType<typeof setInterval> | null = null;
let connectionPingMonitorRunId = 0;
let connectionPingInMatch = false;
let connectionPingReports = true;
// Held so setConnectionQualityInMatch can restart the interval at the other
// cadence without re-entering startConnectionQualityMonitor (which would mint a
// new runId and orphan in-flight samples).
let connectionPingSample: (() => void) | null = null;
const pendingPingTimeoutIds = new Set<ReturnType<typeof setTimeout>>();

let socketInstance: Socket<ServerToClientEvents, ClientToServerEvents> | null = null;

/**
 * A non-Supabase principal's handshake token (the Freecroco partner view): when set, the socket authenticates only
 * with it (fetched afresh on every connection attempt), never with Supabase cookies or sessions.
 */
export interface RealtimeTokenSource {
  getToken: () => Promise<string | null>;
  /** The server refused the token (session ended): no Supabase recovery, the owner decides what to show. */
  onAuthRefused?: (error: Error) => void;
}
let tokenSource: RealtimeTokenSource | null = null;
let disposeIdleReporter: (() => void) | null = null;

/** Installs (or removes, with null) the token source; the socket is rebuilt so its options match the principal. */
export function setRealtimeTokenSource(source: RealtimeTokenSource | null): void {
  if (tokenSource === source) return;
  tokenSource = source;
  if (socketInstance) {
    disposeIdleReporter?.();
    disposeIdleReporter = null;
    socketInstance.removeAllListeners();
    socketInstance.disconnect();
    socketInstance = null;
  }
}

export function isTokenSourceRealtime(): boolean {
  return tokenSource !== null;
}
let socketOverride: Socket<ServerToClientEvents, ClientToServerEvents> | null = null;
let connectInFlight: Promise<void> | null = null;
let connectAttemptId = 0;
type AuthRecoveryState = {
  id: number;
  cancelled: boolean;
  promise: Promise<void>;
};
let authRecoveryState: AuthRecoveryState | null = null;
let authRecoveryAttemptId = 0;
const ACCESS_TOKEN_REFRESH_SKEW_MS = 30_000;
const RECENT_ACCESS_TOKEN_SETTLE_MS = 1_500;
// Auth-recovery retry backoff. The old fixed 1s retry looped FOREVER at 1/s
// on a client that could not reach the server, and every retry is a manual
// connect() which also resets the socket.io manager's own backoff — observed
// in prod as a single phone emitting 1,205 connection-failure events in 10
// minutes. Exponential with a cap keeps recovery fast for the common one-off
// token expiry while taming the dead-network case; a successful connect
// resets the ladder.
const AUTH_RECOVERY_RETRY_BASE_MS = 1_000;
const AUTH_RECOVERY_RETRY_MAX_MS = 30_000;
let authRecoveryConsecutiveFailures = 0;

function authRecoveryRetryDelayMs(): number {
  const exp = Math.min(authRecoveryConsecutiveFailures, 5); // 1s,2s,4s,8s,16s,30s
  return Math.min(AUTH_RECOVERY_RETRY_BASE_MS * 2 ** exp, AUTH_RECOVERY_RETRY_MAX_MS);
}

// Failure-event throttle: a flapping mobile connection can attempt reconnects
// several times per second for minutes; tracking every failure floods PostHog
// and fires monitoring alerts off a SINGLE user. Allow a small burst per
// rolling window, then swallow the rest and report how many were suppressed
// on the next allowed event.
const FAILURE_TRACK_WINDOW_MS = 60_000;
const FAILURE_TRACK_MAX_PER_WINDOW = 10;
// Timestamps of the tracked (sent) failure events inside the sliding window —
// a true rolling limit, so a burst straddling a window boundary can never emit
// more than FAILURE_TRACK_MAX_PER_WINDOW in ANY 60s span.
let sentFailureTimestamps: number[] = [];
let failuresSuppressed = 0;

function trackSocketConnectionFailedThrottled(reason: string): void {
  const now = Date.now();
  sentFailureTimestamps = sentFailureTimestamps.filter(
    (ts) => now - ts <= FAILURE_TRACK_WINDOW_MS,
  );
  if (sentFailureTimestamps.length >= FAILURE_TRACK_MAX_PER_WINDOW) {
    failuresSuppressed += 1;
    return;
  }
  sentFailureTimestamps.push(now);
  const suppressed = failuresSuppressed;
  failuresSuppressed = 0;
  try {
    trackSocketConnectionFailed(suppressed > 0 ? `${reason} (+${suppressed} suppressed)` : reason);
  } catch { /* best-effort */ }
}
const SOCKET_DEBUG_ENABLED = process.env.NEXT_PUBLIC_DEBUG_SOCKET === 'true';
// In a match the RTT drives the opponent's ping indicator and the
// connection-health overlay, so it is sampled often. Everywhere else (home,
// leaderboard, store, profile) nothing renders it — but the monitor runs from
// the app shell, so a 4s cadence was emitting two frames per sample on every
// screen. Measured 2026-09-04: 0.86 GB/day of server ingress at 200 concurrent
// sockets, 8.6 GB/day at 2,000, against a 25.2 GB/day egress baseline — and
// permessage-deflate does not help, these frames are below its threshold.
const CONNECTION_PING_INTERVAL_MS = 4_000;
const CONNECTION_PING_IDLE_INTERVAL_MS = 15_000;
const CONNECTION_PING_TIMEOUT_MS = 2_500;

function socketDebug(event: string, meta?: Record<string, unknown>): void {
  if (!SOCKET_DEBUG_ENABLED) return;
  console.info(`[socket-debug] ${event}`, {
    ...meta,
    at: new Date().toISOString(),
  });
}

function socketSnapshot(socket: Socket<ServerToClientEvents, ClientToServerEvents>): Record<string, unknown> {
  return {
    socketId: socket.id ?? null,
    connected: socket.connected,
    active: socket.active,
  };
}

export function logSocketDebug(event: string, meta?: Record<string, unknown>): void {
  socketDebug(event, meta);
}

export function getSocketDebugSnapshot(
  socket: Socket<ServerToClientEvents, ClientToServerEvents> = getSocket()
): Record<string, unknown> {
  return socketSnapshot(socket);
}

function getConnectErrorCode(error: Error): unknown {
  const candidate = error as Error & {
    code?: unknown;
    data?: { code?: unknown };
    description?: unknown;
    type?: unknown;
  };
  return candidate.code ?? candidate.data?.code ?? candidate.description ?? candidate.type ?? null;
}

function parseJwtTimestampMs(token: string, claim: 'exp' | 'iat'): number | null {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  try {
    let b64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4 !== 0) b64 += '=';
    const payload = JSON.parse(atob(b64)) as Partial<Record<'exp' | 'iat', number>>;
    const timestamp = payload[claim];
    return typeof timestamp === 'number' ? timestamp * 1000 : null;
  } catch {
    return null;
  }
}

function isTokenExpiredOrExpiringSoon(token: string): boolean {
  const expMs = parseJwtTimestampMs(token, 'exp');
  if (!expMs) return false;
  return expMs - Date.now() <= ACCESS_TOKEN_REFRESH_SKEW_MS;
}

function recentTokenSettleDelayMs(token: string): number {
  const iatMs = parseJwtTimestampMs(token, 'iat');
  if (!iatMs) return 0;
  const ageMs = Date.now() - iatMs;
  if (ageMs < 0) return RECENT_ACCESS_TOKEN_SETTLE_MS;
  return Math.max(0, RECENT_ACCESS_TOKEN_SETTLE_MS - ageMs);
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function ensureValidAccessToken(): Promise<string | null> {
  if (tokenSource) return tokenSource.getToken();
  const guestToken = getGuestPrincipalToken();
  if (guestToken) return guestToken;
  const currentToken = await getSupabaseAccessToken();
  if (!currentToken) return null;
  if (!isTokenExpiredOrExpiringSoon(currentToken)) {
    return currentToken;
  }

  const expMs = parseJwtTimestampMs(currentToken, 'exp');
  socketDebug('token refresh before connect', {
    expiresInMs: expMs ? expMs - Date.now() : null,
  });
  logger.info('Socket token expiring soon, asking Supabase to refresh before connect');
  const { data, error } = await getSupabaseClient().auth.refreshSession();
  if (error) {
    // The current token is already expired/expiring; returning it would connect
    // with a known-bad token, triggering an immediate connect_error + recovery
    // loop. Return null so callers skip the attempt and let auth recovery run.
    logger.error('Socket token refresh failed before connect', {
      error,
      expiresInMs: expMs ? expMs - Date.now() : null,
    });
    return null;
  }
  return data.session?.access_token ?? currentToken;
}

function isAuthConnectError(message: string): boolean {
  const normalized = message.toLowerCase();
  return normalized.includes('invalid token') || normalized.includes('authentication required');
}

async function waitForTokenToSettle(token: string): Promise<void> {
  const delayMs = recentTokenSettleDelayMs(token);
  if (delayMs <= 0) return;
  logger.info('Socket connect waiting for newly issued Supabase token to settle', { delayMs });
  await wait(delayMs);
}

async function recoverSocketAuthAndReconnect(
  socket: Socket<ServerToClientEvents, ClientToServerEvents>
): Promise<void> {
  if (authRecoveryState && !authRecoveryState.cancelled) {
    return authRecoveryState.promise;
  }

  const recovery: AuthRecoveryState = {
    id: ++authRecoveryAttemptId,
    cancelled: false,
    promise: Promise.resolve(),
  };
  const retryDelayMs = authRecoveryRetryDelayMs();
  authRecoveryConsecutiveFailures += 1;
  socketDebug('auth recovery retry scheduled', {
    attemptId: recovery.id,
    delayMs: retryDelayMs,
    ...socketSnapshot(socket),
  });

  recovery.promise = (async () => {
    await wait(retryDelayMs);
    if (recovery.cancelled) {
      return;
    }
    const token = await ensureValidAccessToken();
    if (recovery.cancelled) {
      return;
    }
    if (!token) {
      logger.warn('Socket auth recovery failed: no Supabase session');
      socket.disconnect();
      return;
    }

    // NOTE: deliberately no `socket.auth = { token }` here. Assigning a static
    // auth object would permanently REPLACE the dynamic auth callback passed to
    // io(), freezing this token into every future reconnect attempt — once it
    // expired, automatic reconnects would fail forever. The dynamic callback
    // fetches a fresh token on each attempt; ensureValidAccessToken() above
    // already refreshed the Supabase session it reads from.
    if (!socket.connected) {
      logger.info('Socket reconnect requested after Supabase auth recovery');
      socket.connect();
    }
  })().finally(() => {
    if (authRecoveryState?.id === recovery.id) {
      authRecoveryState = null;
    }
  });

  authRecoveryState = recovery;
  return recovery.promise;
}

function cancelAuthRecovery(reason: string): void {
  if (!authRecoveryState || authRecoveryState.cancelled) return;
  authRecoveryState.cancelled = true;
  socketDebug('auth recovery retry cancelled', {
    attemptId: authRecoveryState.id,
    reason,
  });
}

async function connectWithFreshAuth(
  socket: Socket<ServerToClientEvents, ClientToServerEvents>
): Promise<void> {
  if (socket.connected) {
    socketDebug('skipped because already connected', socketSnapshot(socket));
    return;
  }
  if (socket.active) {
    socketDebug('skipped because already connected', socketSnapshot(socket));
    return;
  }
  if (connectInFlight) {
    socketDebug('skipped because connect is already in progress', socketSnapshot(socket));
    return connectInFlight;
  }

  const attemptId = ++connectAttemptId;
  const attempt: Promise<void> = (async () => {
    const token = await ensureValidAccessToken();
    if (attemptId !== connectAttemptId) {
      return;
    }
    if (!token) {
      logger.warn('Socket connect skipped: no valid Supabase access token');
      return;
    }
    await waitForTokenToSettle(token);
    if (attemptId !== connectAttemptId) {
      return;
    }
    const settledToken = await ensureValidAccessToken();
    if (attemptId !== connectAttemptId) {
      return;
    }
    if (!settledToken) {
      logger.warn('Socket connect skipped after token settle: no valid Supabase access token');
      return;
    }
    // The dynamic auth callback (see createSocket) supplies the token at
    // handshake time — never overwrite socket.auth with a static object, or
    // future automatic reconnects would reuse this token after it expires.
    logger.info('Socket connect requested');
    markRealtimeConnecting();
    socket.connect();
  })().finally(() => {
    if (connectInFlight === attempt) connectInFlight = null;
  });
  connectInFlight = attempt;

  return attempt;
}

function createSocket(): Socket<ServerToClientEvents, ClientToServerEvents> {
  const socket = io(API_BASE_URL, {
    autoConnect: false,
    // Runs on EVERY connection attempt, including automatic manager
    // reconnects. ensureValidAccessToken proactively refreshes the Supabase
    // session when the token is expired/expiring (<=30s), so reconnects after
    // an hourly token-expiry socket drop carry a fresh token instead of
    // replaying the stale one (prod pattern: 'Token introspection failed'
    // storms at token-expiry boundaries → players stuck frozen mid-match).
    auth: (cb) => {
      void ensureValidAccessToken()
        // An account's connection also carries the browser's guest token (if it ever played as a guest): the server
        // binds that guest session to the account when this connection is the one that creates it.
        .then((token) => {
          // Season 3 (strict guest binding); off, the handshake is exactly the pre-Season 3 one.
          const guestToken = process.env.NEXT_PUBLIC_SEASON_3 === "1" && tokenSource === null ? peekGuestToken() : null;
          cb({ token: token ?? undefined, games: [...CLIENT_ROOM_GAMES, ...CLIENT_GAME_VERSIONS], ...(guestToken && guestToken !== token ? { guestToken } : {}) });
        })
        .catch(() => cb({ token: undefined, games: [...CLIENT_ROOM_GAMES, ...CLIENT_GAME_VERSIONS] }));
    },
    transports: ['websocket'],
    // A token-source principal is bearer-only: never pair it with Quizball's cookies.
    withCredentials: process.env.NEXT_PUBLIC_NATIVE_APP !== "1" && tokenSource === null,
  });
  disposeIdleReporter = installIdleReporter(socket);
  socket.on('connect', () => {
    authRecoveryConsecutiveFailures = 0;
    socketDebug('socket authenticated/connected', socketSnapshot(socket));
    logger.info('Socket connected', { socketId: socket.id });
    markRealtimeConnected();
    if (connectionPingInMatch) connectionPingSample?.();
    if (lastDisconnectAtMs !== null) {
      const downtimeSec = Math.max(0, Math.round((Date.now() - lastDisconnectAtMs) / 1000));
      lastDisconnectAtMs = null;
      try { trackSocketReconnected(downtimeSec); } catch { /* best-effort */ }
    }
  });
  socket.on('disconnect', (reason) => {
    socketDebug('socket disconnected', {
      reason,
      ...socketSnapshot(socket),
    });
    logger.warn('Socket disconnected', { reason });
    markRealtimeDisconnected(reason);
    lastDisconnectAtMs = Date.now();
  });
  socket.on('connect_error', (error) => {
    socketDebug('connect_error', {
      code: getConnectErrorCode(error),
      message: error.message,
      ...socketSnapshot(socket),
    });
    if (isAuthConnectError(error.message)) {
      if (tokenSource) {
        markRealtimeConnectionError(error.message);
        tokenSource.onAuthRefused?.(error);
        return;
      }
      if (getGuestPrincipalToken()) {
        markGuestPrincipalRefused();
        markRealtimeConnectionError(error.message);
        return;
      }
      logger.info('Socket auth connect error; retrying after Supabase session settles', { message: error.message });
      void recoverSocketAuthAndReconnect(socket);
      return;
    }
    logger.warn('Socket connect error', { message: error.message });
    markRealtimeConnectionError(error.message);
    trackSocketConnectionFailedThrottled(error.message);
  });
  // Reconnect lifecycle events fire on the MANAGER (socket.io), not the
  // Socket — the previous socket.on('reconnect_attempt') listeners never
  // fired at all in socket.io-client v4.
  socket.io.on('reconnect_attempt', (attempt) => {
    socketDebug('reconnect attempt', { attempt, ...socketSnapshot(socket) });
    logger.info('Socket reconnect attempt', { attempt });
    markRealtimeReconnectAttempt();
  });
  socket.io.on('reconnect_failed', () => {
    logger.warn('Socket reconnect failed');
    markRealtimeConnectionError('reconnect_failed');
    trackSocketConnectionFailedThrottled('reconnect_failed');
  });
  return socket;
}

/**
 * Switches the connection-quality sampling cadence.
 *
 * Call with `true` while a match screen is mounted (RTT is displayed and feeds
 * the opponent's ping indicator) and `false` when it unmounts. Restarts the
 * interval in place; no-ops when the monitor is not running. `report: false`
 * for a game that never shows the opponent's ping.
 */
export function setConnectionQualityInMatch(inMatch: boolean, { report = true }: { report?: boolean } = {}): void {
  connectionPingReports = report;
  if (connectionPingInMatch === inMatch) return;
  connectionPingInMatch = inMatch;
  if (connectionPingIntervalId === null || connectionPingSample === null) return;
  clearInterval(connectionPingIntervalId);
  connectionPingIntervalId = setInterval(
    connectionPingSample,
    inMatch ? CONNECTION_PING_INTERVAL_MS : CONNECTION_PING_IDLE_INTERVAL_MS,
  );
  if (inMatch) connectionPingSample();
}

export function startConnectionQualityMonitor(): void {
  if (connectionPingIntervalId !== null) return;
  const runId = ++connectionPingMonitorRunId;

  const sample = () => {
    const socket = getSocket();
    if (!socket.connected) return;

    const sentAt = Date.now();
    const socketIdAtSend = socket.id ?? null;
    let settled = false;
    const pingSettled = markRealtimePingSent();
    const timeoutId = setTimeout(() => {
      if (settled) return;
      settled = true;
      pingSettled();
      pendingPingTimeoutIds.delete(timeoutId);
      if (runId !== connectionPingMonitorRunId) return;
      if (!socket.connected || (socket.id ?? null) !== socketIdAtSend) return;
      markRealtimePingMissed();
    }, CONNECTION_PING_TIMEOUT_MS);
    pendingPingTimeoutIds.add(timeoutId);

    socket.emit('connection:ping', { sentAt }, (reply) => {
      if (settled) return;
      settled = true;
      pingSettled();
      clearTimeout(timeoutId);
      pendingPingTimeoutIds.delete(timeoutId);
      if (runId !== connectionPingMonitorRunId) return;
      if (!socket.connected || (socket.id ?? null) !== socketIdAtSend) return;
      const rttMs = Date.now() - sentAt;
      // The page slept in between: its reply comes before the overdue timeout and says nothing about the connection.
      if (rttMs > CONNECTION_PING_TIMEOUT_MS) {
        markRealtimePingMissed();
        return;
      }
      recordRealtimeRtt(rttMs, reply?.zoneLateMs);
      // Report our RTT so the opponent can be shown this player's ping (the
      // server only knows each client's RTT if the client tells it). Only the
      // opponent's match UI consumes it, so outside a match this second frame
      // per sample was pure overhead. Best-effort.
      if (connectionPingInMatch && connectionPingReports) socket.emit('connection:rtt', { rttMs });
    });
  };

  connectionPingSample = sample;
  sample();
  connectionPingIntervalId = setInterval(
    sample,
    connectionPingInMatch ? CONNECTION_PING_INTERVAL_MS : CONNECTION_PING_IDLE_INTERVAL_MS,
  );
}

export function stopConnectionQualityMonitor(): void {
  if (connectionPingIntervalId === null) return;
  clearInterval(connectionPingIntervalId);
  connectionPingIntervalId = null;
  connectionPingSample = null;
  connectionPingMonitorRunId += 1;
  pendingPingTimeoutIds.forEach((timeoutId) => clearTimeout(timeoutId));
  pendingPingTimeoutIds.clear();
}

/** Override the socket singleton (used by test/mock pages to inject a fake socket). */
export function __setSocketOverride(socket: Socket<ServerToClientEvents, ClientToServerEvents> | null): void {
  socketOverride = socket;
}

export function getSocket(): Socket<ServerToClientEvents, ClientToServerEvents> {
  if (socketOverride) return socketOverride;
  if (!socketInstance) {
    socketInstance = createSocket();
  }
  return socketInstance;
}

export function connectSocket(): Socket<ServerToClientEvents, ClientToServerEvents> {
  const socket = getSocket();
  socketDebug('connectSocket called', socketSnapshot(socket));
  void connectWithFreshAuth(socket);
  return socket;
}

export function disconnectSocket(): void {
  socketDebug('logout/manual disconnect cleanup', {
    hasSocket: Boolean(socketInstance),
    ...(socketInstance ? socketSnapshot(socketInstance) : {}),
  });
  connectAttemptId += 1;
  // (An attempt still on its way is void now: the next connect starts its own, instead of waiting for that one.)
  connectInFlight = null;
  cancelAuthRecovery('manual-disconnect-cleanup');
  stopConnectionQualityMonitor();
  if (socketInstance && (socketInstance.connected || socketInstance.active)) {
    logger.info('Socket disconnect requested');
    socketInstance.disconnect();
  }
}

/**
 * Nudge a disconnected socket back to life after a Supabase token refresh.
 * A refresh that lands while the socket happens to be down (e.g. mid
 * token-expiry reconnect storm) previously did nothing socket-side — the
 * manager could sit in backoff with no fresh trigger. No-ops when no socket
 * was ever created, or when it is connected / already reconnecting.
 */
export function nudgeSocketReconnectAfterTokenRefresh(): void {
  const socket = socketOverride ?? socketInstance;
  if (!socket) return;
  if (socket.connected || socket.active) return;
  socketDebug('reconnect nudge after token refresh', socketSnapshot(socket));
  logger.info('Socket reconnect nudged after Supabase token refresh');
  void connectWithFreshAuth(socket);
}

export function reconnectSocket(): Socket<ServerToClientEvents, ClientToServerEvents> {
  const socket = getSocket();
  if (socket.connected || socket.active) {
    logger.info('Socket reconnect requested');
    socket.disconnect();
  }
  void connectWithFreshAuth(socket);
  return socket;
}
