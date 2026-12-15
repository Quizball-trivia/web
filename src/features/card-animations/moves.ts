import {
  ANKLE_Y,
  FOOT,
  GROUND_Y,
  HIP_X,
  HIP_Y,
  KNEE_Y,
  STAND,
  armJoints,
  bootPoint,
  footAt,
  groundPoints,
  type ArmPose,
  type ArmSegments,
  type FullBodyPose,
  type HandShape,
} from "@/features/zone-match/zoneMatch.fullBody";
import type { CardAnimationId } from "./catalog";

/*
 * The card animations as keyframed full-body moves on the Quiz Match rig (AvatarFullBody). Pure: no React, no DOM.
 *
 * Units are the rig's art units (496 × 840, the figure facing +x, y down, the grass at GROUND_Y). A key holds the hips'
 * offset and lean, each ankle's target (x, y and the boot's pitch: + toe up), the arms, and the whole figure's lift /
 * shift / tilt (about the hips). Channels run through a monotone cubic, so a planted foot never dips into the grass, and
 * the legs are solved from their ankle targets every frame. The ball is planned from contact points measured on the
 * posed body at the contact times, with ballistic flights between them under one gravity: wherever it touches the
 * boot, thigh, head, neck or finger, it touches it on that frame.
 */

export type P = [number, number];
export type Side = "L" | "R";

/** Bigger than the match ball (46): it has to read on a card next to the avatar's big head. */
export const BALL_R = 56;
/** Art units per s² (the figure is ~1.8 m tall at 840 units: a touch lighter than real, so the ball reads on a card). */
export const GRAVITY = 4000;
const THIGH = KNEE_Y - HIP_Y;
const SHIN = ANKLE_Y - KNEE_Y;
/** The figure turns about its hips (at rest). */
export const PIVOT: P = [248, HIP_Y + STAND.bodyY];
/** The ball at rest: on the grass just in front of the right boot's toe. */
export const REST_BALL: P = [FOOT.R + 79 + BALL_R + 8, GROUND_Y - BALL_R];
/** Above this the ball is off the card (a bicycle kick into the sky): it fades out on the way. */
const SKY_Y = -170;

/* ── arms (screen angles: 0 down, 90 towards +x, 180 up, −90 towards −x) ───────────────────────────────────── */

export const seg = (upper: number, fore: number, hand: number, shape: HandShape): ArmSegments => ({ upper, fore, hand, shape });
export const arms = (L: ArmSegments, R: ArmSegments): ArmPose => ({ L, R });
export const IDLE_ARMS = arms(seg(-14, -6, -4, "open"), seg(14, 6, 4, "open"));
export const LOW = arms(seg(-40, -55, -58, "open"), seg(40, 55, 58, "open"));
export const WINGS = arms(seg(-80, -98, -102, "open"), seg(80, 98, 102, "open"));
export const FOLDED = arms(seg(-22, 92, 92, "flat"), seg(22, -86, -86, "flat"));
export const HIPS = arms(seg(-52, 14, 14, "flat"), seg(52, -14, -14, "flat"));
export const TA_DA = arms(seg(-128, -150, -155, "open"), seg(128, 150, 155, "open"));
export const SPRING = arms(seg(-150, -165, -168, "open"), seg(150, 165, 168, "open"));
export const BACK = arms(seg(-30, 5, 5, "open"), seg(-20, 10, 10, "open"));

/* ── keys ───────────────────────────────────────────────────────────────────────────────────────────────────── */

export type Foot = [x: number, y: number, pitch: number];
export interface Key {
  t: number;
  bx: number;
  by: number;
  lean: number;
  L: Foot;
  R: Foot;
  arms: ArmPose;
  lift: number;
  shift: number;
  tilt: number;
}
export type KeyPatch = Partial<Omit<Key, "t">>;

export const PLANT_L: Foot = [FOOT.L, ANKLE_Y, 0];
export const PLANT_R: Foot = [FOOT.R, ANKLE_Y, 0];
export const REST_KEY: Omit<Key, "t"> = { bx: 0, by: STAND.bodyY, lean: 0, L: PLANT_L, R: PLANT_R, arms: IDLE_ARMS, lift: 0, shift: 0, tilt: 0 };

/** Each key inherits whatever it doesn't set from the one before (the first from rest). */
export function keys(list: [number, KeyPatch][]): Key[] {
  const out: Key[] = [];
  let prev: Omit<Key, "t"> = REST_KEY;
  for (const [t, patch] of list) {
    const key: Key = { ...prev, ...patch, t };
    out.push(key);
    prev = key;
  }
  return out;
}

const CHANNELS = 18;
export function channels(k: Omit<Key, "t">): number[] {
  const a = k.arms;
  return [k.bx, k.by, k.lean, ...k.L, ...k.R, k.lift, k.shift, k.tilt, a.L.upper, a.L.fore, a.L.hand, a.R.upper, a.R.fore, a.R.hand];
}

/** Monotone cubic Hermite through (ts, ys) — no overshoot between keys (Fritsch–Butland tangents, flat at the ends). */
function monotone(ts: number[], ys: number[], t: number): number {
  const n = ts.length;
  if (t <= ts[0]) return ys[0];
  if (t >= ts[n - 1]) return ys[n - 1];
  let i = 0;
  while (t > ts[i + 1]) i += 1;
  const slope = (k: number) => (ys[k + 1] - ys[k]) / (ts[k + 1] - ts[k]);
  const tangent = (k: number) => {
    if (k <= 0 || k >= n - 1) return 0;
    const a = slope(k - 1);
    const b = slope(k);
    if (a * b <= 0) return 0;
    const h0 = ts[k] - ts[k - 1];
    const h1 = ts[k + 1] - ts[k];
    const w1 = 2 * h1 + h0;
    const w2 = h1 + 2 * h0;
    return (w1 + w2) / (w1 / a + w2 / b);
  };
  const h = ts[i + 1] - ts[i];
  const u = (t - ts[i]) / h;
  const u2 = u * u;
  const u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * ys[i] + (u3 - 2 * u2 + u) * h * tangent(i) + (-2 * u3 + 3 * u2) * ys[i + 1] + (u3 - u2) * h * tangent(i + 1);
}

export interface Sampler {
  values: (t: number) => number[];
  shapes: (t: number) => [HandShape, HandShape];
}
export function sampler(list: Key[]): Sampler {
  const ts = list.map((k) => k.t);
  const cols = Array.from({ length: CHANNELS }, (_, c) => list.map((k) => channels(k)[c]));
  return {
    values: (t) => cols.map((ys) => monotone(ts, ys, t)),
    // A hand changes shape halfway between two keys.
    shapes: (t) => {
      let i = 0;
      while (i < list.length - 1 && t >= (list[i].t + list[i + 1].t) / 2) i += 1;
      return [list[i].arms.L.shape, list[i].arms.R.shape];
    },
  };
}

/* ── body ───────────────────────────────────────────────────────────────────────────────────────────────────── */

export interface BodyFrame {
  body: FullBodyPose;
  /** Art units up. */
  lift: number;
  /** Art units towards +x. */
  shift: number;
  /** Degrees, clockwise, about PIVOT. */
  tilt: number;
}

export interface CardBall {
  x: number;
  y: number;
  rot: number;
  /** Drawn behind the figure (the near leg, or the body, is in front of it). */
  behind: boolean;
  opacity: number;
}

