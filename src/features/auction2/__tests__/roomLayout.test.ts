import { describe, expect, it } from 'vitest';
import { ROOM_GALLERY_HEIGHT, ROOM_SPOTS, plateGap, roomSeating, squadBeside, squadStripFits, tallRows, type RoomShape } from '../roomLayout';

const SHAPES: RoomShape[] = ['wide', 'short', 'tall'];

describe('roomSeating', () => {
  it('keeps the ranked four exactly where they were drawn, on every screen shape', () => {
    const wide = roomSeating(4, 'wide');
    expect(wide.spots).toBe(ROOM_SPOTS);
    expect(wide.spots).toEqual([[-4.0, 2.2], [-1.7, 1.4], [1.7, 1.4], [4.0, 2.2]]);
    expect(wide.lectern).toEqual([0, 0, -1.2]);
    expect(wide.gallery).toBeNull();
    expect(wide.layout).toEqual({ display: { x: -4.5, y: 5.0, width: 6.6, height: 4.125 }, squad: { x: 4.4, y: 5.15, width: 7.0, height: 6.9 } });

    const short = roomSeating(4, 'short');
    expect(short.spots).toEqual([[-1.8, 2.2], [0.5, 1.4], [3.9, 1.4], [6.2, 2.2]]);
    expect(short.lectern[0]).toBeCloseTo(2.2);
    expect(short.lectern.slice(1)).toEqual([0, -1.2]);
    expect(short.layout).toEqual({ display: { x: -6.6, y: 2.3, width: 4.8, height: 3.0 }, squad: null });

    const tall = roomSeating(4, 'tall');
    expect(tall.spots).toEqual([[-2.4, 1.8], [-0.8, 1.8], [0.8, 1.8], [2.4, 1.8]]);
    expect(tall.lectern).toEqual([0, 0.9, -2.6]);
    expect(tall.gallery).toBeNull();
    expect(tall.layout).toEqual({ display: { x: 0, y: 5.1, width: 6.4, height: 4.0 }, squad: null });
  });

  it.each(SHAPES)('gives every manager of a table of 2 to 10 a place of their own on a %s screen', (shape) => {
    for (let count = 2; count <= 10; count += 1) {
      const { spots } = roomSeating(count, shape);
      expect(spots).toHaveLength(count);
      for (let a = 0; a < count; a += 1) {
        for (let b = a + 1; b < count; b += 1) {
          const [ax, az, ay = 0] = spots[a];
          const [bx, bz, by = 0] = spots[b];
          // Nobody stands on, or straight behind, anybody else: a clear step apart across the room, or on another floor.
          const apart = Math.abs(ax - bx) >= 0.75 || Math.abs(ay - by) > 1;
          expect(apart, `${shape} ${count}: seats ${a} and ${b}`).toBe(true);
          // On the same floor and in the same row they are at least shoulder to shoulder.
          if (Math.abs(ay - by) < 0.5 && Math.abs(az - bz) < 1) expect(Math.abs(ax - bx)).toBeGreaterThanOrEqual(1.45);
        }
      }
    }
  });

  it('centres the table on a wide and a tall screen, and never lets it grow much wider than the four', () => {
    for (const shape of ['wide', 'tall'] as const) {
      const four = roomSeating(4, shape).spots.map((spot) => spot[0]);
      const span = Math.max(...four) - Math.min(...four);
      for (let count = 2; count <= 10; count += 1) {
        const xs = roomSeating(count, shape).spots.map((spot) => spot[0]);
        expect(Math.min(...xs) + Math.max(...xs)).toBeCloseTo(0, 5);
        expect(Math.max(...xs) - Math.min(...xs)).toBeLessThanOrEqual(span * 1.45);
      }
    }
  });

  it('stands a big table in two rows: staggered on the floor of a wide screen, the back one on a gallery on a phone', () => {
    const wide = roomSeating(10, 'wide');
    expect(wide.gallery).toBeNull();
    expect(new Set(wide.spots.map((spot) => spot[1])).size).toBe(2);
    expect(wide.spots.every((spot) => (spot[2] ?? 0) === 0)).toBe(true);

    for (const count of [5, 6, 7, 8, 9, 10]) {
      const tall = roomSeating(count, 'tall');
      const floor = tall.spots.filter((spot) => (spot[2] ?? 0) === 0);
      const up = tall.spots.filter((spot) => spot[2] === ROOM_GALLERY_HEIGHT);
      expect(floor.length + up.length).toBe(count);
      expect(up.length - floor.length).toBeGreaterThanOrEqual(0);
      expect(up.length - floor.length).toBeLessThanOrEqual(1);
      expect(tall.gallery).not.toBeNull();
      // The gallery is under everyone who stands on it, and the lot hangs above their heads.
      const xs = up.map((spot) => spot[0]);
      expect(tall.gallery!.x - tall.gallery!.width / 2).toBeLessThan(Math.min(...xs));
      expect(tall.gallery!.x + tall.gallery!.width / 2).toBeGreaterThan(Math.max(...xs));
      expect(tall.layout.display.y - tall.layout.display.height / 2).toBeGreaterThan(ROOM_GALLERY_HEIGHT + 1.85);
    }
    expect(roomSeating(3, 'tall').gallery).toBeNull();
  });

  it('raises the lectern when someone would stand in front of it', () => {
    // Two managers leave the middle free, as the four do.
    expect(roomSeating(2, 'wide').lectern).toEqual([0, 0, -1.2]);
    // Three do not: it goes up behind them, under the lot and clear of the squad board.
    expect(roomSeating(3, 'wide').lectern).toEqual([-4.5, 0.9, -2.6]);
    expect(roomSeating(7, 'short').lectern[1]).toBe(0.9);
    expect(roomSeating(7, 'tall').lectern[1]).toBeGreaterThan(ROOM_GALLERY_HEIGHT);
  });

  it('clamps a table outside 1 to 10', () => {
    expect(roomSeating(14, 'wide').spots).toHaveLength(10);
    expect(roomSeating(0, 'tall').spots).toHaveLength(1);
  });
});

