import type { SetFrame, StageSetLayout } from '@/features/stage/set/stageSet';
import { GRID_WIN_LINES } from '../winLine';

/**
 * Tic Tac Toe's own set, the goal wall: a goal stood in the stadium with the nine squares as targets in its mouth, the
 * column clues hung over the crossbar and the row clues on the left post. Geometry and rules only (no three.js).
 */

export const WALL_W = 11;
export const WALL_Z = -0.5;
/** How long the finished board stays up on the stage: the last shot, the line, and the start of the celebration. */
export const GRID_WALL_WIN_HOLD_MS = 6_200;

/** The wall's lower edge: over the players' heads on a phone (they stand under it), near the grass on a wide screen. */
export const wallBottom = (tall: boolean) => (tall ? 4.25 : 0.55);

export function wallLayout(tall: boolean, ratio: number, solo = false): StageSetLayout {
  if (solo) {
    // One player and no rival to make room for: the wall stands low, you beside it, and a phone gives it most of the picture.
    const top = wallBottom(false) + WALL_W * ratio;
    return {
      spots: [{ x: -WALL_W / 2 - (tall ? 1 : 1.9), z: tall ? 1.8 : 1 }],
      frame: { x: tall ? -0.95 : -1.1, y: top / 2, z: WALL_Z, w: WALL_W + (tall ? 3 : 6), h: top + 0.6, tilt: 0.05 },
      kickFrom: 'side',
      share: 0.62,
    };
  }
  const h = WALL_W * ratio;
  const top = wallBottom(tall) + h;
  const frame: SetFrame = tall
    ? { x: 0, y: top / 2 - 0.1, z: WALL_Z, w: WALL_W + 0.5, h: top + 0.7, tilt: 0.04 }
    : { x: 0, y: top / 2, z: WALL_Z, w: WALL_W + 8.6, h: top + 0.6, tilt: 0.05 };
  return tall
    ? { spots: [{ x: -2.9, z: 1.6 }, { x: 2.9, z: 1.6 }], frame, kickFrom: 'front' }
    : { spots: [{ x: -WALL_W / 2 - 1.9, z: 1 }, { x: WALL_W / 2 + 1.9, z: 1 }], frame, kickFrom: 'side' };
}

export interface WallRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** A box inside the board's own layout (px) as a box on the wall (world units, its centre). */
export function onWall(box: WallRect, board: { w: number; h: number }, tall: boolean): WallRect {
  const k = WALL_W / Math.max(1, board.w);
  const cy = wallBottom(tall) + (board.h * k) / 2;
  return { x: (box.x + box.w / 2 - board.w / 2) * k, y: cy - (box.y + box.h / 2 - board.h / 2) * k, w: box.w * k, h: box.h * k };
}

/** The squares that would complete a line for `owner` (two held, the third still open). */
export function threats<Owner>(claims: ReadonlyArray<{ cellIndex: number; owner: Owner }>, owner: Owner): number[] {
  const by = new Map(claims.map((c) => [c.cellIndex, c.owner]));
  const open = new Set<number>();
  for (const line of GRID_WIN_LINES) {
    const held = line.filter((c) => by.get(c) === owner);
    const free = line.filter((c) => !by.has(c));
    if (held.length === 2 && free.length === 1) open.add(free[0]);
  }
  return [...open].sort((a, b) => a - b);
}
