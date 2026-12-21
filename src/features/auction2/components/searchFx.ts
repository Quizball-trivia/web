import {
  ANKLE_Y,
  ARM,
  FOOT,
  FULL_W,
  HIP_X,
  HIP_Y,
  KNEE_Y,
  GROUND_Y,
  STAND,
  armJoints,
  bootPoint,
  footAt,
  idlePose,
  mixArms,
  mixPose,
  reachArm,
  runPose,
  type ArmPose,
  type FullBodyPose,
} from '@/features/zone-match/zoneMatch.fullBody';
import { ARMS_BID, ARMS_DOWN, paddleRaise } from './AuctionRoom';

/** The search room's animations; each can be switched on alone (the dev page compares them). */
export interface SearchFx {
  /** Waiting managers play with their paddle now and then. */
  fidget?: boolean;
  /** Now and then one manager does keepy-uppies: paddle, boots, knee, head, chest. */
  juggle?: boolean;
  /** Managers walk in from the side, their lamp comes on and they wave; the gavel taps, the count flips. */
  walkIn?: boolean;
  /** Managers left waiting a while pass a ball between them. */
  pass?: boolean;
}

export const SEARCH_FX_KEYS = ['fidget', 'juggle', 'walkIn', 'pass'] as const satisfies readonly (keyof SearchFx)[];
/** What the real search room plays. */
export const DEFAULT_FX: SearchFx = { fidget: true, juggle: true, walkIn: true, pass: true };

const clamp01 = (k: number) => Math.min(1, Math.max(0, k));
const smooth = (k: number) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
/** In over `rise` seconds from 0, out over `fall` seconds before `end`. */
const envelope = (t: number, end: number, rise = 0.25, fall = 0.3) => smooth(t / rise) * (1 - smooth((t - (end - fall)) / fall));
/** 0 → 1 → 0 between t0 and t1, easing in and out. */
const bell = (t: number, t0: number, t1: number) => Math.sin(Math.PI * clamp01((t - t0) / (t1 - t0))) ** 2;

export function hash(n: number): number {
  let h = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}

/** The same arms seen in a mirror: for a figure drawn flipped that should still hold the paddle on the same side. */
export function mirrorArms(arms: ArmPose): ArmPose {
  const flip = (a: ArmPose['L']): ArmPose['L'] => ({ ...a, upper: -a.upper, fore: -a.fore, hand: -a.hand });
  return { L: flip(arms.R), R: flip(arms.L) };
}

/* ── fidgets ───────────────────────────────────────────────────────── */

/** The paddle held up at the chest, face out. */
const ARMS_CHEST: ArmPose = { L: ARMS_DOWN.L, R: { upper: 14, fore: 160, hand: 178, shape: 'fist' } };
/** The paddle laid across the body, its face over the open left palm. */
const ARMS_PALM: ArmPose = {
  L: reachArm('L', 175, 500, 90, 'open'),
  R: reachArm('R', 320, 420, -62, 'fist'),
};
/** The left fist brought up to the chin, elbow low in front of the belly. */
export const ARMS_WATCH: ArmPose = { L: reachArm('L', 236, 300, 168, 'fist'), R: ARMS_DOWN.R };

const FIDGET_SECONDS = [1.3, 1.7, 1.5, 1.9] as const;

export interface SeatMove {
  /** Legs and hips; the idle sway when absent. */
  pose?: FullBodyPose;
  arms: ArmPose;
  /** Extra turn of the paddle in the hand, in degrees. */
  spin?: number;
}

