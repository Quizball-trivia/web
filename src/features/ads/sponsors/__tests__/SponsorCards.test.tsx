import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const api = vi.hoisted(() => ({ apiFetch: vi.fn() }));
vi.mock('@/lib/api/client', () => api);
vi.mock('@/contexts/LocaleContext', () => ({ useLocale: () => ({ locale: 'en' }) }));
const route = vi.hoisted(() => ({ pathname: '/game', partner: null as string | null }));
vi.mock('next/navigation', () => ({ usePathname: () => route.pathname }));
vi.mock('@/features/partner/partnerHosts', () => ({ partnerFromHost: () => route.partner }));

import { SponsorCardSlot, SponsorQueueLine } from '../SponsorCards';
import { drainSponsorEvents, resetSponsorReporter } from '../reporter';
import { ensureSponsors, getSponsors, resetSponsorStore } from '../store';

const card = { lineId: 'line-9', campaignId: 'camp-9', brand: 'Telco', text: 'Telco', line: 'Switch before 15 January.', bg: '#101010', fg: '#ffee00', imageUrl: null, headline: 'Double data all winter', code: 'QUIZ2X', url: 'https://telco.example/offer' };
const feed = (extra: Record<string, unknown>) => ({ token: 'signed.token', market: 'GE', loop: { slots: 8, seconds: 8 }, boards: Array(8).fill(null), queue: null, result: null, home: null, daily: null, ...extra });
const fallback = <div data-testid="adsense" />;
let seen: ((entries: Partial<IntersectionObserverEntry>[]) => void) | null;
const settle = () => act(async () => { await vi.advanceTimersByTimeAsync(10); });

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubEnv('NEXT_PUBLIC_ADS_ENABLED', '1');
  resetSponsorStore();
  resetSponsorReporter();
  api.apiFetch.mockReset();
  route.pathname = '/game';
  route.partner = null;
  seen = null;
  vi.stubGlobal('IntersectionObserver', class {
    constructor(callback: (entries: Partial<IntersectionObserverEntry>[]) => void) { seen = callback; }
    observe() {}
    disconnect() {}
  });
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('a card slot', () => {
  it('is the Google slot, and asks for nothing, with QuizBall Ads off', async () => {
    vi.stubEnv('NEXT_PUBLIC_ADS_ENABLED', 'true');
    render(<SponsorCardSlot position="result" fallback={fallback} />);
    expect(screen.getByTestId('adsense')).toBeInTheDocument();
    await settle();
    expect(api.apiFetch).not.toHaveBeenCalled();
    expect(getSponsors()).toBeNull();
  });
  it('shows the sponsor served for its position, labelled, with a tagged link', async () => {
    api.apiFetch.mockResolvedValue(feed({ result: card }));
    render(<SponsorCardSlot position="result" fallback={fallback} />);
    expect(screen.queryByTestId('adsense')).toBeNull();
    await settle();
    expect(api.apiFetch).toHaveBeenCalledWith('get', '/api/v1/ads/serve', expect.anything());
    expect(screen.queryByTestId('adsense')).toBeNull();
    expect(screen.getByText('Sponsored · Telco')).toBeInTheDocument();
    const link = screen.getByRole('link', { name: 'Double data all winter' });
    expect(link).toHaveAttribute('href', 'https://telco.example/offer?utm_source=quizball&utm_medium=sponsor&utm_campaign=camp-9');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'sponsored noopener noreferrer');
  });
  it.each([
    ['another position is sold', () => api.apiFetch.mockResolvedValue(feed({ home: card }))],
    ['everything is null', () => api.apiFetch.mockResolvedValue(feed({}))],
    ['the API fails', () => api.apiFetch.mockRejectedValue(new Error('503'))],
    ['the API answers rubbish', () => api.apiFetch.mockResolvedValue('<html>')],
  ])('falls back to the Google slot when %s', async (_name, arrange) => {
    arrange();
    render(<SponsorCardSlot position="result" fallback={fallback} />);
    await settle();
    expect(screen.getByTestId('adsense')).toBeInTheDocument();
    expect(document.querySelector('[data-sponsor-card]')).toBeNull();
  });
  it.each([
    ['the home billboard off /play (a page that only reuses the Play screen)', 'home' as const, '/en'],
    ['the full-time card off /game', 'result' as const, '/dev/results'],
  ])('is the Google slot, and asks for nothing, for %s', async (_name, position, pathname) => {
    route.pathname = pathname;
    api.apiFetch.mockResolvedValue(feed({ home: card, result: card }));
    render(<SponsorCardSlot position={position} fallback={fallback} />);
    await settle();
    expect(screen.getByTestId('adsense')).toBeInTheDocument();
    expect(api.apiFetch).not.toHaveBeenCalled();
  });
  it('shows no sponsor and asks for nothing on a partner host', async () => {
    route.partner = 'freecroco';
    api.apiFetch.mockResolvedValue(feed({ result: card, queue: card }));
    const view = render(<><SponsorCardSlot position="result" fallback={fallback} /><SponsorQueueLine /></>);
    await settle();
    expect(screen.getByTestId('adsense')).toBeInTheDocument();
    expect(view.container.querySelector('[data-sponsor-card]')).toBeNull();
    expect(api.apiFetch).not.toHaveBeenCalled();
    expect(getSponsors()).toBeNull();
  });
  it('stops waiting for a slow answer, and keeps the Google slot once shown', async () => {
    route.pathname = '/play';
    let answer: (v: unknown) => void = () => undefined;
    api.apiFetch.mockReturnValue(new Promise((resolve) => { answer = resolve; }));
    render(<SponsorCardSlot position="home" fallback={fallback} />);
    await act(async () => { await vi.advanceTimersByTimeAsync(2600); });
    expect(screen.getByTestId('adsense')).toBeInTheDocument();
    answer(feed({ home: card }));
    await settle();
    expect(screen.getByTestId('adsense')).toBeInTheDocument();
  });
  it('counts a view after a second half on screen, once; a click and a code copy each time', async () => {
    api.apiFetch.mockResolvedValue(feed({ result: card }));
    render(<SponsorCardSlot position="result" fallback={fallback} />);
    await settle();
    act(() => seen?.([{ isIntersecting: true, intersectionRatio: 0.4 }]));
    await act(async () => { await vi.advanceTimersByTimeAsync(1500); });
    expect(drainSponsorEvents()).toEqual([]);
    act(() => seen?.([{ isIntersecting: true, intersectionRatio: 0.7 }]));
    await act(async () => { await vi.advanceTimersByTimeAsync(600); });
    act(() => seen?.([{ isIntersecting: false, intersectionRatio: 0 }]));
    await act(async () => { await vi.advanceTimersByTimeAsync(1500); });
    expect(drainSponsorEvents()).toEqual([]);
    act(() => seen?.([{ isIntersecting: true, intersectionRatio: 1 }]));
    await act(async () => { await vi.advanceTimersByTimeAsync(1000); });
    expect(drainSponsorEvents()[0]!.events).toEqual([{ lineId: 'line-9', type: 'impression' }]);
    fireEvent.click(screen.getByRole('link', { name: 'Double data all winter' }));
    fireEvent.click(screen.getByRole('button', { name: 'Copy code: QUIZ2X' }));
    const [batch] = drainSponsorEvents();
    expect(batch!.game).toBe('full-time');
    expect(batch!.token).toBe('signed.token');
    expect(batch!.events).toEqual([{ lineId: 'line-9', type: 'click' }, { lineId: 'line-9', type: 'code' }]);
  });
  it('goes by the last entry of a batch', async () => {
    api.apiFetch.mockResolvedValue(feed({ result: card }));
    render(<SponsorCardSlot position="result" fallback={fallback} />);
    await settle();
    // Scrolled in and straight out again within one callback: not in view.
    act(() => seen?.([{ isIntersecting: true, intersectionRatio: 1 }, { isIntersecting: false, intersectionRatio: 0 }]));
    await act(async () => { await vi.advanceTimersByTimeAsync(1500); });
    expect(drainSponsorEvents()).toEqual([]);
    act(() => seen?.([{ isIntersecting: false, intersectionRatio: 0 }, { isIntersecting: true, intersectionRatio: 0.8 }]));
    await act(async () => { await vi.advanceTimersByTimeAsync(1000); });
    expect(drainSponsorEvents()[0]!.events).toEqual([{ lineId: 'line-9', type: 'impression' }]);
  });
  it('a hidden tab stops the second; back in view it starts again from zero', async () => {
    api.apiFetch.mockResolvedValue(feed({ result: card }));
    render(<SponsorCardSlot position="result" fallback={fallback} />);
    await settle();
    const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(false);
    act(() => seen?.([{ isIntersecting: true, intersectionRatio: 1 }]));
    await act(async () => { await vi.advanceTimersByTimeAsync(700); });
    hidden.mockReturnValue(true);
    document.dispatchEvent(new Event('visibilitychange'));
    await act(async () => { await vi.advanceTimersByTimeAsync(5000); });
    expect(drainSponsorEvents()).toEqual([]);
    hidden.mockReturnValue(false);
    document.dispatchEvent(new Event('visibilitychange'));
    await act(async () => { await vi.advanceTimersByTimeAsync(900); });
    expect(drainSponsorEvents()).toEqual([]);
    await act(async () => { await vi.advanceTimersByTimeAsync(150); });
    expect(drainSponsorEvents()[0]!.events).toEqual([{ lineId: 'line-9', type: 'impression' }]);
    hidden.mockRestore();
  });
});

