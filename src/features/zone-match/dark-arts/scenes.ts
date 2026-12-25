/** The Dark Arts scenes (see kit): who does what, when. Each gets its gag across in about two and a half seconds. */

import { STAND, crouchPose, idlePose, kneeSlidePose, mixArms, mixPose, reachArm, runPose, strikePose, type ArmPose, type ArmSegments, type FullBodyPose, type HandShape } from '../zoneMatch.fullBody';
import { BALL_R } from '../zoneMatch3d.layout';
import { lerp, seg, smooth } from '../zoneMatch3d.script';
import { handOf, handTo, over, pointOn, pop, shudder, track, type Act, type DarkArt, type Place } from './kit';

/* ── poses they share ────────────────────────────────────────────────── */

const both = (upper: number, fore: number, hand: number, shape: HandShape): ArmPose => ({ L: { upper: -upper, fore: -fore, hand: -hand, shape }, R: { upper, fore, hand, shape } });
const SIDES = both(12, 7, 4, 'relaxed');
const ON_HEAD: ArmPose = { L: reachArm('L', 172, 86, 120, 'open'), R: reachArm('R', 324, 86, -120, 'open') };
const FLAIL = both(140, 165, 160, 'open');
const OUT_WIDE = both(92, 84, 80, 'open');
const PLEAD = both(38, 118, 122, 'open');
const TA_DA = both(98, 128, 132, 'open');
const HIPS: ArmPose = { L: reachArm('L', 138, 470, 110, 'fist'), R: reachArm('R', 358, 470, -110, 'fist') };
const CROSSED: ArmPose = { L: reachArm('L', 290, 352, 128, 'flat'), R: reachArm('R', 206, 366, -128, 'flat') };
/** Hands held in front, head down. */
const FOLDED: ArmPose = { L: reachArm('L', 236, 452, 62, 'flat'), R: reachArm('R', 262, 456, -62, 'flat') };
const SLUMP: FullBodyPose = { ...crouchPose(0.2), lean: 13 };
const KNEEL: FullBodyPose = kneeSlidePose();
/** Legs that hang on while the hips drop: standing (0) to on his knees (1). */
const kneeling = (k: number, lean = 8): FullBodyPose => ({ ...mixPose(STAND, KNEEL, smooth(k)), lean: lerp(0, lean, k) });

const wave = (u: number): ArmSegments => ({ upper: 132, fore: 168 + 24 * Math.sin(u * 12), hand: 176 + 34 * Math.sin(u * 12), shape: 'open' });
const R = (arms: ArmPose, arm: ArmSegments, k = 1): ArmPose => ({ L: arms.L, R: mixArms(arms, { L: arms.L, R: arm }, k).R });
/** From pose to pose at the given moments. */
function armsAt(u: number, keys: readonly (readonly [number, ArmPose])[]): ArmPose {
  for (let i = 1; i < keys.length; i += 1) if (u < keys[i][0]) return mixArms(keys[i - 1][1], keys[i][1], over(u, keys[i - 1][0], keys[i][0]));
  return keys[keys.length - 1][1];
}
/** Walking or running to somewhere, then standing: the stride turns over as he covers the ground. */
function going(u: number, now: number, along: (u: number) => number, pace = 0.35): FullBodyPose {
  const speed = Math.abs(along(u + 0.03) - along(u - 0.03)) / 0.06;
  return mixPose(idlePose(now), runPose(along(u) * (along(u + 0.03) >= along(u - 0.03) ? 0.62 : -0.62), pace), smooth(speed / 1.6));
}
const shot = (at: number, span = 4.7, half = 3.15, lookY = 2) => ({ at, span, half, lookY });
/** What a hand holds, drawn at it. */
const held = (a: Act, side: 'L' | 'R', w: number, rest: Partial<Place> = {}, k = 0.7): Place => {
  const [at, y] = handOf(a, side, k);
  return { at, y, z: (a.z ?? 0) + 0.06, w, ...rest };
};
/** Thrown from here to there, up over `top`. */
const thrown = (k: number, from: [number, number], to: [number, number], top: number): [number, number] => [lerp(from[0], to[0], k), lerp(from[1], to[1], k) + 4 * top * k * (1 - k)];

/* ── The Funeral ─────────────────────────────────────────────────────── */

/** He is lowered into the pitch standing up in his coffin; the stone lands on top, with his name on it. */
export const FUNERAL_BEATS = { sink: 0.36, gone: 1.06, stone: 1.24, rose: 1.4, rest: 1.74 } as const;
const GRAVE_AT = 0.75;
const GRAVE = { w: 1.05, d: 0.62 };
/** How far down the coffin is: a jolt, then steadily. */
export const coffinDown = (u: number) => 4.4 * over(u, FUNERAL_BEATS.sink, FUNERAL_BEATS.gone) + 0.05 * Math.sin(u * 46) * over(u, 0.3, 0.45) * (u < FUNERAL_BEATS.gone ? 1 : 0);
export const FUNERAL_PLACE = { at: GRAVE_AT, z: -0.12, hole: GRAVE };
/** The stone's foot over the grass, and how squashed it is as it lands. */
export function stoneAt(u: number): { y: number; squash: number } {
  const k = seg(u, FUNERAL_BEATS.stone - 0.24, FUNERAL_BEATS.stone);
  return { y: 6 * (1 - k * k), squash: 1 - 0.14 * Math.max(0, shudder(u, FUNERAL_BEATS.stone, 26, 10)) };
}
const funeral: DarkArt = {
  id: 'funeral',
  party: undefined,
  hits: [{ u: FUNERAL_BEATS.stone, at: GRAVE_AT, y: 0.35, z: 0.6 }],
  sprites: { rose: 'rose' },
  cam: (u) => shot(-0.25, 4.7, 3.15, 1.95 - 0.12 * over(u, 0.9, 1.4)),
  scorer(u, { now }) {
    const B = FUNERAL_BEATS;
    const bow = over(u, 0.1, 0.4) * (1 - over(u, B.rose - 0.16, B.rose)) + over(u, B.rest, B.rest + 0.25);
    const a: Act = { at: -1.45, face: 1, body: { ...idlePose(now), lean: 11 * bow }, arms: FOLDED };
    const back = { ...FOLDED, R: { upper: 96, fore: 40, hand: 30, shape: 'fist' as HandShape } };
    const toss = { ...FOLDED, R: { upper: 78, fore: 104, hand: 108, shape: 'open' as HandShape } };
    a.arms = armsAt(u, [[0, FOLDED], [B.stone, FOLDED], [B.rose - 0.06, back], [B.rose + 0.06, toss], [B.rest, FOLDED]]);
    return a;
  },
  victim(u, { now }) {
    const down = coffinDown(u);
    const knock = 4 * Math.sin(now * 30) * over(u, 0.3, 0.5);
    const { w, d } = GRAVE;
    return {
      at: GRAVE_AT, y: 0.16 - down, z: 0, face: -1,
      body: { ...STAND, lean: knock * 0.4 },
      arms: mixArms(CROSSED, FLAIL, over(u, 0.42, 0.62) * (0.86 + 0.14 * Math.sin(u * 34))),
      inside: [[GRAVE_AT - w, 0, d], [GRAVE_AT + w, 0, d], [GRAVE_AT + w, 0, -d], [GRAVE_AT - w, 0, -d]],
      plate: u > B_STONE_NAME ? [GRAVE_AT, stoneAt(u).y + 0.94, 0.2] : undefined,
    };
  },
  place(u) {
    const B = FUNERAL_BEATS;
    const [hx, hy] = [-0.75, 2.2];
    const k = seg(u, B.rose, B.rest);
    const [at, y] = thrown(k, [hx, hy], [GRAVE_AT - 0.2, 0.16], 0.6);
    return { rose: u < B.stone + 0.02 ? null : u < B.rose ? held(this.scorer(u, { now: 0, gloved: false }), 'R', 0.62, { rot: 0.6 }) : { at, y, z: 0.9, w: 0.62, rot: 0.6 + 4.1 * smooth(k) } };
  },
};
const B_STONE_NAME = FUNERAL_BEATS.stone - 0.2;

