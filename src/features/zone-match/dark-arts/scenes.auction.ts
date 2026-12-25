/** The Dark Arts of the auction: a player won in the room, a goal in a league match, the title on the podium. */

import { STAND, crouchPose, idlePose, mixArms, mixPose, reachArm, runPose, strikePose, type ArmPose } from '../zoneMatch.fullBody';
import { lerp, seg, smooth } from '../zoneMatch3d.script';
import { handTo, over, pop, shudder, track, type Act, type DarkArt, type Place } from './kit';
import { FLAIL, HIPS, ON_HEAD, OUT_WIDE, PLEAD, R, SIDES, SLUMP, armsAt, both, going, held, kneeling, shot, thrown } from './poses';

/** The same scatter every time. */
const rand = (i: number, n = 1) => { const v = Math.sin((i + 1) * 12.9898 + n * 78.233) * 43758.5453; return v - Math.floor(v); };

/* ── Money Rain ──────────────────────────────────────────────────────── */

const RAIN = { first: 0.24, every: 0.066, notes: 24, fly: 0.62, knees: 0.82 };
const rainScorer = (u: number, now: number): Act => {
  const along = (t: number) => track([[0, -1.75], [0.22, -1.12]], t);
  const laugh = 4 * Math.sin(u * 23) * over(u, 0.9, 1.1);
  const a: Act = { at: along(u), z: 0.2, face: 1, body: { ...going(u, now, along), lean: -5 * over(u, 0.2, 0.4) + laugh }, arms: SIDES };
  // Off the top of the pile with a thumb, one after the other.
  const p = (Math.max(0, u - RAIN.first) / (RAIN.every * 2)) % 1;
  const off = p < 0.45 ? smooth(p / 0.45) : 1 - smooth((p - 0.45) / 0.55);
  const pile = reachArm('L', 250, 366, 104, 'flat');
  const flick = mixArms({ L: pile, R: reachArm('R', 300, 330, -100, 'flat') }, { L: pile, R: { upper: 112, fore: 146, hand: 132, shape: 'flat' } }, off);
  a.arms = armsAt(u, [[0.04, SIDES], [RAIN.first - 0.02, { L: pile, R: reachArm('R', 300, 330, -100, 'flat') }], [RAIN.first + 0.04, flick]]);
  return a;
};
const moneyRain: DarkArt = {
  id: 'moneyrain',
  party: undefined,
  sprites: { stack: 'stack', ...Object.fromEntries(Array.from({ length: RAIN.notes }, (_, i) => [`n${i}`, 'cash' as const])) },
  cam: () => shot(0.02, 4.5, 3.15, 2.05),
  scorer: (u, { now }) => rainScorer(u, now),
  victim(u, { now }) {
    const down = over(u, RAIN.knees, RAIN.knees + 0.3);
    const flinch = over(u, 0.4, 0.5) * (1 - over(u, 0.7, RAIN.knees));
    const grab = Math.sin(u * 19);
    // On his knees for it. All of it.
    const scrabble: ArmPose = { L: reachArm('L', 178 + 26 * grab, 520, 30, 'curl'), R: reachArm('R', 356 - 30 * grab, 524, 24, 'curl') };
    return {
      at: 1.02, face: -1,
      body: down > 0 ? { ...kneeling(down, 24), lean: 26 * down + 4 * grab * down } : { ...mixPose(idlePose(now), SLUMP, 0.5), lean: 6 - 12 * flinch },
      arms: armsAt(u, [[0.36, SIDES], [0.5, PLEAD], [RAIN.knees, OUT_WIDE], [RAIN.knees + 0.28, scrabble]]),
      wear: { cashface: u > 0.7 ? 1 : 0 },
    };
  },
  place(u) {
    const s = rainScorer(u, 0);
    const out: Record<string, Place | null> = { stack: u > 0.08 ? held(s, 'L', 0.74 * pop(u, 0.08, 0.14), { rot: -0.12 }, 0.8) : null };
    for (let i = 0; i < RAIN.notes; i += 1) {
      const t = u - RAIN.first - 0.05 - i * RAIN.every;
      if (t < 0) { out[`n${i}`] = null; continue; }
      const life = RAIN.fly + 0.4 * rand(i, 2);
      const k = Math.min(1, t / life);
      const to = 0.25 + 1.9 * rand(i, 3);
      const [at, y] = thrown(k, [-0.42, 3.0], [to, 0.08], 1.35 + 0.7 * rand(i, 4));
      const down = k >= 1;
      out[`n${i}`] = {
        at: at + (down ? 0 : 0.12 * Math.sin(t * 11 + i)), y, z: down ? 0.35 + 0.7 * rand(i, 5) : 0.55, w: 0.72,
        rot: down ? 0.7 * (rand(i, 6) - 0.5) : Math.sin(t * 9 + i * 2) * 0.9, sx: down ? 1 : 0.55 + 0.45 * Math.cos(t * 15 + i), sy: down ? 0.5 : 1,
      };
    }
    return out;
  },
};

