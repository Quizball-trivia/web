import {
  BALL_R,
  FOLDED,
  GRAVITY,
  HEAD_TOP,
  HIPS,
  IDLE_ARMS,
  LOW,
  ON_BALL,
  PLANT_L,
  PLANT_R,
  REST_BALL,
  REST_KEY,
  SCOOP_FOOT,
  TA_DA,
  WINGS,
  arms,
  bodyOf,
  channels,
  idleValues,
  keys,
  lacesL,
  lacesR,
  onGrass,
  partPoint,
  sampler,
  seg,
  toWorld,
  upperPoint,
  type BodyFrame,
  type KeyPatch,
  type P,
  type Part,
} from "@/features/card-animations/moves";
import { RIG_WIDTH, rigToBox } from "@/features/card-animations/rigBox";
import { ANKLE_Y, FULL_W, GROUND_Y, bootPoint } from "@/features/zone-match/zoneMatch.fullBody";

/*
 * The Season 3 podium's play: the top three on the card animations' full-body rig, passing a ball between their
 * blocks. Pure: no React, no DOM.
 *
 * Each figure is keyed in its own rig frame (art units, facing +x) exactly like a card move, its idle (breathing,
 * weight shift) added on top, and drawn mirrored when it faces −x (a turn squashes it through zero width). The ball
 * lives in the podium's pixels: carried on or touched by a body part (measured on that figure's posed body, mapped
 * through its box and facing), ballistic between touches under the rig's gravity, so a pass between blocks of
 * different heights is one believable arc.
 */

export type Rank = 1 | 2 | 3;
export type Facing = 1 | -1;
export type Facings = Record<Rank, Facing>;

/** A figure's box in the podium (px; the still figure's box, which the rig sits in). */
export interface Box {
  left: number;
  top: number;
  w: number;
  h: number;
}
/** A podium block: the ball never goes into one. */
export interface Block {
  left: number;
  right: number;
  top: number;
}
export interface PodiumLayout {
  figures: Partial<Record<Rank, Box>>;
  blocks: Partial<Record<Rank, Block>>;
  /** The top of each look's hair (CardFigure's headTopOf), for headers. */
  headTop?: Partial<Record<Rank, number>>;
}

/** #2 (left) and #3 (right) face #1 in the middle; #1 starts facing #3. */
export const HOME_FACING: Facings = { 1: 1, 2: 1, 3: -1 };

/** A figure turns (and is mirrored) about its hips' line. */
const AXIS_X = 248;
/** That line as a share of the figure's box (the CSS transform-origin of its turn). */
export const TURN_ORIGIN = rigToBox(AXIS_X, 0)[0];

/** px per art unit for a figure in `box`. */
export const scaleOf = (box: Box) => (box.w * RIG_WIDTH) / FULL_W;

/** A rig point of the figure in `box`, turned to `c` (1 facing +x, −1 mirrored, between: mid-turn), in px. */
export function toPx(box: Box, c: number, [x, y]: P): P {
  const [u, v] = rigToBox(x, y);
  return [box.left + box.w * (TURN_ORIGIN + c * (u - TURN_ORIGIN)), box.top + box.h * v];
}

/** Where the ball's centre is against a body part: the card parts, the chest and the back of the right heel. */
export type PodiumPart = Part | "chest" | "heelR";

export function podiumPartPoint(f: BodyFrame, part: PodiumPart, headTop = HEAD_TOP): P {
  if (part === "chest") return toWorld(f, upperPoint(f.body, [300, 362]));
  if (part === "heelR") return toWorld(f, bootPoint(f.body, "R", -36 - BALL_R, 14));
  return partPoint(f, part, headTop);
}

/* ── the score: keys per figure, the ball's events ─────────────────────────────────────────────────────────── */

type BallEvent =
  | { kind: "touch"; t: number; rank: Rank; part: PodiumPart }
  | { kind: "carry"; t0: number; t1: number; rank: Rank; part: PodiumPart; ground?: boolean }
  /** Still on the grass of `rank`'s block at its rig x. */
  | { kind: "rest"; t0: number; t1: number; rank: Rank; x: number }
  /** A bounce on the grass at `rank`'s rig x. */
  | { kind: "bounce"; t: number; rank: Rank; x: number };

const HOLD_GAP = 0.65;
const HOLD_LEAD = 0.4;

class Score {
  keys: Record<Rank, [number, KeyPatch][]> = { 1: [[0, {}]], 2: [[0, {}]], 3: [[0, {}]] };
  turns: Record<Rank, [number, number][]> = { 1: [], 2: [], 3: [] };
  ball: BallEvent[] = [];
  /** Touches that don't move the ball (a sole set on top of it). */
  marks: { t: number; rank: Rank; part: PodiumPart }[] = [];
  /** Spans where the ball is behind its figure (dragged back behind his legs). */
  behind: [number, number][] = [];
  /** What the figure is doing, for the sequence's name (tests, dev). */
  steps: string[] = [];