/* ── The Selfie ──────────────────────────────────────────────────────── */

const SELFIE = { up: 0.5, snap: 0.86, off: 1.72 };
const selfieScorer = (u: number, now: number): Act => {
  const along = (t: number) => track([[0, -2.3], [0.42, -0.62]], t);
  const still = u > SELFIE.snap - 0.05 && u < SELFIE.off;
  const n = still ? 0 : now;
  const up = over(u, 0.22, SELFIE.up);
  const a: Act = { at: along(u), z: 0.75, face: 1, body: { ...going(u, n, along), lean: 9 * up * (1 - over(u, SELFIE.off, SELFIE.off + 0.2)) }, arms: SIDES };
  const pose: ArmPose = { L: { upper: -118, fore: -142, hand: -150, shape: 'fist' }, R: { upper: 34, fore: 152, hand: 160, shape: 'shaka' } };
  // Looks at it: that's going on the wall.
  const look: ArmPose = { L: reachArm('L', 150, 330, 165, 'fist'), R: HIPS.R };
  const laugh = u > SELFIE.off + 0.2 ? 5 * Math.sin((u - SELFIE.off) * 26) : 0;
  a.arms = armsAt(u, [[0.12, SIDES], [SELFIE.up, pose], [SELFIE.off, pose], [SELFIE.off + 0.22, look]]);
  a.body = { ...a.body, lean: a.body.lean + laugh };
  return a;
};
const selfie: DarkArt = {
  id: 'selfie',
  party: SELFIE.snap,
  sprites: { phone: 'phone', photo: 'photo', flash: 'flash', h1: 'heart', h2: 'heart', h3: 'heart' },
  cam: () => shot(0.05, 4.4, 3.05, 1.98),
  scorer: (u, { now }) => selfieScorer(u, now),
  victim(u, { now }) {
    const still = u > SELFIE.snap - 0.05 && u < SELFIE.off;
    const n = still ? 0 : now;
    const late = over(u, SELFIE.off, SELFIE.off + 0.25);
    // Has only just worked out what the phone is for.
    const seen = over(u, 0.6, 0.78);
    return { at: 1.0, z: -0.35, face: -1, body: mixPose(mixPose(idlePose(n), SLUMP, 1 - 0.7 * seen), kneeling(1), late), arms: mixArms(mixArms(ON_HEAD, PLEAD, seen), ON_HEAD, late), wear: { tears: over(u, 0.02, 0.1) } };
  },
  place(u) {
    const a = selfieScorer(u, 0);
    const inHand = held(a, 'L', 0.5, { rot: -0.35 + 0.5 * over(u, SELFIE.off, SELFIE.off + 0.2) }, 0.85);
    const shown = pop(u, SELFIE.snap + 0.04, 0.2);
    const away = over(u, SELFIE.off, SELFIE.off + 0.26);
    const heart = (i: number): Place | null => {
      const t = u - SELFIE.snap - 0.16 - i * 0.16;
      return t < 0 || t > 1 ? null : { at: 1.45 + 0.35 * i - 0.2 * Math.sin(t * 6 + i), y: 0.9 + 2.4 * t, z: 1.2, w: 0.42 * pop(t, 0), rot: 0.2 * Math.sin(t * 7 + i * 2), o: 1 - seg(t, 0.65, 1) };
    };
    return {
      phone: u > 0.14 ? inHand : null,
      flash: u > SELFIE.snap && u < SELFIE.snap + 0.3 ? { at: 0, y: 2, z: 2.6, w: 14, o: 1 - seg(u, SELFIE.snap + 0.04, SELFIE.snap + 0.3) } : null,
      // The picture he has just taken, and back into the phone with it.
      photo: shown > 0 && away < 1 ? { at: lerp(0.14, inHand.at, away), y: lerp(2.12, inHand.y, away), z: 1.1, w: 3.9 * lerp(1.12, 1, shown) * lerp(1, 0.1, away), rot: lerp(-0.05, 0.1, away) * shown, o: Math.min(1, shown * 1.5) } : null,
      h1: heart(0), h2: heart(1), h3: heart(2),
    };
  },
};

/* ── The Tissue ──────────────────────────────────────────────────────── */