describe('the search line', () => {
  it('names the sponsor, or is nothing', async () => {
    api.apiFetch.mockResolvedValue(feed({ queue: card }));
    const view = render(<SponsorQueueLine />);
    expect(view.container).toBeEmptyDOMElement();
    await settle();
    expect(view.container.textContent).toBe('with Telco· Sponsored');
  });
});

describe('asking', () => {
  it('asks once, then again only after ten minutes', async () => {
    api.apiFetch.mockResolvedValue(feed({ home: card }));
    const t0 = Date.now();
    ensureSponsors(t0);
    ensureSponsors(t0 + 1);
    await settle();
    ensureSponsors(t0 + 9 * 60_000);
    expect(api.apiFetch).toHaveBeenCalledTimes(1);
    ensureSponsors(t0 + 10 * 60_000 + 1);
    await settle();
    expect(api.apiFetch).toHaveBeenCalledTimes(2);
  });
  it('asks again a minute after a failure', async () => {
    api.apiFetch.mockRejectedValueOnce(new Error('503')).mockResolvedValue(feed({ home: card }));
    const t0 = Date.now();
    ensureSponsors(t0);
    await settle();
    expect(getSponsors()).toBeNull();
    ensureSponsors(t0 + 59_000);
    await settle();
    expect(api.apiFetch).toHaveBeenCalledTimes(1);
    ensureSponsors(t0 + 60_000);
    await settle();
    expect(api.apiFetch).toHaveBeenCalledTimes(2);
    expect(getSponsors()?.home?.lineId).toBe('line-9');
    ensureSponsors(t0 + 5 * 60_000);
    await settle();
    expect(api.apiFetch).toHaveBeenCalledTimes(2);
  });
  it('reports nothing when the feed carries no token', async () => {
    api.apiFetch.mockResolvedValue({ ...feed({ result: card }), token: undefined });
    render(<SponsorCardSlot position="result" fallback={fallback} />);
    await settle();
    fireEvent.click(screen.getByRole('link', { name: 'Double data all winter' }));
    expect(drainSponsorEvents()).toEqual([]);
  });
});
