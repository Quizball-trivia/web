/**
 * Where the 3D Tic-Tac-Toe board and its players stand on the stage's pitch (world units; the pitch is the Quiz Match
 * one: goals at ±25, touchlines at ±15). Row 0 is the far row (−z), column 0 the left (−x). The two players wait on
 * the near side of the board, you on the left (your half of the stands is the left end).
 */

import type { Seat } from './ttt3d.game';

export const CELL = 4.4;
export const HALF = (CELL * 3) / 2;
/** The column headers' slabs across the top of the board, the row headers' down its left. */
export const COL_HEAD = { z: -HALF - 1.15, depth: 1.9 };
export const ROW_HEAD = { x: -HALF - 1.85, width: 3.3 };

export const cellCenter = (i: number): { x: number; z: number } => ({ x: ((i % 3) - 1) * CELL, z: (Math.floor(i / 3) - 1) * CELL });

/**
 * Each seat's waiting spot. Wide screens: beside the board (you left of the row headers, the rival right of the board),
 * so nobody stands in front of a square or a header. Tall screens (phones): side by side below the board.
 */
export type Spot = { x: number; z: number; face: 1 | -1 };
export function spots(tall: boolean): Record<Seat, Spot> {
  return tall
    ? { you: { x: -3.4, z: HALF + 4.4, face: 1 }, rival: { x: 3.4, z: HALF + 4.4, face: -1 } }
    : { you: { x: ROW_HEAD.x - ROW_HEAD.width / 2 - 2.3, z: HALF - 0.6, face: 1 }, rival: { x: HALF + 2.6, z: HALF - 0.6, face: -1 } };
}
export const OFFSTAGE_X: Record<Seat, number> = { you: -27, rival: 27 };

/** Where a seat strikes the ball from for a square: just below the board, under its column. */
export function kickSpot(seat: Seat, cell: number): { x: number; z: number } {
  const c = cellCenter(cell);
  return { x: c.x + (seat === 'you' ? -1.1 : 1.1), z: HALF + 1.15 };
}

/** Where the winner celebrates: in front of the board, beside the middle. */
export const CELEBRATE_SPOT: Record<Seat, { x: number; z: number }> = {
  you: { x: -1.6, z: HALF + 2.9 },
  rival: { x: 1.6, z: HALF + 2.9 },
};

/** The game view frames these: the board with its headers, and both players standing. */
export function framePoints(tall: boolean): [number, number, number][] {
  const s = spots(tall);
  return [
    [-HALF, 0, -HALF],
    [HALF, 0, -HALF],
    [ROW_HEAD.x - ROW_HEAD.width / 2, 0, -HALF],
    [ROW_HEAD.x - ROW_HEAD.width / 2, 0, HALF],
    [HALF, 0, HALF + 0.3],
    [-HALF, 0, COL_HEAD.z - COL_HEAD.depth / 2],
    [HALF, 0, COL_HEAD.z - COL_HEAD.depth / 2],
    [s.you.x - 1.1, 0, s.you.z + 0.3],
    [s.rival.x + 1.1, 0, s.rival.z + 0.3],
    [s.you.x, 3.7, s.you.z],
    [s.rival.x, 3.7, s.rival.z],
  ];
}
