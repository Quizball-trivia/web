/**
 * How a player stands while a question is open: working it out, running out of time, done and right (or not
 * known yet), or done and wrong. Only the arms, a hop and a sway: the legs keep the duel's own stance.
 */

import { ARMS_REST, mixArms, reachArm, type ArmPose } from './zoneMatch.fullBody';

export type PlayerMood = 'think' | 'sure' | 'nervous' | 'gutted';

/** A hand on his chin, the other arm under its elbow. */
const THINKING: ArmPose = { L: { upper: 16, fore: 84, hand: 88, shape: 'relaxed' }, R: { upper: 6, fore: 208, hand: 200, shape: 'curl' } };
/** Arms folded: he is done. */
const FOLDED: ArmPose = { L: { upper: -22, fore: 92, hand: 92, shape: 'flat' }, R: { upper: 22, fore: -86, hand: -86, shape: 'flat' } };
/** A fist up as his answer goes in. */
const PUMP: ArmPose = { L: { upper: -28, fore: 60, hand: 70, shape: 'fist' }, R: { upper: 78, fore: 176, hand: 178, shape: 'fist' } };
/** Both hands on his head: no time left, or it was wrong. */
const HEAD_IN_HANDS: ArmPose = { L: reachArm('L', 122, 150, 150, 'open'), R: reachArm('R', 374, 150, 210, 'open') };

const EASE_S = 0.28;
const PUMP_S = 0.75;

const smooth = (t: number) => {
  const u = Math.min(1, Math.max(0, t));
  return u * u * (3 - 2 * u);
};

export interface MoodState {
  mood: PlayerMood | null;
  since: number;
  /** The arms he had when it began. */
  from: ArmPose;
  /** The arms last shown. */
  arms: ArmPose;
}

export const calmMood = (): MoodState => ({ mood: null, since: -Infinity, from: ARMS_REST, arms: ARMS_REST });

export interface MoodPose {
  /** Null: the art's own arms. */
  arms: ArmPose | null;
  /** Off the grass (world units). */
  hop: number;
  /** A sway across the screen (radians). */
  sway: number;
}

const poseFor = (mood: PlayerMood | null, t: number): ArmPose => {
  if (mood === 'think') return THINKING;
  if (mood === 'nervous' || mood === 'gutted') return HEAD_IN_HANDS;
  if (mood === 'sure') return t < PUMP_S ? PUMP : mixArms(PUMP, FOLDED, smooth((t - PUMP_S) / EASE_S));
  return ARMS_REST;
};

/** Advances `state` to `mood` at `now` (seconds) and says how he stands. `calm` (reduced motion): no hopping about. */
export function moodPose(state: MoodState, mood: PlayerMood | null, now: number, calm = false): MoodPose {
  if (mood !== state.mood) {
    state.from = state.arms;
    state.mood = mood;
    state.since = now;
  }
  const t = now - state.since;
  const k = smooth(t / EASE_S);
  const target = poseFor(mood, t);
  // Once he is in it the same object every frame: nothing to redraw.
  state.arms = k >= 1 ? target : mixArms(state.from, target, k);
  if (mood === null && k >= 1) return { arms: null, hop: 0, sway: 0 };
  if (calm) return { arms: state.arms, hop: 0, sway: 0 };
  if (mood === 'sure') return { arms: state.arms, hop: t < 0.4 ? 0.42 * Math.sin((Math.PI * t) / 0.4) : 0, sway: 0 };
  if (mood === 'nervous') return { arms: state.arms, hop: 0.07 * Math.abs(Math.sin(now * 9)), sway: 0.05 * Math.sin(now * 9) };
  // Shaking his head over it, slower and slower.
  if (mood === 'gutted') return { arms: state.arms, hop: 0, sway: 0.06 * Math.sin(t * 7) * Math.max(0, 1 - t / 1.6) };
  if (mood === 'think') return { arms: state.arms, hop: 0, sway: 0.035 * Math.sin(now * 1.6) };
  return { arms: state.arms, hop: 0, sway: 0 };
}
