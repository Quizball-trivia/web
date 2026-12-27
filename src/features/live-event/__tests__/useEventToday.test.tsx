import type { ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ locale: 'en', georgia: true, geoAsked: false, history: vi.fn() }));

vi.mock('@/contexts/LocaleContext', () => ({ useLocale: () => ({ locale: mocks.locale }) }));
vi.mock('@/lib/geo/useGeoEligibility', () => ({
  useGeoEligibility: ({ enabled }: { enabled: boolean }) => {
    if (enabled) mocks.geoAsked = true;
    return { isGeorgia: enabled && mocks.georgia };
  },
}));
vi.mock('@/lib/api/endpoints', () => ({ getOrshabatobaHistory: mocks.history }));

import { useEventToday } from '../useEventToday';

const night = (event_date: string) => ({ episode: 1, event_date, players: 2, podium: [] });
/** `at` is Georgian time. */
async function eventAt(at: string, next: string, editions: string[] = []) {
  vi.setSystemTime(new Date(`${at}+04:00`));
  mocks.history.mockResolvedValue({ next: { episode: 2, event_date: next }, editions: editions.map(night) });
  const client = new QueryClient();
  const { result, unmount } = renderHook(() => useEventToday(), { wrapper: ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider> });
  expect(result.current).toBe(false);
  await act(async () => { await vi.advanceTimersByTimeAsync(50); });
  const seen = result.current;
  unmount();
  return seen;
}

describe('useEventToday', () => {
  beforeEach(() => { vi.useFakeTimers(); Object.assign(mocks, { locale: 'en', georgia: true, geoAsked: false }); mocks.history.mockReset(); });
  afterEach(() => { vi.useRealTimers(); });

  it('is on from the morning of the show until six the next morning, also once the show has ended', async () => {
    expect(await eventAt('2026-12-28T06:00:00', '2026-12-28')).toBe(true);
    expect(await eventAt('2026-12-29T01:00:00', '2026-12-28')).toBe(true);
    expect(await eventAt('2026-12-29T05:59:00', '2027-01-04', ['2026-12-28'])).toBe(true);
    expect(await eventAt('2026-12-29T06:00:00', '2027-01-04', ['2026-12-28'])).toBe(false);
  });

  it('comes and goes on a page that is left open', async () => {
    mocks.locale = 'ka';
    vi.setSystemTime(new Date('2026-12-28T05:58:00+04:00'));
    mocks.history.mockResolvedValue({ next: { episode: 2, event_date: '2026-12-28' }, editions: [] });
    const { result } = renderHook(() => useEventToday(), { wrapper: ({ children }: { children: ReactNode }) => <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider> });
    await act(async () => { await vi.advanceTimersByTimeAsync(60_000); });
    expect(result.current).toBe(false);
    await act(async () => { await vi.advanceTimersByTimeAsync(3 * 60_000); });
    await act(async () => { await vi.advanceTimersByTimeAsync(50); });
    expect(result.current).toBe(true);
    await act(async () => { vi.setSystemTime(new Date('2026-12-29T05:59:30+04:00')); await vi.advanceTimersByTimeAsync(2 * 60_000); });
    expect(result.current).toBe(false);
  });

  it('is off on a Monday whose show was called off', async () => {
    expect(await eventAt('2026-12-28T12:00:00', '2027-01-04', ['2026-12-21'])).toBe(false);
  });

  it('is off on the other days, without asking anything', async () => {
    expect(await eventAt('2026-12-27T12:00:00', '2026-12-28')).toBe(false);
    expect(mocks.geoAsked).toBe(false);
    expect(mocks.history).not.toHaveBeenCalled();
  });

  it('is off outside Georgia, and on there for someone who reads Georgian', async () => {
    mocks.georgia = false;
    expect(await eventAt('2026-12-28T12:00:00', '2026-12-28')).toBe(false);
    expect(mocks.history).not.toHaveBeenCalled();
    mocks.locale = 'ka';
    expect(await eventAt('2026-12-28T12:00:00', '2026-12-28')).toBe(true);
  });

  it('stays off when the server does not answer', async () => {
    mocks.locale = 'ka';
    vi.setSystemTime(new Date('2026-12-28T12:00:00+04:00'));
    mocks.history.mockRejectedValue(new Error('down'));
    const { result } = renderHook(() => useEventToday(), { wrapper: ({ children }: { children: ReactNode }) => <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{children}</QueryClientProvider> });
    await act(async () => { await vi.advanceTimersByTimeAsync(50); });
    expect(result.current).toBe(false);
  });
});