  key(rank: Rank, t: number, patch: KeyPatch) {
    const list = this.keys[rank];
    const last = list[list.length - 1];
    // After a long wait the pose is held until just before the next move (no slow drift into it from seconds away).
    if (t - last[0] > HOLD_GAP) list.push([t - HOLD_LEAD, {}]);
    if (Math.abs(last[0] - t) < 1e-6) last[1] = { ...last[1], ...patch };
    else if (t > last[0]) list.push([t, patch]);
    else throw new Error(`podium keys out of order: ${rank} at ${t} after ${last[0]}`);
  }
  /** Back to standing by `t` (the idle runs on top). */
  rest(rank: Rank, t: number) {
    this.key(rank, t, { ...REST_KEY });
  }
}

/* ── phrases (times are absolute; each returns when it ends or its contact time) ───────────────────────────── */

const TRAP_X = REST_BALL[0] + 24;
const GROUND_BALL_Y = GROUND_Y - BALL_R;

/** Sole on the ball, dragged back under the hips, a turn on the spot, rolled out in front again (Cruyff-style). */
function dragTurn(s: Score, r: Rank, t: number): number {
  s.ball.push({ kind: "rest", t0: t, t1: t + 0.25, rank: r, x: REST_BALL[0] });
  s.key(r, t + 0.25, { R: ON_BALL(REST_BALL[0]), bx: 14, by: 12, lean: 4, arms: LOW });
  s.key(r, t + 0.62, { R: ON_BALL(AXIS_X), L: [110, ANKLE_Y, 0], bx: -26, by: 18, lean: -4, arms: WINGS });
  s.turns[r].push([t + 0.66, t + 0.9]);
  s.key(r, t + 0.92, { by: 16 });
  s.key(r, t + 1.22, { R: ON_BALL(REST_BALL[0]), L: PLANT_L, bx: 18, by: 12, lean: 4, arms: LOW });
  s.ball.push({ kind: "carry", t0: t + 0.25, t1: t + 1.22, rank: r, part: "soleR", ground: true });
  s.ball.push({ kind: "rest", t0: t + 1.22, t1: t + 1.5, rank: r, x: REST_BALL[0] });
  s.key(r, t + 1.5, { R: PLANT_R, bx: 4, by: 10, lean: 0, arms: IDLE_ARMS });
  s.steps.push("turn");
  return t + 1.5;
}

type Touch = "lacesR" | "lacesL" | "thighR";
const SPACING: Record<Touch, number> = { lacesR: 0.42, lacesL: 0.42, thighR: 0.48 };

/** Juggling touches from `t` (the first at `t`): each sets its key, the ball meets the part on that frame. */
function touches(s: Score, r: Rank, t: number, list: Touch[]): number {
  let at = t;
  list.forEach((part, i) => {
    if (i > 0) at += SPACING[part];
    if (part === "thighR") {
      s.key(r, at - 0.2, { R: [348, 760, -6], L: [205, ANKLE_Y, 0], by: 14, lift: 0 });
      s.key(r, at, { R: [395, 690, -22], by: 14, lean: -4, arms: WINGS });
    } else if (part === "lacesR") {
      s.key(r, at, { ...lacesR(), L: [205, ANKLE_Y, 0], lift: 0, arms: WINGS, lean: -2 });
    } else {
      s.key(r, at, { ...lacesL(), R: [322, ANKLE_Y, 0], lift: 0, arms: WINGS, lean: -2 });
    }
    s.ball.push({ kind: "touch", t: at, rank: r, part });
    // A light hop between touches, the touching foot back under him.
    const next = list[i + 1];
    if (next && next !== "thighR") {
      const gap = SPACING[next] / 2;
      if (part === "lacesL") s.key(r, at + gap, { lift: 6, L: [215, 772, 0], R: [330, 770, 0] });
      else s.key(r, at + gap, { lift: 6, R: [325, 772, 0], L: [190, 770, 0] });
    }
  });
  return at;
}

/** Toe under the resting ball and up (the ball leaves at the returned time), then juggled: the last touch's time. */
function juggle(s: Score, r: Rank, t: number, list: Touch[]): number {
  s.ball.push({ kind: "rest", t0: t, t1: t + 0.3, rank: r, x: REST_BALL[0] });
  s.key(r, t + 0.22, { R: [SCOOP_FOOT[0], SCOOP_FOOT[1], 0], bx: 8, by: 10, lean: 3, arms: LOW });
  s.key(r, t + 0.3, { R: SCOOP_FOOT });
  s.ball.push({ kind: "touch", t: t + 0.3, rank: r, part: "toeR" });
  s.key(r, t + 0.42, { R: [348, 742, 18], by: 9 });
  s.steps.push(`juggle:${list.join("-")}`);
  return touches(s, r, t + 0.74, list);
}

/** A volley off the instep at `t` (the ball is coming down in front of him); back to standing after. */
function volley(s: Score, r: Rank, t: number) {
  s.key(r, t - 0.24, { R: [262, 736, -4], L: [215, ANKLE_Y, 0], lift: 0, by: 16, lean: -2, arms: WINGS });
  s.key(r, t, { R: [432, 706, -6], bx: 14, by: 12, lean: -8, arms: arms(seg(-92, -108, -112, "open"), seg(52, 60, 62, "open")) });
  s.ball.push({ kind: "touch", t, rank: r, part: "lacesR" });
  s.key(r, t + 0.2, { R: [478, 640, -12], bx: 18, lean: -12 });
  s.key(r, t + 0.48, { R: [340, 772, 0], L: PLANT_L, bx: 8, by: 14, lean: -2, arms: LOW });
  s.key(r, t + 0.68, { R: PLANT_R, bx: 2, by: 10, lean: 0, arms: IDLE_ARMS });
  s.rest(r, t + 0.95);
}

