let taken = false;

/**
 * True once, on a page that was reloaded (or reopened by the browser's Back): what it starts by itself is the page
 * going back to what it did, not the player asking for something new.
 */
export function takePageReload(): boolean {
  if (taken) return false;
  taken = true;
  const load = performance.getEntriesByType?.('navigation')?.[0] as PerformanceNavigationTiming | undefined;
  if (load?.type !== 'reload' && load?.type !== 'back_forward') return false;
  return new URL(load.name, window.location.href).pathname === window.location.pathname;
}
