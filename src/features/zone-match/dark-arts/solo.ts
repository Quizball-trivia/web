/**
 * The Dark Arts with nobody to do them to (a preview, a game without a rival on the pitch): the scorer's half of each,
 * mimed. In a match the whole scene plays instead (scenes.ts).
 */

import { ARMS_REST, STAND, crouchPose, idlePose, mixArms, mixPose, reachArm, runPose, strikePose, type ArmPose, type FullBodyPose, type HandShape } from '../zoneMatch.fullBody';

interface Solo {
  id: string;
  label: string;
  about: string;
  length: number;
  frame(t: number): { body: FullBodyPose; lift: number; tilt: number; spin: number; shift: number; caption: null };
}

const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const smooth = (t: number) => { const u = clamp01(t); return u * u * (3 - 2 * u); };
const over = (t: number, a: number, b: number) => smooth((t - a) / (b - a));
const both = (upper: number, fore: number, hand: number, shape: HandShape): ArmPose => ({ L: { upper: -upper, fore: -fore, hand: -hand, shape }, R: { upper, fore, hand, shape } });
const SIDES = both(12, 7, 4, 'relaxed');
const HIPS: ArmPose = { L: reachArm('L', 138, 470, 110, 'fist'), R: reachArm('R', 358, 470, -110, 'fist') };
const FOLDED: ArmPose = { L: reachArm('L', 236, 452, 62, 'flat'), R: reachArm('R', 262, 456, -62, 'flat') };
const right = (upper: number, fore: number, hand: number, shape: HandShape, rest = HIPS): ArmPose => ({ L: rest.L, R: { upper, fore, hand, shape } });
/** Arms from pose to pose at the given moments. */
function through(t: number, keys: readonly (readonly [number, ArmPose])[]): ArmPose {
  for (let i = 1; i < keys.length; i += 1) if (t < keys[i][0]) return mixArms(keys[i - 1][1], keys[i][1], over(t, keys[i - 1][0], keys[i][0]));
  return keys[keys.length - 1][1];
}

/** In from the art's raised arms and the idle stance, and back to them. */
function solo(id: string, label: string, about: string, act: (t: number) => { body?: FullBodyPose; arms: ArmPose; lift?: number; tilt?: number; shift?: number }, length = 3): Solo {
  return {
    id, label, about, length,
    frame(t) {
      const k = Math.min(over(t, 0, 0.28), over(length - t, 0, 0.35));
      const a = act(t);
      const body = mixPose(idlePose(t), a.body ?? STAND, k);
      return { body: { ...body, arms: mixArms(ARMS_REST, a.arms, k) }, lift: (a.lift ?? 0) * k, tilt: (a.tilt ?? 0) * k, spin: 0, shift: (a.shift ?? 0) * k, caption: null };
    },
  };
}
const leaning = (lean: number, crouch = 0): FullBodyPose => ({ ...(crouch ? crouchPose(crouch) : STAND), lean });

