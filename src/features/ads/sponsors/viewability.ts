/**
 * The counting rule for a sponsor's stadium boards (contract section 5), as plain maths with no three.js and no DOM:
 *
 *   a board panel counts while at least half of it is on screen (inside the viewport, in front of the camera) and the
 *   camera looks at it from no more than 55° off its normal; the counted panels together must cover at least 1.5% of
 *   the viewport; that held for one continuous second, sampled every 200 ms, is a viewable impression.
 *
 * "1.5% of the screen" is read as the sum over the sponsor's counted panels: during its slot every board shows the same
 * sponsor, and one 5.5 × 0.95 panel alone is far below 1.5% from any match camera.
 *
 * NOT measured in v1: occlusion. A player, the ball, a card or the HUD standing in front of a board does not reduce
 * what is counted; only the viewport, the camera's side and the viewing angle do.
 */

export const VIEW = {
  /** Share of a panel that must be on screen. */
  minOnScreen: 0.5,
  /** Share of the viewport the counted panels must cover together. */
  minArea: 0.015,
  /** Largest angle between a board's normal and the direction to the camera. */
  maxAngleDeg: 55,
  /** Continuous seconds in view that make an impression (or a show). */
  holdS: 1,
  /** Sampling cadence. */
  sampleMs: 200,
  /** A screen left before this many seconds sends nothing. */
  graceS: 5,
  /** Samples further apart than this (a stalled or throttled frame loop) break the continuous second. */
  maxGapS: 0.6,
} as const;

/** A column-major 4×4 (three.js `Matrix4.elements`). */
export type Mat4 = ArrayLike<number>;

const COS_MAX = Math.cos((VIEW.maxAngleDeg * Math.PI) / 180);
/** Sample points across a panel (columns × rows) for the on-screen share. */
const GRID = { nx: 8, ny: 2 };
const NEAR_W = 1e-4;

/**
 * The panels along a board `len` long whose face texture repeats every `faceLen` and scrolls by `scrollU` (0–1 of a
 * face): each as [x0, x1] in the board's own coordinates (centre 0), cut at the board's ends, with `share` = how much
 * of the whole panel that piece is.
 */
export function panelSpans(len: number, scrollU: number, faceLen: number, panelsPerFace: number): { x0: number; x1: number; share: number }[] {
  const out: { x0: number; x1: number; share: number }[] = [];
  if (!(len > 0) || !(faceLen > 0) || !(panelsPerFace >= 1)) return out;
  const panel = faceLen / panelsPerFace;
  const half = len / 2;
  // Texture u at x is (x + half) / faceLen + scrollU; a panel edge is where u · panelsPerFace is whole.
  const first = Math.floor(scrollU * panelsPerFace);
  for (let j = first; ; j += 1) {
    const start = (j / panelsPerFace - scrollU) * faceLen - half;
    if (start >= half - 1e-9) break;
    const x0 = Math.max(-half, start);
    const x1 = Math.min(half, start + panel);
    if (x1 - x0 > 1e-6) out.push({ x0, x1, share: (x1 - x0) / panel });
    if (out.length > 4096) break;
  }
  return out;
}

type V4 = [number, number, number, number];

function toClip(m: Mat4, x: number, y: number): V4 {
  return [m[0]! * x + m[4]! * y + m[12]!, m[1]! * x + m[5]! * y + m[13]!, m[2]! * x + m[6]! * y + m[14]!, m[3]! * x + m[7]! * y + m[15]!];
}

/** Signed distances to the five planes that bound what a viewer can see (near, left, right, bottom, top). */
const PLANES: ((p: V4) => number)[] = [
  (p) => p[3] - NEAR_W,
  (p) => p[3] + p[0],
  (p) => p[3] - p[0],
  (p) => p[3] + p[1],
  (p) => p[3] - p[1],
];

/** A clip-space polygon cut to the viewport (Sutherland–Hodgman), its area as a share of the viewport. */
export function visibleArea(quad: V4[]): number {
  let poly = quad;
  for (const plane of PLANES) {
    if (poly.length === 0) return 0;
    const next: V4[] = [];
    for (let i = 0; i < poly.length; i += 1) {
      const a = poly[i]!;
      const b = poly[(i + 1) % poly.length]!;
      const da = plane(a);
      const db = plane(b);
      if (da >= 0) next.push(a);
      if ((da >= 0) !== (db >= 0)) {
        const k = da / (da - db);
        next.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k, a[3] + (b[3] - a[3]) * k]);
      }
    }
    poly = next;
  }
  if (poly.length < 3) return 0;
  let twice = 0;
  for (let i = 0; i < poly.length; i += 1) {
    const a = poly[i]!;
    const b = poly[(i + 1) % poly.length]!;
    twice += (a[0] / a[3]) * (b[1] / b[3]) - (b[0] / b[3]) * (a[1] / a[3]);
  }
  // The viewport is the square −1…1 in both directions: area 4.
  return Math.abs(twice) / 2 / 4;
}

export interface PanelView {
  /** Share of the whole panel on screen and in front of the camera, 0–1. */
  onScreen: number;
  /** Its visible part as a share of the viewport, 0–1. */
  area: number;
  /** Cosine of the angle between the board's normal and the direction to the camera. */
  cos: number;
}

/**
 * One panel piece [x0, x1] × [−height/2, height/2] of a board lying in its own xy plane, facing +z.
 * `mvp` = projection · view · world, `world` the board's world matrix, `camera` the camera's world position.
 */
