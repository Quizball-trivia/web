const BACK_OPENS_WITHIN_MS = 10_000;

let reloadTaken = false;
let popped: { path: string; at: number } | null = null;
if (typeof window !== 'undefined') window.addEventListener('popstate', () => { popped = { path: window.location.pathname, at: Date.now() }; });

/**
 * True once, on a page that was reloaded or that the browser's Back (or Forward) opened: what it starts by itself is
 * the page going back to what it did, not the player asking for something new.
 */
export function takePageReload(): boolean {
  const path = window.location.pathname;
  const back = popped;
  popped = null;
  const first = !reloadTaken;
  reloadTaken = true;
  if (back?.path === path && Date.now() - back.at < BACK_OPENS_WITHIN_MS) return true;
  const load = first ? performance.getEntriesByType?.('navigation')?.[0] as PerformanceNavigationTiming | undefined : undefined;
  if (load?.type !== 'reload' && load?.type !== 'back_forward') return false;
  return new URL(load.name, window.location.href).pathname === path;
}
