import { useEffect, useRef, useState } from "react";
import { releaseDay } from "./wordDaily.logic";

const ARRIVAL = "arrival";

/**
 * Opening a game is asking to play it: the board starts by itself, with no start screen in between. Armed once on
 * arrival and once for every day the player picks; anything else that lands on the first screen (a refused start,
 * leaving the board, a new day opening under an old result) waits for a tap, so no clock starts unasked.
 */
export function useAutoStart(day: string | null, { linkedDay, onFirstScreen }: {
  /** The day the address asked for. */
  linkedDay?: string | null;
  /** No other screen is up. Seeing one (a finished day's result, the calendar) is what the visit was for: it spends the start. */
  onFirstScreen: boolean;
}) {
  const [armed, setArmed] = useState<string | null>(onFirstScreen ? ARRIVAL : null);
  const [wasFirst, setWasFirst] = useState(onFirstScreen);
  if (wasFirst !== onFirstScreen) {
    setWasFirst(onFirstScreen);
    if (!onFirstScreen) setArmed(null);
  }
  return {
    /** The board on screen is due to start by itself. */
    due: day !== null && (armed === ARRIVAL || armed === day),
    /** The player chose this day, here or by a link (a chosen day that turns out not to open is never swapped for another). */
    chosen: armed === ARRIVAL ? Boolean(linkedDay) && day === linkedDay : armed !== null,
    arm: (target: string) => setArmed(target),
    spend: () => setArmed(null),
  };
}

/**
 * Runs `start` as soon as `go` holds and the tab is in view: a game opened in a background tab waits for the player.
 * `listDay`: the release day the list of boards was read on. A tab first looked at after midnight still holds
 * yesterday's list, so it waits for the new one; null for a day the player chose, which stays that day.
 */
export function useStartWhenSeen(go: boolean, listDay: string | null, start: () => void) {
  const latest = useRef(start);
  useEffect(() => { latest.current = start; });
  useEffect(() => {
    if (!go) return;
    let fired = false;
    const fire = () => {
      if (fired || document.visibilityState !== "visible" || (listDay !== null && listDay !== releaseDay())) return;
      fired = true;
      latest.current();
    };
    // After the effects of this commit: a mount that is thrown away at once (Strict Mode) never starts anything.
    const timer = window.setTimeout(fire, 0);
    document.addEventListener("visibilitychange", fire);
    return () => { window.clearTimeout(timer); document.removeEventListener("visibilitychange", fire); };
  }, [go, listDay]);
}
