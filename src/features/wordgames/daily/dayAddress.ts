/** The query of a link to a day, and to whose day it is where countries have days of their own. */
export const dayLink = (day: string, country?: string | null): string => `dia=${encodeURIComponent(day)}${country ? `&c=${encodeURIComponent(country)}` : ""}`;

/**
 * Keeps an older day the player chose in the address, so a reload opens it again. The newest day is the plain address:
 * a page restored the next morning opens the new day, not yesterday's. Whose day a link named (?c=) goes with its day.
 */
export function putDayInAddress(day: string, newest: boolean): void {
  const url = new URL(window.location.href);
  if (url.searchParams.get("dia") === (newest ? null : day)) return;
  url.searchParams.delete("c");
  if (newest) url.searchParams.delete("dia");
  else url.searchParams.set("dia", day);
  window.history.replaceState(window.history.state, "", url);
}
