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
});