const TISSUE = { give: 0.34, take: 0.5, wipe: 0.62, done: 1.02, lift: 1.16, slam: 1.42 };
const tissueScorer = (u: number, now: number): Act => {
  const along = (t: number) => track([[0, -1.7], [0.3, -0.98], [TISSUE.lift, -0.98], [TISSUE.slam, -0.52], [1.6, -0.52], [1.85, -0.66]], t);
  const a: Act = { at: along(u), z: 0.25, face: 1, body: going(u, now, along), arms: SIDES };
  const offer = R(SIDES, { upper: 66, fore: 92, hand: 96, shape: 'flat' });
  const carry: ArmPose = { L: reachArm('L', 262, 470, 80, 'flat'), R: reachArm('R', 420, 440, 60, 'flat') };
  const high: ArmPose = { L: { upper: -152, fore: 170, hand: 160, shape: 'flat' }, R: { upper: 140, fore: 172, hand: 186, shape: 'flat' } };
  const down: ArmPose = { L: reachArm('L', 330, 190, 100, 'flat'), R: reachArm('R', 470, 170, 110, 'flat') };
  const pat = R(SIDES, handTo(a, 'R', 0.42, 3.62 + 0.12 * Math.sin(u * 24), 76, 'flat'));
  a.arms = armsAt(u, [[0.08, SIDES], [TISSUE.give, offer], [TISSUE.take, offer], [0.74, HIPS], [TISSUE.done, HIPS], [TISSUE.lift, carry], [TISSUE.slam - 0.1, high], [TISSUE.slam, down], [1.6, down], [1.82, pat]]);
  return a;
};
const tissueVictim = (u: number, now: number): Act => {
  const sob = 3 * Math.sin(u * 22) * (1 - over(u, TISSUE.slam, TISSUE.slam + 0.1));
  const a: Act = { at: 0.88, face: -1, body: { ...mixPose(idlePose(now), SLUMP, 0.8), lean: 9 + sob }, arms: ON_HEAD };
  const rub = 16 * Math.sin(u * 30);
  const wipe: ArmPose = { L: { ...SIDES.L }, R: reachArm('R', 280 + rub, 150, 214, 'fist') };
  const blind = both(84, 98 + 26 * Math.sin(u * 17), 100 + 34 * Math.sin(u * 17), 'open');
  a.arms = armsAt(u, [[0.3, ON_HEAD], [TISSUE.take, { L: SIDES.L, R: { upper: 70, fore: 94, hand: 96, shape: 'open' } }], [TISSUE.wipe, wipe], [TISSUE.done, wipe], [TISSUE.lift + 0.06, SIDES], [TISSUE.slam - 0.06, PLEAD], [TISSUE.slam + 0.14, blind]]);
  const squash = shudder(u, TISSUE.slam, 24, 9);
  a.y = -0.1 * Math.max(0, squash);
  a.body = { ...a.body, lean: a.body.lean + 10 * squash };
  a.wear = { tears: u < TISSUE.slam ? 1 : 0, box: u >= TISSUE.slam ? 1 : 0 };
  return a;
};
const tissue: DarkArt = {
  id: 'tissue',
  party: undefined,
  hits: [{ u: TISSUE.slam, at: 0.8, y: 3.3 }],
  sprites: { puddle: 'puddle', tissue: 'tissue', box: 'box', t1: 'tissue', t2: 'tissue', t3: 'tissue', t4: 'tissue', t5: 'tissue', t6: 'tissue' },
  cam: () => shot(0.02, 4.4, 3.2, 2.08),
  scorer: (u, { now }) => tissueScorer(u, now),
  victim: (u, { now }) => tissueVictim(u, now),
  place(u) {
    const s = tissueScorer(u, 0);
    const v = tissueVictim(u, 0);
    const burst = (i: number): Place | null => {
      const t = u - TISSUE.slam;
      if (t < 0 || t > 1.3) return null;
      const a = -1.25 + (i * 2.5) / 5;
      // Up fast, then floating down from side to side.
      return { at: 0.85 + Math.sin(a) * 2.2 * (1 - Math.exp(-2.4 * t)) + 0.14 * Math.sin(t * 7 + i), y: Math.max(0.15, 3.6 + (0.7 + 1.1 * ((i * 0.37) % 1)) * (1 - Math.exp(-6 * t)) - 1.9 * t * t), z: 0.6 + 0.1 * i, w: 0.4, rot: Math.sin(t * 5 + i * 2) };
    };
    const [hl, hr] = [handOf(s, 'L', 0.4), handOf(s, 'R', 0.4)];
    return {
      puddle: { at: 0.85, y: 0.04, z: 0.35, w: 0.4 + 1.7 * over(u, 0, 1.3), sy: 1 },
      tissue: u < 0.06 ? null : u < TISSUE.take ? held(s, 'R', 0.46, {}, 1) : u < TISSUE.done + 0.05 ? held(v, 'R', 0.46, { z: 0.3 }, 0.5)
        : { at: 1.35, y: Math.max(0.12, 2.5 - 9 * (u - TISSUE.done) ** 2), z: 0.7, w: 0.4, rot: u * 5 },
      box: u > TISSUE.done - 0.06 && u < TISSUE.slam ? { at: (hl[0] + hr[0]) / 2 + 0.04, y: (hl[1] + hr[1]) / 2 + 0.18, z: 0.5, w: 1.16 * pop(u, TISSUE.done - 0.06, 0.16), rot: Math.PI * over(u, TISSUE.lift, TISSUE.slam - 0.08) } : null,
      t1: burst(0), t2: burst(1), t3: burst(2), t4: burst(3), t5: burst(4), t6: burst(5),
    };
  },
};

/* ── Eye Test ────────────────────────────────────────────────────────── */