/** What a waiting manager does with his hands `seconds` into the search, if anything. */
export function fidgetAt(seconds: number, seat: number, rest: ArmPose = ARMS_DOWN): SeatMove | null {
  const period = 4.8 + (hash(seat + 11) % 6) * 0.55;
  const shifted = seconds + (hash(seat + 3) % 1000) / 1000 * period;
  const cycle = Math.floor(shifted / period);
  const t = shifted - cycle * period - 0.6;
  const kind = hash(seat * 31 + cycle) % 4;
  const length = FIDGET_SECONDS[kind];
  if (t < 0 || t >= length) return null;
  const on = envelope(t, length);
  switch (kind) {
    // Twirls the paddle a full turn at the chest.
    case 0: return { arms: mixArms(rest, ARMS_CHEST, on), spin: -360 * smooth((t - 0.25) / 0.75) };
    // Taps it on his palm, three times.
    case 1: {
      const tap = Math.max(0, Math.sin(Math.max(0, t - 0.3) * Math.PI * 5)) * 14 * on;
      const arms = mixArms(rest, ARMS_PALM, on);
      return { arms: { ...arms, R: { ...arms.R, hand: arms.R.hand - tap, fore: arms.R.fore - tap * 0.4 } } };
    }
    // A practice bid: up quick, and down.
    case 2: return { arms: mixArms(rest, ARMS_BID, 0.85 * paddleRaise(t * 1.2, false)) };
    // Strokes his chin, thinking.
    default: return { arms: mixArms(rest, { L: ARMS_WATCH.L, R: rest.R }, on), pose: { ...idlePose(seconds, seat * 1.7), lean: -4 * on } };
  }
}

/* ── keepy-uppies ──────────────────────────────────────────────────── */

export const BALL_R = 58;
type Pt = [number, number];
const BODY_X = -10;
const BODY_Y = STAND.bodyY + 4;
const THIGH = KNEE_Y - HIP_Y;

/** The paddle held out flat to the side, face up, for bouncing the ball on. */
const TRAY = { upper: 35, fore: 82, hand: 90, shape: 'fist' } as const;
/** The paddle held out to the side for balance. */
const PADDLE_OUT = { upper: 78, fore: 112, hand: 146, shape: 'fist' } as const;
const BALANCE_L = { upper: -30, fore: -26, hand: -22, shape: 'open' } as const;
const WIDE_L = { upper: -52, fore: -60, hand: -64, shape: 'open' } as const;
const HOLD_L = reachArm('L', 200, 445, 90, 'open');
const CATCH_L = reachArm('L', 190, 400, 90, 'open');
/** The top of the head (upper-body art units, standing): where a header meets the ball. */
const HEAD_TOP: Pt = [250, 26];
/** In front of the chest. */
const CHEST: Pt = [250, 372];

type Part = 'paddle' | 'footL' | 'footR' | 'knee' | 'head' | 'chest';
type Touch = { at: number; part: Part; h: number };

/**
 * The routine, touch by touch: the ball bounced on the paddle, then left, right, left, right on the boots, two on the
 * right knee, three headers, onto the chest, down to the boot and popped up into his hand. `h` is how high the ball goes
 * on its way to that touch (art units over the higher end).
 */
const FULL_TOUCHES: Touch[] = [
  { at: 0.8, part: 'paddle', h: 50 },
  { at: 1.25, part: 'paddle', h: 120 },
  { at: 1.7, part: 'paddle', h: 120 },
  { at: 2.15, part: 'paddle', h: 120 },
  { at: 2.85, part: 'footL', h: 110 },
  { at: 3.3, part: 'footR', h: 150 },
  { at: 3.75, part: 'footL', h: 150 },
  { at: 4.2, part: 'footR', h: 150 },
  { at: 4.75, part: 'knee', h: 150 },
  { at: 5.25, part: 'knee', h: 150 },
  { at: 6.0, part: 'head', h: 240 },
  { at: 6.5, part: 'head', h: 130 },
  { at: 7.0, part: 'head', h: 130 },
  { at: 7.55, part: 'chest', h: 50 },
  { at: 8.0, part: 'footR', h: 0 },
];
/** Shoulder to shoulder on a phone: no paddle bounces held out wide; the ball drops straight onto the boots. */
const COMPACT_TOUCHES: Touch[] = FULL_TOUCHES.filter((touch) => touch.part !== 'paddle').map((touch, index) => ({
  ...touch,
  at: touch.at - 2.05,
  h: index === 0 ? 30 : touch.h,
}));
const DROP_AT = 0.35;
const POP_H = 330;

