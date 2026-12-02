/**
 * The stage's kicks into a ground board: keyframed moves on the same full-body rig and key system as the card
 * animations (card-animations/moves: keys → sampler → bodyOf), so a kick reads like the profile card's tricks. Each
 * has its contact time, where the ball is struck from, and how the ball flies (flat pass, driven, lobbed…). Pure.
 */

import { CUTOUT_H, type CutoutPose } from '@/features/zone-match/zoneMatch3d.director';
import { FULL_H } from '@/features/zone-match/zoneMatch.fullBody';
import { LOW, PLANT_L, PLANT_R, REST_KEY, SPRING, WINGS, arms, bodyOf, keys, lacesR, sampler, scoopKeys, seg, type Sampler } from '@/features/card-animations/moves';

export type KickKind = 'pass' | 'drive' | 'chip' | 'volley' | 'header' | 'bicycle' | 'backheel';

export interface KickDef {
  /** Seconds from the start of the move. */
  length: number;
  contact: number;
  flight: number;
  /** The flight's peak above the straight line (world units). */
  arc: number;
  /** Where the ball is before contact: at the feet, tossed from the hands, or flicked up from the foot. */
  before: 'feet' | 'toss' | 'flick';
  /** Height it is struck at (world units). */
  strikeY: number;
  /** Struck facing away from the target (a backheel). */
  away?: boolean;
  sampler: Sampler;
}

const def = (d: Omit<KickDef, 'sampler'>, list: Parameters<typeof keys>[0]): KickDef => ({ ...d, sampler: sampler(keys(list)) });

export const KICKS: Record<KickKind, KickDef> = {
  // Side-foot: a short swing, the ball rolled low and flat.
  pass: def({ length: 0.95, contact: 0.42, flight: 0.8, arc: 0.45, before: 'feet', strikeY: 0.34 }, [
    [0, {}],
    [0.2, { R: [232, 762, -10], bx: -6, lean: -4, arms: LOW }],
    [0.42, { R: [420, 772, 0], bx: 10, by: 10, arms: WINGS }],
    [0.6, { R: [462, 760, 6] }],
    [0.95, { ...REST_KEY }],
  ]),
  // Laces: a big wind-up and a high follow-through, the ball driven fast.
  drive: def({ length: 1.3, contact: 0.5, flight: 0.55, arc: 0.9, before: 'feet', strikeY: 0.34 }, [
    [0, {}],
    [0.25, { R: [172, 690, -45], bx: -14, lean: -10, by: 18, arms: WINGS }],
    [0.5, { ...lacesR(), lean: 6 }],
    [0.68, { R: [480, 622, 35], bx: 18, lean: 10, lift: 6 }],
    [1.0, { R: PLANT_R, bx: 4, by: 10, lift: 0, arms: LOW }],
    [1.3, { ...REST_KEY }],
  ]),
  // Chip: the foot stabbed under the ball, leaning back; it loops high and drops in.
  chip: def({ length: 1.0, contact: 0.45, flight: 1.0, arc: 4, before: 'feet', strikeY: 0.34 }, [
    [0, {}],
    [0.22, { R: [240, 742, -20], bx: -8, lean: -8 }],
    [0.45, { R: [432, 786, 30], bx: 8, by: 16, lean: -12, arms: WINGS }],
    [0.62, { R: [442, 700, 30], lean: -10 }],
    [1.0, { ...REST_KEY }],
  ]),
  // Volley: tossed up from the hand, the knee cocked, struck in the air at hip height.
  volley: def({ length: 1.3, contact: 0.8, flight: 0.6, arc: 1.2, before: 'toss', strikeY: 1.3 }, [
    [0, {}],
    [0.18, { arms: arms(seg(-20, -10, -6, 'open'), seg(60, 110, 120, 'open')) }],
    [0.32, { arms: arms(seg(-30, -20, -16, 'open'), seg(150, 165, 168, 'open')) }],
    [0.58, { R: [262, 642, -10], bx: -8, lean: -14, by: 10, arms: WINGS }],
    [0.8, { R: [472, 600, 10], bx: 6, lean: -20 }],
    [1.0, { R: [430, 702, 0], lean: -6 }],
    [1.3, { ...REST_KEY }],
  ]),
  // Header: flicked up off the toe, a crouch, a jump and a nod into the square.
  header: def({ length: 1.4, contact: 0.85, flight: 0.8, arc: 1.6, before: 'flick', strikeY: 3.2 }, [
    ...scoopKeys(),
    [0.6, { R: PLANT_R, by: 30, lean: -8, arms: WINGS }],
    [0.85, { by: 4, lean: 20, lift: 36, arms: SPRING }],
    [1.05, { lift: 0, by: 14, lean: 4, arms: LOW }],
    [1.4, { ...REST_KEY }],
  ]),
  // Overhead (the line-winning square): up, back, legs scissoring over the head, and down.
  bicycle: def({ length: 1.55, contact: 0.72, flight: 0.7, arc: 1, before: 'toss', strikeY: 2.4 }, [
    [0, {}],
    [0.25, { by: 30, lean: -10, arms: WINGS }],
    [0.5, { lift: 120, tilt: -70, L: [262, 622, 0], R: [300, 702, 0], arms: SPRING }],
    [0.72, { lift: 190, tilt: -140, L: [232, 562, 10], R: [420, 520, 20] }],
    [1.0, { lift: 70, tilt: -60, L: PLANT_L, R: [380, 700, 10] }],
    [1.25, { lift: 0, tilt: 0, by: 30, R: PLANT_R, arms: LOW }],
    [1.55, { ...REST_KEY }],
  ]),
  // Backheel: back to the target, the heel flicks it behind.
  backheel: def({ length: 1.0, contact: 0.4, flight: 0.75, arc: 0.9, before: 'feet', strikeY: 0.34, away: true }, [
    [0, {}],
    [0.2, { R: [362, 722, 10], bx: 4, lean: 4 }],
    [0.4, { R: [152, 702, -30], bx: -4, lean: 10, arms: LOW }],
    [0.65, { R: [232, 772, -5] }],
    [1.0, { ...REST_KEY }],
  ]),
};