const EYES = { up: 0.05, tap: 0.42, tap2: 0.72, step: 0.98, on: 1.3, see: 1.46 };
export const CHART_AT = -0.12;
/** The chart on its stand: how far it has sprung up, and how it sways after a knock. */
export const chartAt = (u: number) => ({ grow: pop(u, EYES.up, 0.26), sway: 0.05 * shudder(u, EYES.tap, 30, 7) + 0.05 * shudder(u, EYES.tap2, 30, 7) });
const eyesScorer = (u: number, now: number): Act => {
  const along = (t: number) => track([[EYES.step - 0.06, -1.72], [EYES.on - 0.04, 0.36], [EYES.see, 0.36], [EYES.see + 0.55, -1.66]], t);
  const a: Act = { at: along(u), z: 0.45, face: 1, body: going(u, now, along), arms: SIDES };
  const tap = (y: number, k: number) => R(HIPS, handTo(a, 'R', -0.75, y - 0.14 * k, 96, 'point'));
  const knock = Math.max(0, shudder(u, EYES.tap, 20, 8)) + Math.max(0, shudder(u, EYES.tap2, 20, 8));
  const fit: ArmPose = { L: handTo(a, 'L', 1.15, 2.75, 95, 'flat'), R: handTo(a, 'R', 1.35, 2.75, 95, 'flat') };
  const shrug = both(30, 122, 100, 'open');
  a.arms = u < EYES.step
    ? armsAt(u, [[0.12, HIPS], [EYES.tap, tap(2.95, knock)], [EYES.tap2 - 0.14, tap(2.95, 0)], [EYES.tap2, tap(2.3, knock)], [EYES.step, tap(2.3, 0)]])
    : armsAt(u, [[EYES.step, tap(2.3, 0)], [EYES.on, fit], [EYES.see + 0.05, fit], [EYES.see + 0.35, shrug]]);
  return a;
};
const eyeTest: DarkArt = {
  id: 'eyetest',
  party: undefined,
  hits: [{ u: EYES.on, at: 1.45, y: 2.85 }],
  sprites: { glasses: 'glasses' },
  cam: () => shot(-0.05, 5.1, 3.15, 2),
  scorer: (u, { now }) => eyesScorer(u, now),
  victim(u, { now }) {
    const peer = over(u, 0.2, 0.45) * (1 - over(u, EYES.on, EYES.see));
    const shock = pop(u, EYES.see, 0.2);
    const a: Act = { at: 1.72 - 0.2 * peer + 0.16 * shock, face: -1, body: { ...mixPose(idlePose(now), crouchPose(0.22), peer), lean: 20 * peer - 9 * shock + (peer > 0.5 ? 2 * Math.sin(u * 9) : 0) }, arms: SIDES };
    // One eye covered, the other hand up to shade it. Still nothing.
    const cover: ArmPose = { L: reachArm('L', 176, 158, 146, 'flat'), R: HIPS.R };
    a.arms = armsAt(u, [[0.12, SIDES], [0.38, cover], [EYES.on - 0.12, cover], [EYES.on, SIDES], [EYES.see, SIDES], [EYES.see + 0.16, ON_HEAD]]);
    a.y = 0.34 * Math.sin(Math.PI * seg(u, EYES.see, EYES.see + 0.28));
    a.wear = { glasses: u >= EYES.on ? 1 : 0 };
    return a;
  },
  place(u) {
    const s = eyesScorer(u, 0);
    const r = handOf(s, 'R', 0.5);
    const l = handOf(s, 'L', 0.5);
    return { glasses: u > EYES.step - 0.02 && u < EYES.on ? { at: (r[0] + l[0]) / 2, y: (r[1] + l[1]) / 2, z: 0.6, w: 0.95 * pop(u, EYES.step - 0.02, 0.14) } : null };
  },
};

/* ── Nap Time ────────────────────────────────────────────────────────── */

const NAP = { yawn: 0.38, down: 0.68, stop: 1.5 };
const napScorer = (u: number, now: number): Act => {
  const k = over(u, NAP.yawn - 0.04, NAP.down);
  const breathe = Math.sin(now * 2.6);
  const a: Act = {
    at: lerp(0.15, 0.95, k), z: 0.7, face: 1, turn: -1.36 * k + 0.02 * breathe * k,
    y: 0.5 * k + 0.3 * Math.sin(Math.PI * k),
    body: { ...mixPose(idlePose(now), { ...STAND, hipL: 26, kneeL: 46, hipR: 10, kneeR: 22, ankleL: 0, ankleR: 0, lean: 0 }, k), bodyX: 0, bodyY: 0 },
    arms: SIDES,
  };
  const stretch: ArmPose = { L: { upper: -150, fore: 176, hand: 180, shape: 'fist' }, R: { upper: 128, fore: 196, hand: 214, shape: 'open' } };
  const asleep: ArmPose = { L: { upper: -160, fore: 150, hand: 130, shape: 'flat' }, R: { upper: 10, fore: -34, hand: -40, shape: 'relaxed' } };
  // Not even awake: one hand up. Keep it down.
  const quiet = R(asleep, { upper: 100, fore: 96, hand: 90 + 12 * Math.sin(u * 14), shape: 'open' });
  a.arms = armsAt(u, [[0, SIDES], [0.2, stretch], [NAP.yawn, stretch], [NAP.down, asleep], [NAP.stop, asleep], [NAP.stop + 0.2, quiet]]);
  a.wear = { nightcap: pop(u, NAP.down + 0.02) };
  if (k >= 1) a.plate = [0.3, 1.62, 0.7];
  return a;
};
const nap: DarkArt = {
  id: 'nap',
  party: undefined,
  sprites: { z1: 'zed', z2: 'zed', z3: 'zed' },
  cam: (u) => shot(lerp(0.1, -0.05, over(u, 0.3, 0.8)), 4.9, 3.1, 1.85),
  scorer: (u, { now }) => napScorer(u, now),
  victim(u, { now }) {
    // A tantrum behind him: up and down, fists going.
    const beat = seg(u, 0.72, 0.8) * (1 - over(u, NAP.stop + 0.1, NAP.stop + 0.3));
    const jump = Math.abs(Math.sin((u - 0.72) * 8.4)) * beat;
    const rage: ArmPose = { L: { upper: -120, fore: -166 + 40 * Math.sin(u * 17), hand: -170, shape: 'fist' }, R: { upper: 120, fore: 166 + 40 * Math.sin(u * 17), hand: 170, shape: 'fist' } };
    return {
      at: 1.35, z: -0.75, y: 0.42 * jump, face: -1,
      body: { ...mixPose(idlePose(now), crouchPose(0.4), beat * (1 - jump)), lean: 10 * beat },
      arms: armsAt(u, [[0.3, ON_HEAD], [0.55, PLEAD], [0.72, PLEAD], [0.84, rage], [NAP.stop + 0.1, rage], [NAP.stop + 0.35, ON_HEAD]]),
    };
  },
  ball(u) {
    // Rolls in under his head.
    const k = over(u, 0, NAP.down - 0.1);
    return { at: lerp(-3.6, -1.86, k), y: BALL_R, z: 0.7 };
  },
  place(u) {
    const zed = (i: number): Place | null => {
      const t = (u - NAP.down - 0.12 - i * 0.4) % 1.2;
      return u < NAP.down + 0.12 + i * 0.4 ? null : { at: -1.75 - 0.35 * t + 0.12 * Math.sin(t * 6 + i), y: 1.35 + 1.45 * t, z: 1, w: 0.3 + 0.38 * t, rot: -0.2 + 0.2 * Math.sin(t * 5), o: seg(t, 0, 0.12) * (1 - seg(t, 0.8, 1.2)) };
    };
    return { z1: zed(0), z2: zed(1), z3: zed(2) };
  },
};

/* ── Early Shower ────────────────────────────────────────────────────── */

