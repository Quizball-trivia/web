import { renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ locale: 'en', georgia: false, geoAsked: false }));

vi.mock('@/contexts/LocaleContext', () => ({ useLocale: () => ({ locale: mocks.locale }) }));
vi.mock('@/lib/geo/useGeoEligibility', () => ({
  useGeoEligibility: ({ enabled }: { enabled: boolean }) => {
    if (enabled) mocks.geoAsked = true;
    return { isGeorgia: enabled && mocks.georgia };
  },
}));

import { useShowsEventsTab } from '../useShowsEventsTab';

const shown = () => renderHook(() => useShowsEventsTab()).result.current;
// Monday (a show day) to Sunday, noon in Georgia.
const WEEK = [28, 29, 30, 31, 32, 33, 34].map((day) => new Date(Date.UTC(2026, 11, day, 8)));

describe('useShowsEventsTab', () => {
  beforeEach(() => { vi.useFakeTimers(); Object.assign(mocks, { locale: 'en', georgia: false, geoAsked: false }); });
  afterEach(() => { vi.useRealTimers(); });

  it.each(WEEK)('is on for a player in Georgia on %s', (day) => {
    vi.setSystemTime(day);
    mocks.georgia = true;
    expect(shown()).toBe(true);
  });

  it.each(WEEK)('is on for someone who reads Georgian, wherever they are, on %s', (day) => {
    vi.setSystemTime(day);
    mocks.locale = 'ka';
    expect(shown()).toBe(true);
    expect(mocks.geoAsked).toBe(false);
  });

  it.each(WEEK)('is off for everyone else on %s', (day) => {
    vi.setSystemTime(day);
    expect(shown()).toBe(false);
  });
});
