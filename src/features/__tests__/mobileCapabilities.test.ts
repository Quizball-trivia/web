import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadCapabilities } from '../../../mobile/capabilities';

const request = vi.fn();
const api = 'https://api.example.test';
const flags = { zoneQueue: true, enabledDuels: [], guestRooms: 'closed' };

describe('phone game availability at startup', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal('fetch', request.mockReset());
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it('keeps explicit restrictions and sends no cookie on the healthy path', async () => {
    request.mockResolvedValueOnce(Response.json(flags));
    expect(await loadCapabilities(api)).toEqual({ state: flags });
    expect(request).toHaveBeenCalledOnce();
    expect(request).toHaveBeenCalledWith(api + '/api/v1/guest/mobile', expect.objectContaining({ credentials: 'omit' }));
    expect(vi.getTimerCount()).toBe(0);
  });

  it.each([404, 401, 429])('never retries HTTP %i', async (status) => {
    request.mockResolvedValueOnce(new Response(null, { status }));
    expect(await loadCapabilities(api)).toEqual(status === 404 ? { legacy: true } : { unavailable: true });
    expect(request).toHaveBeenCalledOnce();
  });

  it.each(['timeout', '503', 'network', 'malformed'])('recovers from a single %s before importing games', async (kind) => {
    request.mockImplementationOnce(async (_url, { signal }) => {
      if (kind === '503') return new Response(null, { status: 503 });
      if (kind === 'network') throw Error('Offline');
      if (kind === 'malformed') return new Response('{');
      return new Promise((_, reject) => signal.addEventListener('abort', () => reject(Error('Timeout'))));
    }).mockResolvedValueOnce(Response.json(flags));
    const response = loadCapabilities(api);
    await vi.runAllTimersAsync();
    expect(await response).toEqual({ state: flags });
    expect(request).toHaveBeenCalledTimes(2);
    expect(request.mock.calls[1][1].signal.aborted).toBe(false);
  });

  it('permits manual recovery after two failures', async () => {
    request.mockRejectedValue(Error('offline'));
    const response = loadCapabilities(api);
    await vi.runAllTimersAsync();
    expect(await response).toEqual({ unavailable: true });
    expect(request).toHaveBeenCalledTimes(2);
    expect(vi.getTimerCount()).toBe(0);
  });
});
