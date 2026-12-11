/**
 * Street football claims (dev prototype, `?moves=street`): instead of a run-up and a match kick, the player does one of
 * the profile card's tricks on the spot (card-animations/moves, the same rig and ball plan) and the ball leaves for
 * the square at the trick's last touch. The body plays the trick up to that touch, follows through, then settles to
 * standing. The card's ball (art units) is mapped beside the figure in world units until the release. Pure.
 */

import { CUTOUT_H, type CutoutPose } from '@/features/zone-match/zoneMatch3d.director';
import { FULL_H, FULL_W, GROUND_Y, POSE_JOINTS, STAND, type ArmPose, type FullBodyPose } from '@/features/zone-match/zoneMatch.fullBody';
import { BALL_R, IDLE_ARMS, moveFor } from '@/features/card-animations/moves';
import type { CardAnimationId } from '@/features/card-animations/catalog';

export type StreetTrick = 'keepy' | 'rabona' | 'rainbow' | 'aroundWorld' | 'header' | 'scorpion';

export interface StreetDef {
  move: CardAnimationId;
  /** The touch that sends the ball to the square (s into the move). */
  release: number;
  flight: number;
  /** The flight's peak above the straight line (world units). */
  arc: number;
}

/**
 * Each trick ends on a touch that can carry on into the square: the third keepy-up, the rabona's flick, the rainbow
 * volleyed as it drops over the head, the last laces touch round the world, the header, the scorpion's heel.
 */
export const STREET: Record<StreetTrick, StreetDef> = {
  keepy: { move: 'keepy-ups', release: 1.58, flight: 0.6, arc: 1.3 },
  rabona: { move: 'rabona-lift', release: 1.38, flight: 0.7, arc: 1.6 },
  rainbow: { move: 'rainbow-flick', release: 2.22, flight: 0.55, arc: 0.9 },
  aroundWorld: { move: 'groove', release: 0, flight: 0.6, arc: 1.2 },
  header: { move: 'header-juggle', release: 0, flight: 0.7, arc: 1.1 },
  scorpion: { move: 'scorpion-kick', release: 1.92, flight: 0.75, arc: 1.8 },
};

/** Where a move's release falls when the table leaves it 0: its last touch before it ends that isn't the catch. */
function releaseOf(d: StreetDef): number {
  if (d.release > 0) return d.release;
  const m = moveFor(d.move);
  // The last contact in the first 70 % of the move (the rest is the catch and the settle).
  const early = m.contacts.filter((c) => c.t < m.duration * 0.7 && c.t > 0.5);
  return early.length ? early[early.length - 1].t : m.duration * 0.5;
}
const RELEASE = new Map<StreetTrick, number>();
export const streetRelease = (trick: StreetTrick) => {
  let r = RELEASE.get(trick);
  if (r === undefined) {
    r = releaseOf(STREET[trick]);
    RELEASE.set(trick, r);
  }
  return r;
};

/** Follow-through after the release, then the blend to standing. */
const FOLLOW_S = 0.28;
const SETTLE_S = 0.4;
export const streetLength = (trick: StreetTrick) => streetRelease(trick) + FOLLOW_S + SETTLE_S;

const ART = CUTOUT_H / FULL_H;
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const smooth = (t: number) => {
  const u = Math.min(1, Math.max(0, t));
  return u * u * (3 - 2 * u);
};
const mixArms = (a: ArmPose, b: ArmPose, k: number): ArmPose => ({
  L: { upper: lerp(a.L.upper, b.L.upper, k), fore: lerp(a.L.fore, b.L.fore, k), hand: lerp(a.L.hand, b.L.hand, k), shape: k < 0.5 ? a.L.shape : b.L.shape },
  R: { upper: lerp(a.R.upper, b.R.upper, k), fore: lerp(a.R.fore, b.R.fore, k), hand: lerp(a.R.hand, b.R.hand, k), shape: k < 0.5 ? a.R.shape : b.R.shape },
});

/** Pose a figure `t` s into a street trick. `face`: the way the figure looks on screen (+1 right). */
export function streetPose(out: CutoutPose, trick: StreetTrick, t: number, face: 1 | -1): CutoutPose {
  const d = STREET[trick];
  const m = moveFor(d.move);
  const release = streetRelease(trick);
  const time = Math.max(0, Math.min(t, release + FOLLOW_S));
  const f = m.body(time);
  const k = smooth((t - release - FOLLOW_S) / SETTLE_S);
  const body = out.body as FullBodyPose;
  for (const j of POSE_JOINTS) (body as unknown as Record<string, number>)[j] = lerp(f.body[j], STAND[j], k);
  body.arms = mixArms(f.body.arms ?? IDLE_ARMS, IDLE_ARMS, k);
  out.face = face;
  out.y = f.lift * (1 - k) * ART;
  const a = ((f.tilt * (1 - k) * Math.PI) / 180) * face;
  out.up.set(Math.sin(a), Math.cos(a), 0);
  out.sx = 1;
  out.sy = 1;
  out.spin = 0;
  out.blur = 0;
  out.party = 0;
  return out;
}

/** The figure's sideways shift during the trick (world units along its facing), added to its spot. */
export const streetShift = (trick: StreetTrick, t: number) => {
  const release = streetRelease(trick);
  const time = Math.max(0, Math.min(t, release + FOLLOW_S));
  const k = smooth((t - release - FOLLOW_S) / SETTLE_S);
  return moveFor(STREET[trick].move).body(time).shift * (1 - k) * ART;
};

/**
 * The ball before the release, beside a figure standing at `base` facing `face`: world x offset along the facing, its
 * height, and whether the near leg or the body covers it.
 */
export function streetBall(trick: StreetTrick, t: number, face: 1 | -1): { dx: number; y: number; behind: boolean } {
  const b = moveFor(STREET[trick].move).frame(Math.max(0, Math.min(t, streetRelease(trick)))).ball;
  return { dx: (b.x - FULL_W / 2) * ART * face, y: (GROUND_Y - b.y) * ART, behind: b.behind };
}

/** The card ball's radius in world units (the stage draws its ball at this size while it is at the feet). */
export const STREET_BALL_R = BALL_R * ART;

/**
 * Which trick: the line-winning square gets the scorpion; otherwise a different one from last time. The low tier keeps
 * to the two shortest.
 */
export const ALL_TRICKS: StreetTrick[] = ['keepy', 'rabona', 'rainbow', 'aroundWorld', 'header', 'scorpion'];

/**
 * Which trick, from `pool` (the seat's bought ones; every trick in the Street preview): the line-winning square gets the
 * scorpion when the pool has it; otherwise a different one from last time. The low tier keeps to the shortest ones.
 */
export function pickStreet(o: { finisher: boolean; last: StreetTrick | null; lite: boolean; rand: () => number; pool?: readonly StreetTrick[] }): StreetTrick {
  const all = o.pool?.length ? o.pool : ALL_TRICKS;
  if (o.finisher && !o.lite && all.includes('scorpion')) return 'scorpion';
  const everyday = all.length > 1 ? all.filter((k) => k !== 'scorpion' || o.finisher) : all;
  const light = everyday.filter((k) => k === 'keepy' || k === 'rabona');
  const pool = o.lite && light.length ? light : everyday.length ? everyday : all;
  const options = pool.length > 1 ? pool.filter((k) => k !== o.last) : pool;
  return options[Math.floor(o.rand() * options.length)] ?? pool[0];
}