/** Killed on the laces at `t`, dropped in front, a bounce, still at rest: when it is still. */
function cushion(s: Score, r: Rank, t: number): number {
  s.key(r, t - 0.22, { R: [356, 728, 6], L: [205, ANKLE_Y, 0], by: 12, lift: 0, arms: WINGS });
  s.key(r, t, { ...lacesR(), lean: -2 });
  s.key(r, t + 0.12, { R: [336, 768, 0], by: 16, arms: LOW });
  s.key(r, t + 0.32, { R: PLANT_R, L: PLANT_L, bx: 4, by: 10 });
  s.ball.push({ kind: "carry", t0: t, t1: t + 0.1, rank: r, part: "lacesR" });
  s.ball.push({ kind: "bounce", t: t + 0.3, rank: r, x: REST_BALL[0] + 14 });
  s.ball.push({ kind: "rest", t0: t + 0.52, t1: t + 0.52, rank: r, x: REST_BALL[0] });
  return t + 0.52;
}

/** Chipped off the toe from rest at `t`: plant, swing, toe under the ball. */
function chip(s: Score, r: Rank, t: number) {
  s.key(r, t - 0.4, { L: [262, ANKLE_Y, 0], bx: 18, by: 14, lean: 2, arms: LOW });
  s.key(r, t - 0.2, { R: [214, 742, -14], lean: -4, arms: WINGS });
  s.key(r, t, { R: SCOOP_FOOT, bx: 22, by: 12, lean: -6 });
  s.ball.push({ kind: "touch", t, rank: r, part: "toeR" });
  s.key(r, t + 0.2, { R: [430, 664, 16], lean: -10 });
  s.key(r, t + 0.5, { R: PLANT_R, L: PLANT_L, bx: 2, by: 10, lean: 0, arms: IDLE_ARMS });
  s.rest(r, t + 0.8);
}

/** The ball comes down in front and is trapped dead under the sole at `t`, then rolled back to rest. */
function soleTrap(s: Score, r: Rank, t: number): number {
  s.key(r, t - 0.3, { R: [344, 700, 18], L: [205, ANKLE_Y, 0], by: 12, lean: -6, lift: 0, arms: WINGS });
  s.key(r, t, { R: ON_BALL(TRAP_X), bx: 22, by: 14, lean: 4, arms: LOW });
  s.ball.push({ kind: "carry", t0: t, t1: t + 0.32, rank: r, part: "soleR", ground: true });
  s.key(r, t + 0.32, { R: ON_BALL(REST_BALL[0]), L: PLANT_L, bx: 16, by: 12, lean: 2 });
  return t + 0.32;
}

/** Taken on the chest at `t` (leaning back to cushion it): it drops off in front. */
function chestControl(s: Score, r: Rank, t: number) {
  s.key(r, t - 0.42, { bx: 6, by: 12, lean: 0, arms: LOW, lift: 0 });
  s.key(r, t - 0.14, { by: 22, lean: -6, arms: WINGS });
  s.key(r, t, { by: 16, lean: -16, bx: -6 });
  s.ball.push({ kind: "touch", t, rank: r, part: "chest" });
  s.key(r, t + 0.2, { lean: -6, by: 12, bx: 0 });
}

/** Stepping over the resting ball and back, hips swaying (the card's step-overs, shorter). */
function stepOvers(s: Score, r: Rank, t: number): number {
  const over = (at: number, d: number, side: 1 | -1) => {
    s.key(r, at, { R: [side > 0 ? 330 : 470, 760, 10], lift: 0 });
    s.key(r, at + d * 0.45, { R: [412, 670, 8], bx: side > 0 ? 22 : 4, by: 16, lean: side > 0 ? 6 : -4, arms: side > 0 ? arms(seg(-95, -110, -112, "open"), seg(45, 40, 40, "open")) : arms(seg(-45, -40, -40, "open"), seg(95, 110, 112, "open")) });
    s.key(r, at + d, { R: side > 0 ? [466, ANKLE_Y, 0] : [330, ANKLE_Y, 0], bx: side > 0 ? 34 : -8, by: 20, lean: side > 0 ? 9 : -4 });
  };
  s.key(r, t + 0.12, { by: 16, bx: 6, arms: LOW });
  s.key(r, t + 0.2, { R: [318, ANKLE_Y, 0] });
  over(t + 0.24, 0.36, 1);
  over(t + 0.64, 0.32, -1);
  s.key(r, t + 1.14, { R: PLANT_R, bx: 4, by: 10, lean: 0, arms: IDLE_ARMS });
  s.steps.push("stepovers");
  return t + 1.2;
}