describe('plateGap', () => {
  it('is the narrowest gap between two managers on the same floor', () => {
    expect(plateGap([[-4, 2.2], [-1.7, 1.4], [1.7, 1.4], [4, 2.2]], [100, 190, 330, 420])).toBe(90);
    // The two rows of a gallery do not limit each other.
    expect(plateGap([[-1, 2], [1, 2], [0, 0, ROOM_GALLERY_HEIGHT], [2, 0, ROOM_GALLERY_HEIGHT]], [100, 200, 150, 260])).toBe(100);
    expect(plateGap([[0, 2]], [100])).toBe(Infinity);
  });
});

describe('squadBeside', () => {
  it('keeps the squad beside the room on every laptop too low for the board on the wall', () => {
    for (const width of [1100, 1280, 1366, 1536, 1920]) {
      for (let above = 270; above <= 480; above += 5) {
        const beside = squadBeside(width, above, 4);
        expect(beside, `${width} wide, ${above} above the controls`).not.toBeNull();
        // The managers keep more than half of the screen.
        expect(beside!.inset).toBeLessThan(width / 2);
      }
    }
  });

  it('leaves a table of more than four the whole width of a laptop', () => {
    expect(squadBeside(1280, 410, 5)).toBeNull();
    expect(squadBeside(1536, 430, 10)).toBeNull();
  });

  it('leaves it to the strip on a phone and an upright tablet', () => {
    expect(squadBeside(390, 560, 4)).toBeNull();
    expect(squadBeside(844, 180, 4)).toBeNull();
    expect(squadBeside(1024, 1100, 4)).toBeNull();
    // Tall enough for the wall: beside the room it would turn the room upright and never go back.
    expect(squadBeside(1100, 720, 4)).toBeNull();
  });
});

describe('squadStripFits', () => {
  it('shows the strip on a usual phone, also with the tall controls of a silent auction', () => {
    expect(squadStripFits(553 - 297, 4)).toBe(true);
    expect(squadStripFits(640 - 297, 4)).toBe(true);
  });

  it('leaves the button to a phone where the strip would push the lot off the screen', () => {
    expect(squadStripFits(500 - 271, 4)).toBe(false);
    expect(squadStripFits(0, 4)).toBe(false);
  });

  it('gives a crowded table the strip only where the names still have room', () => {
    expect(squadStripFits(664 - 271, 10)).toBe(false);
    expect(squadStripFits(720 - 297, 5)).toBe(false);
    expect(squadStripFits(844 - 297, 10)).toBe(true);
  });
});

describe('tallRows', () => {
  it.each([5, 6, 7, 8, 9, 10])('puts the managers of a table of %i in the rows they stand in', (count) => {
    const { spots } = roomSeating(count, 'tall');
    const [top, bottom] = tallRows(count);
    expect(top.every((at) => (spots[at][2] ?? 0) > 0)).toBe(true);
    expect(bottom.every((at) => (spots[at][2] ?? 0) === 0)).toBe(true);
    expect([...bottom, ...top]).toEqual(spots.map((_, at) => at));
  });

  it('keeps up to four in one row', () => { expect(tallRows(4)).toEqual([[0, 1, 2, 3]]); });
});
