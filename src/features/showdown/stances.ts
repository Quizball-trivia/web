/**
 * Showdown stances: one held full-body pose per player (the pose engine's legs and arms), settled into on entrance,
 * never looping. Names are ours, never a real player's. Every stance shares one lower body: the right sole resting on
 * top of the ball (knee bent), the left boot down; the arms carry the stance (The Landing keeps its wide base, the
 * ball under the forward foot). With a held trophy both hands grip it and the legs stay on the ball.
 * Art units: 496 × 840 (upper body 496 × 543), ground at 830.
 */

import { ARMS_REST, FOOT, STAND, footAt, mixArms, mixPose, reachArm, type ArmPose, type FullBodyPose } from '@/features/zone-match/zoneMatch.fullBody';

export type StanceId = 'thumbs' | 'crossed' | 'landing' | 'calm' | 'hush' | 'sky' | 'heart' | 'hips' | 'salute' | 'football';

export interface Stance {
  id: StanceId;
  name: string;
  /** Legs (the shared foot-on-ball base) and lean; no arms: the art's own raised thumbs-up arms. */
  body: FullBodyPose;
  arms?: ArmPose;
  /** The ball's centre (art units). */
  ball: { x: number; y: number };
  /** The pose is mostly in the hands: with a held trophy only the legs and lean remain. */
  armsOnly: boolean;
}

/** The ball's radius (art units): 1.4 × the first cut's 40. */
export const BALL_R = 56;
const GROUND = 830;
const ANKLE = 793;
const BX = FOOT.R + 52;
const BALL = { x: BX, y: GROUND - BALL_R };
const down = (spread = 12): ArmPose => ({
  L: { upper: -spread, fore: -spread * 0.6, hand: -spread * 0.4, shape: 'open' },
  R: { upper: spread, fore: spread * 0.6, hand: spread * 0.4, shape: 'open' },
});

/** The shared lower body: the right sole on top of the ball at `bx` (knee bent), the left boot down `spread` out. */
function onBall(bx: number, lean = 0, spread = 0): FullBodyPose {
  const base = { ...STAND, bodyY: STAND.bodyY + 8, lean };
  const r = footAt('R', bx - 24, GROUND - 2 * BALL_R - 32, base.bodyX, base.bodyY);
  const l = footAt('L', FOOT.L - spread, ANKLE, base.bodyX, base.bodyY);
  return { ...base, hipR: r.hip, kneeR: r.knee, ankleR: r.ankle - 8, hipL: l.hip, kneeL: l.knee, ankleL: l.ankle };
}

export const STANCES: Stance[] = [
  { id: 'thumbs', name: 'Thumbs Up', body: onBall(BX), ball: BALL, armsOnly: true },
  {
    id: 'crossed', name: 'Arms Crossed', body: onBall(BX, -5), ball: BALL, armsOnly: true,
    arms: { L: reachArm('L', 318, 392, 96, 'fist'), R: reachArm('R', 178, 382, -96, 'fist') },
  },
  {
    id: 'landing', name: 'The Landing', armsOnly: false, body: onBall(BX + 40, 0, 48),
    arms: { L: { upper: -36, fore: -32, hand: -26, shape: 'open' }, R: { upper: 36, fore: 32, hand: 26, shape: 'open' } },
    ball: { x: BX + 40, y: GROUND - BALL_R },
  },
  {
    id: 'calm', name: 'Calm Down', body: onBall(BX, 2), ball: BALL, armsOnly: true,
    arms: { L: reachArm('L', 112, 478, -95, 'flat'), R: reachArm('R', 384, 478, 95, 'flat') },
  },
  {
    id: 'hush', name: 'Hush', body: onBall(BX, 4), ball: BALL, armsOnly: true,
    arms: { L: reachArm('L', 172, 500, 150, 'fist', -1), R: reachArm('R', 282, 236, -176, 'point') },
  },
  {
    id: 'sky', name: 'Sky Point', body: onBall(BX, -9), ball: BALL, armsOnly: true,
    arms: { L: { upper: -165, fore: -172, hand: -179, shape: 'point' }, R: { upper: 165, fore: 172, hand: 179, shape: 'point' } },
  },
  {
    id: 'heart', name: 'Heart Hands', body: onBall(BX, -3), ball: BALL, armsOnly: true,
    arms: { L: reachArm('L', 200, 398, 180, 'heart'), R: reachArm('R', 296, 398, -180, 'heart') },
  },
  {
    id: 'hips', name: 'Hands on Hips', body: onBall(BX, -3), ball: BALL, armsOnly: true,
    arms: { L: reachArm('L', 166, 482, 60, 'fist'), R: reachArm('R', 330, 482, -60, 'fist') },
  },
  {
    id: 'salute', name: 'Salute', body: onBall(BX, -2), ball: BALL, armsOnly: true,
    arms: { L: down(10).L, R: reachArm('R', 352, 150, -128, 'flat') },
  },
  { id: 'football', name: 'Foot on Ball', body: onBall(BX, -2), arms: down(14), ball: BALL, armsOnly: false },
];
export const STANCE_BY_ID = Object.fromEntries(STANCES.map((s) => [s.id, s])) as Record<StanceId, Stance>;

/** The stance at settle progress `k` (0: standing, 1: in the stance); `grip`: a held trophy's arms win. */
export function stancePose(s: Stance, k: number, grip?: ArmPose): FullBodyPose {
  const body = mixPose(STAND, s.body, k);
  if (grip) return { ...body, arms: grip };
  if (!s.arms) return body;
  return { ...body, arms: mixArms(ARMS_REST, s.arms, k) };
}
