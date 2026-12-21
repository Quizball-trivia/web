/**
 * The stage's kicks into a ground board: keyframed moves on the same full-body rig and key system as the card
 * animations (card-animations/moves: keys → sampler → bodyOf), so a kick reads like the profile card's tricks. Each
 * has its contact time, where the ball is struck from, and how the ball flies (flat pass, driven, lobbed…). Pure.
 */

import { CUTOUT_H, type CutoutPose } from '@/features/zone-match/zoneMatch3d.director';
import { FULL_H } from '@/features/zone-match/zoneMatch.fullBody';
import { LOW, PLANT_L, PLANT_R, REST_KEY, SPRING, WINGS, arms, bodyOf, keys, lacesR, sampler, scoopKeys, seg, type Sampler } from '@/features/card-animations/moves';

export type KickKind = 'pass' | 'drive' | 'chip' | 'volley' | 'header' | 'bicycle' | 'backheel' | 'scissor' | 'diving' | 'knuckle' | 'rabona';

/** Every kick, for pickers (the lab). */
export const KICK_KINDS: readonly KickKind[] = ['pass', 'drive', 'chip', 'volley', 'header', 'bicycle', 'backheel', 'scissor', 'diving', 'knuckle', 'rabona'];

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
  /** Where the touch is, ahead of the kicker's spot the way they face (world units); unset: at the kicking foot beside them. */
  reach?: number;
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
  // Overhead (the line-winning square): up, back past flat, legs scissoring over the head, and down. The figure turns
  // about its soles, so it is lifted high enough at the top that the head stays clear of the grass (cos 120° × 3.35
  // = −1.68 under the soles), and the ball meets the boots up at the top of the jump (checked on screen at contact).
  bicycle: def({ length: 1.55, contact: 0.72, flight: 0.7, arc: 1, before: 'toss', strikeY: 1.85, reach: 0.2 }, [
    [0, {}],
    [0.25, { by: 30, lean: -10, arms: WINGS }],
    [0.5, { lift: 260, tilt: -70, by: 0, lean: 0, L: [262, 622, 0], R: [300, 702, 0], arms: SPRING }],
    [0.72, { lift: 475, tilt: -120, L: [232, 562, 10], R: [420, 520, 20] }],
    [1.0, { lift: 150, tilt: -55, L: PLANT_L, R: [380, 700, 10] }],
    [1.25, { lift: 0, tilt: 0, by: 30, R: PLANT_R, arms: LOW }],
    [1.55, { ...REST_KEY }],
  ]),
  // Scissor volley: tossed up, the body thrown sideways in the air and the far leg slashing across it.
  // Tilted back near flat, the kicking foot meets the ball just above the spot (worked out from the rig: soles pivot).
  scissor: def({ length: 1.55, contact: 0.78, flight: 0.6, arc: 0.8, before: 'toss', strikeY: 1.2, reach: 0 }, [
    [0, {}],
    [0.22, { by: 34, lean: -6, arms: WINGS }],
    [0.52, { lift: 70, tilt: -45, L: [300, 620, 0], R: [250, 730, 0], arms: SPRING }],
    [0.78, { lift: 100, tilt: -72, L: [220, 640, 0], R: [440, 760, 30], arms: WINGS }],
    [1.05, { lift: 36, tilt: -40, R: [400, 700, 10], L: PLANT_L }],
    [1.3, { lift: 0, tilt: 0, by: 30, R: PLANT_R, arms: LOW }],
    [1.55, { ...REST_KEY }],
  ]),
  // Diving header: a crouch, a full-length dive at the tossed ball, a slide on the chest and back up.
  // Head ~2.8 ahead of the soles and ~0.6 up at 82° (the figure is 3.35 tall, pivoting on its soles).
  diving: def({ length: 1.75, contact: 0.7, flight: 0.75, arc: 0.6, before: 'toss', strikeY: 0.62, reach: 2.8 }, [
    [0, {}],
    [0.28, { by: 44, lean: 24, arms: LOW }],
    [0.5, { lift: 50, tilt: 50, by: 0, lean: 0, L: [150, 720, -10], R: [170, 700, -10], arms: SPRING }],
    [0.7, { lift: 60, tilt: 82, L: [110, 680, -20], R: [130, 660, -20], arms: SPRING }],
    [1.0, { lift: 8, tilt: 88, arms: WINGS }],
    [1.35, { lift: 0, tilt: 30, by: 40, L: PLANT_L, R: PLANT_R, arms: LOW }],
    [1.75, { ...REST_KEY }],
  ]),
  // Knuckleball: a long stutter run, a huge wind-up and a stab through the middle; the ball flies fast and flat.
  knuckle: def({ length: 1.45, contact: 0.62, flight: 0.42, arc: 0.25, before: 'feet', strikeY: 0.34 }, [
    [0, {}],
    [0.18, { by: 22, lean: -6 }],
    [0.38, { R: [110, 640, -70], bx: -22, lean: -18, by: 26, arms: WINGS }],
    [0.62, { R: [452, 752, 4], bx: 18, by: 14, lean: 10 }],
    [0.78, { R: [520, 640, 30], lift: 14, tilt: 8, lean: 14 }],
    [1.1, { R: PLANT_R, lift: 0, tilt: 0, by: 12, arms: LOW }],
    [1.45, { ...REST_KEY }],
  ]),
  // Rabona: the kicking leg wrapped behind the standing one, a curling lob.
  rabona: def({ length: 1.15, contact: 0.5, flight: 0.9, arc: 2.4, before: 'feet', strikeY: 0.34 }, [
    [0, {}],
    [0.24, { R: [160, 700, -25], L: [330, 793, 0], bx: 6, lean: -8, arms: WINGS }],
    [0.5, { R: [372, 776, 15], bx: 12, by: 14, lean: 10, arms: arms(seg(-110, -120, -125, 'open'), seg(60, 70, 72, 'open')) }],
    [0.72, { R: [440, 700, 25], lean: 4 }],
    [1.15, { ...REST_KEY }],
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

const reaches = new Map<string, number>();

/**
 * How far a kick throws the figure past its soles towards `dir` (world units, −1 left): the whole figure tilts about
 * its soles, so a scissor or an overhead puts the head well outside where it stands.
 */
export function kickReach(kind: KickKind, face: 1 | -1, dir: 1 | -1): number {
  const key = `${kind}:${face}:${dir}`;
  let most = reaches.get(key);
  if (most === undefined) {
    const k = KICKS[kind];
    most = 0;
    for (let i = 0; i <= 32; i += 1) {
      const t = (k.length * i) / 32;
      const f = bodyOf(k.sampler.values(t), k.sampler.shapes(t));
      most = Math.max(most, Math.sin(((f.tilt * Math.PI) / 180) * face) * dir * CUTOUT_H);
    }
    reaches.set(key, most);
  }
  return most;
}

/**
 * Which kick: the line-winning square gets the overhead; otherwise a different one from last time, now and then a
 * backheel. The low tier keeps to the two simplest (fewer poses to step through).
 */
export function pickKick(o: { finisher: boolean; last: KickKind | null; lite: boolean; rand: () => number }): KickKind {
  if (o.finisher && !o.lite) return 'bicycle';
  const pool: KickKind[] = o.lite ? ['pass', 'drive'] : ['pass', 'drive', 'chip', 'volley', 'header', 'scissor', 'diving', 'knuckle', 'rabona'];
  if (!o.lite && o.rand() < 0.08 && o.last !== 'backheel') return 'backheel';
  const options = pool.filter((k) => k !== o.last);
  return options[Math.floor(o.rand() * options.length)] ?? 'pass';
}
