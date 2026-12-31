/**
 * The server's clock on this page. A snapshot says what time it was on the server when it was made; by the time it is
 * read here some of that is gone. On a slow connection that is a fifth of a second and more, by which every countdown
 * would run late and the last taps would be lost. So: the least delayed of the last snapshots counts, plus one way of
 * the measured round trip. Kept against the monotonic clock, so a device clock change moves nothing.
 */

/** Snapshots this old no longer say anything (the two clocks drift apart, a device sleeps). */
const KEEP_MS = 30_000;
/** Never corrected by more than this: a round trip measured on a stalled page is not the way back. */
export const MAX_ONE_WAY_MS = 400;
/** A snapshot this far ahead of what is known starts over: this page's clock stood still while the device slept. (One far
    behind was only read late, on a page that was busy: the better ones stand.) */
const START_OVER_MS = 1_500;

export interface ServerClock {
  /** A snapshot made at `serverMs` was read at `perfMs`; `roundTripMs`: the connection's, when known. */
  note: (serverMs: number, perfMs: number, roundTripMs: number | null) => void;
  /** The server's time at `perfMs`; null before the first snapshot. */
  at: (perfMs: number) => number | null;
}

export function createServerClock(): ServerClock {
  let samples: Array<{ aheadMs: number; perfMs: number }> = [];
  const best = () => Math.max(...samples.map((s) => s.aheadMs));
  return {
    note(serverMs, perfMs, roundTripMs) {
      const aheadMs = serverMs - perfMs + Math.min(MAX_ONE_WAY_MS, Math.max(0, (roundTripMs ?? 0) / 2));
      const kept = samples.filter((s) => perfMs - s.perfMs <= KEEP_MS);
      samples = kept.length > 0 && aheadMs - Math.max(...kept.map((s) => s.aheadMs)) > START_OVER_MS ? [] : kept;
      samples.push({ aheadMs, perfMs });
    },
    at: (perfMs) => (samples.length === 0 ? null : best() + perfMs),
  };
}
