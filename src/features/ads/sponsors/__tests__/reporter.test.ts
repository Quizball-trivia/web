import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { deviceOf, drainSponsorEvents, flushSponsorEvents, newSponsorSession, reportSponsorEvent, resetSponsorReporter, setSponsorToken, sponsorViewerId } from '../reporter';

let beacons: { url: string; body: Record<string, unknown> }[];
const lastBody = () => beacons[beacons.length - 1]!.body as { token: string; viewer: string; session: string; game: string; device: string; events: { lineId: string; type: string; value?: number }[] };

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubEnv('NEXT_PUBLIC_ADS_ENABLED', '1');
  resetSponsorReporter();
  setSponsorToken('signed.token');
  window.localStorage.clear();
  beacons = [];
  Object.defineProperty(navigator, 'sendBeacon', {
    configurable: true,
    value: vi.fn((url: string, blob: Blob) => {
      // jsdom's Blob has no sync read: the reporter's JSON is read back through the fetch fallback's twin below.
      void blob.text().then((text) => beacons.push({ url, body: JSON.parse(text) }));
      return true;
    }),
  });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe('the event queue', () => {
  it('queues nothing with QuizBall Ads off', () => {
    vi.stubEnv('NEXT_PUBLIC_ADS_ENABLED', '');
    reportSponsorEvent(newSponsorSession('kickoff'), 'line-1', 'impression');
    expect(drainSponsorEvents()).toEqual([]);
  });
  it('queues nothing without the feed\'s token, and does not use up the impression', () => {
    const s = newSponsorSession('kickoff');
    setSponsorToken(null);
    reportSponsorEvent(s, 'line-1', 'impression');
    reportSponsorEvent(s, 'line-1', 'time', 3);
    expect(drainSponsorEvents()).toEqual([]);
    setSponsorToken('signed.token');
    reportSponsorEvent(s, 'line-1', 'impression');
    expect(drainSponsorEvents()).toEqual([{ session: s.id, game: 'kickoff', token: 'signed.token', events: [{ lineId: 'line-1', type: 'impression' }] }]);
  });
  it('one impression per line per session, shows counted, time summed', () => {
    const s = newSponsorSession('kickoff');
    reportSponsorEvent(s, 'line-1', 'impression');
    reportSponsorEvent(s, 'line-1', 'impression');
    reportSponsorEvent(s, 'line-1', 'show');
    reportSponsorEvent(s, 'line-1', 'show');
    reportSponsorEvent(s, 'line-1', 'time', 1);
    reportSponsorEvent(s, 'line-1', 'time', 0.2);
    reportSponsorEvent(s, 'line-1', 'time', 0.2);
    reportSponsorEvent(s, 'line-2', 'click');
    const [batch] = drainSponsorEvents();
    expect(batch).toMatchObject({ session: s.id, game: 'kickoff', token: 'signed.token' });
    expect(batch!.events).toEqual([
      { lineId: 'line-1', type: 'impression' },
      { lineId: 'line-1', type: 'show' },
      { lineId: 'line-1', type: 'show' },
      { lineId: 'line-1', type: 'time', value: 1.4 },
      { lineId: 'line-2', type: 'click' },
    ]);
    // Drained: the next batch starts empty, and the impression stays counted for this session.
    reportSponsorEvent(s, 'line-1', 'impression');
    expect(drainSponsorEvents()).toEqual([]);
  });
  it('another session counts its own impression', () => {
    reportSponsorEvent(newSponsorSession('kickoff'), 'line-1', 'impression');
    reportSponsorEvent(newSponsorSession('kickoff'), 'line-1', 'impression');
    expect(drainSponsorEvents()).toHaveLength(2);
  });
  it('keeps a request to 40 events and a time event to 600 s', () => {
    const s = newSponsorSession('sky-shot');
    for (let i = 0; i < 45; i += 1) reportSponsorEvent(s, 'line-1', 'show');
    reportSponsorEvent(s, 'line-1', 'time', 1300);
    const batches = drainSponsorEvents();
    expect(batches.map((b) => b.events.length)).toEqual([40, 8]);
    expect(batches[1]!.events.filter((e) => e.type === 'time').map((e) => e.value)).toEqual([600, 600, 100]);
  });
  it('ignores nonsense', () => {
    const s = newSponsorSession('kickoff');
    reportSponsorEvent(s, '', 'show');
    reportSponsorEvent(s, 'line-1', 'time', Number.NaN);
    reportSponsorEvent(s, 'line-1', 'time', -4);
    expect(drainSponsorEvents()).toEqual([]);
  });
});

