import { sampleTimeline, type TacticsGoalDef, type Timeline } from './tacticsEngine';

// Which part of the pitch a replay shows: all of the move and everybody in it, and no empty half beside them. Metres of the
// pitch as it lies on the screen: x towards the attacked goal, y across.

const L = 105;
const W = 68;
const PAD = 3;
export interface BoardView { x: number; y: number; w: number; h: number }
/** The whole pitch, with the goal at the attacked end. */
export const WHOLE: BoardView = { x: -PAD, y: -PAD, w: L + PAD * 2 + 2.6, h: W + PAD * 2 };
/** Room round the men: they are drawn larger than life, and the one who strikes larger still. */
const ROOM = 5;
/** Never higher than this, or the answers below leave a phone's screen. */
const NARROWEST = 1.2;
const WIDEST = WHOLE.w / WHOLE.h;
/** Somebody who sees less of the pitch than this no longer knows where on it he is. */
const LEAST_W = 56;
const SAMPLES = 60;

export function boardView(goal: TacticsGoalDef, timeline: Timeline): BoardView {
  // The attacked goal is always in it.
  let left = L - 16.5, top = W / 2 - 9, bottom = W / 2 + 9;
  for (let i = 0; i <= SAMPLES; i += 1) {
    const { players, ball } = sampleTimeline(goal, timeline, (timeline.duration * i) / SAMPLES);
    for (const [y, x] of [...Object.values(players), ball]) { left = Math.min(left, x); top = Math.min(top, y); bottom = Math.max(bottom, y); }
  }
  const right = WHOLE.x + WHOLE.w;
  top = Math.max(WHOLE.y, top - ROOM); bottom = Math.min(WHOLE.y + WHOLE.h, bottom + ROOM);
  const w = Math.max(LEAST_W, right - (left - ROOM), (bottom - top) * NARROWEST);
  if (w >= WHOLE.w * 0.9) return WHOLE;
  const h = Math.min(WHOLE.h, Math.max(bottom - top, w / WIDEST));
  const y = Math.max(WHOLE.y, Math.min(WHOLE.y + WHOLE.h - h, (top + bottom) / 2 - h / 2));
  return { x: right - w, y, w, h };
}
export const aspectOf = ({ w, h }: BoardView): string => `${w.toFixed(2)} / ${h.toFixed(2)}`;