/** The paddle resting up against the right shoulder, held low: narrow enough for managers shoulder to shoulder. */
export const ARMS_DOWN_COMPACT: ArmPose = { L: ARMS_DOWN.L, R: reachArm('R', 325, 533, 140, 'fist') };
export const restArms = (compact: boolean): ArmPose => (compact ? ARMS_DOWN_COMPACT : ARMS_DOWN);

interface Routine {
  touches: Touch[];
  contact: Record<Part, Pt>;
  last: number;
  catchAt: number;
  seconds: number;
  paddleEnd: number;
  headFrom: number;
  headTo: number;
  compact: boolean;
}

/** 0 → 1 → 0 around each touch of `part` (wide seconds either side). */
function touchBell(touches: Touch[], t: number, part: Part, wide: number): number {
  let k = 0;
  for (const touch of touches) if (touch.part === part) k = Math.max(k, bell(t, touch.at - wide, touch.at + wide));
  return k;
}

/** The legs: weight on one boot while the other comes up for a touch, a knee raised, a bob for the headers. */
function legsAt(touches: Touch[], t: number, on: number, headFrom: number, headTo: number): FullBodyPose {
  const liftL = touchBell(touches, t, 'footL', 0.22) * on;
  const liftR = touchBell(touches, t, 'footR', 0.22) * on;
  const knee = touchBell(touches, t, 'knee', 0.26) * on;
  const head = touches.filter((touch) => touch.part === 'head').reduce((sum, touch) => sum + bell(t, touch.at - 0.32, touch.at + 0.02) * 10 - bell(t, touch.at - 0.06, touch.at + 0.16) * 6, 0) * on;
  const chest = touchBell(touches, t, 'chest', 0.3) * on;
  const bodyX = BODY_X * (1 - liftL) + 12 * liftL;
  const bodyY = BODY_Y + head + 8 * chest;
  const lean = -2 * on - 3 * smooth((t - headFrom) / 0.3) * (1 - smooth((t - headTo) / 0.3)) * on - 7 * chest;
  const r = knee > liftR
    ? footAt('R', FOOT.R + 100 * knee, ANKLE_Y - 125 * knee, bodyX, bodyY)
    : footAt('R', FOOT.R + 16 * liftR, ANKLE_Y - 92 * liftR, bodyX, bodyY);
  const l = footAt('L', FOOT.L + 16 * liftL, ANKLE_Y - 92 * liftL, bodyX, bodyY);
  return { ...STAND, hipR: r.hip, kneeR: r.knee, ankleR: r.ankle + 10 * Math.max(liftR, knee * 0.5), hipL: l.hip, kneeL: l.knee, ankleL: l.ankle + 10 * liftL, bodyX, bodyY, lean };
}

/** Where the ball sits in an open left palm (full-body art units; the upper body moves with the hips). */
function palmBall(arm: typeof HOLD_L): Pt {
  const { wrist, tip } = armJoints('L', arm);
  return [(wrist[0] + tip[0]) / 2 + BODY_X, (wrist[1] + tip[1]) / 2 - BALL_R * 0.9 + BODY_Y];
}
const HOLD_AT = palmBall(HOLD_L);
const CATCH_SPOT = palmBall(CATCH_L);

