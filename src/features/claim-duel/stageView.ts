import type { RefObject } from "react";
import type { ShowState } from "@/features/stage/set/show";

/**
 * The show set's state seen as another game's: the daily's set draws a duel through it. Read every frame, so the
 * converted view is kept until the server's view or the second on the clock changes.
 */
export function stateAs<A, B extends object>(state: RefObject<ShowState<A>>, convert: (view: A, seconds: number, order: readonly number[]) => B): RefObject<ShowState<B>> {
  let from: A | null = null;
  let at = -1;
  let view: B | null = null;
  return {
    get current() {
      const s = state.current;
      const seconds = secondsOn(s.clock);
      if (view === null || from !== s.view || at !== seconds) { from = s.view; at = seconds; view = convert(s.view, seconds, s.order); }
      return { ...s, view };
    },
    set current(_) { /* The set only reads it. */ },
  };
}

/** Whole seconds left on the set's clock; 0 without one. */
export const secondsOn = (clock: ShowState<unknown>["clock"]): number => (clock ? Math.max(0, Math.ceil((clock.ends - performance.now()) / 1000)) : 0);
