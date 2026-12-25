/**
 * The five moves, each a pure function of the seconds since it began, in the avatar's own art units (496 × 840): how he
 * holds his arms and body, what his face does, and where the things he uses are. AvatarEmote draws it.
 */

import { STAND, armJoints, mixArms, reachArm, type ArmPose, type ArmSegments, type FullBodyPose, type HandShape } from '@/features/zone-match/zoneMatch.fullBody';
import type { EmoteMove } from './emotes';

export const MOVE_S = 2.8;

/** A drawn thing: its middle, its turn in degrees, its size (1 as drawn) and how visible it is. */
export interface Thing { x: number; y: number; rot?: number; s?: number; o?: number }
export interface MoveFrame {
  body: FullBodyPose;
  arms: ArmPose;
  /** Eyelids, 0 open to 1 shut, for the eye on the viewer's left and right. */
  lids: [number, number];
  /** An open mouth over his smile: 0 none to 1 as wide as it goes. */
  yawn: number;
  /** Bawling. */
  wail: number;
  tears: number;
  things: Partial<Record<ThingKey, Thing>>;
}
export const THINGS = ['bucket', 'kernel', 'crumb1', 'crumb2', 'violin', 'bow', 'note1', 'note2', 'note3', 'clap', 'zed1', 'zed2'] as const;
export type ThingKey = (typeof THINGS)[number];

const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const smooth = (t: number) => { const u = clamp01(t); return u * u * (3 - 2 * u); };
const over = (t: number, a: number, b: number) => smooth((t - a) / (b - a));
/** Up between a and b, and down again between c and d. */
const during = (t: number, a: number, b: number, c: number, d: number) => over(t, a, b) * (1 - over(t, c, d));
const mix = (a: ArmSegments, b: ArmSegments, k: number) => mixArms({ L: a, R: a }, { L: b, R: b }, k).R;
const arm = (upper: number, fore: number, hand: number, shape: HandShape): ArmSegments => ({ upper, fore, hand, shape });

const SIDE_L = arm(-14, -8, -4, 'relaxed');
const SIDE_R = arm(14, 8, 4, 'relaxed');
const HIP_L = reachArm('L', 138, 470, 110, 'fist');
const CALM = { lids: [0, 0] as [number, number], yawn: 0, wail: 0, tears: 0, things: {} };
const lean = (deg: number): FullBodyPose => ({ ...STAND, lean: deg });

function yawn(t: number): MoveFrame {
  const wide = during(t, 0.25, 0.75, 1.75, 2.1);
  const shake = Math.sin(t * 34) * 2 * during(t, 0.9, 1.1, 1.5, 1.7);
  const drowsy = 0.55 * over(t, 2, 2.3);
  const stretch = arm(-152, 178 + shake, 182, 'fist');
  const zed = (from: number, x: number): Thing | undefined => (t < from ? undefined : { x: x + 30 * (t - from), y: 70 - 130 * (t - from), rot: 10, s: 0.5 + 0.7 * (t - from), o: over(t, from, from + 0.15) });
  return {
    ...CALM,
    body: lean(-8 * wide + 5 * over(t, 2, 2.4) + shake * 0.4),
    arms: {
      L: mix(SIDE_L, stretch, during(t, 0.1, 0.6, 1.8, 2.2)),
      R: mix(SIDE_R, arm(140, 196 - shake, 190, 'fist'), during(t, 0.2, 0.7, 1.8, 2.2)),
    },
    lids: [Math.max(wide, drowsy), Math.max(wide, drowsy)],
    yawn: wide,
    things: { zed1: zed(1.95, 380), zed2: zed(2.4, 366) },
  };
}

function popcorn(t: number): MoveFrame {
  const beat = 0.8;
  const u = (t % beat) / beat;
  // Down to the bucket, up to the mouth, and a moment there.
  const up = u < 0.5 ? smooth(u / 0.42) : 1 - smooth((u - 0.62) / 0.38);
  const R = mix(reachArm('R', 272, 352, 232, 'curl'), reachArm('R', 338, 214, 218, 'curl'), up);
  const tip = armJoints('R', R).tip;
  const chew = u > 0.5 ? 0.16 + 0.12 * Math.sin(t * 34) : during(u, 0.28, 0.42, 0.5, 0.56) * 0.5;
  const crumb = (from: number, way: number): Thing | undefined => {
    const s = t - from;
    return s < 0 || s > 0.7 ? undefined : { x: 300 + way * 90 * s, y: 190 - 60 * s + 420 * s * s, rot: way * 300 * s, s: 0.4 };
  };
  return {
    ...CALM,
    body: lean(2.5 * Math.sin(t * 7.8)),
    arms: { L: reachArm('L', 178, 418, 84, 'curl'), R },
    yawn: chew,
    things: {
      bucket: { x: 236, y: 404, rot: 3 * Math.sin(t * 7.8), s: 1.25 },
      kernel: up > 0.15 && u < 0.5 ? { x: tip[0] - 6, y: tip[1] + 4, s: 0.6 } : undefined,
      crumb1: crumb(1.22, 1), crumb2: crumb(2.02, -1),
    },
  };
}

