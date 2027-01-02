import { isClosedDay, releaseDay } from "./wordDaily.logic";

/** The query of a link to a day, and to whose day it is where countries have days of their own. */
export const dayLink = (day: string, country?: string | null): string => `dia=${encodeURIComponent(day)}${country ? `&c=${encodeURIComponent(country)}` : ""}`;

/**
 * Keeps an older day the player chose in the address, so a reload opens it again. The newest day is the plain address:
 * a page restored the next morning opens the new day, not yesterday's. Whose day a link named (?c=) goes with its day.
 * `unplayed`: whose day a link named, as long as nobody has begun it. Then the link stays, of the newest day too: a reload
 * would open the player's own day in its place.
 */
export function putDayInAddress(day: string, newest: boolean, unplayed?: string): void {
  const url = new URL(window.location.href);
  if (unplayed) {
    if (url.searchParams.get("dia") === day && url.searchParams.get("c") === unplayed) return;
    url.searchParams.set("dia", day);
    url.searchParams.set("c", unplayed);
    window.history.replaceState(window.history.state, "", url);
    return;
  }
  if (url.searchParams.get("dia") === (newest ? null : day)) return;
  url.searchParams.delete("c");
  if (newest) url.searchParams.delete("dia");
  else url.searchParams.set("dia", day);
  window.history.replaceState(window.history.state, "", url);
}

/** A game's own page, at the friend's day the address still names while that day is open: for a sign-in beside the game, not in it. */
export function routeAtLinkedDay(route: string): string {
  const link = new URLSearchParams(window.location.search);
  const [day, country] = [link.get("dia"), link.get("c")];
  return day && country && !isClosedDay(day, releaseDay()) ? `${route}?${dayLink(day, country)}` : route;
}