function routine(touches: Touch[], compact: boolean): Routine {
  const first = (part: Part) => touches.find((touch) => touch.part === part)?.at ?? 0;
  const lastOf = (part: Part) => touches.filter((touch) => touch.part === part).at(-1)?.at ?? 0;
  const headFrom = first('head') - 0.6;
  const headTo = lastOf('head') + 0.25;
  const legs = (at: number) => legsAt(touches, at, 1, headFrom, headTo);
  const { wrist } = armJoints('R', TRAY);
  const boot = (side: 'L' | 'R'): Pt => {
    const [x, y] = bootPoint(legs(first(side === 'L' ? 'footL' : 'footR')), side, 38, -6);
    return [x, y - BALL_R];
  };
  const kneePose = legs(first('knee'));
  const rad = (kneePose.hipR * Math.PI) / 180;
  const knee: Pt = [HIP_X.R + kneePose.bodyX + THIGH * Math.sin(rad), HIP_Y + kneePose.bodyY + THIGH * Math.cos(rad)];
  const headPose = legs(first('head'));
  const last = touches[touches.length - 1].at;
  const catchAt = last + 0.85;
  return {
    touches,
    compact,
    contact: {
      paddle: [wrist[0] + ARM.hand * 0.45 + 196 + BODY_X, wrist[1] - 84 - BALL_R + BODY_Y],
      footL: boot('L'),
      footR: boot('R'),
      knee: [knee[0] - 6, knee[1] - 26 - BALL_R],
      head: [HEAD_TOP[0] + headPose.bodyX, HEAD_TOP[1] + headPose.bodyY - BALL_R],
      chest: [CHEST[0] + BODY_X, CHEST[1] + BODY_Y],
    },
    last,
    catchAt,
    seconds: catchAt + 0.7,
    paddleEnd: lastOf('paddle'),
    headFrom,
    headTo,
  };
}
const FULL = routine(FULL_TOUCHES, false);
const COMPACT = routine(COMPACT_TOUCHES, true);
/** How long the routine runs (the longer, full one). */
export const JUGGLE_SECONDS = FULL.seconds;

/** A thrown ball from `a` to `b`, `s` (0–1) of the way, `h` over the higher end at the top. */
function flight(a: Pt, b: Pt, s: number, h: number): Pt {
  const top = Math.min(a[1], b[1]) - h;
  // A parabola through both ends and the top (gravity-like: quick off the touch, slow at the top).
  const y = lerp(a[1], b[1], s) - (lerp(a[1], b[1], 0.5) - top) * 4 * s * (1 - s);
  return [lerp(a[0], b[0], s), h > 0 ? y : lerp(a[1], b[1], s * s)];
}

export interface JuggleFrame extends SeatMove {
  pose: FullBodyPose;
  /** The ball's centre in full-body art units, and how much of it shows. */
  ball: { x: number; y: number; opacity: number };
}

/** Keepy-uppies, `t` seconds in: out of the left hand onto the paddle, then boots, knee, head and chest, and caught. */
export function juggleAt(t: number, compact = false): JuggleFrame | null {
  const r = compact ? COMPACT : FULL;
  if (t >= r.seconds) return null;
  const { touches, contact } = r;
  const on = envelope(t, r.seconds, 0.3, 0.35);
  const pose = legsAt(touches, t, on, r.headFrom, r.headTo);

  let ball: Pt;
  const next = touches.findIndex((touch) => touch.at > t);
  if (t < DROP_AT) ball = HOLD_AT;
  else if (next === 0) ball = flight(HOLD_AT, contact[touches[0].part], (t - DROP_AT) / (touches[0].at - DROP_AT), touches[0].h);
  else if (next > 0) {
    const from = touches[next - 1];
    const to = touches[next];
    ball = flight(contact[from.part], contact[to.part], (t - from.at) / (to.at - from.at), to.h);
  } else if (t < r.catchAt) ball = flight(contact.footR, CATCH_SPOT, (t - r.last) / (r.catchAt - r.last), POP_H);
  else ball = CATCH_SPOT;

  // The paddle: out flat for the bounces (a flick up at each), then held out wide for balance (kept in close on a phone).
  const rest = restArms(compact);
  const flick = touchBell(touches, t, 'paddle', 0.12);
  const tray = { ...TRAY, fore: TRAY.fore - 8 * flick, hand: TRAY.hand - 14 * flick };
  const held = compact ? rest.R : PADDLE_OUT;
  const right = compact ? held : mixArms({ L: BALANCE_L, R: tray }, { L: BALANCE_L, R: held }, smooth((t - r.paddleEnd - 0.1) / 0.35)).R;
  // The left hand lets the ball go, balances (wider for the headers), then comes up for the catch.
  const wide = compact ? 0 : smooth((t - r.headFrom) / 0.3) * (1 - smooth((t - r.headTo) / 0.3));
  const balance = mixArms({ L: BALANCE_L, R: right }, { L: WIDE_L, R: right }, wide).L;
  const left = t < DROP_AT + 0.2
    ? mixArms({ L: HOLD_L, R: right }, { L: balance, R: right }, smooth((t - DROP_AT) / 0.2)).L
    : mixArms({ L: balance, R: right }, { L: CATCH_L, R: right }, smooth((t - (r.catchAt - 0.45)) / 0.4)).L;
  const arms = mixArms(rest, { L: left, R: right }, on);
  const opacity = smooth(t / 0.2) * (1 - smooth((t - (r.seconds - 0.4)) / 0.3));
  return { pose, arms, ball: { x: ball[0], y: ball[1], opacity } };
}