/* ── Empty Pockets ───────────────────────────────────────────────────── */

const POCKET = { grab: 0.26, out: 0.42, moth: 0.56, shrug: 0.9 };
const pocketScorer = (u: number, now: number): Act => {
  const along = (t: number) => track([[0, -1.6], [POCKET.grab - 0.04, -0.62], [POCKET.out + 0.08, -0.78], [POCKET.moth + 0.16, -1.3]], t);
  const bend = over(u, 0.08, POCKET.grab) * (1 - over(u, POCKET.out + 0.08, POCKET.moth + 0.14));
  const laugh = 5 * Math.sin(u * 24) * over(u, POCKET.shrug + 0.2, POCKET.shrug + 0.35);
  const a: Act = { at: along(u), z: 0.3, face: 1, body: { ...mixPose(going(u, now, along), crouchPose(0.55), bend), lean: 16 * bend + laugh }, arms: SIDES };
  const reach: ArmPose = { L: handTo(a, 'L', 0.5, 1.2, 80, 'curl'), R: handTo(a, 'R', 0.98, 1.2, 80, 'curl') };
  const pull: ArmPose = { L: handTo(a, 'L', 0.08, 1.32, 60, 'fist'), R: handTo(a, 'R', 0.5, 1.4, 60, 'fist') };
  const watch: ArmPose = { L: HIPS.L, R: { upper: 96, fore: 140, hand: 146, shape: 'point' } };
  a.arms = armsAt(u, [[0.06, SIDES], [POCKET.grab, reach], [POCKET.out, pull], [POCKET.shrug - 0.12, watch], [POCKET.shrug + 0.24, watch], [POCKET.shrug + 0.42, { L: HIPS.L, R: { upper: 82, fore: 92, hand: 92, shape: 'point' } }]]);
  return a;
};
const emptyPockets: DarkArt = {
  id: 'emptypockets',
  party: undefined,
  hits: [{ u: POCKET.out, at: 0.62, y: 1.25 }],
  sprites: { moth: 'moth', coin: 'coin' },
  cam: () => shot(0.02, 4.4, 3.1, 1.98),
  scorer: (u, { now }) => pocketScorer(u, now),
  victim(u, { now }) {
    const jolt = shudder(u, POCKET.out, 26, 8);
    const look = over(u, POCKET.moth, POCKET.moth + 0.2) * (1 - over(u, 1.2, 1.4));
    return {
      at: 0.86, face: -1,
      body: { ...mixPose(idlePose(now), SLUMP, 0.5 + 0.5 * over(u, 1.1, 1.4)), lean: 4 + 10 * look + 8 * jolt },
      arms: armsAt(u, [[0.12, SIDES], [POCKET.grab, both(118, 150, 150, 'open')], [POCKET.moth, both(118, 150, 150, 'open')], [0.86, both(30, 96, 92, 'open')], [1.24, both(30, 96, 92, 'open')], [1.44, ON_HEAD]]),
      wear: { pockets: pop(u, POCKET.out, 0.16) },
    };
  },
  place(u) {
    const t = u - POCKET.moth;
    const c = u - POCKET.out - 0.02;
    // One coin was all there was; it rolls off too.
    const drop = seg(c, 0, 0.3);
    return {
      moth: t > 0 ? { at: 0.34 - 0.5 * t + 0.26 * Math.sin(t * 8), y: 1.35 + 2.1 * t + 0.16 * Math.sin(t * 15), z: 0.9, w: 0.95 * pop(t, 0, 0.18), rot: 0.4 * Math.sin(t * 8) } : null,
      coin: c > 0 ? { at: 0.3 - 0.2 * drop - 1.1 * Math.max(0, c - 0.3), y: Math.max(0.13, 1.2 - 12 * c * c), z: 0.9, w: 0.34, rot: -9 * c } : null,
    };
  },
};

