import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const api = vi.hoisted(() => ({ apiFetch: vi.fn() }));
vi.mock('@/lib/api/client', () => api);
vi.mock('@/contexts/LocaleContext', () => ({ useLocale: () => ({ locale: 'en' }) }));

import { SponsorCardSlot, SponsorQueueLine } from '../SponsorCards';
import { drainSponsorEvents, resetSponsorReporter } from '../reporter';
import { ensureSponsors, getSponsors, resetSponsorStore } from '../store';

const card = { lineId: 'line-9', campaignId: 'camp-9', brand: 'Telco', text: 'Telco', line: 'Switch before 15 January.', bg: '#101010', fg: '#ffee00', imageUrl: null, headline: 'Double data all winter', code: 'QUIZ2X', url: 'https://telco.example/offer' };
const feed = (extra: Record<string, unknown>) => ({ market: 'GE', loop: { slots: 8, seconds: 8 }, boards: Array(8).fill(null), queue: null, result: null, home: null, daily: null, ...extra });
const fallback = <div data-testid="adsense" />;
let seen: ((entries: Partial<IntersectionObserverEntry>[]) => void) | null;
const settle = () => act(async () => { await vi.advanceTimersByTimeAsync(10); });

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubEnv('NEXT_PUBLIC_ADS_ENABLED', '1');
  resetSponsorStore();
  resetSponsorReporter();
  api.apiFetch.mockReset();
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
    expect(link).toHaveAttribute('rel', 'sponsored noopener');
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
  it('stops waiting for a slow answer, and keeps the Google slot once shown', async () => {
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
    fireEvent.click(screen.getByRole('link', { name: 'Double data all winter' }));
    fireEvent.click(screen.getByRole('button', { name: 'Copy code: QUIZ2X' }));
    const [batch] = drainSponsorEvents();
    expect(batch!.game).toBe('full-time');
    expect(batch!.events).toEqual([{ lineId: 'line-9', type: 'impression' }, { lineId: 'line-9', type: 'click' }, { lineId: 'line-9', type: 'code' }]);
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
});