export const DARK_ART_SOLOS: Solo[] = [
  solo('funeral', 'The Funeral', 'Head bowed, hands folded, a flower tossed on the grave.', (t) => ({
    body: leaning(12 * (over(t, 0.2, 0.6) - over(t, 1.3, 1.5) + over(t, 1.9, 2.2))),
    arms: through(t, [[1.2, FOLDED], [1.45, right(96, 40, 30, 'fist', FOLDED)], [1.6, right(78, 104, 108, 'open', FOLDED)], [2.1, FOLDED]]),
  })),
  solo('selfie', 'The Selfie', 'Phone up, best side, thumb out.', (t) => ({
    body: leaning(8 * over(t, 0.2, 0.6)),
    arms: { L: { upper: -118, fore: -142, hand: -150, shape: 'fist' }, R: { upper: 46, fore: 158 + 6 * Math.sin(t * 9), hand: 166 + 10 * Math.sin(t * 9), shape: 'shaka' } },
  })),
  solo('tissue', 'The Tissue', 'Dabs away tears that are not there.', (t) => ({
    body: leaning(8 + 3 * Math.sin(t * 14), 0.15),
    arms: { L: SIDES.L, R: reachArm('R', 300 + 12 * Math.sin(t * 16), 146, 214, 'fist') },
  })),
  solo('eyetest', 'Eye Test', 'Points it out, one eye covered. Clear enough?', (t) => ({
    body: leaning(5 * Math.sin(t * 5)),
    arms: through(t, [[1.1, right(66, 104 + 8 * Math.sin(t * 14), 106, 'point')], [1.45, { L: reachArm('L', 176, 158, 146, 'flat'), R: HIPS.R }]]),
  })),
  solo('nap', 'Nap Time', 'A yawn, a stretch, and asleep on his feet.', (t) => ({
    body: leaning(-6 * over(t, 0.2, 0.6) + 14 * over(t, 1.1, 1.5) + 2 * Math.sin(t * 3)),
    arms: through(t, [[0.9, { L: { upper: -150, fore: 176, hand: 180, shape: 'fist' }, R: { upper: 128, fore: 196, hand: 214, shape: 'open' } }], [1.4, { L: reachArm('L', 196, 214, 168, 'flat'), R: reachArm('R', 246, 224, -150, 'flat') }]]),
    tilt: 7 * over(t, 1.2, 1.7),
  })),
  solo('shower', 'Early Shower', 'The card, then the way to the tunnel.', (t) => ({
    body: leaning(-4 + 4 * over(t, 1, 1.3)),
    arms: through(t, [[1.05, right(164, 176, 180, 'fist')], [1.3, right(92, 90, 90, 'point')], [1.9, right(92, 90, 90, 'point')], [2.15, right(132, 168 + 24 * Math.sin(t * 12), 176 + 34 * Math.sin(t * 12), 'open')]]),
  })),
  solo('crime', 'Crime Scene', 'Chalks round the body, then a picture for the file.', (t) => ({
    body: mixPose({ ...mixPose(runPose(t * 1.6, 0), crouchPose(0.75), 0.6), lean: 24 }, leaning(6), over(t, 1.4, 1.75)),
    arms: through(t, [[1.4, { L: SIDES.L, R: { upper: 40 + 10 * Math.sin(t * 16), fore: 26, hand: 20, shape: 'fist' } }], [1.75, { L: reachArm('L', 236, 178, 150, 'curl'), R: reachArm('R', 344, 172, 210, 'curl') }]]),
  })),
  solo('clown', 'Clown Fitting', 'Honks a nose that is not there, and presents his work.', (t) => ({
    body: leaning(4 * Math.sin(t * 16) * over(t, 1.2, 1.4)),
    arms: through(t, [[0.5, right(100, 96, 96, 'fist')], [0.65, right(84, 92, 92, 'fist')], [0.8, right(100, 96, 96, 'fist')], [0.95, right(84, 92, 92, 'fist')], [1.35, both(98, 128, 132, 'open')]]),
  })),
  solo('baby', 'Baby Keeper', 'Pushes the pram, waving goodbye.', (t) => ({
    body: { ...runPose(t * 1.4, 0.2), lean: 6 },
    arms: { L: { upper: -132, fore: -168 + 24 * Math.sin(t * 12), hand: -176 + 34 * Math.sin(t * 12), shape: 'open' }, R: { upper: 40, fore: 84, hand: 88, shape: 'fist' } },
    shift: 14 * Math.sin(t * 2),
  })),
  solo('watchagain', 'Watch It Again', 'Popcorn. Again, please.', (t) => {
    const eat = 0.5 + 0.5 * Math.sin(t * 13);
    const low = reachArm('R', 246, 356, 236, 'curl');
    const high = reachArm('R', 300, 186, 214, 'curl');
    return { body: leaning(3 * Math.sin(t * 13)), arms: { L: reachArm('L', 214, 400, 76, 'curl'), R: mixArms({ L: low, R: low }, { L: high, R: high }, eat).R } };
  }),
  solo('kickme', 'Kick Me', 'Whistles, looks around, and puts his boot through it.', (t) => {
    const at = over(t, 1.05, 1.15);
    const strike = strikePose(Math.min(1.5, Math.max(0.05, (t - 1.05) * 1.5)));
    return {
      body: mixPose(leaning(4 * Math.sin(t * 5)), strike, at * (1 - over(t, 2, 2.3))),
      arms: through(t, [[1.05, { L: reachArm('L', 190, 480, 60, 'relaxed'), R: reachArm('R', 306, 480, -60, 'relaxed') }], [1.35, both(74, 60, 52, 'open')], [1.8, both(74, 60, 52, 'open')], [2.1, { L: HIPS.L, R: reachArm('R', 330, 62, -112, 'flat') }]]),
    };
  }),
];