const SHOWER = { card: 0.24, point: 0.74, towel: 0.92, rain: 1.12, walk: 1.2 };
const showerScorer = (u: number, now: number): Act => {
  const along = (t: number) => track([[0, -1.35], [0.2, -0.95]], t);
  const a: Act = { at: along(u), face: 1, body: going(u, now, along), arms: SIDES };
  const card: ArmPose = { L: HIPS.L, R: { upper: 164, fore: 176, hand: 180, shape: 'fist' } };
  const off: ArmPose = { L: HIPS.L, R: { upper: 92, fore: 90, hand: 90, shape: 'point' } };
  const bye: ArmPose = { L: HIPS.L, R: wave(u) };
  a.arms = armsAt(u, [[0.04, SIDES], [SHOWER.card, card], [SHOWER.point - 0.14, card], [SHOWER.point, off], [1.42, off], [1.64, bye]]);
  a.body = { ...a.body, lean: 5 * shudder(u, SHOWER.card, 22, 7) - 4 * over(u, 0.1, 0.24) };
  return a;
};
const showerAlong = (u: number) => 1.02 + 1.35 * Math.max(0, u - SHOWER.walk) * over(u, SHOWER.walk, SHOWER.walk + 0.3);
const shower: DarkArt = {
  id: 'shower',
  party: undefined,
  hits: [{ u: SHOWER.card, at: -0.62, y: 4.1 }],
  sprites: { card: 'redcard', shower: 'shower', rain: 'rain', towel: 'towel', puddle: 'puddle' },
  cam: (u) => shot(0.05 + 0.45 * Math.max(0, u - SHOWER.walk) * over(u, SHOWER.walk, SHOWER.walk + 0.4), 4.5, 3.45, 2.35),
  scorer: (u, { now }) => showerScorer(u, now),
  victim(u, { now }) {
    const walk = over(u, SHOWER.walk, SHOWER.walk + 0.25);
    const shock = over(u, SHOWER.card, SHOWER.card + 0.1) * (1 - over(u, 0.7, 0.95));
    const trudge = runPose((u - SHOWER.walk) * 1.35, 0);
    const wet = 3 * Math.sin(u * 40) * over(u, SHOWER.rain, SHOWER.rain + 0.1) * (1 - walk);
    return {
      at: showerAlong(u), y: 0.2 * Math.sin(Math.PI * seg(u, SHOWER.card, SHOWER.card + 0.24)), face: u > SHOWER.walk ? 1 : -1,
      body: { ...mixPose(mixPose(idlePose(now), SLUMP, 1 - shock), trudge, walk), lean: lerp(13, -8, shock) + 5 * walk + wet },
      arms: armsAt(u, [[0.05, SIDES], [0.34, ON_HEAD], [0.72, ON_HEAD], [0.98, both(16, 12, 8, 'relaxed')]]),
      wear: { towel: u >= SHOWER.towel ? 1 : 0 },
      plate: u > SHOWER.towel ? [showerAlong(u), 5.02, 0.4] : undefined,
    };
  },
  place(u) {
    const s = showerScorer(u, 0);
    const v = showerAlong(u);
    const on = pop(u, SHOWER.towel + 0.02, 0.2);
    const [tx, ty] = thrown(seg(u, SHOWER.towel - 0.3, SHOWER.towel), [-0.6, 1.6], [v, 2.3], 1.3);
    return {
      card: u > 0.05 ? held(s, 'R', 0.6 * pop(u, 0.05, 0.12), { rot: 0.1 + 0.35 * shudder(u, SHOWER.card, 30, 7), o: 1 - seg(u, SHOWER.point - 0.12, SHOWER.point - 0.04) }, 1.25) : null,
      towel: u > SHOWER.towel - 0.3 && u < SHOWER.towel ? { at: tx, y: ty, z: 0.5, w: 0.75, rot: u * 9 } : null,
      shower: on > 0 ? { at: v + 0.1, y: 4.3 + 0.05 * Math.sin(u * 20), z: 0.4, w: 1.25 * on } : null,
      rain: u > SHOWER.rain ? { at: v, y: 1.98, z: 0.42, w: 1.1, o: 0.92 } : null,
      puddle: u > SHOWER.rain ? { at: v, y: 0.04, z: 0.3, w: 1.9 * over(u, SHOWER.rain, SHOWER.rain + 0.5) } : null,
    };
  },
};

/* ── Crime Scene ─────────────────────────────────────────────────────── */

const CRIME = { chalk: 0.1, done: 0.98, tape: 1.1, taped: 1.4, snap: 1.72 };
/** The body, flat out: the chalk line is drawn round exactly this (DarkArtSprites). */
export const BODY_POSE: { body: FullBodyPose; arms: ArmPose } = {
  body: { ...STAND, hipL: -34, kneeL: 8, ankleL: -20, hipR: 30, kneeR: 58, ankleR: -10, lean: 0, bodyX: 0, bodyY: 0 },
  arms: { L: { upper: -112, fore: -150, hand: -150, shape: 'open' }, R: { upper: 74, fore: 24, hand: 20, shape: 'open' } },
};
const BODY: Act = { at: -1.35, y: 0.78, z: 0, turn: 1.5, face: -1, ...BODY_POSE };
const crimeAlong = (u: number) => track([[CRIME.chalk, 2.15], [CRIME.done, -1.75]], u);
const crimeScorer = (u: number, now: number): Act => {
  const drawing = over(u, 0, 0.12) * (1 - over(u, CRIME.done, CRIME.done + 0.18));
  const up = over(u, CRIME.taped, CRIME.taped + 0.2);
  const walk = runPose(u * 2.4, 0.1);
  // Backwards round the body, bent over the chalk; then up, and a picture for the file.
  const a: Act = {
    at: crimeAlong(u) + 0.1 * up, z: -0.8, face: u < CRIME.done ? -1 : 1,
    body: { ...mixPose(idlePose(now), mixPose(walk, crouchPose(0.75), 0.6), drawing), lean: 26 * drawing + 7 * up },
    arms: SIDES, wear: { fedora: 1 },
  };
  const draw: ArmPose = { L: { upper: -40, fore: -14, hand: -10, shape: 'relaxed' }, R: { upper: 40 + 8 * Math.sin(u * 24), fore: 26, hand: 20, shape: 'fist' } };
  const pull: ArmPose = { L: { upper: -30, fore: 60, hand: 80, shape: 'fist' }, R: { upper: 44, fore: 72, hand: 80, shape: 'fist' } };
  const shoot: ArmPose = { L: reachArm('L', 236, 178, 150, 'curl'), R: reachArm('R', 344, 172, 210, 'curl') };
  a.arms = armsAt(u, [[0, draw], [CRIME.done, draw], [CRIME.tape, pull], [CRIME.taped, pull], [CRIME.taped + 0.18, shoot]]);
  return a;
};
const crime: DarkArt = {
  id: 'crime',
  party: undefined,
  sprites: { chalk: 'chalk', stick: 'chalkstick', tape: 'tape', m1: 'marker1', m2: 'marker2', m3: 'marker3', camera: 'camera', flash: 'flash' },
  cam: () => shot(0.05, 5.1, 2.95, 1.75),
  scorer: (u, { now }) => crimeScorer(u, now),
  victim(u) {
    // One last twitch.
    const kick = 14 * Math.max(0, shudder(u, 0.3, 18, 6));
    return { ...BODY, body: { ...BODY.body, hipL: BODY.body.hipL + kick * 0.6 }, plate: [0.4, 2.2, 0] };
  },
  place(u) {
    const s = crimeScorer(u, 0);
    const [cx, cy] = pointOn(BODY, 248, 420);
    const marker = (at: number, when: number, z: number): Place | null => (u < when ? null : { at, y: 0.3, z, w: 0.52 * pop(u, when, 0.2) });
    return {
      chalk: { at: cx, y: cy, z: -0.1, w: (496 * 3.35) / 840, rot: BODY.turn!, face: BODY.face, k: over(u, CRIME.chalk, CRIME.done) },
      stick: u < CRIME.done + 0.04 ? held(s, 'R', 0.34, { rot: 0.5 }, 1) : null,
      tape: u > CRIME.tape ? { at: 0.1, y: 1.0, z: 1.5, w: 5.1, k: over(u, CRIME.tape, CRIME.taped) } : null,
      m1: marker(-1.1, 1.24, 0.95), m2: marker(0.35, 1.36, 1.05), m3: marker(1.75, 1.48, 0.95),
      camera: u > CRIME.taped + 0.04 ? { ...held(s, 'R', 0.72, {}, 0.6), at: s.at + 0.42, y: 2.72 } : null,
      flash: u > CRIME.snap && u < CRIME.snap + 0.26 ? { at: 0, y: 2, z: 2.6, w: 14, o: 0.95 * (1 - seg(u, CRIME.snap + 0.03, CRIME.snap + 0.26)) } : null,
    };
  },
};

