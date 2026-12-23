const here = () => window.location.pathname;

let reloadOver = false;
let popped: string | null = null;
if (typeof window !== 'undefined') window.addEventListener('popstate', () => { popped = here(); });

function loadedAgain(): string | null {
  const load = performance.getEntriesByType?.('navigation')?.[0] as PerformanceNavigationTiming | undefined;
  return load?.type === 'reload' || load?.type === 'back_forward' ? new URL(load.name, window.location.href).pathname : null;
}

/** Every page the app shows, by its path: a reload or a Back is about the page it opened only, not the ones after it. */
export function openedPage(path: string): void {
  if (popped !== path) popped = null;
  if (loadedAgain() !== path) reloadOver = true;
}

/** Whether this page was reloaded or opened by the browser's Back, without using that up: nothing pressed since. */
export function pageReloaded(): boolean {
  return popped === here() || (!reloadOver && loadedAgain() === here());
}

/**
 * True once, on a page that was reloaded or that the browser's Back (or Forward) opened: what it starts by itself is
 * the page going back to what it did, not the player asking for something new.
 */
export function takePageReload(): boolean {
  const reloaded = pageReloaded();
  popped = null;
  reloadOver = true;
  return reloaded;
}