/** The sole on the resting ball, rolled back under him and out again (a showman's set-up for the chip). */
function soleRoll(s: Score, r: Rank, t: number): number {
  s.ball.push({ kind: "rest", t0: t, t1: t + 0.2, rank: r, x: REST_BALL[0] });
  s.key(r, t + 0.2, { R: ON_BALL(REST_BALL[0]), bx: 14, by: 12, lean: 4, arms: LOW });
  s.key(r, t + 0.5, { R: ON_BALL(REST_BALL[0] - 80), bx: -4, by: 16, lean: -2, arms: WINGS });
  s.key(r, t + 0.8, { R: ON_BALL(REST_BALL[0]), bx: 16, by: 12, lean: 4, arms: LOW });
  s.ball.push({ kind: "carry", t0: t + 0.2, t1: t + 0.8, rank: r, part: "soleR", ground: true });
  s.key(r, t + 1.0, { R: PLANT_R, bx: 4, by: 10, lean: 0, arms: IDLE_ARMS });
  s.steps.push("roll");
  return t + 1.0;
}

/**
 * The rainbow flick, as the card's: dragged back behind him, rolled up the back of the left calf and flicked over his
 * own head by the heel; it drops in front and he volleys it back. Returns the volley's time.
 */
function rainbow(s: Score, r: Rank, t: number): number {
  const T = { drag: t + 0.3, behind: t + 0.7, roll: t + 0.8, climb: t + 0.92, flick: t + 1.0, volley: t + 2.22 };
  s.key(r, T.drag, { R: ON_BALL(REST_BALL[0]), bx: 14, by: 12, lean: 4, arms: LOW });
  s.key(r, T.behind, { R: ON_BALL(172), bx: -26, by: 18, lean: 6, L: [200, ANKLE_Y, 0] });
  s.key(r, t + 0.82, { R: [214, 736, 14], L: [206, 770, -14], by: 20 });
  s.key(r, T.climb, { R: [262, 750, 6], L: [214, 730, -24], bx: -14, by: 14, lean: 10 });
  s.key(r, T.flick, { L: [126, 600, -30], bx: 6, by: 10, lean: 18, lift: 14, arms: arms(seg(-60, -80, -84, "open"), seg(120, 140, 146, "open")) });
  s.key(r, t + 1.23, { L: [190, 760, 0], R: [320, 760, 0], lean: 2, lift: 8 });
  s.key(r, t + 1.42, { L: PLANT_L, R: [322, ANKLE_Y, 0], bx: 0, by: 16, lean: -8, lift: 0, arms: WINGS });
  s.key(r, t + 1.8, { by: 12, lean: -10 });
  s.ball.push({ kind: "rest", t0: t, t1: T.drag, rank: r, x: REST_BALL[0] });
  s.ball.push({ kind: "carry", t0: T.drag, t1: T.behind, rank: r, part: "soleR", ground: true });
  s.ball.push({ kind: "rest", t0: T.roll, t1: T.roll, rank: r, x: 150 });
  s.ball.push({ kind: "carry", t0: T.climb, t1: T.flick, rank: r, part: "calfL" });
  // Behind his legs while it's dragged back and climbs his calf, and up his back until it's over his head.
  s.behind.push([t + 0.58, t + 1.46]);
  volley(s, r, T.volley);
  s.steps.push("rainbow");
  return T.volley;
}

/** A header at `t`: a dip, then up into it. */
function header(s: Score, r: Rank, t: number, lean = -10) {
  s.key(r, t - 0.18, { by: 30, lean: -4, lift: 0, R: [322, ANKLE_Y, 0], L: [200, ANKLE_Y, 0], arms: WINGS });
  s.key(r, t, { by: 8, lean, lift: 8 });
  s.ball.push({ kind: "touch", t, rank: r, part: "head" });
  s.key(r, t + 0.22, { by: 16, lean: -4, lift: 0 });
  s.key(r, t + 0.5, { by: 10, lean: 0, arms: IDLE_ARMS });
  s.rest(r, t + 0.8);
}

/** The finish with the ball at rest in front: a sole on it with arms folded and chin up, hands on hips, or a ta-da. */
function flourish(s: Score, r: Rank, t: number, kind: "folded" | "hips" | "tada"): number {
  s.steps.push(`flourish:${kind}`);
  if (kind === "tada") {
    s.ball.push({ kind: "rest", t0: t, t1: t + 1.6, rank: r, x: REST_BALL[0] });
    s.key(r, t + 0.3, { R: PLANT_R, L: PLANT_L, by: 6, bx: 0, lean: -8, arms: TA_DA });
    s.key(r, t + 0.8, { by: 8, lean: -6 });
    s.key(r, t + 1.15, { lean: 0, arms: IDLE_ARMS });
    s.rest(r, t + 1.5);
    return t + 1.5;
  }
  s.ball.push({ kind: "rest", t0: t, t1: t + 1.9, rank: r, x: REST_BALL[0] });
  s.key(r, t + 0.25, { R: ON_BALL(REST_BALL[0]), bx: 20, by: 12, lean: -2, arms: kind === "folded" ? FOLDED : HIPS });
  s.marks.push({ t: t + 0.25, rank: r, part: "soleR" });
  s.key(r, t + 0.5, { by: 10, lean: -8 });
  s.key(r, t + 0.8, { by: 13, lean: -4 });
  s.key(r, t + 1.1, { by: 10, lean: -8 });
  s.key(r, t + 1.4, { R: ON_BALL(REST_BALL[0]), bx: 14, lean: 0, arms: LOW });
  s.key(r, t + 1.62, { R: PLANT_R, bx: 2, by: 10, arms: IDLE_ARMS });
  s.rest(r, t + 1.9);
  return t + 1.9;
}

