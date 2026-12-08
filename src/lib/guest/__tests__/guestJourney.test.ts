import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
const mocks = vi.hoisted(() => ({ getGuestToken: vi.fn(), peekGuestToken: vi.fn(), retireGuestToken: vi.fn(), access: vi.fn(), fetch: vi.fn() }));
vi.mock('@/lib/guest/guestSession', () => ({ getGuestToken: mocks.getGuestToken, peekGuestToken: mocks.peekGuestToken, retireGuestToken: mocks.retireGuestToken }));
vi.mock('@/lib/auth/supabase', () => ({ getSupabaseAccessToken: mocks.access }));
beforeEach(() => {
  vi.resetModules(); vi.clearAllMocks(); sessionStorage.clear(); vi.stubGlobal('fetch', mocks.fetch);
  mocks.getGuestToken.mockResolvedValue('a'.repeat(64)); mocks.peekGuestToken.mockReturnValue('a'.repeat(64));
  mocks.access.mockResolvedValue('verified-member-token'); mocks.fetch.mockResolvedValue({ ok: true, status: 204 });
});
afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });
describe('guest conversion client', () => {
  it('deduplicates repeated sign-in notifications and stops after eight transient failures', async () => {
    vi.useFakeTimers();
    mocks.fetch.mockResolvedValue({ ok: false, status: 503 });
    const { linkGuestJourney, flushGuestJourney } = await import('../guestJourney');
    linkGuestJourney('member-1'); linkGuestJourney('member-1');
    await flushGuestJourney();
    expect(mocks.fetch).toHaveBeenCalledTimes(1);
    for (let attempt = 0; attempt < 12; attempt++) {
      linkGuestJourney('member-1');
      await vi.advanceTimersByTimeAsync(15_000);
      await flushGuestJourney();
    }
    expect(mocks.fetch).toHaveBeenCalledTimes(8);
    expect(mocks.retireGuestToken).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });
  it('persists play before linking and retires the old token only after acknowledgement', async () => {
    const { recordGuestJourney, linkGuestJourney, flushGuestJourney } = await import('../guestJourney');
    recordGuestJourney('game_start', { mode_id: 'ticTacToe' }, 'guest');
    linkGuestJourney('member-1'); await flushGuestJourney();
    expect(mocks.fetch.mock.calls.map(c => String(c[0]).split('/').pop())).toEqual(['activity', 'link']);
    expect(mocks.fetch.mock.calls.every(c => c[1].headers['x-quizball-platform'] === 'web')).toBe(true);
    expect(mocks.fetch.mock.calls[1][1].headers.Authorization).toBe('Bearer verified-member-token');
    expect(mocks.retireGuestToken).toHaveBeenCalledWith('a'.repeat(64));
    expect(sessionStorage.getItem('qb_guest_journey_pending_v1')).toBe('[]');
  });
  it('retries offline activity with the same event id', async () => {
    vi.useFakeTimers();
    mocks.fetch.mockRejectedValueOnce(new Error('offline'));
    const { recordGuestJourney, flushGuestJourney } = await import('../guestJourney');
    recordGuestJourney('game_start', { mode_id: 'ranked' }, 'guest'); await flushGuestJourney();
    expect(JSON.parse(mocks.fetch.mock.calls[0][1].body).event_id).toBe(JSON.parse(mocks.fetch.mock.calls[1][1].body).event_id);
  });
  it('cancels queued member work after logout' , async () => {
    const { recordGuestJourney, linkGuestJourney, resetGuestJourneyMember, flushGuestJourney } = await import('../guestJourney');
    linkGuestJourney('member-1'); recordGuestJourney('match_started', {}, 'member'); resetGuestJourneyMember(); await flushGuestJourney();
    expect(mocks.fetch).not.toHaveBeenCalled();
  });
});