describe('sending', () => {
  it('flushes ten seconds after the first event, as one beacon in the contract shape', async () => {
    const s = newSponsorSession('kickoff');
    reportSponsorEvent(s, 'line-1', 'impression');
    reportSponsorEvent(s, 'line-1', 'time', 2.4);
    await vi.advanceTimersByTimeAsync(9_900);
    expect(navigator.sendBeacon).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(200);
    expect(navigator.sendBeacon).toHaveBeenCalledTimes(1);
    expect(beacons[0]!.url).toMatch(/\/api\/v1\/ads\/events$/);
    const body = lastBody();
    expect(body.token).toBe('signed.token');
    expect(body.viewer).toMatch(/^[a-z0-9]{8,64}$/);
    expect(body.session).toBe(s.id);
    expect(body.session.length).toBeGreaterThanOrEqual(8);
    expect(body.game).toBe('kickoff');
    expect(['phone', 'computer', 'tablet']).toContain(body.device);
    expect(body.events).toEqual([{ lineId: 'line-1', type: 'impression' }, { lineId: 'line-1', type: 'time', value: 2.4 }]);
    // Nothing queued: no further beacon.
    await vi.advanceTimersByTimeAsync(30_000);
    expect(navigator.sendBeacon).toHaveBeenCalledTimes(1);
  });
  it('flushes when the page is hidden or closed', () => {
    reportSponsorEvent(newSponsorSession('kickoff'), 'line-1', 'click');
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
    document.dispatchEvent(new Event('visibilitychange'));
    expect(navigator.sendBeacon).toHaveBeenCalledTimes(1);
    reportSponsorEvent(newSponsorSession('kickoff'), 'line-1', 'click');
    window.dispatchEvent(new Event('pagehide'));
    expect(navigator.sendBeacon).toHaveBeenCalledTimes(2);
  });
  it('falls back to fetch keepalive, and never throws', () => {
    Object.defineProperty(navigator, 'sendBeacon', { configurable: true, value: vi.fn(() => false) });
    const fetchMock = vi.fn(() => Promise.reject(new Error('offline')));
    vi.stubGlobal('fetch', fetchMock);
    reportSponsorEvent(newSponsorSession('kickoff'), 'line-1', 'click');
    expect(() => flushSponsorEvents()).not.toThrow();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toMatch(/\/api\/v1\/ads\/events$/);
    expect(init).toMatchObject({ method: 'POST', keepalive: true });
    expect(JSON.parse(init.body as string).events).toEqual([{ lineId: 'line-1', type: 'click' }]);
    vi.unstubAllGlobals();
  });
});

describe('who and on what', () => {
  it('keeps one viewer id in localStorage', () => {
    const id = sponsorViewerId();
    expect(id.length).toBeGreaterThanOrEqual(8);
    expect(sponsorViewerId()).toBe(id);
    expect(window.localStorage.getItem('qb_ads_viewer')).toBe(id);
  });
  it('still has an id when storage is refused', () => {
    vi.spyOn(window.localStorage, 'getItem').mockImplementation(() => { throw new Error('denied'); });
    const id = sponsorViewerId();
    expect(id.length).toBeGreaterThanOrEqual(8);
    expect(sponsorViewerId()).toBe(id);
  });
  it('names the device', () => {
    expect(deviceOf('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Mobile/15E148', 390)).toBe('phone');
    expect(deviceOf('Mozilla/5.0 (Linux; Android 14; Pixel 8) Mobile Safari/537.36', 412)).toBe('phone');
    expect(deviceOf('Mozilla/5.0 (Linux; Android 14; SM-X710) Safari/537.36', 800)).toBe('tablet');
    expect(deviceOf('Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X)', 820)).toBe('tablet');
    expect(deviceOf('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari/605.1.15', 1024, 5)).toBe('tablet');
    expect(deviceOf('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Chrome/131', 1440)).toBe('computer');
    expect(deviceOf('Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131', 500)).toBe('phone');
  });
});