// Each arrival ends by 1.6s, including the small rebound on the carpet.
const ENTRANCES = ([
  [{ at: .59, part: 'footL', h: 0 }, { at: 1.01, part: 'footR', h: 165 }],
  [{ at: .54, part: 'knee', h: 0 }, { at: .98, part: 'footL', h: 100 }],
  [{ at: .5, part: 'footR', h: 0 }, { at: .78, part: 'footR', h: 85 }, { at: 1.07, part: 'footL', h: 95 }],
  [{ at: .49, part: 'footL', h: 0 }, { at: .85, part: 'knee', h: 70 }, { at: 1.15, part: 'footR', h: 45 }],
] satisfies Touch[][]).map(touches => routine(touches, true));

export function entranceJuggle(t: number, index: number): JuggleFrame {
  const r = ENTRANCES[index];
  const landing: Pt = [FULL_W - BALL_R, GROUND_Y - BALL_R];
  const bounce: Pt = [landing[0] - 28, landing[1]];
  const next = r.touches.findIndex(hit => hit.at > t);
  const last = r.touches[r.touches.length - 1];
  let point: Pt;
  if (next >= 0) {
    const from = r.touches[next - 1];
    const to = r.touches[next];
    const start = from?.at ?? .16;
    point = flight(from ? r.contact[from.part] : HOLD_AT, r.contact[to.part], clamp01((t - start) / (to.at - start)), to.h);
  } else if (t < 1.42) {
    point = flight(r.contact[last.part], bounce, (t - last.at) / (1.42 - last.at), 68);
  } else {
    point = flight(bounce, landing, clamp01((t - 1.42) / .18), 19);
  }
  const pose = legsAt(r.touches, t, 1, r.headFrom, r.headTo);
  const arms = mixArms({ L: HOLD_L, R: ARMS_DOWN_COMPACT.R }, ARMS_DOWN_COMPACT, smooth((t - .16) / .23));
  return { pose, arms, ball: { x: point[0], y: point[1], opacity: 1 } };
}

// Shoulder, elbow and grip angles in the avatar's local coordinates.
// The paddle sits behind the torso so a tucked grip conceals the draw.
type DrawKey = [time: number, upper: number, fore: number, hand: number];
const draws: DrawKey[][] = [
  // Hip draw into a wrist roll.
  [[.32, 18, -52, -103], [.63, 32, -85, -146], [.92, 41, 172, 179], [1.28, 61, 174, 175]],
  // Reach behind the shoulder, flash the edge, then snap up twice.
  [[.26, 45, -124, -140], [.59, 72, -143, -153], [.85, 99, 171, 179], [1.05, 149, 177, 180], [1.24, 77, 171, 175]],
  // Scoop low, release with an open hand, catch at chest height.
  [[.39, 9, -53, -98], [.65, 23, -76, -128], [.84, 43, 162, 176], [1.36, 43, 162, 176], [1.43, 33, 158, 172]],
  // Sweep across the back, cock the wrist and punch the bid upward.
  [[.24, 7, -84, -108], [.53, 36, -92, -122], [.83, 56, -155, -170], [1.11, 78, 169, 157], [1.31, 34, 174, 187]],
];