/* ── Clown Fitting ───────────────────────────────────────────────────── */

const CLOWN = { nose: 0.42, wig: 0.86, bow: 1.12, tada: 1.34, honk: 1.8 };
const clownScorer = (u: number, now: number): Act => {
  const along = (t: number) => track([[0, -1.3], [CLOWN.nose - 0.06, -0.72], [CLOWN.bow + 0.04, -0.72], [CLOWN.tada + 0.1, -1.2], [CLOWN.honk - 0.24, -1.2], [CLOWN.honk - 0.02, -0.74], [2.1, -0.74], [2.35, -1.35]], t);
  const a: Act = { at: along(u), z: 0.3, face: 1, body: { ...going(u, now, along), lean: 5 * Math.sin(u * 24) * over(u, CLOWN.tada, CLOWN.tada + 0.1) * 0.5 }, arms: SIDES };
  const nose = R(HIPS, handTo(a, 'R', 0.62, 2.82, 94, 'fist'));
  const wig: ArmPose = { L: handTo(a, 'L', 0.1, 4.1, 120, 'flat'), R: handTo(a, 'R', 0.55, 4.1, 100, 'flat') };
  const plonk: ArmPose = { L: handTo(a, 'L', 0.2, 3.4, 90, 'flat'), R: handTo(a, 'R', 0.62, 3.5, 70, 'flat') };
  const bow: ArmPose = { L: handTo(a, 'L', 0.45, 2.1, 90, 'fist'), R: handTo(a, 'R', 0.66, 2.12, 90, 'fist') };
  a.arms = armsAt(u, [[0, { L: SIDES.L, R: { upper: 62, fore: 70, hand: 74, shape: 'fist' } }], [CLOWN.nose, nose], [CLOWN.nose + 0.1, nose], [CLOWN.wig - 0.16, wig], [CLOWN.wig, plonk], [CLOWN.bow - 0.04, bow], [CLOWN.bow + 0.06, bow], [CLOWN.tada + 0.08, TA_DA], [CLOWN.honk - 0.2, TA_DA], [CLOWN.honk, nose], [CLOWN.honk + 0.1, nose], [CLOWN.honk + 0.4, TA_DA]]);
  return a;
};
const clown: DarkArt = {
  id: 'clown',
  party: CLOWN.tada,
  hits: [{ u: CLOWN.nose, at: 0.62, y: 2.85 }, { u: CLOWN.wig, at: 0.85, y: 3.7 }, { u: CLOWN.honk, at: 0.62, y: 2.85 }],
  sticks: { nose: 1 },
  sprites: { nose: 'nose', wig: 'wig' },
  cam: () => shot(0, 4.4, 3.2, 2.12),
  scorer: (u, { now }) => clownScorer(u, now),
  victim(u, { now }) {
    // Takes it. Every honk knocks his head back.
    const honk = shudder(u, CLOWN.nose, 24, 9) + shudder(u, CLOWN.honk, 24, 9);
    const plonk = Math.max(0, shudder(u, CLOWN.wig, 22, 9));
    const squeeze = 1 + 0.35 * shudder(u, CLOWN.nose, 30, 6) + 0.45 * shudder(u, CLOWN.honk, 30, 6);
    return {
      at: 0.9, face: -1,
      body: { ...mixPose(idlePose(now), crouchPose(0.3), 0.5 + 0.5 * plonk), lean: 7 - 9 * honk },
      arms: armsAt(u, [[0.1, SIDES], [CLOWN.nose + 0.06, OUT_WIDE], [CLOWN.nose + 0.3, SIDES], [CLOWN.tada, SIDES], [CLOWN.tada + 0.3, both(16, 10, 8, 'relaxed')]]),
      wear: { nose: u >= CLOWN.nose ? squeeze : 0, wig: u >= CLOWN.wig ? 1 : 0, bowtie: pop(u, CLOWN.bow, 0.2) },
    };
  },
  place(u) {
    const s = clownScorer(u, 0);
    const l = handOf(s, 'L', 0.5);
    const r = handOf(s, 'R', 0.5);
    return {
      nose: u < CLOWN.nose ? held(s, 'R', 0.26, {}, 1.1) : null,
      wig: u > CLOWN.nose + 0.16 && u < CLOWN.wig ? { at: (l[0] + r[0]) / 2 + 0.1, y: (l[1] + r[1]) / 2 - 0.3, z: 0.5, w: 1.35 * pop(u, CLOWN.nose + 0.16, 0.14) } : null,
    };
  },
};

/* ── Baby Keeper ─────────────────────────────────────────────────────── */

