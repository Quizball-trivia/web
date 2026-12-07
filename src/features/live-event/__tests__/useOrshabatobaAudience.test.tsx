import { renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ locale: 'en', geo: null as { isGeorgia: boolean } | null }));

vi.mock('next/navigation', () => ({ useSearchParams: () => new URLSearchParams() }));
vi.mock('@/contexts/LocaleContext', () => ({ useLocale: () => ({ locale: mocks.locale }) }));
vi.mock('@/lib/geo/geoEligibilityResolver', () => ({
  subscribeGeoEligibility: (_url: string, listener: (geo: { isGeorgia: boolean } | null) => void) => {
    queueMicrotask(() => listener(mocks.geo));
    return () => {};
  },
}));

import { useOrshabatobaAudience } from '../useOrshabatobaAudience';

describe('useOrshabatobaAudience', () => {
  beforeEach(() => { mocks.locale = 'en'; mocks.geo = null; });
  afterEach(() => { vi.clearAllMocks(); });

  it('shows the show in Georgia whatever the language', async () => {
    mocks.geo = { isGeorgia: true };
    const { result } = renderHook(() => useOrshabatobaAudience());
    expect(result.current).toBe('loading');
    await waitFor(() => expect(result.current).toBe(true));
  });

  it('hides it abroad in another language', async () => {
    mocks.geo = { isGeorgia: false };
    const { result } = renderHook(() => useOrshabatobaAudience());
    await waitFor(() => expect(result.current).toBe(false));
  });

  it('shows it abroad to a player using the app in Georgian, without waiting for the location', async () => {
    mocks.locale = 'ka';
    mocks.geo = { isGeorgia: false };
    const { result } = renderHook(() => useOrshabatobaAudience());
    expect(result.current).toBe(true);
    await waitFor(() => expect(result.current).toBe(true));
  });

  it('shows it to a Georgian-language player when the location check fails', async () => {
    mocks.locale = 'ka';
    const { result } = renderHook(() => useOrshabatobaAudience());
    await waitFor(() => expect(result.current).toBe(true));
  });

  it('follows a language switch to Georgian', async () => {
    mocks.geo = { isGeorgia: false };
    const { result, rerender } = renderHook(() => useOrshabatobaAudience());
    await waitFor(() => expect(result.current).toBe(false));
    mocks.locale = 'ka';
    rerender();
    expect(result.current).toBe(true);
  });
});
