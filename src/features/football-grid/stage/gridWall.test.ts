import { describe, expect, it } from 'vitest';
import { WALL_W, onWall, threats, wallBottom } from './gridWall';

describe('threats', () => {
  const c = (cellIndex: number, owner: string) => ({ cellIndex, owner });
  it('finds the square that completes a line', () => {
    expect(threats([c(0, 'a'), c(4, 'a')], 'a')).toEqual([8]);
    expect(threats([c(0, 'a'), c(2, 'a'), c(4, 'a')], 'a')).toEqual([1, 6, 8]);
  });
  it('ignores a line the rival has closed, and the rival’s own squares', () => {
    expect(threats([c(0, 'a'), c(4, 'a'), c(8, 'b')], 'a')).toEqual([]);
    expect(threats([c(0, 'a'), c(4, 'a')], 'b')).toEqual([]);
  });
});

describe('onWall', () => {
  it('maps the board’s corners to the wall’s', () => {
    const board = { w: 400, h: 400 };
    const all = onWall({ x: 0, y: 0, w: 400, h: 400 }, board, true);
    expect(all.w).toBeCloseTo(WALL_W);
    expect(all.y - all.h / 2).toBeCloseTo(wallBottom(true));
    const bottomRight = onWall({ x: 300, y: 300, w: 100, h: 100 }, board, true);
    expect(bottomRight.x).toBeGreaterThan(0);
    expect(bottomRight.y).toBeLessThan(all.y);
  });
});