const BABY = { stop: 0.36, plug: 0.72, rock: 0.86, go: 1.3 };
/** The pram: its wheels' line at y 0, `at` its middle. */
export const PRAM = { rim: 1.42, w: 1.05, d: 0.62, handle: [-1.62, 1.95] as [number, number], wheel: 0.44 };
export function pramAt(u: number): { at: number; tilt: number; roll: number } {
  const gone = Math.max(0, u - BABY.go);
  const at = track([[0, -1.7], [BABY.stop, 0.55]], u) + 0.2 * Math.sin(seg(u, BABY.rock, BABY.go) * Math.PI * 4) + 2.5 * (gone - 0.35 * (1 - Math.exp(-gone / 0.35)));
  return { at, tilt: 0.05 * Math.sin(seg(u, BABY.rock, BABY.go) * Math.PI * 4 + 0.6) + 0.05 * shudder(u, BABY.stop, 18, 7) + 0.012 * Math.sin(u * 30) * over(u, BABY.go, BABY.go + 0.3), roll: at / PRAM.wheel };
}
const babyScorer = (u: number, now: number): Act => {
  const p = pramAt(u);
  const along = (t: number) => pramAt(t).at + PRAM.handle[0] - 0.62 + 0.72 * over(t, BABY.stop + 0.06, BABY.plug - 0.06) * (1 - over(t, BABY.plug + 0.04, BABY.rock + 0.1));
  const a: Act = { at: along(u), z: 0.55, face: 1, body: { ...going(u, now, along), lean: 6 }, arms: SIDES };
  const grip = (dx: number, side: 'L' | 'R') => handTo(a, side, p.at + PRAM.handle[0] + dx, PRAM.handle[1], 92, 'fist');
  const push: ArmPose = { L: grip(-0.06, 'L'), R: grip(0.04, 'R') };
  const plug = R(push, handTo(a, 'R', p.at - 0.42, 2.55, 92, 'fist'));
  a.arms = armsAt(u, [[BABY.stop, push], [BABY.plug, plug], [BABY.plug + 0.08, plug], [BABY.rock + 0.12, push], [BABY.go + 0.1, push], [BABY.go + 0.35, { L: { upper: -132, fore: -168 + 24 * Math.sin(u * 12), hand: -176 + 34 * Math.sin(u * 12), shape: 'open' }, R: push.R }]]);
  return a;
};
const baby: DarkArt = {
  id: 'baby',
  party: undefined,
  hits: [{ u: BABY.plug, at: 0.2, y: 2.5 }],
  sprites: { dummy: 'dummy' },
  cam: (u) => shot(-0.35 + 0.5 * (pramAt(Math.max(u, BABY.go)).at - pramAt(BABY.go).at), 4.7, 3.05, 1.95),
  scorer: (u, { now }) => babyScorer(u, now),
  victim(u) {
    const p = pramAt(u);
    const { w, d, rim } = PRAM;
    const crying = u < BABY.plug;
    const bawl = crying ? 1 : 0;
    const fists: ArmPose = { L: { upper: -96, fore: -160 + 34 * Math.sin(u * 24), hand: -165, shape: 'fist' }, R: { upper: 96, fore: 160 + 34 * Math.sin(u * 24 + 1.5), hand: 165, shape: 'fist' } };
    const rimHold: ArmPose = { L: reachArm('L', 100, 350, -40, 'open'), R: reachArm('R', 396, 350, 40, 'open') };
    return {
      at: p.at + 0.12, y: rim - 2.02 + 0.06 * Math.abs(Math.sin(u * 13)) * bawl, z: 0, turn: p.tilt, face: -1,
      body: { ...STAND, lean: 4 * Math.sin(u * 20) * bawl },
      arms: mixArms(fists, rimHold, over(u, BABY.plug, BABY.plug + 0.2)),
      wear: { bonnet: 1, tears: bawl, dummy: crying ? 0 : pop(u, BABY.plug, 0.14) },
      inside: ([[-w, d], [w, d], [w, -d], [-w, -d]] as const).map(([x, z]): [number, number, number] => [p.at + x * Math.cos(p.tilt) + rim * Math.sin(p.tilt), rim * Math.cos(p.tilt) - x * Math.sin(p.tilt), z]),
      plate: [p.at + 0.1, 0.92, d + 0.1],
    };
  },
  place(u) {
    return { dummy: u > BABY.stop - 0.05 && u < BABY.plug ? held(babyScorer(u, 0), 'R', 0.34 * pop(u, BABY.stop - 0.05, 0.12), {}, 1.15) : null };
  },
};

/* ── Watch It Again ──────────────────────────────────────────────────── */

const TV = { stop: 0.36, on: 0.46, loop: 0.62, corn: 0.95 };
export const TV_BEATS = TV;
/** The telly on its trolley: where it is, and how it rocks as it stops. */
export const tvAt = (u: number) => ({ at: track([[0, -2.3], [TV.stop, 0.02]], u), tilt: 0.05 * shudder(u, TV.stop, 16, 6), on: u >= TV.on });
const tvScorer = (u: number, now: number): Act => {
  const along = (t: number) => tvAt(t).at - 1.78 - 0.08 * over(t, TV.stop, TV.stop + 0.2);
  const a: Act = { at: along(u), z: 0.2, face: 1, body: { ...going(u, now, along), lean: 9 * (1 - over(u, TV.stop, TV.stop + 0.2)) }, arms: SIDES };
  const push: ArmPose = { L: handTo(a, 'L', a.at + 0.72, 2.0, 92, 'flat'), R: handTo(a, 'R', a.at + 0.86, 2.1, 92, 'flat') };
  const press: ArmPose = { L: HIPS.L, R: { upper: 54, fore: 96, hand: 96, shape: 'fist' } };
  const eat = 0.5 + 0.5 * Math.sin((u - TV.corn) * 15);
  const munch: ArmPose = { L: reachArm('L', 214, 400, 76, 'curl'), R: mixArms({ L: SIDES.L, R: reachArm('R', 246, 356, 236, 'curl') }, { L: SIDES.L, R: reachArm('R', 300, 186, 214, 'curl') }, eat).R };
  a.arms = armsAt(u, [[TV.stop - 0.04, push], [TV.on, press], [TV.corn - 0.16, press], [TV.corn + 0.06, munch]]);
  return a;
};
const watch: DarkArt = {
  id: 'watchagain',
  party: undefined,
  sprites: { remote: 'remote', popcorn: 'popcorn', k1: 'kernel', k2: 'kernel', k3: 'kernel' },
  cam: () => shot(0, 5.3, 3.1, 2),
  scorer: (u, { now }) => tvScorer(u, now),
  victim(u, { now }) {
    // Each time it goes in he goes with it: eyes covered, a peek, and down on his knees.
    const n = Math.floor((u - TV.on) / TV.loop);
    const into = u > TV.on ? (u - TV.on) / TV.loop - n : 0;
    const wince = u > TV.on ? Math.sin(Math.PI * seg(into, 0.42, 0.95)) : 0;
    const down = over(u, TV.on + 2 * TV.loop + 0.2, TV.on + 2 * TV.loop + 0.5);
    const cover: ArmPose = { L: reachArm('L', 220, 128, 150, 'flat'), R: reachArm('R', 304, 120, -150, 'flat') };
    const look = both(30, 60, 70, 'open');
    return {
      at: 1.92, face: -1,
      body: { ...mixPose(mixPose(idlePose(now), crouchPose(0.45), wince), KNEEL, down), lean: 6 + 10 * wince },
      arms: u < TV.on ? ON_HEAD : mixArms(mixArms(look, cover, Math.min(1, wince * 1.6)), cover, down),
      wear: { tears: over(u, TV.on + TV.loop, TV.on + TV.loop + 0.1) },
    };
  },
  place(u) {
    const s = tvScorer(u, 0);
    const kernel = (i: number): Place | null => {
      const t = (u - TV.corn - 0.15 - i * 0.13) % 0.42;
      if (u < TV.corn + 0.15 + i * 0.13) return null;
      return { at: s.at + 0.05 + (i - 1) * 0.5 * t, y: 1.95 + 2.2 * t - 6 * t * t, z: 0.4, w: 0.12, rot: t * 20 };
    };
    return {
      remote: u > TV.stop && u < TV.corn - 0.04 ? held(s, 'R', 0.2, { rot: 1.45 }, 1) : null,
      popcorn: u >= TV.corn - 0.1 ? held(s, 'L', 0.62 * pop(u, TV.corn - 0.1, 0.16), {}, 0.75) : null,
      k1: kernel(0), k2: kernel(1), k3: kernel(2),
    };
  },
};