/* ── Hammer Time ─────────────────────────────────────────────────────── */

const HAMMER = { up: 0.3, one: 0.5, back: 0.76, two: 0.96, rest: 1.3 };
/** The gavel: where it is gripped, and its angle (0: head up, + over towards the victim). */
const hammerAt = (u: number) => ({
  angle: track([[0, -0.7], [HAMMER.up, -1.1], [HAMMER.one, 1.32], [HAMMER.one + 0.08, 1.32], [HAMMER.back, -0.9], [HAMMER.two, 1.86], [HAMMER.two + 0.14, 1.86], [HAMMER.rest, -0.75]], u),
  at: track([[0, -1.15], [HAMMER.up, -1.0], [HAMMER.one, -0.5], [HAMMER.one + 0.08, -0.5], [HAMMER.back, -0.95], [HAMMER.two, -0.52], [HAMMER.two + 0.14, -0.52], [HAMMER.rest, -0.98]], u),
  y: track([[0, 2.2], [HAMMER.up, 3.05], [HAMMER.one, 2.9], [HAMMER.one + 0.08, 2.9], [HAMMER.back, 3.1], [HAMMER.two, 2.42], [HAMMER.two + 0.14, 2.42], [HAMMER.rest, 2.05]], u),
});
const hammerScorer = (u: number, now: number): Act => {
  const h = hammerAt(u);
  const slam = over(u, HAMMER.up, HAMMER.one) * (1 - over(u, HAMMER.one + 0.08, HAMMER.back)) + over(u, HAMMER.back, HAMMER.two) * (1 - over(u, HAMMER.two + 0.14, HAMMER.rest));
  const a: Act = { at: -1.3, z: 0.3, face: 1, y: 0.16 * Math.sin(Math.PI * seg(u, HAMMER.back, HAMMER.two)), body: { ...mixPose(idlePose(now), crouchPose(0.3), slam), lean: -9 + 20 * slam + 9 * over(u, HAMMER.two + 0.14, HAMMER.rest) }, arms: SIDES };
  a.arms = { L: handTo(a, 'L', h.at - 0.1, h.y - 0.12, 90, 'fist'), R: handTo(a, 'R', h.at + 0.06 * Math.sin(h.angle), h.y + 0.12, 90, 'fist') };
  if (u > HAMMER.rest) a.arms = armsAt(u, [[HAMMER.rest, a.arms], [HAMMER.rest + 0.2, { L: a.arms.L, R: HIPS.R }]]);
  return a;
};
const hammerSquash = (u: number) => track([[HAMMER.one, 1], [HAMMER.one + 0.05, 0.66], [HAMMER.two, 0.74], [HAMMER.two + 0.05, 0.34], [1.3, 0.4]], u) + 0.09 * shudder(u, HAMMER.one + 0.05, 30, 8) + 0.07 * shudder(u, HAMMER.two + 0.05, 26, 5);
const hammerTime: DarkArt = {
  id: 'hammertime',
  party: undefined,
  hits: [{ u: HAMMER.one, at: 0.78, y: 3.1 }, { u: HAMMER.two, at: 0.8, y: 2.1 }],
  sprites: { gavel: 'gavel', s1: 'dizzy', s2: 'dizzy', s3: 'dizzy' },
  cam: () => shot(-0.08, 4.6, 3.35, 2.2),
  scorer: (u, { now }) => hammerScorer(u, now),
  victim(u, { now }) {
    const hurt = over(u, HAMMER.one, HAMMER.one + 0.06);
    return {
      at: 0.88, face: -1, squash: hammerSquash(u),
      body: { ...idlePose(now), lean: 5 + 5 * Math.sin(u * 8) * hurt },
      arms: armsAt(u, [[0.1, SIDES], [HAMMER.up + 0.06, PLEAD], [HAMMER.one, PLEAD], [HAMMER.one + 0.08, OUT_WIDE], [HAMMER.two + 0.1, OUT_WIDE], [HAMMER.two + 0.3, both(60, 70, 80, 'open')]]),
    };
  },
  place(u) {
    const h = hammerAt(u);
    const top = 3.3 * hammerSquash(u) + 0.25;
    const star = (i: number): Place | null => {
      const a = u * 6 + (i * Math.PI * 2) / 3;
      return u < HAMMER.one + 0.1 ? null : { at: 0.86 + 0.72 * Math.cos(a), y: top + 0.14 * Math.sin(a), z: 0.5 * Math.sin(a), w: 0.36, rot: u * 4 };
    };
    // (Drawn head up, gripped a third of the way up the handle.)
    const reach = 0.82;
    return { gavel: { at: h.at + reach * Math.sin(h.angle), y: h.y + reach * Math.cos(h.angle), z: 0.42, w: 1.5, rot: h.angle }, s1: star(0), s2: star(1), s3: star(2) };
  },
};

