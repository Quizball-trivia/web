import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const load = async (entry: object | null) => {
  vi.resetModules();
  vi.spyOn(performance, 'getEntriesByType').mockReturnValue((entry ? [entry] : []) as never);
  return (await import('../pageReload')).takePageReload;
};

describe('takePageReload', () => {
  beforeEach(() => window.history.replaceState(null, '', '/auction?source=x'));
  afterEach(() => vi.restoreAllMocks());

  it('is true once, on the page that was reloaded', async () => {
    const take = await load({ type: 'reload', name: 'http://localhost:3000/auction' });
    expect([take(), take()]).toEqual([true, false]);
  });

  it.each([
    ['opened by a link', { type: 'navigate', name: 'http://localhost:3000/auction' }],
    ['reloaded elsewhere, then opened from there', { type: 'reload', name: 'http://localhost:3000/play' }],
    ['unknown to the browser', null],
  ])('is false on a page %s', async (_name, entry) => {
    expect((await load(entry))()).toBe(false);
  });

  it("is true on a page the browser's Back opened inside the app, once and only there", async () => {
    vi.useFakeTimers();
    const take = await load(null);
    const back = () => window.dispatchEvent(new PopStateEvent('popstate'));
    back();
    expect([take(), take()]).toEqual([true, false]);
    // Back to another page, then this one is opened from there.
    window.history.replaceState(null, '', '/play');
    back();
    window.history.replaceState(null, '', '/auction');
    expect(take()).toBe(false);
    // Back within this page long ago, then it is opened again.
    back();
    vi.advanceTimersByTime(60_000);
    expect(take()).toBe(false);
    vi.useRealTimers();
  });
});