/* ── Kick Me ─────────────────────────────────────────────────────────── */

const KICK = { stick: 0.42, back: 0.6, boot: 1.16, ding: 1.92 };
const kickScorer = (u: number, now: number): Act => {
  const along = (t: number) => track([[0, -1.75], [KICK.stick - 0.05, -0.42], [KICK.stick + 0.06, -0.42], [KICK.back + 0.16, -1.25], [KICK.boot - 0.26, -1.25], [KICK.boot, -0.62]], t);
  const strike = strikePose(track([[KICK.boot - 0.36, 0.1], [KICK.boot, 0.8], [KICK.boot + 0.34, 1.5]], u));
  const kicking = over(u, KICK.boot - 0.34, KICK.boot - 0.22);
  // On tiptoe up to him; innocent as you like; then the boot.
  const tiptoe = u < KICK.stick ? 0.1 * Math.abs(Math.sin(u * 16)) : 0;
  const a: Act = { at: along(u), y: tiptoe, z: 0.25, face: 1, body: mixPose({ ...going(u, now, along), lean: u < KICK.stick ? 14 : 2 }, strike, kicking), arms: SIDES };
  const slap = R(SIDES, handTo(a, 'R', 0.62, 1.86, 92, 'open'));
  const whistle: ArmPose = { L: reachArm('L', 190, 480, 60, 'relaxed'), R: reachArm('R', 306, 480, -60, 'relaxed') };
  const swing = both(74, 60, 52, 'open');
  const shade: ArmPose = { L: HIPS.L, R: reachArm('R', 330, 62, -112, 'flat') };
  a.arms = armsAt(u, [[0, R(SIDES, { upper: 40, fore: 100, hand: 104, shape: 'flat' })], [KICK.stick, slap], [KICK.back, slap], [KICK.back + 0.12, whistle], [KICK.boot - 0.24, whistle], [KICK.boot - 0.06, swing], [KICK.boot + 0.2, swing], [KICK.boot + 0.42, shade]]);
  return a;
};
const kick: DarkArt = {
  id: 'kickme',
  party: KICK.boot,
  hits: [{ u: KICK.stick, at: 0.8, y: 1.85 }, { u: KICK.boot, at: 0.5, y: 1.35 }],
  sticks: { sign: 1 },
  sprites: { sign: 'sign', star: 'star' },
  // Up after him as he goes.
  cam: (u) => { const k = over(u, KICK.boot + 0.05, KICK.boot + 0.6); return shot(lerp(-0.05, 0.55, k), lerp(4.4, 5.4, k), lerp(3.1, 4, k), lerp(2, 3, k)); },
  scorer: (u, { now }) => kickScorer(u, now),
  victim(u, { now }) {
    const t = Math.max(0, u - KICK.boot);
    const puzzled = over(u, KICK.stick + 0.12, KICK.back + 0.1);
    const jolt = shudder(u, KICK.stick, 22, 8);
    if (t === 0) {
      return {
        at: 0.88, face: 1,
        body: { ...mixPose(idlePose(now), SLUMP, 0.6), lean: 10 - 3 * puzzled + 8 * jolt },
        arms: armsAt(u, [[KICK.stick + 0.1, ON_HEAD], [KICK.back + 0.1, { L: reachArm('L', 150, 420, 20, 'relaxed'), R: reachArm('R', 352, 60, 214, 'curl') }]]),
        wear: { sign: u >= KICK.stick ? 1 : 0 },
      };
    }
    // Over the stand: up, turning, smaller.
    if (t > 0.74) return { at: 90, face: 1, body: STAND, arms: FLAIL, plate: [90, 0, 0] };
    const mid: [number, number] = [0.9 + 4.9 * t, 1.6 + 5 * t - 1.3 * t * t];
    const turn = 8.6 * t;
    return {
      at: mid[0] - 1.5 * Math.sin(turn), y: mid[1] - 1.5 * Math.cos(turn), z: -21 * t, turn, face: 1,
      body: { ...STAND, hipL: 30 + 30 * Math.sin(t * 20), kneeL: 40, hipR: -20 - 30 * Math.sin(t * 20), kneeR: 50, lean: 0 },
      arms: FLAIL, wear: { sign: 1 },
      plate: [mid[0], mid[1] + 1.6, -21 * t],
    };
  },
  place(u) {
    const s = kickScorer(u, 0);
    const ding = u - KICK.ding;
    return {
      sign: u < KICK.stick ? held(s, 'R', 0.86, { rot: 0.12 }, 0.9) : null,
      star: ding > 0 && ding < 0.55 ? { at: 4.6, y: 5.0, z: -15.5, w: 4.2 * Math.sin(Math.PI * seg(ding, 0, 0.55)), rot: ding * 3 } : null,
    };
  },
};

export const DARK_ARTS: Record<string, DarkArt> = Object.fromEntries([funeral, selfie, tissue, eyeTest, nap, shower, crime, clown, baby, watch, kick].map((art) => [art.id, art]));
