import { describe, expect, it } from 'vitest';
import { blockedBy, draftGrid } from '../packDraft';
import type { Auction2PackDraft, Auction2Seat } from '../types';

describe('draftGrid', () => {
  it.each([[390, 560], [360, 450], [390, 470], [844, 230], [1440, 700], [1920, 850]])('keeps every pack inside its area, none over another, at %ix%i', (width, free) => {
    const grid = draftGrid(width, free, 5, free > 300);
    expect(grid.spots).toHaveLength(5);
    expect(grid.pack).toBeGreaterThan(70);
    for (const [index, spot] of grid.spots.entries()) {
      expect(spot.x).toBeGreaterThanOrEqual(0);
      expect(spot.x + grid.pack).toBeLessThanOrEqual(width);
      expect(spot.y).toBeGreaterThanOrEqual(0);
      expect(spot.y + grid.pack * 1.4).toBeLessThanOrEqual(grid.height);
      for (const other of grid.spots.slice(index + 1)) {
        expect(Math.abs(other.x - spot.x) >= grid.pack || Math.abs(other.y - spot.y) >= grid.pack * 1.4).toBe(true);
      }
    }
  });

  it('hangs three over two on a phone and one row on a desktop', () => {
    const rows = (width: number, free: number) => new Set(draftGrid(width, free, 5, true).spots.map((spot) => Math.round(spot.y))).size;
    expect(rows(390, 560)).toBe(2);
    expect(rows(1440, 700)).toBe(1);
  });

  it('has nothing to say before the screen is measured', () => {
    expect(draftGrid(0, 0, 5, true).pack).toBe(0);
  });
});

it('names who blocked a pack', () => {
  const seats = [{ seatId: 'a' }, { seatId: 'b' }] as Auction2Seat[];
  const draft = { bans: [{ seatId: 'b', slug: 'x' }] } as unknown as Auction2PackDraft;
  expect(blockedBy(draft, seats, 'x')?.seatId).toBe('b');
  expect(blockedBy(draft, seats, 'y')).toBeNull();
});
