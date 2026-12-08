import { describe, expect, it } from 'vitest';
import { searchGridPlayers } from '@/lib/football-grid/typeahead';
import { GRID_TRAINING_ROSTER, resolveCellAnswer } from '../data/gridTrainingFixtures';

describe('grid training fixtures', () => {
  it('finds the Georgian hints in the suggestions and resolves them', () => {
    for (const [query, cell, name] of [['პოგბა', 4, 'Paul Pogba'], ['ბენზემა', 1, 'Karim Benzema'], ['ტრეზეგე', 7, 'David Trezeguet']] as const) {
      expect(searchGridPlayers(GRID_TRAINING_ROSTER, query, 'ka', 6).map((p) => p.nameEn), query).toContain(name);
      expect(resolveCellAnswer(cell, query)?.name, query).toBe(name);
    }
  });
});