/** The one watching cheers the finish: arms up, a little bounce. */
function cheer(s: Score, r: Rank, t: number) {
  s.key(r, t, { by: 12, arms: LOW });
  s.key(r, t + 0.25, { by: 4, lean: -6, arms: TA_DA, lift: 4 });
  s.key(r, t + 0.5, { by: 10, lift: 0 });
  s.key(r, t + 0.75, { by: 4, lift: 4 });
  s.key(r, t + 1.05, { by: 9, lift: 0, lean: 0, arms: IDLE_ARMS });
  s.rest(r, t + 1.35);
}

/* ── flights between blocks ─────────────────────────────────────────────────────────────────────────────────── */

/** Ballistic from a to b in T (px, gravity g px/s²). */
function flight(a: P, b: P, T: number, g: number, tau: number): P {
  const vy = (b[1] - a[1]) / T - 0.5 * g * T;
  return [a[0] + ((b[0] - a[0]) * tau) / T, a[1] + vy * tau + 0.5 * g * tau * tau];
}

/** How far a flight dips into a block or rises too high (px; 0: clear). */
function flightClash(a: P, b: P, T: number, g: number, r: number, blocks: Block[], ceiling: number): number {
  let worst = 0;
  for (let i = 1; i < 24; i += 1) {
    const [x, y] = flight(a, b, T, g, (T * i) / 24);
    for (const block of blocks) {
      if (x < block.left - r || x > block.right + r) continue;
      worst = Math.max(worst, y + r - (block.top + 2));
    }
    worst = Math.max(worst, ceiling - (y - r));
  }
  return worst;
}

/** The shortest time from `base` up that keeps a pass out of the blocks (and under the ceiling). */
function passTime(a: P, b: P, g: number, r: number, blocks: Block[], ceiling: number, base: number): number {
  let best = base;
  let bestClash = Number.POSITIVE_INFINITY;
  for (let T = base; T <= base + 0.61; T += 0.05) {
    const clash = flightClash(a, b, T, g, r, blocks, ceiling);
    if (clash <= 0) return T;
    if (clash < bestClash) [best, bestClash] = [T, clash];
  }
  return best;
}

/** Rough contact points (rig units, standing) for planning a pass before the keys exist. */
const ROUGH: Record<string, P> = {
  lacesR: [500, 640],
  toeR: REST_BALL,
  chest: [300, 360],
  head: [244, -60],
  calfL: [150, 560],
  soleR: [TRAP_X, GROUND_BALL_Y],
  thighR: [420, 560],
};

/* ── the sequence ───────────────────────────────────────────────────────────────────────────────────────────── */

export interface PodiumFigureFrame {
  body: BodyFrame;
  /** Horizontal scale: 1 facing +x, −1 mirrored; in between while turning. */
  c: number;
}
export interface PodiumBall {
  x: number;
  y: number;
  rot: number;
  /** Drawn behind the figures. */
  behind?: boolean;
  /** Diameter (px). */
  d: number;
}
export interface PodiumFrame {
  figures: Partial<Record<Rank, PodiumFigureFrame>>;
  ball: PodiumBall | null;
}

export interface PodiumSequence {
  duration: number;
  /** A name for the plays in it (tests, dev). */
  name: string;
  /** Facing at the end (the next sequence starts from it). */
  facing: Facings;
  frame: (t: number) => PodiumFrame;
  /** Every touch: when, who, which part (the ball is on that part then). */
  contacts: { t: number; rank: Rank; part: PodiumPart }[];
  /** The passes between blocks. */
  passes: { t0: number; t1: number; from: Rank; to: Rank }[];
  /** The ball's spin at the end (the idle keeps it). */
  endRot: number;
}

const IDLE_PHASE: Record<Rank, number> = { 1: 0, 2: 2.3, 3: 4.1 };
const REST_CHANNELS = channels(REST_KEY);

/** A figure's body over the sequence: its keys, with its idle (on the shared clock `now0 + t`) added on top. */
function figureBody(list: [number, KeyPatch][], rank: Rank, now0: number): (t: number) => BodyFrame {
  const s = sampler(keys(list));
  return (t) => {
    const own = s.values(t);
    const idle = idleValues(now0 + t + IDLE_PHASE[rank]);
    return onGrass(bodyOf(own.map((v, i) => v + idle[i] - REST_CHANNELS[i]), s.shapes(t)));
  };
}

