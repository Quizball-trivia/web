/**
 * One requestAnimationFrame loop for every animated figure on the page (card animations, the podium): a dozen
 * figures cost one callback per frame, not a dozen.
 *
 * Adaptive frame rate: while frames come late (a weak phone, a busy page), the figures are posed every other frame
 * (~30 fps, steady) instead of at an uneven 40. Once dropped, it stays at 30 until the page has had no figure for a while.
 */

import { lowEndDevice } from "@/lib/lowEndDevice";

type Tick = (ms: number) => void;

const subscribers = new Set<Tick>();
let raf = 0;
let lastFrame = -1;
let lastRun = -1;
let avgDelta = 1000 / 60;
let slowMs = 0;
/** null: not decided since the page last had figures (the device hint decides at the start). */
let reduced: boolean | null = null;
/** When the last figure left (ms): a turn handing over within the same moment keeps what was measured. */
let emptySince = -1;

/** Frames this late, on average, for this long: the device can't keep 60 with the figures running. */
const SLOW_FRAME_MS = 21;
const SLOW_FOR_MS = 900;
/** In 30 fps mode a frame runs when at least this much has passed since the last (vsync jitter allowed). */
const REDUCED_INTERVAL_MS = 30;
/** No figure at all for this long: the page moved on, measure afresh. */
const FORGET_AFTER_MS = 2000;

const isReduced = () => (reduced ??= lowEndDevice());

function frame(ms: number) {
  raf = subscribers.size ? requestAnimationFrame(frame) : 0;
  if (lastFrame >= 0) {
    const delta = ms - lastFrame;
    // A long gap is a pause (hidden tab, a debugger), not a slow device.
    if (delta < 250) {
      avgDelta += (delta - avgDelta) * 0.1;
      slowMs = avgDelta > SLOW_FRAME_MS ? slowMs + delta : 0;
      if (slowMs > SLOW_FOR_MS) reduced = true;
    }
  }
  lastFrame = ms;
  if (isReduced() && lastRun >= 0 && ms - lastRun < REDUCED_INTERVAL_MS) return;
  lastRun = ms;
  for (const tick of subscribers) tick(ms);
}

/** Calls `tick` on the shared frame loop until the returned function is called. */
export function onFigureFrame(tick: Tick): () => void {
  subscribers.add(tick);
  if (!raf) {
    if (emptySince >= 0 && performance.now() - emptySince > FORGET_AFTER_MS) {
      reduced = null;
      avgDelta = 1000 / 60;
      slowMs = 0;
    }
    emptySince = -1;
    lastFrame = -1;
    raf = requestAnimationFrame(frame);
  }
  return () => {
    subscribers.delete(tick);
    if (subscribers.size === 0 && raf) {
      cancelAnimationFrame(raf);
      raf = 0;
      lastRun = -1;
      emptySince = performance.now();
    }
  };
}

/** Whether figures are posed at ~30 fps (a weak device, or one found slow on this page). */
export const figureFramesReduced = () => isReduced();
