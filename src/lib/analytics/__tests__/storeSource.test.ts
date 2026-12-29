import { afterEach, describe, expect, it, vi } from 'vitest';
import { firstReturn, markStoreSource, takeStoreSource } from '../storeSource';

afterEach(() => vi.useRealTimers());

describe('store source', () => {
  it('labels the next view once', () => {
    markStoreSource('coin_pill');
    expect(takeStoreSource()).toBe('coin_pill');
    expect(takeStoreSource()).toBe('other');
  });
  it('forgets a tap that led nowhere', () => {
    vi.useFakeTimers();
    markStoreSource('menu');
    vi.advanceTimersByTime(31_000);
    expect(takeStoreSource()).toBe('other');
  });
});

describe('a payment coming back', () => {
  it('counts each outcome of a checkout once, also after a reload', async () => {
    expect(firstReturn('cs_1', 'slow')).toBe(true);
    expect(firstReturn('cs_1', 'paid')).toBe(true);
    vi.resetModules();
    const reloaded = await import('../storeSource');
    expect(reloaded.firstReturn('cs_1', 'paid')).toBe(false);
    expect(reloaded.firstReturn('cs_2', 'paid')).toBe(true);
    expect(reloaded.firstReturn('cs_1', 'paid')).toBe(false);
  });
});
