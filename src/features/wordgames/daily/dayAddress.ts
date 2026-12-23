/**
 * Keeps an older day the player chose in the address, so a reload opens it again. The newest day is the plain address:
 * a page restored the next morning opens the new day, not yesterday's.
 */
export function putDayInAddress(day: string, newest: boolean): void {
  const url = new URL(window.location.href);
  if (url.searchParams.get("dia") === (newest ? null : day)) return;
  if (newest) url.searchParams.delete("dia");
  else url.searchParams.set("dia", day);
  window.history.replaceState(window.history.state, "", url);
}