export function paddleTrick(t: number, index: number, finish: ArmPose['R']) {
  const keys = draws[index];
  const start = keys[0][0];
  let from = ARMS_DOWN_COMPACT.R;
  let previous = 0;
  let to = finish;
  let end = 1.6;
  for (const [at, upper, fore, hand] of keys) {
    const key = { upper, fore, hand, shape: 'fist' as const };
    if (t < at) {
      to = key;
      end = at;
      break;
    }
    from = key;
    previous = at;
  }
  const progress = smooth((t - previous) / (end - previous));
  const right = mixArms({ ...ARMS_DOWN_COMPACT, R: from }, { ...ARMS_DOWN_COMPACT, R: to }, progress).R;
  const toss = index === 2 ? clamp01((t - .84) / .52) : 0;
  if (toss > .06 && toss < .94) right.shape = 'open';
  const lift = 170 * 4 * toss * (1 - toss);
  const spin = [
    360 * smooth((t - .68) / .65),
    -25 * bell(t, .82, 1.17),
    -360 * toss,
    70 * bell(t, .59, 1.01) - 360 * smooth((t - .94) / .53),
  ][index];
  // Roll the paddle around its handle. Keep the handle full length when edge-on.
  const roll = index === 1 ? smooth((t - .57) / .68) : index === 3 ? smooth((t - .45) / .46) : 0;
  const width = .08 + .92 * Math.abs(Math.cos(Math.PI * 2 * roll));
  return { right, spin, lift, width, pivot: index === 2 ? 148 : 0, opacity: smooth((t - start) / .12) };
}

const FINISH_L: ArmPose['L'][] = [
  { upper: -60, fore: -165, hand: -175, shape: 'thumb' },
  { upper: -130, fore: -175, hand: -160, shape: 'open' },
  { upper: -58, fore: 45, hand: 72, shape: 'fist' },
  { upper: -85, fore: -128, hand: -132, shape: 'point' },
];
const FINISH_R = [[145, 170], [155, 185], [124, 162], [150, 175]];
const ENTRANCE_HOP = [0, 24, 8, 42];
const ENTRANCE_LEAN = [-4, 5, -8, 3];

/** How each manager stands at the end of his entrance: his own pose, paddle up. */
export const entranceFinish = (index: number): ArmPose => ({
  L: FINISH_L[index],
  R: { ...ARMS_BID.R, upper: FINISH_R[index][0], hand: FINISH_R[index][1] },
});

/** Seconds into the walk when the ball leaves his hand, how long the ball and paddle work lasts, and how long he then holds his pose. */
const ENTRANCE_FROM = 1.1;
const TRICK_SECONDS = 1.6;
const FINISH_HOLD = 0.9;
const RELAX = 0.5;
/** From the first step until he is back at rest and may fidget, juggle or pass. */
export const ENTRANCE_SECONDS = ENTRANCE_FROM + TRICK_SECONDS + FINISH_HOLD + RELAX;

export interface EntranceFrame {
  /** How far from his spot he still is (0–1). */
  left: number;
  /** Still on his way, ball in hand. */
  walking: boolean;
  pose: FullBodyPose;
  arms: ArmPose;
  ball: { x: number; y: number; opacity: number; spin: number };
  paddle: { spin: number; lift: number; width: number; pivot: number; opacity: number };
}