export interface CardFrame extends BodyFrame {
  ball: CardBall;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const smooth = (t: number) => {
  const u = clamp(t, 0, 1);
  return u * u * (3 - 2 * u);
};
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

export function bodyOf(v: number[], shapes: [HandShape, HandShape]): BodyFrame {
  const [bx, by, lean, lx, ly, lp, rx, ry, rp, lift, shift, tilt, lu, lf, lh, ru, rf, rh] = v;
  const leg = (side: Side, x: number, y: number, pitch: number) => {
    const { hip, knee } = footAt(side, x, y, bx, by);
    return { hip, knee, ankle: clamp(knee - hip + pitch, -70, 60) };
  };
  const l = leg("L", lx, ly, lp);
  const r = leg("R", rx, ry, rp);
  return {
    body: {
      hipL: l.hip,
      kneeL: l.knee,
      ankleL: l.ankle,
      hipR: r.hip,
      kneeR: r.knee,
      ankleR: r.ankle,
      lean,
      bodyX: bx,
      bodyY: by,
      arms: { L: seg(lu, lf, lh, shapes[0]), R: seg(ru, rf, rh, shapes[1]) },
    },
    lift,
    shift,
    tilt,
  };
}

const rotate = ([x, y]: P, deg: number, [cx, cy]: P): P => {
  const r = (deg * Math.PI) / 180;
  const c = Math.cos(r);
  const s = Math.sin(r);
  return [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c];
};

/** A point of the figure (its own frame) where it is drawn: turned about the hips, lifted, shifted. */
export function toWorld(f: BodyFrame, p: P): P {
  const [x, y] = rotate(p, f.tilt, PIVOT);
  return [x + f.shift, y - f.lift];
}

/** A point of the upper body's art (496 × 543, AvatarPreview's canvas) in the figure's frame: it leans about the hips. */
export function upperPoint(b: FullBodyPose, p: P): P {
  const [x, y] = rotate(p, b.lean, [248, HIP_Y]);
  return [x + b.bodyX, y + b.bodyY];
}

const legAngles = (b: FullBodyPose, side: Side) => (side === "L" ? { hip: b.hipL, knee: b.kneeL } : { hip: b.hipR, knee: b.kneeR });
const rad = (d: number) => (d * Math.PI) / 180;

/** Hip, knee and ankle of a leg (figure frame). */
export function legJoints(b: FullBodyPose, side: Side): { hip: P; knee: P; ankle: P } {
  const { hip, knee } = legAngles(b, side);
  const h: P = [HIP_X[side] + b.bodyX, HIP_Y + b.bodyY];
  const k: P = [h[0] + THIGH * Math.sin(rad(hip)), h[1] + THIGH * Math.cos(rad(hip))];
  const a: P = [k[0] + SHIN * Math.sin(rad(hip - knee)), k[1] + SHIN * Math.cos(rad(hip - knee))];
  return { hip: h, knee: k, ankle: a };
}

/* ── where the ball sits against each body part (its centre, the figure's frame) ───────────────────────────── */

export type Part = "lacesR" | "lacesL" | "soleR" | "soleL" | "thighR" | "thighL" | "head" | "shoulderR" | "shoulderL" | "neck" | "fingerR" | "calfL" | "toeR" | "toeL" | "chest";

/** The top of the hair (upper-body art y) the headers are planned for: the default hair's. */
export const HEAD_TOP = -22;

/** Where the ball's centre is when it touches `part` (world); `headTop` is the top of this look's hair. */
export function partPoint(f: BodyFrame, part: Part, headTop = HEAD_TOP): P {
  const b = f.body;
  const local = (): P => {
    switch (part) {
      case "lacesR":
        return bootPoint(b, "R", 60, -6 - BALL_R);
      case "lacesL":
        return bootPoint(b, "L", 60, -6 - BALL_R);
      case "soleR":
        return bootPoint(b, "R", 22, 33 + BALL_R);
      case "soleL":
        return bootPoint(b, "L", 22, 33 + BALL_R);
      case "toeR":
        return bootPoint(b, "R", 79 + 0.72 * BALL_R, 27 - 0.62 * BALL_R);
      case "thighR":
      case "thighL": {
        // On top of the thigh, two thirds of the way to the knee.
        const side = part === "thighR" ? "R" : "L";
        const { hip } = legAngles(b, side);
        const j = legJoints(b, side);
        const along = 0.66 * THIGH;
        const out = 27 + BALL_R;
        return [j.hip[0] + along * Math.sin(rad(hip)) + out * Math.cos(rad(hip)), j.hip[1] + along * Math.cos(rad(hip)) - out * Math.sin(rad(hip))];
      }
      case "toeL":
        return bootPoint(b, "L", 79 + 0.72 * BALL_R, 27 - 0.62 * BALL_R);
      case "chest":
        // Against the front of the shirt, below the collar (he leans back to take it there).
        return upperPoint(b, [340, 418]);
      case "shoulderL":
        return upperPoint(b, [112, 286 - BALL_R]);
      case "calfL": {
        // Against the back of the left calf.
        const { hip, knee } = legAngles(b, "L");
        const j = legJoints(b, "L");
        const a = rad(hip - knee);
        const along = 0.55 * SHIN;
        const out = 25 + BALL_R;
        return [j.knee[0] + along * Math.sin(a) - out * Math.cos(a), j.knee[1] + along * Math.cos(a) + out * Math.sin(a)];
      }
      case "head":
        return upperPoint(b, [244, headTop - BALL_R]);
      case "shoulderR":
        return upperPoint(b, [384, 286 - BALL_R]);
      case "neck":
        // On the upper back between the shoulders (he is bent right over, the back facing up).
        return upperPoint(b, [95, 272]);
      case "fingerR": {
        const arm = b.arms?.R ?? seg(170, 175, 178, "point");
        const { wrist } = armJoints("R", arm);
        const d: P = [Math.sin(rad(arm.hand)), Math.cos(rad(arm.hand))];
        const reach = 92 + BALL_R;
        return upperPoint(b, [wrist[0] + d[0] * reach, wrist[1] + d[1] * reach]);
      }
    }
  };
  return toWorld(f, local());
}

/* ── the ball's plan ────────────────────────────────────────────────────────────────────────────────────────── */

type BallSeg =
  | { kind: "rest"; t0: number; t1: number; at: P }
  /** Ballistic from a to b (gravity), spinning `spin` °/s. */
  | { kind: "fly"; t0: number; t1: number; a: P; b: P; spin: number; from?: Part; to?: Part }
  /** Carried on a body part (rolling under a sole: it turns with its travel). */
  | { kind: "on"; t0: number; t1: number; part: Part; ground?: boolean; spin?: number }
  /** Along the grass from a to b, slowing. */
  | { kind: "roll"; t0: number; t1: number; a: P; b: P };

export interface Contact {
  t: number;
  part: Part;
}

export function flightAt(a: P, b: P, t0: number, t1: number, t: number): P {
  const T = t1 - t0;
  const tau = clamp(t - t0, 0, T);
  const vy = (b[1] - a[1]) / T - 0.5 * GRAVITY * T;
  return [a[0] + ((b[0] - a[0]) * tau) / T, a[1] + vy * tau + 0.5 * GRAVITY * tau * tau];
}

/* ── a move ─────────────────────────────────────────────────────────────────────────────────────────────────── */

export interface Move {
  id: CardAnimationId;
  duration: number;
  /** The body alone (no ball), for planning and tests. */
  body: (t: number) => BodyFrame;
  frame: (t: number) => CardFrame;
  /** When and where the ball meets the body, as each move declares it (tests check the ball is there). */
  contacts: Contact[];
  /** Spans where the ball is carried on a body part. */
  carried: { t0: number; t1: number; part: Part }[];
  /** Spans where the ball's depth is set by hand (true: behind the figure), overriding the automatic choice. */
  depth: [number, number, boolean][];
}

interface Plan {
  duration: number;
  keys: Key[];
  /** Built from the body: contact points are measured on it. */
  ball: (body: (t: number) => BodyFrame, at: (t: number, part: Part) => P) => BallSeg[];
  depth?: [number, number, boolean][];
  /** Touches that don't move the ball (a sole tapping the top of the resting ball). */
  touches?: Contact[];
}

/** Nothing goes into the grass: if a stud, a knee, his seat or his head would, the whole figure is lifted that much. */
export function onGrass(f: BodyFrame): BodyFrame {
  const b = f.body;
  const head = toWorld(f, upperPoint(b, [244, 120]));
  const points = [...groundPoints(b), [248 + b.bodyX, 575 + b.bodyY] as P].map((p) => toWorld(f, p)[1]);
  // The head with its hair (a big hairstyle reaches out past the face).
  const low = Math.max(...points, head[1] + 135);
  return low > GROUND_Y + 1 ? { ...f, lift: f.lift + (low - GROUND_Y) } : f;
}

/** The near (right) leg's outline as capsules (figure frame): thigh, shin, boot. */
function nearLeg(b: FullBodyPose): [P, P, number][] {
  const j = legJoints(b, "R");
  return [
    [j.hip, j.knee, 27],
    [j.knee, j.ankle, 25],
    [bootPoint(b, "R", -28, 14), bootPoint(b, "R", 62, 18), 15],
  ];
}
const distToSegment = ([px, py]: P, [ax, ay]: P, [bx, by]: P) => {
  const dx = bx - ax;
  const dy = by - ay;
  const u = clamp(((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1);
  return Math.hypot(px - ax - u * dx, py - ay - u * dy);
};
/** How far the ball overlaps the near leg (art units; ≤ 0: clear of it). */
export function nearLegOverlap(f: BodyFrame, ball: P): number {
  return Math.max(...nearLeg(f.body).map(([a, b, r]) => BALL_R + r - distToSegment(ball, toWorld(f, a), toWorld(f, b))));
}
/** The near shin or boot is over the ball's middle (it is on the far side of that leg). */
function nearLegCovers(f: BodyFrame, ball: P): boolean {
  return nearLeg(f.body).slice(1).some(([a, b, r]) => distToSegment(ball, toWorld(f, a), toWorld(f, b)) < r + 0.3 * BALL_R);
}

function build(id: CardAnimationId, plan: Plan, headTop = HEAD_TOP): Move {
  const s = sampler(plan.keys);
  const body = (t: number) => onGrass(bodyOf(s.values(t), s.shapes(t)));
  const at = (t: number, part: Part) => partPoint(body(t), part, headTop);
  const segs = plan.ball(body, at);
  const contacts: Contact[] = [...(plan.touches ?? [])];
  for (const g of segs) {
    if (g.kind === "on") contacts.push({ t: g.t0, part: g.part }, { t: (g.t0 + g.t1) / 2, part: g.part }, { t: g.t1, part: g.part });
    if (g.kind === "fly" && g.from) contacts.push({ t: g.t0, part: g.from });
    if (g.kind === "fly" && g.to) contacts.push({ t: g.t1, part: g.to });
  }
  const seen = new Set<string>();
  const unique = contacts.filter((c) => !seen.has(`${c.t}:${c.part}`) && !!seen.add(`${c.t}:${c.part}`)).sort((a, b) => a.t - b.t);
  const carried = segs.flatMap((g) => (g.kind === "on" ? [{ t0: g.t0, t1: g.t1, part: g.part }] : []));
  // Where a grounded carry starts (its roll is measured from there).
  const carryStart = segs.map((g) => (g.kind === "on" && g.ground ? at(g.t0, g.part)[0] : 0));

  // The spin where each segment starts, so the ball's turn is continuous.
  const spinStart: number[] = [];
  let rot = 0;
  const segRot = (i: number, t: number, start: number, pos: P): number => {
    const g = segs[i];
    switch (g.kind) {
      case "rest":
        return start;
      case "fly":
        return start + g.spin * (t - g.t0);
      case "roll":
        return start + ((pos[0] - g.a[0]) / BALL_R) * (180 / Math.PI);
      case "on":
        return g.ground ? start + ((pos[0] - carryStart[i]) / BALL_R) * (180 / Math.PI) : start + (g.spin ?? 0) * (t - g.t0);
    }
  };
  /** The ball in segment `g` at `t`; `f` is the body at `t` when the caller has it already. */
  const segPos = (g: BallSeg, t: number, f?: BodyFrame): P => {
    switch (g.kind) {
      case "rest":
        return g.at;
      case "fly":
        return flightAt(g.a, g.b, g.t0, g.t1, t);
      case "roll": {
        const u = clamp((t - g.t0) / (g.t1 - g.t0), 0, 1);
        const k = 1 - (1 - u) ** 2;
        return [lerp(g.a[0], g.b[0], k), lerp(g.a[1], g.b[1], k)];
      }
      case "on": {
        const inside = t >= g.t0 && t <= g.t1;
        const p = f && inside ? partPoint(f, g.part, headTop) : at(clamp(t, g.t0, g.t1), g.part);
        return g.ground ? [p[0], GROUND_Y - BALL_R] : p;
      }
    }
  };
  segs.forEach((g, i) => {
    spinStart.push(rot);
    rot = segRot(i, g.t1, rot, segPos(g, g.t1));
  });
  // Riding the near foot, thigh or sole (and just around a touch there) it is on the near side: in front.
  const nearParts: Part[] = ["lacesR", "soleR", "thighR", "toeR"];
  const depth: [number, number, boolean][] = [
    ...(plan.depth ?? []),
    ...carried.filter((c) => nearParts.includes(c.part)).map((c): [number, number, boolean] => [c.t0, c.t1, false]),
    ...unique.filter((c) => nearParts.includes(c.part)).map((c): [number, number, boolean] => [c.t - 0.08, c.t + 0.08, false]),
  ];

  const place = (t: number, f?: BodyFrame) => {
    let i = segs.findIndex((g) => t < g.t1);
    if (i < 0) i = segs.length - 1;
    const g = segs[i];
    const pos = t < segs[0].t0 ? segPos(segs[0], segs[0].t0) : segPos(g, t, f);
    return { pos, turn: segRot(i, t, spinStart[i], pos) };
  };
  // Behind when the near leg covers it (a step-over planted beside it, a touch with the far foot); otherwise in front.
  // Sampled once and debounced: a boot brushing past for a frame or two would make the ball flicker.
  const STEP = 0.01;
  const raw = Array.from({ length: Math.ceil(plan.duration / STEP) + 1 }, (_, k) => {
    const t = k * STEP;
    const forced = depth.find(([a, b]) => t >= a && t < b);
    if (forced) return forced[2];
    const f = body(t);
    return nearLegCovers(f, place(t, f).pos);
  });
  const behindAt = debounce(raw, Math.round(0.1 / STEP));

  const frame = (t: number): CardFrame => {
    const f = body(t);
    const { pos, turn } = place(t, f);
    const behind = behindAt[clamp(Math.round(t / STEP), 0, behindAt.length - 1)];
    const opacity = smooth((pos[1] - (SKY_Y - 140)) / 140);
    return { ...f, ball: { x: pos[0], y: pos[1], rot: turn, behind, opacity } };
  };
  return { id, duration: plan.duration, body, frame, contacts: unique, carried, depth: plan.depth ?? [] };
}

/** Runs shorter than `min` samples take the value around them. */
function debounce(values: boolean[], min: number): boolean[] {
  const out = [...values];
  let i = 0;
  while (i < out.length) {
    let j = i;
    while (j < out.length && out[j] === out[i]) j += 1;
    if (j - i < min && i > 0) for (let k = i; k < j; k += 1) out[k] = out[i - 1];
    i = j;
  }
  return out;
}

/** The ball from `a` touch to touch (each [t, part]), ballistic between them. */
function juggle(at: (t: number, part: Part) => P, from: { t: number; p: P; part?: Part }, touches: [number, Part][], spin = 420): BallSeg[] {
  const out: BallSeg[] = [];
  let prev = from;
  touches.forEach(([t, part], i) => {
    const p = at(t, part);
    out.push({ kind: "fly", t0: prev.t, t1: t, a: prev.p, b: p, spin: i % 2 ? -spin : spin, from: prev.part, to: part });
    prev = { t, p, part };
  });
  return out;
}

/** The ball dropped off the laces to the grass in front, a little bounce, and back to rest (after a cushioned catch). */
function settle(from: { t: number; p: P }, landX = REST_BALL[0] + 14): BallSeg[] {
  const land: P = [landX, REST_BALL[1]];
  const t1 = from.t + 0.2;
  return [
    { kind: "fly", t0: from.t, t1, a: from.p, b: land, spin: -260 },
    { kind: "fly", t0: t1, t1: t1 + 0.22, a: land, b: REST_BALL, spin: -200 },
  ];
}

/* ── shared phrases ─────────────────────────────────────────────────────────────────────────────────────────── */

/** The toe gets under the ball (its lower back), and lifts it: the ball leaves the grass at SCOOP.launch. */
export const SCOOP = { set: 0.22, launch: 0.3, lifted: 0.42 };
export const SCOOP_FOOT: Foot = [REST_BALL[0] - 0.72 * BALL_R - 79, REST_BALL[1] + 0.62 * BALL_R - 27, 0];
export const scoopKeys = (): [number, KeyPatch][] => [
  [0, {}],
  [SCOOP.set, { R: [SCOOP_FOOT[0], SCOOP_FOOT[1], 0], bx: 8, by: 10, lean: 3, arms: LOW }],
  [SCOOP.launch, { R: SCOOP_FOOT }],
  [SCOOP.lifted, { R: [348, 742, 18], by: 9 }],
];

export const lacesR = (bx = 14): KeyPatch => ({ R: [446, 748, 18], bx, by: 12 });
export const lacesL = (bx = 18): KeyPatch => ({ L: [346, 748, 18], bx, by: 12 });
/** Both feet light between touches (a little hop). */
const between = (lift = 6): KeyPatch => ({ lift });

/* ── the moves ──────────────────────────────────────────────────────────────────────────────────────────────── */

/** The sole flat on top of a ball resting at `x` (flat, so the sole's contact point is right over its middle). */
export const ON_BALL = (x: number): Foot => [x - 22, GROUND_Y - 2 * BALL_R - 33, 0];

/** Free · Toe Taps: the soles take turns tapping the top of the ball, a hop between each, arms loose for balance. */
function toeTaps(): Plan {
  const x = REST_BALL[0];
  const tap = (t: number, side: Side): [number, KeyPatch][] => {
    const swing = side === "R" ? 1 : -1;
    const a = arms(seg(-40 - 10 * swing, -52 - 14 * swing, -55, "open"), seg(40 - 10 * swing, 52 - 14 * swing, 55, "open"));
    return [
      [t - 0.13, { lift: 9, L: side === "R" ? [205, 770, 4] : [300, 735, 6], R: side === "R" ? [380, 735, 6] : [330, 770, 4] }],
      [t, { lift: 0, L: side === "R" ? [205, ANKLE_Y, 0] : ON_BALL(x), R: side === "R" ? ON_BALL(x) : [332, ANKLE_Y, 0], arms: a }],
    ];
  };
  const taps: [number, Side][] = [[0.42, "R"], [0.72, "L"], [1.02, "R"], [1.32, "L"], [1.62, "R"], [1.92, "L"]];
  return {
    duration: 2.5,
    keys: keys([
      [0, {}],
      [0.2, { bx: 34, by: 12, lean: 3, arms: LOW }],
      ...taps.flatMap(([t, side]) => tap(t, side)),
      [2.12, { lift: 6, L: [200, 770, 2], R: [320, 770, 2] }],
      [2.25, { lift: 0, L: PLANT_L, R: PLANT_R, bx: 8, by: 11 }],
      [2.5, { ...REST_KEY }],
    ]),
    ball: () => [{ kind: "rest", t0: 0, t1: 2.5, at: REST_BALL }],
    touches: taps.map(([t, side]) => ({ t, part: side === "R" ? "soleR" : "soleL" })),
  };
}

/** Common · Drag-Back: the sole on top rolls it out, drags it back under him with a hop, rolls it out again, stops it. */
function dragBack(): Plan {
  return {
    duration: 2.9,
    keys: keys([
      [0, {}],
      [0.3, { R: ON_BALL(REST_BALL[0]), bx: 22, by: 10, lean: 4, arms: LOW }],
      [0.62, { R: ON_BALL(REST_BALL[0] + 34), bx: 40, lean: 8 }],
      [0.82, { bx: 10, by: 18, lean: -2, arms: WINGS }],
      [1.02, { R: ON_BALL(300), bx: -8, by: 16, lean: -6 }],
      [1.22, { by: 12 }],
      [1.58, { R: ON_BALL(REST_BALL[0]), bx: 24, by: 10, lean: 6, arms: LOW }],
      [1.85, { bx: 14, lean: -5, arms: HIPS }],
      [2.05, { by: 13, lean: -2 }],
      [2.3, { by: 10, lean: -6 }],
      [2.55, { R: PLANT_R, bx: 4, lean: 0, arms: IDLE_ARMS }],
      [2.9, { ...REST_KEY }],
    ]),
    ball: () => [
      { kind: "rest", t0: 0, t1: 0.3, at: REST_BALL },
      { kind: "on", t0: 0.3, t1: 2.3, part: "soleR", ground: true },
      { kind: "rest", t0: 2.3, t1: 2.9, at: REST_BALL },
    ],
  };
}

/** Common · Keepy-Ups: toe-flick, right, left, right, up onto the thigh, and caught dead on the laces. */
function keepyUps(): Plan {
  const T = { r1: 0.74, l1: 1.16, r2: 1.58, thigh: 2.06, catch: 2.5 };
  return {
    duration: 3.4,
    keys: keys([
      ...scoopKeys(),
      [T.r1, { ...lacesR(), arms: WINGS, lean: -2 }],
      [0.95, { ...between(), R: [325, 772, 0], L: [190, 770, 0] }],
      [T.l1, { ...lacesL(), R: [322, ANKLE_Y, 0], lift: 0 }],
      [1.37, { ...between(), L: [215, 772, 0], R: [330, 770, 0] }],
      [T.r2, { ...lacesR(16), L: [205, ANKLE_Y, 0], lift: 0 }],
      [1.82, { R: [348, 760, -6], by: 14 }],
      [T.thigh, { R: [395, 690, -22], by: 14, lean: -4 }],
      [2.28, { R: [376, 712, 4], by: 12 }],
      [T.catch, { R: [374, 702, 8], lean: -2 }],
      [2.62, { R: [336, 768, 0], by: 16, arms: LOW }],
      [2.82, { R: PLANT_R, L: PLANT_L, bx: 4, by: 10 }],
      [3.4, { ...REST_KEY }],
    ]),
    ball: (_b, at) => [
      { kind: "rest", t0: 0, t1: SCOOP.launch, at: REST_BALL },
      ...juggle(at, { t: SCOOP.launch, p: REST_BALL, part: "toeR" }, [[T.r1, "lacesR"], [T.l1, "lacesL"], [T.r2, "lacesR"], [T.thigh, "thighR"], [T.catch, "lacesR"]]),
      { kind: "on", t0: T.catch, t1: 2.6, part: "lacesR" },
      ...settle({ t: 2.6, p: at(2.6, "lacesR") }),
      { kind: "rest", t0: 3.02, t1: 3.4, at: REST_BALL },
    ],
  };
}

/** Common · Step-Overs: the right leg whips over the ball and back, three times, hips swaying, arms out wide. */
function stepOvers(): Plan {
  const over = (t: number, d: number, side: 1 | -1): [number, KeyPatch][] => [
    // Up and over the ball, down beside it (side 1) or back where it came from (−1).
    [t, { R: [side > 0 ? 330 : 470, 760, 10], lift: 0 }],
    [t + d * 0.45, { R: [412, 670, 8], bx: side > 0 ? 22 : 4, by: 16, lean: side > 0 ? 6 : -4, arms: side > 0 ? arms(seg(-95, -110, -112, "open"), seg(45, 40, 40, "open")) : arms(seg(-45, -40, -40, "open"), seg(95, 110, 112, "open")) }],
    [t + d, { R: side > 0 ? [466, ANKLE_Y, 0] : [330, ANKLE_Y, 0], bx: side > 0 ? 34 : -8, by: 20, lean: side > 0 ? 9 : -6 }],
  ];
  return {
    duration: 2.9,
    keys: keys([
      [0, {}],
      [0.2, { by: 16, bx: 6, arms: LOW }],
      [0.3, { R: [318, ANKLE_Y, 0] }],
      ...over(0.34, 0.38, 1),
      ...over(0.78, 0.32, -1),
      ...over(1.16, 0.3, 1),
      ...over(1.52, 0.3, -1),
      [1.95, { R: ON_BALL(REST_BALL[0]), bx: 20, by: 12, lean: 2, arms: HIPS }],
      [2.15, { lean: -5 }],
      [2.4, { by: 10 }],
      [2.62, { R: PLANT_R, bx: 0, lean: 0, arms: IDLE_ARMS }],
      [2.9, { ...REST_KEY }],
    ]),
    ball: () => [
      { kind: "rest", t0: 0, t1: 1.95, at: REST_BALL },
      { kind: "on", t0: 1.95, t1: 2.4, part: "soleR", ground: true },
      { kind: "rest", t0: 2.4, t1: 2.9, at: REST_BALL },
    ],
  };
}

/** Rare · Around the World: popped up off the laces, the right boot circles round it while it hangs (passing in front
 * of it, then round behind it), caught on the laces, a touch with the left, caught again. */
function aroundTheWorld(): Plan {
  const T = { r1: 0.72, pop: 1.1, orbit: [1.2, 1.6] as const, catch: 1.72, l1: 2.14, rCatch: 2.56 };
  const lead: [number, KeyPatch][] = [
    ...scoopKeys(),
    [T.r1, { ...lacesR(), arms: WINGS }],
    [0.92, { ...between(), R: [330, 770, 0] }],
    [T.pop, { ...lacesR(), lift: 0 }],
  ];
  const tail: [number, KeyPatch][] = [
    [T.catch, { ...lacesR(), bx: 14, lean: -2, lift: 0 }],
    [1.93, { ...between(), R: [325, 772, 0], L: [195, 770, 0] }],
    [T.l1, { ...lacesL(), R: [322, ANKLE_Y, 0], lift: 0 }],
    [2.35, { ...between(), L: [210, 772, 0], R: [340, 760, 0] }],
    [T.rCatch, { ...lacesR(), L: [200, ANKLE_Y, 0], lift: 0 }],
    [2.68, { R: [336, 768, 0], by: 16, arms: LOW }],
    [2.88, { R: PLANT_R, L: PLANT_L, bx: 4, by: 10 }],
    [3.4, { ...REST_KEY }],
  ];
  const ball: Plan["ball"] = (_b, at) => [
    { kind: "rest", t0: 0, t1: SCOOP.launch, at: REST_BALL },
    ...juggle(at, { t: SCOOP.launch, p: REST_BALL, part: "toeR" }, [[T.r1, "lacesR"], [T.pop, "lacesR"], [T.catch, "lacesR"], [T.l1, "lacesL"], [T.rCatch, "lacesR"]]),
    { kind: "on", t0: T.rCatch, t1: 2.66, part: "lacesR" },
    ...settle({ t: 2.66, p: at(2.66, "lacesR") }),
    { kind: "rest", t0: 3.08, t1: 3.4, at: REST_BALL },
  ];
  // Where the ball hangs during the orbit (the keys at the pop and the catch fix its flight), then the boot's orbit
  // round it: a horizontal circle seen side-on — out to its left, across its front, out to its right, round its back.
  const flight = build("groove", { duration: 3.4, keys: keys([...lead, ...tail]), ball });
  const [o0, o1] = T.orbit;
  const orbit: [number, KeyPatch][] = [180, 90, 0, -90, -180].map((deg, k) => {
    const t = o0 + ((o1 - o0) * k) / 4;
    const b = flight.frame(t).ball;
    const a = (deg * Math.PI) / 180;
    return [t, { R: [b.x - 22 + 92 * Math.cos(a), b.y + 44 + 14 * Math.sin(a), 6], bx: 30, by: 14, lean: -6, lift: 0 }];
  });
  return {
    duration: 3.4,
    keys: keys([...lead, ...orbit, ...tail]),
    // The near boot crosses in front of the ball, then goes round behind it.
    depth: [[o0 + 0.03, (o0 + o1) / 2, true], [(o0 + o1) / 2, o1 + 0.06, false]],
    ball,
  };
}

/** Rare · Header Juggle: up off the laces onto the head, head, shoulder, head, down onto the laces. */
function headerJuggle(): Plan {
  const T = { r1: 0.72, h1: 1.52, h2: 1.88, sh: 2.24, h3: 2.6, catch: 3.18 };
  const header = (t: number, extra: KeyPatch = {}): [number, KeyPatch][] => [
    [t - 0.16, { by: 30, lean: -4, lift: 0, R: [322, ANKLE_Y, 0], L: [200, ANKLE_Y, 0] }],
    [t, { by: 8, lean: -10, lift: 6, ...extra }],
  ];
  return {
    duration: 3.9,
    keys: keys([
      ...scoopKeys(),
      [T.r1, { ...lacesR(), arms: WINGS }],
      [0.95, { R: [330, 770, 0], by: 18, lean: -6 }],
      [1.2, { R: [322, ANKLE_Y, 0], by: 12, lean: -8 }],
      ...header(T.h1, { bx: 8 }),
      ...header(T.h2, { bx: 16, lean: 4 }),
      // He leans away to his left so it drops past his head onto the right shoulder.
      [T.sh - 0.2, { by: 22, lean: -14, bx: -14, lift: 0 }],
      [T.sh, { by: 12, lean: -18, bx: -16, lift: 4, arms: arms(seg(-100, -120, -124, "open"), seg(60, 70, 72, "open")) }],
      [T.sh + 0.12, { by: 18, lean: -15, bx: -12, lift: 0 }],
      ...header(T.h3, { bx: 4, lean: 2, arms: WINGS }),
      // Heads it forward and sways back out of its way as it drops to the foot.
      [2.82, { by: 18, lean: -14, bx: -10, lift: 0 }],
      [3.02, { R: [400, 760, 10], by: 12, lean: -8, bx: 4 }],
      [T.catch, { ...lacesR(), lean: -2 }],
      [3.3, { R: [336, 768, 0], by: 16, arms: LOW }],
      [3.5, { R: PLANT_R, L: PLANT_L, bx: 4, by: 10 }],
      [3.9, { ...REST_KEY }],
    ]),
    ball: (_b, at) => [
      { kind: "rest", t0: 0, t1: SCOOP.launch, at: REST_BALL },
      ...juggle(at, { t: SCOOP.launch, p: REST_BALL, part: "toeR" }, [[T.r1, "lacesR"], [T.h1, "head"], [T.h2, "head"], [T.sh, "shoulderR"], [T.h3, "head"], [T.catch, "lacesR"]], 300),
      { kind: "on", t0: T.catch, t1: 3.28, part: "lacesR" },
      ...settle({ t: 3.28, p: at(3.28, "lacesR") }),
      { kind: "rest", t0: 3.7, t1: 3.9, at: REST_BALL },
    ],
  };
}

/** Rare · Showboat: popped up high, killed dead under the sole, arms folded, chin up — then rolled back. */
function showboat(): Plan {
  const T = { r1: 0.72, trap: 1.48 };
  const trapX = REST_BALL[0] + 24;
  return {
    duration: 3.4,
    keys: keys([
      ...scoopKeys(),
      [T.r1, { ...lacesR(), arms: WINGS }],
      [0.95, { R: [330, 740, 6], by: 14, lean: -6 }],
      [1.22, { R: [340, 660, 22], by: 12, lean: -8 }],
      [T.trap, { R: ON_BALL(trapX), bx: 26, by: 14, lean: 4, arms: LOW }],
      [1.75, { bx: 20, lean: -2, arms: FOLDED }],
      [1.95, { by: 10, lean: -8 }],
      [2.2, { by: 13, lean: -4 }],
      [2.45, { by: 10, lean: -8 }],
      [2.72, { R: ON_BALL(REST_BALL[0]), bx: 16, lean: 0, arms: LOW }],
      [3.0, { R: PLANT_R, bx: 0, by: 9, arms: IDLE_ARMS }],
      [3.4, { ...REST_KEY }],
    ]),
    ball: (_b, at) => [
      { kind: "rest", t0: 0, t1: SCOOP.launch, at: REST_BALL },
      ...juggle(at, { t: SCOOP.launch, p: REST_BALL, part: "toeR" }, [[T.r1, "lacesR"]]),
      { kind: "fly", t0: T.r1, t1: T.trap, a: at(T.r1, "lacesR"), b: [at(T.trap, "soleR")[0], REST_BALL[1]], spin: -380, from: "lacesR", to: "soleR" },
      { kind: "on", t0: T.trap, t1: 2.72, part: "soleR", ground: true },
      { kind: "rest", t0: 2.72, t1: 3.4, at: REST_BALL },
    ],
  };
}

/** Bent right over for a neck stall, the back flat and facing up. */
const NECK_BENT: KeyPatch = { lean: 62, bx: -36, by: 52, R: [336, ANKLE_Y, 0], L: [196, ANKLE_Y, 0], lift: 0 };
// Arm angles are in the upper body's frame, which leans: these hold the arms level while he is bent over.
const wingsBent = (lean: number, dip = 0): ArmPose => arms(seg(-90 + lean - dip, -100 + lean - dip, -104 + lean, "open"), seg(90 + lean + dip, 100 + lean + dip, 104 + lean, "open"));

/** Epic · Neck Stall: up onto the head, then he bends right over and catches it on the back of his neck, wings out. */
function neckStall(): Plan {
  const T = { r1: 0.72, head: 1.5, neck: 2.02, pop: 2.72, catch: 3.22 };
  return {
    duration: 3.85,
    keys: keys([
      ...scoopKeys(),
      [T.r1, { ...lacesR(), arms: WINGS }],
      [0.98, { R: [330, 770, 0], by: 18, lean: -6 }],
      [1.22, { R: [322, ANKLE_Y, 0], by: 14, lean: -8 }],
      [T.head - 0.14, { by: 30, lean: -6, R: [322, ANKLE_Y, 0], lift: 0 }],
      [T.head, { by: 8, lean: -12, lift: 8 }],
      [1.68, { by: 22, lean: 18, lift: 0, arms: wingsBent(18) }],
      [1.9, { ...NECK_BENT, lean: 56, arms: wingsBent(56) }],
      [T.neck, { ...NECK_BENT, arms: wingsBent(62) }],
      [2.2, { lean: 60, bx: -30, arms: wingsBent(60, 12) }],
      [2.4, { lean: 64, bx: -40, arms: wingsBent(64, -12) }],
      [2.58, { lean: 62, bx: -36, by: 56, arms: wingsBent(62) }],
      [T.pop, { lean: 8, bx: 0, by: 12, lift: 8, arms: SPRING }],
      [2.92, { lean: -4, by: 14, lift: 0, R: [348, 750, 4], arms: WINGS }],
      [T.catch, { ...lacesR(), lean: -2 }],
      [3.34, { R: [336, 768, 0], by: 16, arms: LOW }],
      [3.54, { R: PLANT_R, L: PLANT_L, bx: 4, by: 10 }],
      [3.85, { ...REST_KEY }],
    ]),
    ball: (_b, at) => [
      { kind: "rest", t0: 0, t1: SCOOP.launch, at: REST_BALL },
      ...juggle(at, { t: SCOOP.launch, p: REST_BALL, part: "toeR" }, [[T.r1, "lacesR"], [T.head, "head"], [T.neck, "neck"]], 300),
      { kind: "on", t0: T.neck, t1: T.pop, part: "neck" },
      { kind: "fly", t0: T.pop, t1: T.catch, a: at(T.pop, "neck"), b: at(T.catch, "lacesR"), spin: 320, from: "neck", to: "lacesR" },
      { kind: "on", t0: T.catch, t1: 3.32, part: "lacesR" },
      ...settle({ t: 3.32, p: at(3.32, "lacesR") }),
      { kind: "rest", t0: 3.74, t1: 3.85, at: REST_BALL },
    ],
  };
}

/** Epic · Finger Spin: laces, thigh, up onto a raised finger, spun there, dropped back onto the laces. */
function fingerSpin(): Plan {
  const T = { r1: 0.72, thigh: 1.16, finger: 1.78, drop: 2.78, catch: 3.24 };
  const POINT_UP: ArmPose = arms(seg(-82, -100, -104, "open"), seg(128, 158, 166, "point"));
  return {
    duration: 3.95,
    keys: keys([
      ...scoopKeys(),
      [T.r1, { ...lacesR(), arms: WINGS }],
      [0.94, { R: [350, 760, -6], by: 14 }],
      [T.thigh, { R: [395, 690, -22], by: 14, lean: -4 }],
      [1.42, { R: [322, ANKLE_Y, 0], by: 18, lean: -6, arms: arms(seg(-82, -100, -104, "open"), seg(115, 140, 150, "open")) }],
      [1.64, { by: 12, lean: -10, arms: POINT_UP }],
      [T.finger, { by: 14, lean: -10 }],
      [2.05, { by: 10, bx: 6, lean: -12 }],
      [2.3, { by: 14, bx: -4, lean: -8 }],
      [2.55, { by: 10, bx: 6, lean: -12 }],
      [T.drop, { by: 12, bx: 0, lean: -8, R: [330, 770, 0] }],
      [3.04, { R: [356, 728, 6], arms: WINGS }],
      [T.catch, { ...lacesR(), lean: -2 }],
      [3.36, { R: [336, 768, 0], by: 16, arms: LOW }],
      [3.56, { R: PLANT_R, L: PLANT_L, bx: 4, by: 10 }],
      [3.95, { ...REST_KEY }],
    ]),
    ball: (_b, at) => [
      { kind: "rest", t0: 0, t1: SCOOP.launch, at: REST_BALL },
      ...juggle(at, { t: SCOOP.launch, p: REST_BALL, part: "toeR" }, [[T.r1, "lacesR"], [T.thigh, "thighR"], [T.finger, "fingerR"]], 300),
      { kind: "on", t0: T.finger, t1: T.drop, part: "fingerR", spin: 1500 },
      { kind: "fly", t0: T.drop, t1: T.catch, a: at(T.drop, "fingerR"), b: at(T.catch, "lacesR"), spin: 500, from: "fingerR", to: "lacesR" },
      { kind: "on", t0: T.catch, t1: 3.34, part: "lacesR" },
      ...settle({ t: 3.34, p: at(3.34, "lacesR") }),
      { kind: "rest", t0: 3.76, t1: 3.95, at: REST_BALL },
    ],
  };
}

/** The rainbow's lead-in: the sole drags it back behind him, it rolls up the back of the left calf, and the heel
 * flicks it up over his head at RAINBOW.flick. */
const RAINBOW = { drag: 0.3, behind: 0.7, roll: 0.8, climb: 0.92, flick: 1.0 };
const rainbowKeys = (): [number, KeyPatch][] => [
  [0, {}],
  [RAINBOW.drag, { R: ON_BALL(REST_BALL[0]), bx: 14, by: 12, lean: 4, arms: LOW }],
  [RAINBOW.behind, { R: ON_BALL(172), bx: -26, by: 18, lean: 6, L: [200, ANKLE_Y, 0] }],
  [0.82, { R: [214, 736, 14], L: [206, 770, -14], by: 20 }],
  [RAINBOW.climb, { R: [262, 750, 6], L: [214, 730, -24], bx: -14, by: 14, lean: 10 }],
  [RAINBOW.flick, { L: [126, 600, -30], bx: 6, by: 10, lean: 18, lift: 14, arms: arms(seg(-60, -80, -84, "open"), seg(120, 140, 146, "open")) }],
];
const rainbowBall = (at: (t: number, part: Part) => P): BallSeg[] => {
  const T = RAINBOW;
  return [
    { kind: "rest", t0: 0, t1: T.drag, at: REST_BALL },
    { kind: "on", t0: T.drag, t1: T.behind, part: "soleR", ground: true },
    { kind: "roll", t0: T.behind, t1: T.roll, a: [at(T.behind, "soleR")[0], REST_BALL[1]], b: [150, REST_BALL[1]] },
    { kind: "fly", t0: T.roll, t1: T.climb, a: [150, REST_BALL[1]], b: at(T.climb, "calfL"), spin: -300, to: "calfL" },
    { kind: "on", t0: T.climb, t1: T.flick, part: "calfL" },
  ];
};

/** Legendary · Rainbow Flick: dragged back behind him, rolled up the back of the left calf, flicked over his head by
 * the heel, killed on the laces in front — and a ta-da. */
function rainbowFlick(): Plan {
  const T = { ...RAINBOW, catch: 2.22 };
  return {
    duration: 3.88,
    keys: keys([
      ...rainbowKeys(),
      [1.23, { L: [190, 760, 0], R: [320, 760, 0], lean: 2, lift: 8 }],
      [1.42, { L: PLANT_L, R: [322, ANKLE_Y, 0], bx: 0, by: 16, lean: -8, lift: 0, arms: WINGS }],
      [1.88, { by: 12, lean: -10 }],
      [2.08, { R: [352, 736, 8], by: 12 }],
      [T.catch, { ...lacesR(), lean: -4 }],
      [2.34, { R: [336, 768, 0], by: 16, arms: LOW }],
      [2.56, { R: PLANT_R, by: 10, bx: 2 }],
      [2.78, { by: 6, lean: -8, arms: TA_DA }],
      [3.28, { by: 8, lean: -6 }],
      [3.58, { lean: 0, arms: IDLE_ARMS }],
      [3.88, { ...REST_KEY }],
    ]),
    ball: (_b, at) => [
      ...rainbowBall(at),
      { kind: "fly", t0: T.flick, t1: T.catch, a: at(T.flick, "calfL"), b: at(T.catch, "lacesR"), spin: 520, from: "calfL", to: "lacesR" },
      { kind: "on", t0: T.catch, t1: 2.32, part: "lacesR" },
      ...settle({ t: 2.32, p: at(2.32, "lacesR") }),
      { kind: "rest", t0: 2.74, t1: 3.88, at: REST_BALL },
    ],
    // Behind his legs while it's dragged back and climbs his calf, and up his back until it's over his head.
    depth: [[0.58, 1.46, true]],
  };
}

/** Legendary · Bicycle Kick: keepy-ups, popped high, over backwards and volleyed into the sky; up, arms folded, and he
 * kills it on the laces as it comes back down. */
function bicycleKick(): Plan {
  const T = { r1: 0.66, pop: 1.02, load: 1.32, kick: 1.72, ground: 2.08, catch: 3.46 };
  return {
    duration: 4,
    keys: keys([
      ...scoopKeys(),
      [T.r1, { ...lacesR(), arms: WINGS }],
      [0.84, { R: [330, 770, 0], lift: 4 }],
      [T.pop, { ...lacesR(), R: [376, 690, 18], lift: 0 }],
      [1.16, { R: [330, ANKLE_Y, 0], by: 26, lean: -16, bx: -24 }],
      [T.load, { by: 54, lean: -16, bx: -30, arms: BACK }],
      [1.48, { by: 12, lean: -8, lift: 120, shift: 80, tilt: -30, L: [330, 560, -20], R: [290, 760, -10], arms: SPRING }],
      [1.6, { tilt: -70, lift: 210, shift: 150, L: [300, 640, -30], R: [430, 560, -30], arms: WINGS }],
      [T.kick, { tilt: -100, lift: 230, shift: 190, L: [250, 760, -20], R: [500, 450, -40], arms: arms(seg(-20, -30, -30, "open"), seg(100, 120, 120, "open")) }],
      [1.86, { tilt: -100, lift: 150, shift: 195, R: [470, 540, -30], L: [320, 700, -10] }],
      [T.ground, { tilt: -80, lift: -190, shift: 200, R: [400, 650, -10], L: [330, 680, -10], arms: arms(seg(20, 30, 30, "flat"), seg(-10, 10, 10, "flat")) }],
      [2.3, { tilt: -60, lift: -170, shift: 150, R: [330, 720, 0], L: [250, 720, 0], by: 30 }],
      [2.55, { tilt: -10, lift: -40, shift: 50, R: [330, ANKLE_Y, 0], L: [210, ANKLE_Y, 0], by: 60, lean: 16, arms: LOW }],
      [2.8, { tilt: 0, lift: 0, shift: 0, L: PLANT_L, R: PLANT_R, by: 10, lean: -4, bx: 0, arms: FOLDED }],
      [3.1, { lean: -12, by: 9 }],
      [3.3, { R: [352, 732, 8], lean: -10, by: 11 }],
      [T.catch, { ...lacesR(), lean: -8 }],
      [3.58, { R: [336, 768, 0], by: 14 }],
      [3.76, { R: PLANT_R, bx: 2, by: 9, arms: IDLE_ARMS }],
      [4, { ...REST_KEY }],
    ]),
    ball: (body, at) => {
      const strike = partPoint(body(T.kick), "lacesR");
      return [
        { kind: "rest", t0: 0, t1: SCOOP.launch, at: REST_BALL },
        ...juggle(at, { t: SCOOP.launch, p: REST_BALL, part: "toeR" }, [[T.r1, "lacesR"], [T.pop, "lacesR"], [T.kick, "lacesR"]], 360),
        { kind: "fly", t0: T.kick, t1: T.catch, a: strike, b: at(T.catch, "lacesR"), spin: 1100, from: "lacesR", to: "lacesR" },
        { kind: "on", t0: T.catch, t1: 3.56, part: "lacesR" },
        ...settle({ t: 3.56, p: at(3.56, "lacesR") }),
        { kind: "rest", t0: 3.98, t1: 4, at: REST_BALL },
      ];
    },
    depth: [[T.load, T.kick + 0.05, false]],
  };
}

/** Arms out wide for balance, see-sawing by `tip` (+: the left hand up, the right down). */
const balanceArms = (tip: number): ArmPose => arms(seg(-84 - tip, -98 - tip, -102 - tip, "open"), seg(84 - tip, 98 - tip, 102 - tip, "open"));

/** Earned · Rainbow Header: the rainbow flick, but he steps in under it and catches it dead on his head, balances it
 * there, nods it off and kills it on the laces. */
function rainbowHeader(): Plan {
  const T = { ...RAINBOW, head: 1.74, drop: 2.4, catch: 3.0 };
  const under = 58;
  // The right arm drops out of the ball's way as it rolls off his head past that shoulder.
  const clearArm = arms(seg(-88, -104, -108, "open"), seg(48, 40, 40, "open"));
  return {
    duration: 3.9,
    keys: keys([
      ...rainbowKeys(),
      [1.23, { L: [190, 760, 0], R: [320, 760, 0], lean: 2, lift: 8 }],
      [1.36, { L: [200, ANKLE_Y, 0], R: [330, ANKLE_Y, 0], bx: 12, by: 18, lean: -6, lift: 0, arms: WINGS }],
      // Two quick steps forward to get under it, eyes up.
      [1.47, { R: [366, 768, 4], bx: 30, by: 14, lean: -5 }],
      [1.56, { R: [382, ANKLE_Y, 0], L: [222, 772, 2], bx: 44, by: 15 }],
      [1.65, { L: [242, ANKLE_Y, 0], bx: under, by: 12, lean: -3, arms: balanceArms(0) }],
      // Rises to meet it, then gives with it so it dies on his head.
      [T.head - 0.03, { by: 6, lean: -2 }],
      [T.head + 0.1, { by: 22, lean: -3, arms: balanceArms(-8) }],
      [1.98, { by: 17, bx: under + 6, lean: -1, arms: balanceArms(10) }],
      [2.14, { by: 20, bx: under - 6, lean: -4, arms: balanceArms(-9) }],
      [T.drop - 0.1, { by: 18, bx: under + 2, lean: -2, arms: balanceArms(4) }],
      // Tips his head and lets it roll off forward, swaying back out of its way as it drops to the foot.
      [T.drop, { by: 14, bx: under, lean: 3, arms: clearArm }],
      [2.58, { by: 18, bx: 40, lean: -9, R: [392, 766, 4] }],
      [2.8, { R: [420, 744, 12], by: 14, lean: -6 }],
      [T.catch, { ...lacesR(36), lean: -3, arms: WINGS }],
      [3.12, { R: [372, 768, 0], by: 16, arms: LOW }],
      [3.28, { R: [330, ANKLE_Y, 0], bx: 22, by: 12 }],
      [3.4, { L: [206, 772, 2], bx: 12, by: 13, lean: -1 }],
      [3.5, { L: PLANT_L, R: PLANT_R, bx: 4, by: 10, lean: 0, arms: IDLE_ARMS }],
      [3.9, { ...REST_KEY }],
    ]),
    ball: (_b, at) => [
      ...rainbowBall(at),
      { kind: "fly", t0: T.flick, t1: T.head, a: at(T.flick, "calfL"), b: at(T.head, "head"), spin: 480, from: "calfL", to: "head" },
      { kind: "on", t0: T.head, t1: T.drop, part: "head" },
      { kind: "fly", t0: T.drop, t1: T.catch, a: at(T.drop, "head"), b: at(T.catch, "lacesR"), spin: 300, from: "head", to: "lacesR" },
      { kind: "on", t0: T.catch, t1: 3.08, part: "lacesR" },
      ...settle({ t: 3.08, p: at(3.08, "lacesR") }),
      { kind: "rest", t0: 3.5, t1: 3.9, at: REST_BALL },
    ],
    // Behind his legs and up his back until it's over his head.
    depth: [[0.58, 1.46, true]],
  };
}

/** Earned · Golden Juggle: scoop, laces, header, onto the right shoulder, header, bent over into a neck stall, popped
 * up, killed on the laces — ta-da. */
function goldenJuggle(): Plan {
  const T = { r1: 0.64, h1: 1.32, sh: 1.66, h2: 1.98, neck: 2.48, pop: 2.78, catch: 3.22 };
  return {
    duration: 4,
    keys: keys([
      ...scoopKeys(),
      [T.r1, { ...lacesR(), arms: WINGS }],
      // Sways back out of the ball's way as it climbs past his face.
      [0.88, { R: [330, 770, 0], by: 18, lean: -11 }],
      [1.08, { R: [322, ANKLE_Y, 0], by: 16, lean: -10 }],
      [T.h1 - 0.16, { by: 30, lean: -6, lift: 0, L: [200, ANKLE_Y, 0] }],
      [T.h1, { by: 8, lean: -10, lift: 6, bx: 8 }],
      // Leans away to his left so it drops past his head onto the right shoulder.
      [T.sh - 0.18, { by: 22, lean: -14, bx: -14, lift: 0 }],
      [T.sh, { by: 12, lean: -18, bx: -16, lift: 4, arms: arms(seg(-100, -120, -124, "open"), seg(60, 70, 72, "open")) }],
      [T.sh + 0.12, { by: 18, lean: -15, bx: -12, lift: 0 }],
      [T.h2 - 0.12, { by: 30, lean: -7, bx: -6, arms: WINGS }],
      [T.h2, { by: 8, lean: -12, bx: 4, lift: 8 }],
      [T.h2 + 0.18, { by: 22, lean: 18, lift: 0, arms: wingsBent(18) }],
      [T.neck - 0.1, { ...NECK_BENT, lean: 56, arms: wingsBent(56) }],
      [T.neck, { ...NECK_BENT, arms: wingsBent(62) }],
      [2.6, { lean: 61, bx: -32, arms: wingsBent(61, 10) }],
      [T.pop - 0.12, { lean: 63, bx: -38, by: 56, arms: wingsBent(63, -6) }],
      [T.pop, { lean: 8, bx: 0, by: 12, lift: 8, arms: SPRING }],
      [2.96, { lean: -4, by: 14, lift: 0, R: [348, 750, 4], arms: WINGS }],
      [T.catch, { ...lacesR(), lean: -2 }],
      [3.32, { R: [336, 768, 0], by: 16, arms: LOW }],
      [3.46, { R: PLANT_R, L: PLANT_L, bx: 4, by: 10 }],
      [3.6, { by: 4, lean: -8, arms: TA_DA }],
      [3.8, { by: 6, lean: -6 }],
      [4, { ...REST_KEY }],
    ]),
    ball: (_b, at) => [
      { kind: "rest", t0: 0, t1: SCOOP.launch, at: REST_BALL },
      ...juggle(at, { t: SCOOP.launch, p: REST_BALL, part: "toeR" }, [[T.r1, "lacesR"], [T.h1, "head"], [T.sh, "shoulderR"], [T.h2, "head"], [T.neck, "neck"]], 300),
      { kind: "on", t0: T.neck, t1: T.pop, part: "neck" },
      { kind: "fly", t0: T.pop, t1: T.catch, a: at(T.pop, "neck"), b: at(T.catch, "lacesR"), spin: 320, from: "neck", to: "lacesR" },
      { kind: "on", t0: T.catch, t1: 3.3, part: "lacesR" },
      ...settle({ t: 3.3, p: at(3.3, "lacesR") }),
      { kind: "rest", t0: 3.72, t1: 4, at: REST_BALL },
    ],
    // Popped off his back as he straightens, it rolls over behind his shoulders and comes out in front of him.
    depth: [[T.pop - 0.08, 3.02, true]],
  };
}

/** Earned · Trophy Polish: a sole on top of the ball rubs it to a shine, then both arms go up as if lifting a cup. */
function trophyPolish(): Plan {
  const x = REST_BALL[0];
  const rubs = [0.78, 1.04, 1.3, 1.56];
  return {
    duration: 3.1,
    keys: keys([
      [0, {}],
      [0.25, { bx: 30, by: 12, lean: 3, arms: LOW }],
      [0.52, { R: ON_BALL(x), bx: 26, by: 10, arms: HIPS }],
      ...rubs.map((t, i): [number, KeyPatch] => [t, { R: ON_BALL(x + (i % 2 ? 12 : -12)), lean: i % 2 ? 2 : -2, arms: HIPS }]),
      [1.82, { R: ON_BALL(x), by: 6, lean: -4, arms: SPRING }],
      [2.1, { by: 2, lean: -6, arms: TA_DA }],
      [2.45, { by: 4, lean: -5, arms: TA_DA }],
      [2.75, { R: PLANT_R, bx: 8, by: 10, arms: IDLE_ARMS }],
      [3.1, { ...REST_KEY }],
    ]),
    ball: () => [{ kind: "rest", t0: 0, t1: 3.1, at: REST_BALL }],
    // The sole is on the ball when it lands and when it stops for the lift; the rubs slide across the top.
    touches: [0.52, 1.82].map((t) => ({ t, part: "soleR" as const })),
  };
}

/* ── Season 3 store, 12-01: six new moves ───────────────────────────────────────────────────────────────────── */

/** Common · Knee Juggle: scooped up, then thigh to thigh — right, left, right, left, right — caught on the laces. */
function kneeJuggle(): Plan {
  const T = { k: [0.8, 1.2, 1.6, 2.0, 2.4], catch: 2.86 };
  const thigh = (side: Side): KeyPatch =>
    side === "R" ? { R: [410, 652, -24], L: PLANT_L, by: 12, lean: -5, bx: 4, lift: 0 } : { L: [312, 648, -24], R: PLANT_R, by: 12, lean: -7, bx: 0, lift: 0 };
  const sides: Side[] = ["R", "L", "R", "L", "R"];
  const juggleKeys = sides.flatMap((side, i): [number, KeyPatch][] => [
    [T.k[i], { ...thigh(side), arms: i % 2 ? balanceArms(-8) : balanceArms(8) }],
    [T.k[i] + 0.2, { R: side === "R" ? [322, ANKLE_Y, 0] : PLANT_R, L: side === "L" ? [200, ANKLE_Y, 0] : PLANT_L, by: 18, lean: -6, lift: 2 }],
  ]);
  return {
    duration: 3.6,
    keys: keys([
      ...scoopKeys(),
      [0.6, { R: [350, 760, -6], by: 14, arms: WINGS }],
      ...juggleKeys.slice(0, -1),
      [2.62, { R: [350, 742, 6], by: 14, lean: -4 }],
      [T.catch, { ...lacesR(), lean: -2 }],
      [2.98, { R: [336, 768, 0], by: 16, arms: LOW }],
      [3.18, { R: PLANT_R, L: PLANT_L, bx: 4, by: 10 }],
      [3.6, { ...REST_KEY }],
    ]),
    ball: (_b, at) => [
      { kind: "rest", t0: 0, t1: SCOOP.launch, at: REST_BALL },
      ...juggle(at, { t: SCOOP.launch, p: REST_BALL, part: "toeR" }, [...sides.map((side, i): [number, Part] => [T.k[i], side === "R" ? "thighR" : "thighL"]), [T.catch, "lacesR"]], 260),
      { kind: "on", t0: T.catch, t1: 2.96, part: "lacesR" },
      ...settle({ t: 2.96, p: at(2.96, "lacesR") }),
      { kind: "rest", t0: 3.38, t1: 3.6, at: REST_BALL },
    ],
  };
}

/** Common · Laces Stall: flicked up and caught dead on the laces, held there balancing on one leg (lifted to knee height
 * and back), then popped up and killed again. */
function lacesStall(): Plan {
  const T = { r1: 0.72, stall: 1.14, up: 1.62, down: 2.1, pop: 2.4, catch: 2.86 };
  const held = (x: number, y: number, pitch: number): KeyPatch => ({ R: [x, y, pitch], L: PLANT_L, lift: 0 });
  return {
    duration: 3.6,
    keys: keys([
      ...scoopKeys(),
      [T.r1, { ...lacesR(), arms: WINGS }],
      [0.93, { R: [350, 752, 4], by: 14, lean: -4 }],
      [T.stall, { ...held(424, 690, 2), by: 14, lean: -6, arms: balanceArms(0) }],
      [1.38, { ...held(420, 672, 0), bx: 4, lean: -8, arms: balanceArms(12) }],
      [T.up, { ...held(420, 640, 0), bx: -2, lean: -9, arms: balanceArms(-12) }],
      [1.86, { ...held(422, 640, 0), bx: 6, lean: -7, arms: balanceArms(10) }],
      [T.down, { ...held(424, 684, 2), bx: 2, lean: -6, arms: balanceArms(-6) }],
      [T.pop, { ...held(436, 690, 20), by: 12, lean: -4, arms: WINGS }],
      [2.62, { R: [350, 750, 4], by: 16, lean: -6 }],
      [T.catch, { ...lacesR(), lean: -2 }],
      [2.98, { R: [336, 768, 0], by: 16, arms: LOW }],
      [3.18, { R: PLANT_R, L: PLANT_L, bx: 4, by: 10 }],
      [3.6, { ...REST_KEY }],
    ]),
    ball: (_b, at) => [
      { kind: "rest", t0: 0, t1: SCOOP.launch, at: REST_BALL },
      ...juggle(at, { t: SCOOP.launch, p: REST_BALL, part: "toeR" }, [[T.r1, "lacesR"], [T.stall, "lacesR"]]),
      { kind: "on", t0: T.stall, t1: T.pop, part: "lacesR" },
      { kind: "fly", t0: T.pop, t1: T.catch, a: at(T.pop, "lacesR"), b: at(T.catch, "lacesR"), spin: 360, from: "lacesR", to: "lacesR" },
      { kind: "on", t0: T.catch, t1: 2.96, part: "lacesR" },
      ...settle({ t: 2.96, p: at(2.96, "lacesR") }),
      { kind: "rest", t0: 3.38, t1: 3.6, at: REST_BALL },
    ],
  };
}

/** Rare · Chest Trap: lofted high off the laces, he leans back with the arms out and cushions it on his chest, lets it
 * drop onto the thigh and the laces, and kills it. */
function chestTrap(): Plan {
  const T = { r1: 0.62, loft: 0.92, chest: 1.98, off: 2.18, thigh: 2.5, catch: 2.86 };
  const leanBack: KeyPatch = { lean: -20, by: 24, bx: -12, L: PLANT_L, R: [322, ANKLE_Y, 0], lift: 0, arms: arms(seg(-104, -116, -120, "open"), seg(104, 116, 120, "open")) };
  return {
    duration: 3.7,
    keys: keys([
      ...scoopKeys(),
      [T.r1, { ...lacesR(), arms: WINGS }],
      [0.77, { R: [340, 768, 0], by: 16, lean: -2 }],
      [T.loft, { R: [466, 724, 28], bx: 18, by: 12, lean: -6, lift: 0 }],
      [1.14, { R: [330, ANKLE_Y, 0], bx: 0, by: 14, lean: -8 }],
      // Eyes up, waiting under it.
      [1.5, { lean: -12, by: 14, bx: -4, arms: WINGS }],
      [1.74, { ...leanBack, lean: -14, by: 18 }],
      [T.chest, leanBack],
      [T.off, { lean: -8, by: 30, bx: -4, arms: WINGS }],
      [2.32, { R: [350, 752, -6], by: 16, lean: -4 }],
      [T.thigh, { R: [395, 690, -22], by: 14, lean: -4, bx: 6 }],
      [2.68, { R: [370, 716, 4], by: 12 }],
      [T.catch, { ...lacesR(), lean: -2 }],
      [2.98, { R: [336, 768, 0], by: 16, arms: LOW }],
      [3.18, { R: PLANT_R, L: PLANT_L, bx: 4, by: 10 }],
      [3.7, { ...REST_KEY }],
    ]),
    ball: (_b, at) => [
      { kind: "rest", t0: 0, t1: SCOOP.launch, at: REST_BALL },
      ...juggle(at, { t: SCOOP.launch, p: REST_BALL, part: "toeR" }, [[T.r1, "lacesR"], [T.loft, "lacesR"], [T.chest, "chest"]], 340),
      { kind: "on", t0: T.chest, t1: T.off, part: "chest" },
      ...juggle(at, { t: T.off, p: at(T.off, "chest"), part: "chest" }, [[T.thigh, "thighR"], [T.catch, "lacesR"]], 240),
      { kind: "on", t0: T.catch, t1: 2.96, part: "lacesR" },
      ...settle({ t: 2.96, p: at(2.96, "lacesR") }),
      { kind: "rest", t0: 3.38, t1: 3.7, at: REST_BALL },
    ],
  };
}

/** Rare · Rabona Lift: the sole rolls it back, he plants his right foot behind it and the left leg wraps round behind the
 * standing leg to scoop it up — legs crossed — then a header and a catch on the laces. */
function rabonaLift(): Plan {
  const ballX = 440;
  const T = { drag: 0.3, rolled: 0.7, plant: 0.9, wind: 1.04, cross: 1.18, flick: 1.38, head: 2.12, catch: 2.7 };
  // The left toe under the ball's back: the ankle where the toe point sits under the resting ball.
  const flickL: Foot = [ballX - 79 - 0.72 * BALL_R, REST_BALL[1] + 0.62 * BALL_R - 27, 0];
  return {
    duration: 3.6,
    keys: keys([
      [0, {}],
      [T.drag, { R: ON_BALL(REST_BALL[0]), bx: 14, by: 12, lean: 4, arms: LOW }],
      [T.rolled, { R: ON_BALL(ballX), bx: 24, by: 14, lean: 4 }],
      // Plants the right foot well behind the ball, turned in, and winds the left leg back.
      [T.plant, { R: [236, ANKLE_Y, 0], bx: 22, by: 20, lean: 6, arms: WINGS }],
      [T.wind, { L: [104, 724, -12], bx: 26, by: 18, lean: 8, arms: arms(seg(-60, -80, -84, "open"), seg(100, 118, 122, "open")) }],
      // Legs crossed: the left boot swings round behind the standing right shin and waits there a beat.
      [T.cross, { L: [300, 756, -4], bx: 30, by: 24, lean: 10 }],
      [T.flick - 0.08, { L: [312, 758, -6], bx: 32, by: 22 }],
      [T.flick, { L: flickL, bx: 34, by: 14, lean: 10 }],
      [1.54, { L: [330, 690, 16], bx: 22, by: 12, lean: 4 }],
      [1.74, { L: PLANT_L, R: PLANT_R, bx: -6, by: 18, lean: -10 }],
      [T.head - 0.16, { by: 30, lean: -6, lift: 0, arms: WINGS }],
      [T.head, { by: 8, lean: -10, lift: 6, bx: 16 }],
      [2.32, { by: 18, lean: -12, bx: -6, lift: 0 }],
      [2.52, { R: [400, 756, 10], by: 12, lean: -6, bx: 4 }],
      [T.catch, { ...lacesR(), lean: -2 }],
      [2.82, { R: [336, 768, 0], by: 16, arms: LOW }],
      [3.02, { R: PLANT_R, L: PLANT_L, bx: 4, by: 10 }],
      [3.6, { ...REST_KEY }],
    ]),
    ball: (_b, at) => [
      { kind: "rest", t0: 0, t1: T.drag, at: REST_BALL },
      { kind: "on", t0: T.drag, t1: T.rolled, part: "soleR", ground: true },
      { kind: "rest", t0: T.rolled, t1: T.flick, at: [ballX, REST_BALL[1]] },
      ...juggle(at, { t: T.flick, p: [ballX, REST_BALL[1]], part: "toeL" }, [[T.head, "head"], [T.catch, "lacesR"]], 320),
      { kind: "on", t0: T.catch, t1: 2.8, part: "lacesR" },
      ...settle({ t: 2.8, p: at(2.8, "lacesR") }),
      { kind: "rest", t0: 3.22, t1: 3.6, at: REST_BALL },
    ],
    touches: [{ t: T.flick, part: "toeL" }],
  };
}

/** Epic · Shoulder Roll: up onto the head, dropped onto the right shoulder, rolled behind the neck to the left shoulder
 * and back, shrugged up and killed on the laces. */
function shoulderRoll(): Plan {
  const T = { r1: 0.66, head: 1.3, shR: 1.62, shL: 2.08, back: 2.54, pop: 2.84, catch: 3.3 };
  const duck = (lean: number, bx: number, extra: KeyPatch = {}): KeyPatch => ({ lean, bx, by: 26, lift: 0, L: PLANT_L, R: [322, ANKLE_Y, 0], ...extra });
  const outArms = (tip: number) => balanceArms(tip);
  return {
    duration: 3.95,
    keys: keys([
      ...scoopKeys(),
      [T.r1, { ...lacesR(), arms: WINGS }],
      [0.9, { R: [330, 770, 0], by: 18, lean: -8 }],
      [T.head - 0.16, { by: 30, lean: -6, R: [322, ANKLE_Y, 0], lift: 0 }],
      [T.head, { by: 8, lean: -10, lift: 6 }],
      [T.shR - 0.14, duck(-12, -12, { arms: outArms(-10) })],
      [T.shR, duck(-16, -16, { by: 24, arms: outArms(-14) })],
      [1.85, duck(4, 0, { by: 30, arms: outArms(0) })],
      [T.shL, duck(16, 14, { by: 24, arms: outArms(14) })],
      [2.31, duck(4, 0, { by: 30, arms: outArms(0) })],
      [T.back, duck(-16, -16, { by: 24, arms: outArms(-14) })],
      [T.pop, { lean: -4, bx: -4, by: 10, lift: 8, arms: SPRING }],
      [3.04, { lean: -6, by: 14, lift: 0, R: [348, 750, 4], arms: WINGS }],
      [T.catch, { ...lacesR(), lean: -2 }],
      [3.42, { R: [336, 768, 0], by: 16, arms: LOW }],
      [3.6, { R: PLANT_R, L: PLANT_L, bx: 4, by: 10 }],
      [3.95, { ...REST_KEY }],
    ]),
    ball: (_b, at) => [
      { kind: "rest", t0: 0, t1: SCOOP.launch, at: REST_BALL },
      ...juggle(at, { t: SCOOP.launch, p: REST_BALL, part: "toeR" }, [[T.r1, "lacesR"], [T.head, "head"], [T.shR, "shoulderR"], [T.shL, "shoulderL"], [T.back, "shoulderR"]], 200),
      { kind: "fly", t0: T.back, t1: T.pop, a: at(T.back, "shoulderR"), b: at(T.pop, "shoulderR"), spin: 120, from: "shoulderR", to: "shoulderR" },
      { kind: "fly", t0: T.pop, t1: T.catch, a: at(T.pop, "shoulderR"), b: at(T.catch, "lacesR"), spin: 320, from: "shoulderR", to: "lacesR" },
      { kind: "on", t0: T.catch, t1: 3.4, part: "lacesR" },
      ...settle({ t: 3.4, p: at(3.4, "lacesR") }),
      { kind: "rest", t0: 3.82, t1: 3.95, at: REST_BALL },
    ],
    // Behind his head as it rolls across the back of the neck, both ways.
    depth: [[T.shR + 0.06, T.shL - 0.04, true], [T.shL + 0.06, T.back - 0.04, true]],
  };
}

/** Legendary · Scorpion Kick: a touch, then a lob back over his own shoulder; he bends right over and the right heel
 * whips up behind him to strike it back over his back, and he straightens to take it on the chest and the laces. */
function scorpionKick(): Plan {
  const T = { r1: 0.62, r2: 0.92, lob: 1.22, strike: 1.92, chest: 2.46, off: 2.62, catch: 2.92 };
  const dive: KeyPatch = { lean: 60, bx: 30, by: 60, L: [270, ANKLE_Y, 0], lift: 0, arms: arms(seg(-20, 0, 0, "open"), seg(30, 10, 10, "open")) };
  const leanBack: KeyPatch = { lean: -18, by: 24, bx: -10, L: PLANT_L, R: [322, ANKLE_Y, 0], lift: 0, arms: arms(seg(-104, -116, -120, "open"), seg(104, 116, 120, "open")) };
  return {
    duration: 3.7,
    keys: keys([
      ...scoopKeys(),
      [T.r1, { ...lacesR(), arms: WINGS }],
      [0.77, { R: [330, 770, 0], lift: 3 }],
      [T.r2, { ...lacesR(), lift: 0 }],
      [1.07, { R: [330, 770, 0], by: 16, lean: -4 }],
      [T.lob, { R: [436, 704, 26], by: 12, lean: -10, lift: 0 }],
      [1.38, { R: [322, ANKLE_Y, 0], by: 16, lean: 10, arms: WINGS }],
      [1.58, { ...dive, lean: 36, bx: 20, by: 44, R: [290, 720, -10] }],
      [1.76, { ...dive, R: [200, 540, -40] }],
      // The heel curls up over his back, higher than his head.
      [T.strike, { ...dive, lean: 64, R: [230, 360, -60] }],
      [2.08, { ...dive, lean: 48, R: [230, 580, -30] }],
      [2.28, { ...leanBack, lean: -6, by: 28 }],
      [T.chest, leanBack],
      [T.off, { lean: -8, by: 30, bx: -4, arms: WINGS }],
      [2.78, { R: [380, 748, 8], by: 14, lean: -4 }],
      [T.catch, { ...lacesR(), lean: -2 }],
      [3.04, { R: [336, 768, 0], by: 16, arms: LOW }],
      [3.22, { R: PLANT_R, L: PLANT_L, bx: 4, by: 10 }],
      [3.42, { by: 6, lean: -6, arms: TA_DA }],
      [3.7, { ...REST_KEY }],
    ]),
    ball: (body, at) => {
      const heel = partPoint(body(T.strike), "soleR");
      return [
        { kind: "rest", t0: 0, t1: SCOOP.launch, at: REST_BALL },
        ...juggle(at, { t: SCOOP.launch, p: REST_BALL, part: "toeR" }, [[T.r1, "lacesR"], [T.r2, "lacesR"], [T.lob, "lacesR"]], 360),
        { kind: "fly", t0: T.lob, t1: T.strike, a: at(T.lob, "lacesR"), b: heel, spin: -420, from: "lacesR", to: "soleR" },
        { kind: "fly", t0: T.strike, t1: T.chest, a: heel, b: at(T.chest, "chest"), spin: 700, from: "soleR", to: "chest" },
        { kind: "on", t0: T.chest, t1: T.off, part: "chest" },
        { kind: "fly", t0: T.off, t1: T.catch, a: at(T.off, "chest"), b: at(T.catch, "lacesR"), spin: 240, from: "chest", to: "lacesR" },
        { kind: "on", t0: T.catch, t1: 3.02, part: "lacesR" },
        ...settle({ t: 3.02, p: at(3.02, "lacesR") }),
        { kind: "rest", t0: 3.44, t1: 3.7, at: REST_BALL },
      ];
    },
    // Over his shoulder and down behind his back to the heel, then back over him: behind the figure.
    depth: [[T.lob + 0.12, T.strike + 0.36, true]],
  };
}

const PLANS: Record<CardAnimationId, () => Plan> = {
  "idle-bounce": toeTaps,
  nod: dragBack,
  "keepy-ups": keepyUps,
  "big-wave": stepOvers,
  groove: aroundTheWorld,
  "header-juggle": headerJuggle,
  flex: showboat,
  headphones: neckStall,
  "finger-spin": fingerSpin,
  "rainbow-flick": rainbowFlick,
  somersault: bicycleKick,
  "trophy-polish": trophyPolish,
  "rainbow-header": rainbowHeader,
  "golden-juggle": goldenJuggle,
  "knee-juggle": kneeJuggle,
  "laces-stall": lacesStall,
  "chest-trap": chestTrap,
  "rabona-lift": rabonaLift,
  "shoulder-roll": shoulderRoll,
  "scorpion-kick": scorpionKick,
};

const cache = new Map<string, Move>();
/** A move planned for a look whose hair top is `headTop` (CardFigure rounds it, so looks share their moves). */
export function moveFor(id: CardAnimationId, headTop = HEAD_TOP): Move {
  const key = `${id}:${headTop}`;
  let move = cache.get(key);
  if (!move) {
    move = build(id, PLANS[id](), headTop);
    cache.set(key, move);
  }
  return move;
}

/* ── the idle and the blend in and out of it ────────────────────────────────────────────────────────────────── */

/** Standing by the ball: weight shifting from foot to foot, breathing (the shoulders and arms rise and fall). */
export function idleValues(now: number): number[] {
  const sway = Math.sin(now * 1.25);
  const breath = Math.sin(now * 2.1);
  const v = channels({
    ...REST_KEY,
    bx: 5 * sway,
    by: STAND.bodyY + 2.5 * (1 - Math.cos(now * 2.5)) / 2 + 1.2 * breath,
    lean: 1.2 * sway - 0.6 * breath,
    arms: arms(seg(-14 - 3 * breath, -6 - 4 * breath + 3 * sway, -4, "open"), seg(14 + 3 * breath, 6 + 4 * breath + 3 * sway, 4, "open")),
  });
  return v;
}

// A planted left boot and a bent right knee. ON_BALL places the sole at the top of the sphere.
const PORTRAIT_X = 401;
const portraitValues = channels({ ...REST_KEY, bx: -12, by: 8, lean: -2, arms: IDLE_ARMS, R: ON_BALL(PORTRAIT_X) });
export const PORTRAIT_POSE: CardFrame = {
  ...bodyOf(portraitValues, ["open", "open"]),
  ball: { x: PORTRAIT_X, y: GROUND_Y - BALL_R, rot: 0, behind: true, opacity: 1 },
};

export function idleFrame(now: number, rot = 0): CardFrame {
  const f = bodyOf(idleValues(now), ["open", "open"]);
  return { ...f, ball: { x: REST_BALL[0], y: REST_BALL[1], rot, behind: false, opacity: 1 } };
}

/** The still poster (reduced motion): standing by the ball. */
export const POSTER: CardFrame = idleFrame(0);

/** How far into the move it has blended out of / back into the idle (0 idle – 1 the move). */
const BLEND_IN = 0.22;
const BLEND_OUT = 0.3;

/** A move `t` s in, blended out of the idle at its start and back into it at its end (`now`: the idle's clock). */
export function playFrame(id: CardAnimationId, t: number, now: number, headTop = HEAD_TOP, portrait = false): CardFrame {
  const move = moveFor(id, headTop);
  const own = move.frame(t);
  const k = Math.min(smooth(t / BLEND_IN), smooth((move.duration - t) / BLEND_OUT));
  if (k >= 1) return own;
  const idle = portrait ? portraitValues : idleValues(now);
  const mine = channels({
    bx: own.body.bodyX,
    by: own.body.bodyY,
    lean: own.body.lean,
    // Planted at both ends of every move: the ankle targets are the stance's.
    L: movedFoot(own, "L"),
    R: movedFoot(own, "R"),
    arms: own.body.arms!,
    lift: own.lift,
    shift: own.shift,
    tilt: own.tilt,
  });
  const mixed = mine.map((v, i) => lerp(idle[i], v, k));
  const shapes: [HandShape, HandShape] = [own.body.arms!.L.shape, own.body.arms!.R.shape];
  const ball = portrait ? { ...own.ball, x: lerp(PORTRAIT_X, own.ball.x, k) } : own.ball;
  return { ...bodyOf(mixed, shapes), ball };
}

/** A foot's target back from a pose (its ankle, and its pitch against level). */
function movedFoot(f: BodyFrame, side: Side): Foot {
  const j = legJoints(f.body, side);
  const { hip, knee } = legAngles(f.body, side);
  const ankle = side === "L" ? f.body.ankleL : f.body.ankleR;
  return [j.ankle[0], j.ankle[1], ankle - (knee - hip)];
}

/* ── Season 3 completion reward (v5): Three Touches, a celebration on the same engine ──────────────────────── */

/** Three Touches (Treble): scooped up, left knee, right knee, then bent over with the ball held on the back of the neck,
 * wings out; it ends there. The touch times are TOUCHES. */
export const THREE_TOUCHES = { l: 0.86, r: 1.38, neck: 2.12, end: 3.2 } as const;
function threeTouches(): Plan {
  const T = THREE_TOUCHES;
  return {
    duration: T.end,
    keys: keys([
      ...scoopKeys(),
      [0.62, { R: [350, 760, -6], by: 14, arms: WINGS }],
      [T.l, { L: [312, 648, -24], R: PLANT_R, by: 12, lean: -7, bx: 0, lift: 0, arms: balanceArms(-8) }],
      [T.l + 0.2, { L: [200, ANKLE_Y, 0], R: PLANT_R, by: 18, lean: -6, lift: 2 }],
      [T.r, { R: [410, 652, -24], L: PLANT_L, by: 12, lean: -5, bx: 4, lift: 0, arms: balanceArms(8) }],
      [T.r + 0.2, { R: [322, ANKLE_Y, 0], L: PLANT_L, by: 18, lean: -6, lift: 2 }],
      [1.78, { by: 22, lean: 18, lift: 0, arms: wingsBent(18) }],
      [1.98, { ...NECK_BENT, lean: 56, arms: wingsBent(56) }],
      [T.neck, { ...NECK_BENT, arms: wingsBent(62) }],
      [2.5, { ...NECK_BENT, lean: 60, arms: wingsBent(60, 12) }],
      [2.85, { ...NECK_BENT, lean: 63, arms: wingsBent(63, -8) }],
      [T.end, { ...NECK_BENT, arms: wingsBent(62) }],
    ]),
    ball: (_b, at) => [
      { kind: "rest", t0: 0, t1: SCOOP.launch, at: REST_BALL },
      ...juggle(at, { t: SCOOP.launch, p: REST_BALL, part: "toeR" }, [[T.l, "thighL"], [T.r, "thighR"], [T.neck, "neck"]], 280),
      { kind: "on", t0: T.neck, t1: T.end, part: "neck" },
    ],
  };
}

/** Three Touches as a move (its `id` is the engine's nearest store move; it is not a store item). */
export function threeTouchesMove(headTop = HEAD_TOP): Move {
  const key = `three-touches:${headTop}`;
  let move = cache.get(key);
  if (!move) {
    move = build("knee-juggle", threeTouches(), headTop);
    cache.set(key, move);
  }
  return move;
}
