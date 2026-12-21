import { describe, expect, it } from 'vitest';
import { STAGE_GAMES, stageGame } from '../registry';

describe('stage gallery registry', () => {
  it('lists every game once, each with what the stage does', () => {
    const ids = STAGE_GAMES.map((g) => g.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ['tic-tac-toe', 'auction', 'football-draft', 'tenable', 'darts-501', 'treble', 'word-party']) expect(ids).toContain(id);
    for (const g of STAGE_GAMES) {
      expect(g.stage.length).toBeGreaterThan(1);
      expect(g.seats).toBeGreaterThan(0);
    }
    expect(stageGame('nope').id).toBe('tic-tac-toe');
  });
});