/* ── Bench Dance ─────────────────────────────────────────────────────── */

const BENCH_AT = 1.25;
const SIT = { ...STAND, hipL: 82, kneeL: 84, ankleL: 0, hipR: 78, kneeR: 82, ankleR: 0, lean: 24 };
const benchScorer = (u: number, now: number): Act => {
  const along = (t: number) => track([[0, -2.1], [0.24, -0.85]], t);
  const on = over(u, 0.2, 0.32);
  // Straight arms across, hips the other way.
  const swing = Math.sin((u - 0.2) * 14.5);
  const a: Act = {
    at: along(u), z: 0.55, y: 0.07 * Math.abs(Math.cos((u - 0.2) * 14.5)) * on, face: 1,
    body: { ...mixPose(going(u, now, along), crouchPose(0.3), on), lean: 5 * swing * on },
    arms: SIDES,
  };
  a.body.bodyX = -26 * swing * on;
  const across = (s: number): ArmPose => ({ L: { upper: 6 + 42 * s, fore: 4 + 46 * s, hand: 2 + 46 * s, shape: 'fist' }, R: { upper: -6 + 42 * s, fore: -4 + 46 * s, hand: -2 + 46 * s, shape: 'fist' } });
  a.arms = mixArms(SIDES, across(swing), on);
  return a;
};
const benchDance: DarkArt = {
  id: 'benchdance',
  party: 0.24,
  sprites: { bench: 'bench' },
  cam: () => shot(0.1, 4.8, 3.05, 1.85),
  scorer: (u, { now }) => benchScorer(u, now),
  victim(u) {
    const sob = 3 * Math.sin(u * 16);
    const cover: ArmPose = { L: reachArm('L', 206, 150, 160, 'open'), R: reachArm('R', 300, 140, -160, 'open') };
    return { at: BENCH_AT + 0.05, y: -0.5, z: -0.1, face: -1, body: { ...SIT, lean: 24 + sob }, arms: armsAt(u, [[0.18, both(18, 70, 60, 'relaxed')], [0.42, cover]]) };
  },
  place: () => ({ bench: { at: BENCH_AT + 0.25, y: 1.44, z: -1.3, w: 3.7 } }),
};

/* ── Alarm Clock ─────────────────────────────────────────────────────── */