function facingAt(start: Facing, turns: [number, number][], t: number): number {
  let f: number = start;
  for (const [t0, t1] of turns) {
    if (t >= t1) f = -f;
    else if (t > t0) return f * Math.cos((Math.PI * (t - t0)) / (t1 - t0));
    else break;
  }
  return f;
}

const IDLE_BODY = (rank: Rank, now: number): BodyFrame => bodyOf(idleValues(now + IDLE_PHASE[rank]), ["open", "open"]);

const ranksIn = (layout: PodiumLayout) => ([1, 2, 3] as Rank[]).filter((r) => layout.figures[r]);

/** Standing by the ball (between plays, and the still pose with reduced motion). */
export function podiumIdle(layout: PodiumLayout, facing: Facings, now: number, rot = 0): PodiumFrame {
  const figures: PodiumFrame["figures"] = {};
  for (const r of ranksIn(layout)) figures[r] = { body: IDLE_BODY(r, now), c: facing[r] };
  const home = layout.figures[1];
  if (!home) return { figures, ball: null };
  const [x, y] = toPx(home, facing[1], REST_BALL);
  return { figures, ball: { x, y, rot, d: 2 * BALL_R * scaleOf(home) } };
}

type Rng = () => number;
const pick = <T,>(rng: Rng, list: readonly T[]): T => list[Math.min(list.length - 1, Math.floor(rng() * list.length))];

type Kill = "sole" | "cushion" | "chest";
type Receive = "chest" | "thigh" | "sole";
type Return = "volley" | "header" | "chip";

/**
 * One play, starting with everyone standing and the ball at #1's feet: #1 juggles and passes to #2 or #3, who
 * controls it, does a trick and plays it back, #1 kills it and finishes with a flourish. `now0` is the idle's clock at
 * the start (the figures breathe on through it). Null when #1 has no one to pass to (it juggles alone).
 */
