/** What the Dark Arts scenes share: poses, how someone walks in, how a thing is held or thrown. */

import { STAND, crouchPose, idlePose, kneeSlidePose, mixArms, mixPose, reachArm, runPose, type ArmPose, type ArmSegments, type FullBodyPose, type HandShape } from '../zoneMatch.fullBody';
import { lerp, smooth } from '../zoneMatch3d.script';
import { handOf, over, type Act, type Place } from './kit';

export const both = (upper: number, fore: number, hand: number, shape: HandShape): ArmPose => ({ L: { upper: -upper, fore: -fore, hand: -hand, shape }, R: { upper, fore, hand, shape } });
export const SIDES = both(12, 7, 4, 'relaxed');
export const ON_HEAD: ArmPose = { L: reachArm('L', 172, 86, 120, 'open'), R: reachArm('R', 324, 86, -120, 'open') };
export const FLAIL = both(140, 165, 160, 'open');
export const OUT_WIDE = both(92, 84, 80, 'open');
export const PLEAD = both(38, 118, 122, 'open');
export const TA_DA = both(98, 128, 132, 'open');
export const HIPS: ArmPose = { L: reachArm('L', 138, 470, 110, 'fist'), R: reachArm('R', 358, 470, -110, 'fist') };
export const CROSSED: ArmPose = { L: reachArm('L', 290, 352, 128, 'flat'), R: reachArm('R', 206, 366, -128, 'flat') };
/** Hands held in front, head down. */
export const FOLDED: ArmPose = { L: reachArm('L', 236, 452, 62, 'flat'), R: reachArm('R', 262, 456, -62, 'flat') };
export const SLUMP: FullBodyPose = { ...crouchPose(0.2), lean: 13 };
export const KNEEL: FullBodyPose = kneeSlidePose();
/** Legs that hang on while the hips drop: standing (0) to on his knees (1). */
export const kneeling = (k: number, lean = 8): FullBodyPose => ({ ...mixPose(STAND, KNEEL, smooth(k)), lean: lerp(0, lean, k) });

export const wave = (u: number): ArmSegments => ({ upper: 132, fore: 168 + 24 * Math.sin(u * 12), hand: 176 + 34 * Math.sin(u * 12), shape: 'open' });
export const R = (arms: ArmPose, arm: ArmSegments, k = 1): ArmPose => ({ L: arms.L, R: mixArms(arms, { L: arms.L, R: arm }, k).R });
/** From pose to pose at the given moments. */
export function armsAt(u: number, keys: readonly (readonly [number, ArmPose])[]): ArmPose {
  for (let i = 1; i < keys.length; i += 1) if (u < keys[i][0]) return mixArms(keys[i - 1][1], keys[i][1], over(u, keys[i - 1][0], keys[i][0]));
  return keys[keys.length - 1][1];
}
/** Walking or running to somewhere, then standing: the stride turns over as he covers the ground. */
export function going(u: number, now: number, along: (u: number) => number, pace = 0.35): FullBodyPose {
  const speed = Math.abs(along(u + 0.03) - along(u - 0.03)) / 0.06;
  return mixPose(idlePose(now), runPose(along(u) * (along(u + 0.03) >= along(u - 0.03) ? 0.62 : -0.62), pace), smooth(speed / 1.6));
}
export const shot = (at: number, span = 4.7, half = 3.15, lookY = 2) => ({ at, span, half, lookY });
/** What a hand holds, drawn at it. */
export const held = (a: Act, side: 'L' | 'R', w: number, rest: Partial<Place> = {}, k = 0.7): Place => {
  const [at, y] = handOf(a, side, k);
  return { at, y, z: (a.z ?? 0) + 0.06, w, ...rest };
};
/** Thrown from here to there, up over `top`. */
export const thrown = (k: number, from: [number, number], to: [number, number], top: number): [number, number] => [lerp(from[0], to[0], k), lerp(from[1], to[1], k) + 4 * top * k * (1 - k)];