export function viewPanel(mvp: Mat4, world: Mat4, camera: readonly [number, number, number], x0: number, x1: number, height: number, share = 1): PanelView {
  const hy = height / 2;
  let inside = 0;
  for (let i = 0; i < GRID.nx; i += 1) {
    const x = x0 + ((i + 0.5) / GRID.nx) * (x1 - x0);
    for (let j = 0; j < GRID.ny; j += 1) {
      const y = -hy + ((j + 0.5) / GRID.ny) * height;
      const p = toClip(mvp, x, y);
      if (p[3] > NEAR_W && Math.abs(p[0]) <= p[3] && Math.abs(p[1]) <= p[3]) inside += 1;
    }
  }
  const onScreen = (inside / (GRID.nx * GRID.ny)) * share;
  const area = onScreen > 0 ? visibleArea([toClip(mvp, x0, -hy), toClip(mvp, x1, -hy), toClip(mvp, x1, hy), toClip(mvp, x0, hy)]) : 0;
  // The board's normal (its +z axis) and the way from the panel's centre to the camera, in the world.
  const cx = (x0 + x1) / 2;
  const nx = world[8]!, ny = world[9]!, nz = world[10]!;
  const dx = camera[0] - (world[0]! * cx + world[12]!);
  const dy = camera[1] - (world[1]! * cx + world[13]!);
  const dz = camera[2] - (world[2]! * cx + world[14]!);
  const nl = Math.hypot(nx, ny, nz) || 1;
  const dl = Math.hypot(dx, dy, dz) || 1;
  return { onScreen, area, cos: (nx * dx + ny * dy + nz * dz) / (nl * dl) };
}

/** Whether a panel counts: half of it on screen, seen from no more than 55° off its normal. */
export const panelCounts = (p: PanelView): boolean => p.onScreen >= VIEW.minOnScreen && p.cos >= COS_MAX;

/** The viewport share covered by the counted panels of one board. */
export function boardArea(mvp: Mat4, world: Mat4, camera: readonly [number, number, number], len: number, height: number, scrollU: number, faceLen: number, panelsPerFace: number): number {
  let area = 0;
  for (const span of panelSpans(len, scrollU, faceLen, panelsPerFace)) {
    const view = viewPanel(mvp, world, camera, span.x0, span.x1, height, span.share);
    if (panelCounts(view)) area += view.area;
  }
  return area;
}

/** Whether the sponsor is in view this sample: the counted panels of all boards cover enough of the viewport. */
export const inView = (area: number): boolean => area >= VIEW.minArea;

export type BoardEvent = { lineId: string; type: 'impression' | 'show' | 'time'; value?: number };

/**
 * Turns samples into events for one game screen: the first full second a line is in view is its `impression` (once per
 * screen), every later appearance of that line that reaches a full second is a `show`, and the seconds in view of
 * every appearance that reached it are sent as `time`. An appearance is one unbroken run of slots showing the line.
 */
export function createBoardTracker(emit: (event: BoardEvent) => void) {
  const impressed = new Set<string>();
  let run: { lineId: string; turn: number; counted: boolean } | null = null;
  /** Seconds in view since the first sample of this unbroken stretch (that sample itself is second 0). */
  let held = 0;
  let viewing = false;
  return {
    /**
     * One sample. `lineId`: the sponsor on the boards (null: a house slot); `turn`: the loop's slot counter;
     * `viewable`: the rule's geometry holds right now; `dt`: seconds since the previous sample; `live`: false while
     * the tab is hidden or the scene is paused (nothing is counted, and the continuous second starts again).
     */
    sample({ lineId, turn, viewable, dt, live }: { lineId: string | null; turn: number; viewable: boolean; dt: number; live: boolean }) {
      if (!lineId) {
        run = null;
        held = 0;
        viewing = false;
        return;
      }
      if (!run || run.lineId !== lineId || (turn !== run.turn && turn !== run.turn + 1)) {
        run = { lineId, turn, counted: false };
        held = 0;
        viewing = false;
      } else run.turn = turn;
      if (!live || !viewable || !(dt > 0) || dt > VIEW.maxGapS) {
        held = 0;
        viewing = false;
        return;
      }
      // The first sample in view after a break starts the stretch: the time before it was not seen to be in view.
      if (!viewing) {
        viewing = true;
        held = 0;
        return;
      }
      held += dt;
      if (!run.counted) {
        if (held + 1e-9 < VIEW.holdS) return;
        run.counted = true;
        emit({ lineId, type: impressed.has(lineId) ? 'show' : 'impression' });
        impressed.add(lineId);
        emit({ lineId, type: 'time', value: held });
        return;
      }
      emit({ lineId, type: 'time', value: dt });
    },
    /** The frame loop stopped for a while (or the screen changed): the continuous second starts again. */
    interrupt() {
      held = 0;
      viewing = false;
    },
  };
}

/**
 * "Matches abandoned in the first 5 seconds send nothing": events wait here until the screen has been up for the
 * grace period, then pass straight through; a screen closed earlier drops them.
 */
export function createGraceGate<E>(send: (event: E) => void, graceS: number = VIEW.graceS) {
  let waiting: E[] | null = [];
  return {
    push(event: E) {
      if (waiting) waiting.push(event);
      else send(event);
    },
    /** `aliveS`: how long the screen has been up. */
    tick(aliveS: number) {
      if (!waiting || aliveS < graceS) return;
      const held = waiting;
      waiting = null;
      held.forEach(send);
    },
    /** The screen is going away. */
    close(aliveS: number) {
      this.tick(aliveS);
      waiting = [];
    },
  };
}