export function planPodiumPlay(layout: PodiumLayout, facing0: Facings, now0: number, rng: Rng = Math.random, rot0 = 0): PodiumSequence | null {
  const home = layout.figures[1];
  if (!home) return null;
  const others = ([2, 3] as Rank[]).filter((r) => layout.figures[r]);
  const s = new Score();
  const facing: Facings = { ...facing0 };
  const g = GRAVITY * scaleOf(home);
  const radius = BALL_R * scaleOf(home);
  const blocks = ([1, 2, 3] as Rank[]).flatMap((r) => (layout.blocks[r] ? [layout.blocks[r]!] : []));
  const headTops = layout.headTop ?? {};
  const ceiling = Math.min(...ranksIn(layout).map((r) => layout.figures[r]!.top)) - home.h * 0.5;
  const roughPx = (r: Rank, part: string, c: number) => {
    const box = layout.figures[r]!;
    const p = ROUGH[part] ?? ROUGH.lacesR;
    return toPx(box, c, part === "head" ? [p[0], (headTops[r] ?? HEAD_TOP) - 40] : p);
  };
  const plan = (from: Rank, fromPart: string, to: Rank, toPart: string, base: number) =>
    passTime(roughPx(from, fromPart, facing[from]), roughPx(to, toPart, facing[to]), g, radius, blocks, ceiling, base);

  let t = 0;
  const passes: PodiumSequence["passes"] = [];

  if (others.length === 0) {
    // Alone on the podium: a few touches and a flourish.
    const last = juggle(s, 1, t, pick(rng, [["lacesR", "lacesL", "lacesR"], ["lacesR", "thighR", "lacesR"]] as Touch[][]));
    const still = cushion(s, 1, last + 0.46);
    t = flourish(s, 1, still, pick(rng, ["folded", "tada"] as const));
  } else {
    const target = pick(rng, others);
    const face: Facing = target === 2 ? -1 : 1;
    if (facing[1] !== face) {
      t = dragTurn(s, 1, t);
      facing[1] = face;
    }
    // #1: juggles, then a volley off the instep or a chip from the grass.
    const passKind = pick(rng, ["volley", "chip"] as const);
    const juggles = pick(rng, [["lacesR", "lacesL"], ["lacesR", "lacesL", "lacesR"], ["lacesR", "thighR"], ["lacesL", "lacesR", "lacesL"]] as Touch[][]);
    const last = juggle(s, 1, t, juggles);
    let tp: number;
    if (passKind === "volley") {
      tp = last + 0.5;
      volley(s, 1, tp);
    } else {
      const still = cushion(s, 1, last + 0.46);
      tp = still + 0.5;
      s.ball.push({ kind: "rest", t0: still, t1: tp, rank: 1, x: REST_BALL[0] });
      chip(s, 1, tp);
    }
    s.steps.push(`pass:${passKind}>${target}`);

    // The receiver controls it.
    const receive = pick(rng, ["chest", "thigh", "sole"] as const) as Receive;
    const ta = tp + plan(1, passKind === "volley" ? "lacesR" : "toeR", target, receive === "sole" ? "soleR" : receive === "thigh" ? "thighR" : "chest", passKind === "volley" ? 0.72 : 0.9);
    passes.push({ t0: tp, t1: ta, from: 1, to: target });
    s.steps.push(`receive:${receive}`);

    // A trick, and back: what is possible depends on where the control leaves the ball.
    let tr: number;
    let back: Return;
    if (receive === "sole") {
      const still = soleTrap(s, target, ta);
      const trick = pick(rng, ["roll", "rainbow", "stepovers"] as const);
      if (trick === "rainbow") {
        tr = rainbow(s, target, still + 0.05);
        back = "volley";
      } else {
        // Step-overs on the resting ball, or a sole roll, then the chip back.
        // (The sole roll's ball is still before he is: it rests from then on.)
        const rolled = trick === "roll" ? soleRoll(s, target, still + 0.05) : still;
        tr = trick === "stepovers" ? stepOvers(s, target, still + 0.1) + 0.45 : rolled + 0.45;
        s.ball.push({ kind: "rest", t0: trick === "roll" ? rolled - 0.2 : still, t1: tr, rank: target, x: REST_BALL[0] });
        chip(s, target, tr);
        back = "chip";
      }
    } else {
      if (receive === "chest") chestControl(s, target, ta);
      else touches(s, target, ta, ["thighR"]);
      // Down onto the foot, a touch or two, then back with a volley or a header.
      back = pick(rng, ["volley", "header"] as const);
      const juggleOn: Touch[] = receive === "chest" ? pick(rng, [["thighR", "lacesR"], ["lacesR", "lacesL"]] as Touch[][]) : pick(rng, [["lacesR"], ["lacesR", "lacesL"]] as Touch[][]);
      const first = ta + (receive === "chest" ? 0.5 : 0.46);
      const lastTouch = touches(s, target, first, juggleOn);
      s.steps.push(`touch:${juggleOn.join("-")}`);
      if (back === "volley") {
        tr = lastTouch + 0.5;
        volley(s, target, tr);
      } else {
        // Popped up off the laces onto the head, and headed back.
        tr = lastTouch + 0.66;
        header(s, target, tr, -12);
      }
    }
    s.steps.push(`back:${back}`);

    // #1 kills it and finishes.
    const kill = pick(rng, ["sole", "cushion", "chest"] as const) as Kill;
    const fromPart = back === "volley" ? "lacesR" : back === "header" ? "head" : "toeR";
    const killPart = kill === "sole" ? "soleR" : kill === "chest" ? "chest" : "lacesR";
    const tk = tr + plan(target, fromPart, 1, killPart, back === "header" ? 0.85 : back === "volley" ? 0.75 : 0.95);
    passes.push({ t0: tr, t1: tk, from: target, to: 1 });
    s.steps.push(`kill:${kill}`);
    let still: number;
    if (kill === "sole") still = soleTrap(s, 1, tk);
    else if (kill === "cushion") still = cushion(s, 1, tk);
    else {
      chestControl(s, 1, tk);
      // Off the chest, down in front: a bounce and still.
      s.key(1, tk + 0.42, { by: 12, lean: 0, arms: LOW });
      s.ball.push({ kind: "bounce", t: tk + 0.42, rank: 1, x: REST_BALL[0] + 18 });
      s.ball.push({ kind: "rest", t0: tk + 0.68, t1: tk + 0.68, rank: 1, x: REST_BALL[0] });
      still = tk + 0.68;
    }
    const finish = pick(rng, ["folded", "hips", "tada"] as const);
    t = flourish(s, 1, still, finish);
    // The one left out cheers it; the receiver, back on its block, joins in sometimes.
    const watcher = others.find((r) => r !== target);
    if (watcher && rng() < 0.75) cheer(s, watcher, still + 0.2);
    else if (rng() < 0.4) cheer(s, target, still + 0.2);
  }

  const duration = Math.max(t, ...([1, 2, 3] as Rank[]).map((r) => s.keys[r][s.keys[r].length - 1][0])) + 0.3;
  for (const r of [1, 2, 3] as Rank[]) {
    const list = s.keys[r];
    if (list[list.length - 1][0] < duration) s.rest(r, duration);
  }
  return compose(layout, facing0, s, duration, now0, passes, rot0);
}