function violin(t: number): MoveFrame {
  const on = over(t, 0, 0.3);
  const stroke = Math.sin(t * 6.4);
  const note = (from: number, way: number): Thing | undefined => {
    const s = t - from;
    return s < 0 ? undefined : { x: 392 + way * 26 + way * 30 * s, y: 170 - 120 * s, rot: way * 14 * Math.sin(s * 6), s: 0.7 + 0.3 * s, o: over(t, from, from + 0.15) * (1 - over(s, 0.9, 1.3)) };
  };
  return {
    ...CALM,
    body: lean(4 * Math.sin(t * 3.2)),
    arms: {
      L: mix(SIDE_L, reachArm('L', 262 + 16 * stroke, 336 - 12 * stroke, 128, 'fist'), on),
      R: mix(SIDE_R, reachArm('R', 414, 318, 200, 'fist'), on),
    },
    lids: [on, on],
    things: {
      violin: { x: 312, y: 262, rot: -8, o: on },
      bow: { x: 328 + 26 * stroke, y: 268 - 20 * stroke, rot: -38, o: on },
      note1: note(0.5, 1), note2: note(1.1, -0.3), note3: note(1.7, 0.7),
    },
  };
}

function fakeTears(t: number): MoveFrame {
  // Two seconds of bawling into his fists; then he looks up, dry-eyed, and winks.
  const cry = 1 - over(t, 1.75, 1.95);
  const rub = Math.sin(t * 19);
  const on = over(t, 0, 0.2);
  const L = reachArm('L', 172 + 7 * rub, 166 + 5 * rub, 150, 'fist');
  const R = reachArm('R', 352 - 7 * rub, 154 - 5 * rub, 212, 'fist');
  const out = over(t, 1.75, 2.05);
  return {
    ...CALM,
    body: lean((9 + 2.5 * rub) * cry * on - 4 * out),
    arms: { L: mix(mix(SIDE_L, L, on), HIP_L, out), R: mix(mix(SIDE_R, R, on), arm(58, 168, 176, 'thumb'), out) },
    lids: [cry * on, Math.max(cry * on, during(t, 2.15, 2.25, 2.55, 2.65))],
    wail: cry * on,
    tears: cry * over(t, 0.15, 0.3),
  };
}

const CLAPS = [0.55, 1.3, 2.05];
function slowClap(t: number): MoveFrame {
  // Hands wide, then together, and held there: nobody is in a hurry to be impressed.
  let shut = 0;
  for (const at of CLAPS) shut = Math.max(shut, during(t, at - 0.16, at, at + 0.14, at + 0.42));
  const last = [...CLAPS].reverse().find((at) => t >= at);
  const age = last === undefined ? 1 : t - last;
  const on = over(t, 0, 0.3);
  // Forearms up and apart, then swung in together.
  const both = (upper: number, fore: number, hand: number): ArmPose => ({ L: arm(-upper, fore, hand, 'flat'), R: arm(upper, -fore, -hand, 'flat') });
  const open = both(40, 176, 170);
  const met = both(32, 122, 158);
  return {
    ...CALM,
    body: lean(-2 + 3 * shut),
    arms: { L: mix(SIDE_L, mix(open.L, met.L, shut), on), R: mix(SIDE_R, mix(open.R, met.R, shut), on) },
    lids: [0.52 * on, 0.52 * on],
    things: { clap: age < 0.24 ? { x: 247, y: 318, s: 1 + 2 * age, o: 1 - age / 0.24 } : undefined },
  };
}

const MOVES: Record<EmoteMove, (t: number) => MoveFrame> = { yawn, popcorn, violin, fake_tears: fakeTears, slow_clap: slowClap };
export const moveAt = (kind: EmoteMove, t: number): MoveFrame => MOVES[kind](Math.min(MOVE_S, Math.max(0, t)));

/** The moment that says it best, for a still picture (the tray, reduced motion). */
export const MOVE_STILL: Record<EmoteMove, number> = { yawn: 1.15, popcorn: 0.36, violin: 1.45, fake_tears: 0.9, slow_clap: 1.34 };