const ALARM = { in: 0.3, ring: 0.42, land: 0.84 };
const alarmScorer = (u: number, now: number): Act => {
  const along = (t: number) => track([[0, -1.9], [ALARM.in, -0.82]], t);
  const ringing = over(u, ALARM.ring - 0.02, ALARM.ring + 0.04);
  const a: Act = { at: along(u), y: u < ALARM.in ? 0.08 * Math.abs(Math.sin(u * 22)) : 0, z: 0.25, face: 1, body: { ...going(u, now, along), lean: 12 - 4 * ringing + 1.5 * Math.sin(u * 60) * ringing }, arms: SIDES };
  const hold = handTo(a, 'R', 0.14, 3.12 + 0.03 * Math.sin(u * 90) * ringing, 60, 'fist');
  const carry = R(SIDES, { upper: 60, fore: 112, hand: 116, shape: 'fist' });
  a.arms = armsAt(u, [[0.05, carry], [ALARM.in + 0.04, { L: reachArm('L', 214, 178, 60, 'point'), R: hold }], [ALARM.ring, { L: reachArm('L', 214, 178, 60, 'point'), R: hold }], [ALARM.ring + 0.12, { L: HIPS.L, R: hold }]]);
  return a;
};
const alarmClock: DarkArt = {
  id: 'alarmclock',
  party: undefined,
  hits: [{ u: ALARM.ring, at: 0.25, y: 3.3 }],
  sprites: { clock: 'clock', ring: 'ring', z1: 'zed', z2: 'zed' },
  cam: () => shot(0.02, 4.4, 3.4, 2.3),
  scorer: (u, { now }) => alarmScorer(u, now),
  victim(u) {
    const up = seg(u, ALARM.ring, ALARM.land);
    const awake = over(u, ALARM.ring, ALARM.ring + 0.06);
    const shake = Math.sin(u * 62) * awake;
    return {
      at: 1.0 + 0.28 * smooth(up), y: 1.05 * 4 * up * (1 - up), face: -1,
      body: { ...mixPose({ ...STAND, lean: 13 + 2 * Math.sin(u * 3) }, up > 0 && up < 1 ? runPose(u * 3.4, 1) : crouchPose(0.5), awake), lean: lerp(14, -9, awake) + 2 * shake },
      arms: armsAt(u, [[ALARM.ring, both(8, 4, 2, 'relaxed')], [ALARM.ring + 0.08, FLAIL], [ALARM.land, FLAIL], [ALARM.land + 0.16, ON_HEAD]]),
      wear: { nightcap: 1 },
    };
  },
  place(u) {
    const s = alarmScorer(u, 0);
    const on = u >= ALARM.ring;
    const zed = (i: number): Place | null => {
      const t = u + 0.35 - i * 0.3;
      return on || t < 0 ? null : { at: 0.55 - 0.35 * t, y: 3.35 + 0.9 * t, z: 0.6, w: 0.34 + 0.2 * t };
    };
    const clock = held(s, 'R', 1.05, { rot: on ? 0.16 * Math.sin(u * 85) : 0.1 }, 1);
    return { clock: { ...clock, y: clock.y + 0.38 }, ring: on ? { at: clock.at, y: clock.y + 0.4, z: 0.2, w: 2.1 + 0.35 * Math.sin(u * 40), o: 0.95 } : null, z1: zed(0), z2: zed(1) };
  },
};

/* ── Trophy Tease ────────────────────────────────────────────────────── */