/** The score as frames: bodies from the keys, the ball's path from its events measured on them. */
function compose(layout: PodiumLayout, facing0: Facings, s: Score, duration: number, now0: number, passes: PodiumSequence["passes"], rot0: number): PodiumSequence {
  const ranks = ranksIn(layout);
  const bodies: Partial<Record<Rank, (t: number) => BodyFrame>> = {};
  for (const r of ranks) bodies[r] = figureBody(s.keys[r], r, now0);
  const c = (r: Rank, t: number) => facingAt(facing0[r], s.turns[r], t);
  const home = layout.figures[1]!;
  const k = scaleOf(home);
  const radius = BALL_R * k;
  const g = GRAVITY * k;
  const headTops = layout.headTop ?? {};
  const at = (r: Rank, t: number, part: PodiumPart): P => toPx(layout.figures[r]!, c(r, t), podiumPartPoint(bodies[r]!(t), part, headTops[r] ?? HEAD_TOP));
  const grass = (r: Rank, t: number, x: number): P => toPx(layout.figures[r]!, c(r, t), [x, GROUND_BALL_Y]);

  type Seg =
    | { kind: "fixed"; t0: number; t1: number; p: P }
    | { kind: "carry"; t0: number; t1: number; rank: Rank; part: PodiumPart; ground: boolean }
    | { kind: "fly"; t0: number; t1: number; a: P; b: P; spin: number };
  const events = s.ball.filter((e) => ranks.includes(e.rank)).sort((a, b) => start(a) - start(b));
  function start(e: BallEvent) {
    return e.kind === "touch" || e.kind === "bounce" ? e.t : e.t0;
  }
  const end = (e: BallEvent) => (e.kind === "touch" || e.kind === "bounce" ? e.t : e.t1);
  const posAt = (e: BallEvent, t: number): P => {
    switch (e.kind) {
      case "touch":
        return at(e.rank, e.t, e.part);
      case "bounce":
        return grass(e.rank, e.t, e.x);
      case "rest":
        return grass(e.rank, e.t0, e.x);
      case "carry": {
        const p = at(e.rank, t, e.part);
        return e.ground ? [p[0], grass(e.rank, t, 0)[1]] : p;
      }
    }
  };
  const segs: Seg[] = [];
  const contacts: PodiumSequence["contacts"] = s.marks.filter((m) => ranks.includes(m.rank));
  events.forEach((e, i) => {
    if (e.kind === "touch") contacts.push({ t: e.t, rank: e.rank, part: e.part });
    if (e.kind === "carry") contacts.push({ t: e.t0, rank: e.rank, part: e.part }, { t: e.t1, rank: e.rank, part: e.part });
    if (e.kind === "rest" && e.t1 > e.t0) segs.push({ kind: "fixed", t0: e.t0, t1: e.t1, p: posAt(e, e.t0) });
    if (e.kind === "carry") segs.push({ kind: "carry", t0: e.t0, t1: e.t1, rank: e.rank, part: e.part, ground: !!e.ground });
    const next = events[i + 1];
    if (!next) return;
    const t0 = end(e);
    const t1 = start(next);
    if (t1 > t0 + 1e-4) {
      const a = posAt(e, t0);
      const b = posAt(next, t1);
      // Rolling the way it travels; a little backspin on the way up off a chip would not read at this size.
      segs.push({ kind: "fly", t0, t1, a, b, spin: (Math.sign(b[0] - a[0]) || 1) * 520 });
    }
  });
  const last = events[events.length - 1];
  const restAt = last ? posAt(last, end(last)) : toPx(home, c(1, duration), REST_BALL);
  segs.push({ kind: "fixed", t0: last ? end(last) : 0, t1: duration + 1, p: restAt });

  const segPos = (g0: Seg, t: number): P => {
    if (g0.kind === "fixed") return g0.p;
    if (g0.kind === "fly") return flight(g0.a, g0.b, g0.t1 - g0.t0, g, Math.min(g0.t1 - g0.t0, Math.max(0, t - g0.t0)));
    const tt = Math.min(g0.t1, Math.max(g0.t0, t));
    const p = at(g0.rank, tt, g0.part);
    return g0.ground ? [p[0], grass(g0.rank, tt, 0)[1]] : p;
  };
  // The ball's turn where each segment starts, so it is continuous.
  const rotStart: number[] = [];
  let rot = rot0;
  const segRot = (i: number, t: number, pos: P) => {
    const g0 = segs[i];
    if (g0.kind === "fly") return rotStart[i] + g0.spin * (t - g0.t0);
    if (g0.kind === "carry" && g0.ground) return rotStart[i] + ((pos[0] - segPos(g0, g0.t0)[0]) / radius) * (180 / Math.PI);
    return rotStart[i];
  };
  segs.forEach((g0, i) => {
    rotStart.push(rot);
    rot = segRot(i, g0.t1, segPos(g0, g0.t1));
  });
  const endRot = rotStart[rotStart.length - 1];

  const frame = (t: number): PodiumFrame => {
    const figures: PodiumFrame["figures"] = {};
    for (const r of ranks) figures[r] = { body: bodies[r]!(t), c: c(r, t) };
    let i = segs.findIndex((g0) => t < g0.t1);
    if (i < 0) i = segs.length - 1;
    const pos = t < segs[0].t0 ? segPos(segs[0], segs[0].t0) : segPos(segs[i], t);
    const behind = s.behind.some(([a, b]) => t >= a && t < b);
    return { figures, ball: { x: pos[0], y: pos[1], rot: segRot(i, t, pos), d: 2 * radius, behind } };
  };
  const facing: Facings = { ...facing0 };
  for (const r of [1, 2, 3] as Rank[]) if (s.turns[r].length % 2) facing[r] = -facing[r] as Facing;
  return { duration, name: s.steps.join(" "), facing, frame, contacts: contacts.sort((a, b) => a.t - b.t), passes, endRot };
}

/** For tests: a body part's point in px at `t`, as the ball plan measures it. */
export function partPx(seq: PodiumSequence, layout: PodiumLayout, rank: Rank, t: number, part: PodiumPart): P {
  const f = seq.frame(t).figures[rank]!;
  return toPx(layout.figures[rank]!, f.c, podiumPartPoint(f.body, part, layout.headTop?.[rank] ?? HEAD_TOP));
}