/** A manager's entrance, `t` seconds after his first step: in with the ball in his hand, a few touches, his own paddle draw, then his pose. Null once it is over. */
export function entranceAt(t: number, index: number, seconds: number, rest: ArmPose): EntranceFrame | null {
  if (t >= ENTRANCE_SECONDS) return null;
  const age = Math.max(0, t - ENTRANCE_FROM);
  const walk = arrivalAt(Math.min(t, WALK_SECONDS), rest);
  const idle = idlePose(seconds, index * 1.7);
  const juggle = entranceJuggle(age, index);
  const pose = mixPose(mixPose(walk.move?.pose ?? idle, juggle.pose, smooth((age - 0.18) / 0.22)), idle, smooth((age - 1.2) / 0.4));
  const hop = Math.sin(Math.PI * clamp01(age / 0.4));
  pose.bodyY -= ENTRANCE_HOP[index] * hop;
  pose.lean += ENTRANCE_LEAN[index] * hop;
  const finish = entranceFinish(index);
  const trick = paddleTrick(age, index, finish.R);
  let arms = mixArms(juggle.arms, finish, smooth((age - 0.7) / 0.82));
  arms.R = trick.right;
  if (index === 1 && age > 0.7 && age < 1.5) arms.L.hand += 22 * Math.sin((age - 0.7) * Math.PI * 5);
  const relax = smooth((age - TRICK_SECONDS - FINISH_HOLD) / RELAX);
  if (relax > 0) arms = mixArms(arms, rest, relax);
  return {
    left: walk.left,
    walking: t < ENTRANCE_FROM,
    pose,
    arms,
    ball: { ...juggle.ball, opacity: 1 - relax, spin: Math.min(age, TRICK_SECONDS) * [480, -390, 630, -540][index] },
    paddle: trick,
  };
}
/** Where the entrance leaves his ball: beside his boot. */
export const BALL_REST: Pt = [FULL_W - BALL_R, GROUND_Y - BALL_R];

/** Which seat juggles `seconds` into the search (one at a time, every thirteen seconds), and how far in. */
export function juggler(seconds: number, free: boolean[]): { seat: number; t: number } | null {
  const period = 13;
  const cycle = Math.floor(seconds / period);
  const t = seconds - cycle * period - 2.5;
  if (t < 0 || t >= JUGGLE_SECONDS) return null;
  const taken = free.flatMap((on, index) => (on ? [index] : []));
  if (!taken.length) return null;
  return { seat: taken[hash(cycle + 101) % taken.length], t };
}

/** The ground under the ball, for its shadow (art units). */
export const BALL_GROUND = GROUND_Y;

/* ── passing ───────────────────────────────────────────────────────── */

/** Two managers left waiting this long (seconds, each settled on his spot) start passing a ball between them. */
export const PASS_AFTER = 4;
/** Seconds: the ball at the passer's feet before the kick, its wind-up, and its time in the air. */
export const PASS_HOLD = 1.05;
export const PASS_WINDUP = 0.42;
export function passFlight(gapSeats: number): number {
  return 0.7 + 0.14 * gapSeats;
}
/** Where the ball rests at a passer's feet, in front of his right boot (art units; he faces where it goes, local +x). */
export const PASS_SPOT: Pt = [FOOT.R + 92, GROUND_Y - BALL_R];

/** The passer's kick, `t` seconds from striking the ball (negative while winding up), towards local +x. */
export function passKickAt(t: number, rest: ArmPose = ARMS_DOWN): SeatMove | null {
  if (t < -PASS_WINDUP - 0.15 || t > 0.65) return null;
  const wind = smooth((t + PASS_WINDUP + 0.15) / (PASS_WINDUP + 0.1));
  const strike = smooth((t + 0.06) / 0.12);
  const follow = smooth(t / 0.2);
  const settle = smooth((t - 0.25) / 0.4);
  const on = wind * (1 - settle);
  const x = FOOT.R + (-60 * wind + 140 * strike + 40 * follow) * (1 - settle);
  const y = ANKLE_Y - (48 * wind * (1 - strike) + 22 * strike + 40 * follow) * (1 - settle);
  const bodyX = -10 * on;
  const bodyY = STAND.bodyY + 4 * on;
  const r = footAt('R', x, y, bodyX, bodyY);
  const l = footAt('L', FOOT.L - 6 * on, ANKLE_Y, bodyX, bodyY);
  const lean = (-5 * wind * (1 - strike) + 5 * follow) * (1 - settle);
  const arms: ArmPose = {
    L: { ...rest.L, upper: rest.L.upper - 34 * on, fore: rest.L.fore - 40 * on, hand: rest.L.hand - 40 * on },
    R: { ...rest.R, upper: rest.R.upper + 22 * on },
  };
  return { pose: { ...STAND, hipR: r.hip, kneeR: r.knee, ankleR: r.ankle - 12 * strike * (1 - settle), hipL: l.hip, kneeL: l.knee, ankleL: l.ankle, bodyX, bodyY, lean }, arms };
}