const TEASE = { offer: 0.4, reach: 0.68, yank: 0.8, again: 1.2, reach2: 1.46, yank2: 1.56, turn: 1.95, down: 1.72 };
const teaseScorer = (u: number, now: number): Act => {
  const away = u > TEASE.turn;
  const a: Act = { at: -1.05 - 0.15 * over(u, TEASE.turn, TEASE.turn + 0.3), y: 0.14 * Math.abs(Math.sin((u - TEASE.turn) * 7)) * (away ? 1 : 0), z: 0.2, face: 1, body: { ...idlePose(now), lean: 0 }, arms: SIDES };
  const out = (over(u, 0.14, TEASE.offer) - over(u, TEASE.yank - 0.04, TEASE.yank + 0.08)) + (over(u, TEASE.yank + 0.2, TEASE.again) - over(u, TEASE.yank2 - 0.04, TEASE.yank2 + 0.08));
  a.body = { ...a.body, lean: 12 * out - 7 * (1 - out) + (u > TEASE.yank2 ? 4 * Math.sin(u * 22) : 0) };
  const offer = R(HIPS, { upper: 72, fore: 90, hand: 100, shape: 'fist' });
  const high: ArmPose = { L: HIPS.L, R: { upper: 176, fore: 184, hand: 184, shape: 'fist' } };
  const hug: ArmPose = { L: reachArm('L', 262, 380, 110, 'flat'), R: reachArm('R', 300, 330, 190, 'fist') };
  a.arms = armsAt(u, [[0.1, hug], [TEASE.offer, offer], [TEASE.yank - 0.03, offer], [TEASE.yank + 0.07, high], [TEASE.yank + 0.2, high], [TEASE.again, offer], [TEASE.yank2 - 0.03, offer], [TEASE.yank2 + 0.07, high], [TEASE.turn + 0.7, high], [TEASE.turn + 0.95, hug]]);
  return a;
};
const trophyTease: DarkArt = {
  id: 'trophytease',
  party: TEASE.yank2,
  sprites: { trophy: 'trophy', heart: 'heart' },
  cam: () => shot(-0.05, 4.6, 3.5, 2.35),
  scorer: (u, { now }) => teaseScorer(u, now),
  victim(u, { now }) {
    const lunge = (r: number, y: number) => over(u, r - 0.16, y) * (1 - over(u, y + 0.06, y + 0.3));
    const fall = over(u, TEASE.down, TEASE.down + 0.26);
    const go = Math.max(lunge(TEASE.reach, TEASE.yank), lunge(TEASE.reach2, TEASE.yank2));
    const grab: ArmPose = { L: { upper: 58, fore: 88, hand: 92, shape: 'open' }, R: { upper: 74, fore: 98, hand: 100, shape: 'open' } };
    return {
      at: 1.18 - 0.42 * go - 0.12 * fall, face: -1,
      body: { ...mixPose(mixPose(idlePose(now), crouchPose(0.25), go), kneeling(1), fall), lean: lerp(3 + 20 * go, 16, fall) },
      arms: armsAt(u, [[TEASE.offer - 0.1, SIDES], [TEASE.reach, grab], [TEASE.yank + 0.05, grab], [TEASE.again, both(24, 40, 40, 'open')], [TEASE.reach2, grab], [TEASE.yank2 + 0.05, grab], [TEASE.down + 0.2, PLEAD], [2.3, PLEAD], [2.55, ON_HEAD]]),
      wear: { tears: over(u, TEASE.down + 0.1, TEASE.down + 0.2) },
    };
  },
  place(u) {
    const s = teaseScorer(u, 0);
    const kiss = u - TEASE.turn - 1;
    const cup = held(s, 'R', 1.12, { rot: 0.12 * Math.sin(u * 9) }, 0.8);
    return { trophy: { ...cup, y: cup.y + 0.46, z: 0.6 }, heart: kiss > 0 && kiss < 0.9 ? { at: -0.6 + 0.3 * kiss, y: 3.4 + 1.1 * kiss, z: 0.8, w: 0.44 * pop(kiss, 0), o: 1 - seg(kiss, 0.6, 0.9) } : null };
  },
};

/* ── Podium Kick ─────────────────────────────────────────────────────── */