const ART_TO_WORLD = CUTOUT_H / FULL_H;

/** Pose a figure `t` s into a kick. `face`: the way the figure looks on screen (+1 right). */
export function kickPose(out: CutoutPose, kind: KickKind, t: number, face: 1 | -1): CutoutPose {
  const k = KICKS[kind];
  const time = Math.min(Math.max(0, t), k.length);
  const f = bodyOf(k.sampler.values(time), k.sampler.shapes(time));
  Object.assign(out.body, f.body);
  out.body.arms = f.body.arms;
  out.face = face;
  out.y = f.lift * ART_TO_WORLD;
  const a = ((f.tilt * Math.PI) / 180) * face;
  out.up.set(Math.sin(a), Math.cos(a), 0);
  out.sx = 1;
  out.sy = 1;
  out.spin = 0;
  out.blur = 0;
  out.party = 0;
  return out;
}

/**
 * Which kick: the line-winning square gets the overhead; otherwise a different one from last time, now and then a
 * backheel. The low tier keeps to the two simplest (fewer poses to step through).
 */
export function pickKick(o: { finisher: boolean; last: KickKind | null; lite: boolean; rand: () => number }): KickKind {
  if (o.finisher && !o.lite) return 'bicycle';
  const pool: KickKind[] = o.lite ? ['pass', 'drive'] : ['pass', 'drive', 'chip', 'volley', 'header'];
  if (!o.lite && o.rand() < 0.08 && o.last !== 'backheel') return 'backheel';
  const options = pool.filter((k) => k !== o.last);
  return options[Math.floor(o.rand() * options.length)] ?? 'pass';
}