/** The receiver stopping it under his right boot, `t` seconds from the ball reaching him. */
export function passTrapAt(t: number, rest: ArmPose = ARMS_DOWN): SeatMove | null {
  if (t < -0.35 || t > 0.6) return null;
  const k = bell(t, -0.35, 0.6);
  const x = FOOT.R + 70 * k;
  const y = ANKLE_Y - 58 * k;
  const r = footAt('R', x, y, -8 * k, STAND.bodyY + 5 * k);
  const l = footAt('L', FOOT.L, ANKLE_Y, -8 * k, STAND.bodyY + 5 * k);
  return {
    pose: { ...STAND, hipR: r.hip, kneeR: r.knee, ankleR: r.ankle + 12 * k, hipL: l.hip, kneeL: l.knee, ankleL: l.ankle, bodyX: -8 * k, bodyY: STAND.bodyY + 5 * k, lean: -2 * k },
    arms: { L: { ...rest.L, upper: rest.L.upper - 20 * k }, R: rest.R },
  };
}

/* ── walking in ────────────────────────────────────────────────────── */

export const WALK_SECONDS = 1.5;
const WAVE_SECONDS = 1.2;
/** How far off his spot a manager starts (room units). */
export const WALK_FROM = 6.5;

/** Walking to the spot `t` seconds after joining: how far is left (0–1), the stride, then a wave of the paddle. */
export function arrivalAt(t: number, rest: ArmPose = ARMS_DOWN): { left: number; move: SeatMove | null } {
  if (t < WALK_SECONDS) {
    const k = t / WALK_SECONDS;
    // Quick at first, easing onto the spot.
    const left = 1 - (1 - (1 - k) ** 2.2);
    const slow = 1 - smooth((k - 0.75) / 0.25);
    const stride = runPose(t * 1.9, 0);
    const pose = { ...stride, ...{ bodyY: lerp(STAND.bodyY, stride.bodyY, slow) } };
    const swing = Math.sin(t * 1.9 * Math.PI * 2) * 16 * slow;
    const arms: ArmPose = { L: { ...rest.L, upper: rest.L.upper + swing, fore: rest.L.fore + swing * 1.3 }, R: rest.R };
    return { left, move: { pose: slow > 0.02 ? pose : undefined, arms } };
  }
  const w = t - WALK_SECONDS;
  if (w < WAVE_SECONDS) {
    const wag = Math.sin(w * 13) * 18;
    const wave: ArmPose = { L: rest.L, R: { upper: 138, fore: 160 + wag, hand: 168 + wag * 1.4, shape: 'fist' } };
    return { left: 0, move: { arms: mixArms(rest, wave, envelope(w, WAVE_SECONDS, 0.22, 0.3)) } };
  }
  return { left: 0, move: null };
}

/** A single light tap of the gavel, `t` seconds after it starts (the rest angle outside it). */
export function gavelTap(t: number): number {
  const rest = -1.0;
  if (t < 0 || t > 0.5) return rest;
  if (t < 0.12) return rest + (-0.2 - rest) * (t / 0.12) ** 2;
  return -0.2 + (rest + 0.2) * smooth((t - 0.12) / 0.38);
}