/** The podium (DarkArtProps draws it): each step's middle, its height, its width. */
export const PODIUM = { first: { at: -0.45, h: 1.25 }, second: { at: 1.3, h: 0.72 }, third: { at: -2.2, h: 0.45 }, w: 1.7, d: 1.3 } as const;
const PUNT = { look: 0.45, boot: 0.92, land: 1.5 };
const puntScorer = (u: number, now: number): Act => {
  const strike = strikePose(track([[PUNT.boot - 0.36, 0.1], [PUNT.boot, 0.8], [PUNT.boot + 0.34, 1.5]], u));
  const kicking = over(u, PUNT.boot - 0.34, PUNT.boot - 0.22) * (1 - over(u, PUNT.boot + 0.36, PUNT.boot + 0.56));
  const joy = over(u, PUNT.boot + 0.6, PUNT.boot + 0.75);
  const a: Act = { at: PODIUM.first.at + 0.18 * kicking, y: PODIUM.first.h + 0.16 * Math.abs(Math.sin(u * 8)) * joy, z: 0.1, face: 1, body: mixPose({ ...idlePose(now), lean: 8 * over(u, 0.3, PUNT.look) * (1 - joy) }, strike, kicking), arms: SIDES };
  const cup: ArmPose = { L: { upper: -168, fore: 180, hand: 180, shape: 'fist' }, R: { upper: 150, fore: 172, hand: 176, shape: 'fist' } };
  const hold: ArmPose = { L: { upper: -168, fore: 180, hand: 180, shape: 'fist' }, R: HIPS.R };
  a.arms = armsAt(u, [[0.2, cup], [PUNT.look, hold], [PUNT.boot + 0.5, hold], [PUNT.boot + 0.72, cup]]);
  return a;
};
const podiumKick: DarkArt = {
  id: 'podiumkick',
  party: PUNT.boot,
  hits: [{ u: PUNT.boot, at: 0.75, y: 2.0 }, { u: PUNT.land, at: 3.3, y: 0.4 }],
  sprites: { trophy: 'trophy', dust: 'dirt', s1: 'dizzy', s2: 'dizzy' },
  cam: (u) => { const k = over(u, PUNT.boot, PUNT.boot + 0.45); return shot(lerp(0.35, 1.45, k), lerp(4.8, 7.4, k), 3.7, 2.55); },
  scorer: (u, { now }) => puntScorer(u, now),
  victim(u, { now }) {
    const { at, h } = PODIUM.second;
    if (u < PUNT.boot) {
      return { at, y: h, face: 1, body: { ...idlePose(now), lean: 2 }, arms: armsAt(u, [[0, both(24, 20, 10, 'relaxed')], [0.2, { L: SIDES.L, R: { upper: 140, fore: 168 + 22 * Math.sin(u * 13), hand: 172, shape: 'open' } }]]) };
    }
    // Off the step, over and over, and flat on his face.
    const k = seg(u, PUNT.boot, PUNT.land);
    const turn = 1.52 * smooth(k) + 2 * Math.PI * smooth(k);
    const [mx, my] = thrown(k, [at + 0.1, h + 1.6], [3.7, 0.78], 1.1);
    const twitch = 16 * Math.max(0, shudder(u, PUNT.land, 18, 5));
    const flat = k >= 1;
    return {
      at: flat ? 3.7 - 1.5 : mx - 1.5 * Math.sin(turn), y: flat ? 0.72 + 0.12 * Math.max(0, shudder(u, PUNT.land, 20, 7)) : my - 1.5 * Math.cos(turn), z: 0.35, turn, face: 1,
      body: { ...STAND, hipL: -30 - twitch, kneeL: 30, hipR: 22 + twitch, kneeR: 50, lean: 0 },
      arms: flat ? both(120, 150, 150, 'open') : FLAIL,
      plate: flat ? [3.3, 1.9, 0.4] : undefined,
    };
  },
  place(u) {
    const s = puntScorer(u, 0);
    const cup = held(s, 'L', 1.0, { rot: 0.1 * Math.sin(u * 7) }, 0.8);
    const t = u - PUNT.land;
    const star = (i: number): Place | null => (t < 0.1 ? null : { at: 3.65 + 0.5 * Math.cos(u * 6 + i * Math.PI), y: 1.35 + 0.12 * Math.sin(u * 6 + i * Math.PI), z: 0.8, w: 0.34, rot: u * 4 });
    return { trophy: { ...cup, y: cup.y + 0.42, z: 0.05 }, dust: t > 0 && t < 0.6 ? { at: 3.4, y: 0.35, z: 0.9, w: 2.4 * (0.5 + t), o: 1 - t / 0.6 } : null, s1: star(0), s2: star(1) };
  },
};

export const AUCTION_ARTS: DarkArt[] = [moneyRain, emptyPockets, hammerTime, benchDance, alarmClock, trophyTease, podiumKick];
