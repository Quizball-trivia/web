import { describe, expect, it } from 'vitest';
import { getCrowd } from '../../crowd/seats';
import { placeOnGround } from '../fans';
import { GROUNDS } from '../grounds';
import { CORE_X, rowsOf } from '../shape';

const crowd = getCrowd();
const mosaic = Array.from(crowd.south.index).filter((i) => i >= 0);

describe('a tifo at a home ground', () => {
  it.each(Object.keys(GROUNDS))('%s holds the whole picture, on its far stand', (id) => {
    const g = GROUNDS[id];
    const { tifo } = placeOnGround(crowd, g);
    const held = mosaic.filter((i) => tifo.w[i] > 0);
    // Only the players' way out is left open.
    expect(held.length / mosaic.length).toBeGreaterThan(0.92);
    const top = Math.max(...rowsOf(g.sides.far).map((r) => r.y), ...(['farLeft', 'farRight'] as const).flatMap((c) => rowsOf(g.corners[c]).map((r) => r.y)));
    const [from, to] = g.span?.far ?? [0, 1];
    for (const i of held) {
      expect(tifo.y[i]).toBeLessThanOrEqual(top + 0.01);
      if (g.span?.far) expect(Math.abs(tifo.x[i])).toBeLessThanOrEqual(Math.max(Math.abs(from * 2 - 1), to * 2 - 1) * CORE_X + 0.01);
    }
  });
});
