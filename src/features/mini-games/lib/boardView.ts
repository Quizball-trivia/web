import { sampleTimeline, type TacticsGoalDef, type Timeline } from './tacticsEngine';

// Which part of the pitch a replay shows: all of the move and everybody in it, and no empty half beside them. Metres of the
// pitch as it lies on the screen: x towards the attacked goal, y across.

const L = 105;
const W = 68;
const PAD = 3;
export interface BoardView { x: number; y: number; w: number; h: number }
/** The whole pitch, with the goal at the attacked end. */
export const WHOLE: BoardView = { x: -PAD, y: -PAD, w: L + PAD * 2 + 2.6, h: W + PAD * 2 };
/** The frame on a phone, the same for every goal: nothing below it moves when one is loaded, or the next one comes. */
export const PHONE_ASPECT = 1.35;
/** Room round the men: they are drawn larger than life, and the one who strikes the ball larger still, with a leg stretched out. */
const ROOM = 5;
const STRIKER_ROOM = 9;
/** Somebody who sees less of the pitch than this no longer knows where on it he is. */
const LEAST_W = 56;
const SAMPLES = 60;

export function boardView(goal: TacticsGoalDef, timeline: Timeline): BoardView {
  // The attacked goal is always in it.
  let left = L - 16.5, top = W / 2 - 9, bottom = W / 2 + 9;
  const hold = (x: number, y: number, room: number) => { left = Math.min(left, x - room); top = Math.min(top, y - room); bottom = Math.max(bottom, y + room); };
  for (let i = 0; i <= SAMPLES; i += 1) {
    const { players, ball } = sampleTimeline(goal, timeline, (timeline.duration * i) / SAMPLES);
    for (const [y, x] of [...Object.values(players), ball]) hold(x, y, ROOM);
  }
  // Who turns back between two of these moments is in it too.
  for (const { from, to } of timeline.steps) for (const [y, x] of [from, to]) hold(x, y, ROOM);
  const shot = timeline.steps.findLast((step) => step.kind === 'shot');
  if (shot) hold(shot.from[1], shot.from[0], STRIKER_ROOM);
  const right = WHOLE.x + WHOLE.w;
  top = Math.max(WHOLE.y, top); bottom = Math.min(WHOLE.y + WHOLE.h, bottom);
  const w = Math.min(WHOLE.w, Math.max(LEAST_W, right - left, (bottom - top) * PHONE_ASPECT));
  const h = w / PHONE_ASPECT;
  // Higher than the pitch: as much grass above it as below.
  const y = h >= WHOLE.h ? WHOLE.y - (h - WHOLE.h) / 2 : Math.max(WHOLE.y, Math.min(WHOLE.y + WHOLE.h - h, (top + bottom) / 2 - h / 2));
  return { x: right - w, y, w, h };
}
export const aspectOf = ({ w, h }: BoardView): string => `${w.toFixed(2)} / ${h.toFixed(2)}`;
