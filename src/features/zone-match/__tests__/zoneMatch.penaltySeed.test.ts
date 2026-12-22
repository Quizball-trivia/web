import { describe, expect, it } from 'vitest';
import { directorInput } from '../ZoneMatch3D';
import type { MatchState } from '../zoneMatch.machine';

describe('which goal is played', () => {
  const seed = (stage: MatchState['stage'], duelNo: number, score: MatchState['score']) =>
    directorInput({
      stage, duelNo, score, battleStep: 'outcome', outcomeNote: null,
      possession: { attacker: 'opponent', zone: 'opponent' },
      outcomeFrom: { attacker: 'player', zone: 'opponent' },
      outcome: { kind: 'goal', scorer: 'player', next: { attacker: 'opponent', zone: 'opponent' }, roundOver: true },
    }, { results: [], gloves: { player: false, opponent: false }, goldenBoot: null }).seed;

  it('changes with every scored penalty, though the score stands still', () => {
    const level = { player: 1, opponent: 1 };
    expect(new Set([20, 21, 22, 23].map((duelNo) => seed('shootout', duelNo, level))).size).toBe(4);
  });

  it('counts goals in open play', () => {
    expect(seed('play', 9, { player: 1, opponent: 1 })).toBe(seed('play', 14, { player: 1, opponent: 1 }));
  });
});
