import { THROWN } from "./d501.rules";
import type { Dart } from "./d501.view";

/**
 * The 3D oche: where each dart of a leg lands and how it gets there. Pure geometry, no three.js.
 * The board's face has radius 1 and its centre is the origin; x is right, y is up, z is out of the wall.
 */

/** A dartboard's rings as shares of the face radius (a real board: 451 mm across, doubles end at 170 mm). */
export const BOARD = { face: 1, double: 0.754, doubleIn: 0.718, treble: 0.475, trebleIn: 0.439, outerBull: 0.0705, bull: 0.0282, numbers: 0.875 } as const;
/** The numbers round the board, clockwise from the top. */
export const BOARD_NUMBERS = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5] as const;

/** stick: stays in the board. bounce: hits the wire and drops (a dart that scores nothing). wall: misses the board and stays in the surround. */
export type DartFate = "stick" | "bounce" | "wall";
export interface DartLanding { x: number; y: number; fate: DartFate }

/** A dart is in the air this long (seconds). */
export const FLIGHT_S = 0.44;
/** How long a bounced dart takes to drop out of sight. */
export const BOUNCE_S = 0.9;

const hash = (id: number) => Math.abs(Math.imul(id + 7, 2654435761) >>> 0);

/**
 * Where a dart lands. The same dart always lands on the same spot. A checkout goes in the bull; a bigger number lands
 * closer to it; a bust, a 180+ or a bogey catches the outer wire; a name that is not in the category misses the board.
 * A turn that ran out of time (or an answer that threw nothing) has no dart.
 */
export function dartLanding(dart: Pick<Dart, "id" | "verdict" | "stat">): DartLanding | null {
  if (!THROWN.has(dart.verdict) || dart.verdict === "time") return null;
  const h = hash(dart.id);
  const jitter = ((h >>> 9) % 100) / 100;
  if (dart.verdict === "checkout") {
    const a = ((h % 360) * Math.PI) / 180;
    const r = BOARD.bull * 0.6 * jitter;
    return { x: Math.cos(a) * r, y: Math.sin(a) * r, fate: "stick" };
  }
  if (dart.verdict === "score") {
    const a = ((h % 360) * Math.PI) / 180;
    const share = Math.max(0, Math.min(1, (dart.stat ?? 0) / 180));
    const r = 0.68 - 0.52 * share + (jitter - 0.5) * 0.06;
    return { x: Math.cos(a) * r, y: Math.sin(a) * r, fate: "stick" };
  }
  if (dart.verdict === "miss") {
    // Into the surround below and to the right: the part of it the picture always shows, clear of the score.
    const a = ((-(15 + (h % 60))) * Math.PI) / 180;
    const r = 1.14 + jitter * 0.16;
    return { x: Math.cos(a) * r, y: Math.sin(a) * r, fate: "wall" };
  }
  const a = ((h % 360) * Math.PI) / 180;
  const r = BOARD.double + 0.004 + jitter * 0.02;
  return { x: Math.cos(a) * r, y: Math.sin(a) * r, fate: "bounce" };
}

export interface Vec3 { x: number; y: number; z: number }

/** A thrown dart's tip, `k` of the way (0…1) from the hand to the board: a straight line with a little lift in the middle. */
export function flightPoint(k: number, from: Vec3, to: Vec3, lift = 0.22): Vec3 {
  const c = Math.max(0, Math.min(1, k));
  return { x: from.x + (to.x - from.x) * c, y: from.y + (to.y - from.y) * c + lift * 4 * c * (1 - c), z: from.z + (to.z - from.z) * c };
}

/** How far a dart that has just stuck in is still swinging (radians), `t` seconds after it landed. */
export const stickWobble = (t: number) => (t <= 0 ? 0 : Math.exp(-9 * t) * Math.sin(42 * t) * 0.2);

/** A bounced dart's tip `t` seconds after it hit the wire: back off the board and down. */
export function bouncePoint(t: number, hit: Vec3): Vec3 {
  const s = Math.max(0, t);
  const out = Math.sign(hit.x) || 1;
  return { x: hit.x + out * 0.5 * s, y: hit.y + 1.0 * s - 5.2 * s * s, z: hit.z + 1.5 * s };
}

/**
 * How hard the camera leans in on a throw, 0…1: it follows the dart in, holds on the hit, and eases back.
 * `t` is seconds since the dart left the hand; a checkout is held longer.
 */
export function cameraPush(t: number, checkout: boolean): number {
  if (t <= 0) return 0;
  const hold = checkout ? 1.5 : 0.3;
  const back = checkout ? 1.0 : 0.7;
  if (t < FLIGHT_S) { const k = t / FLIGHT_S; return k * k; }
  if (t < FLIGHT_S + hold) return 1;
  const k = (t - FLIGHT_S - hold) / back;
  return k >= 1 ? 0 : 1 - k * k * (3 - 2 * k);
}

/** The darts of a leg that are drawn, in the order they were thrown. */
export const stagedDarts = (darts: readonly Dart[]) => darts.filter((d) => dartLanding(d) !== null);
