import { describe, expect, it } from 'vitest';
import type { AuctionTeam, Footballer, PositionGroup } from '../types';
import {
  FORMATIONS,
  computeSquadChemistry,
  chemistryDeltaForAdding,
} from '../data';

let seq = 0;
function fb(partial: Partial<Footballer> & { positionGroup?: PositionGroup }): Footballer {
  seq += 1;
  return {
    id: `f${seq}`,
    name: `Player ${seq}`,
    positionGroup: partial.positionGroup ?? 'MID',
    value: 10_000_000,
    startingPrice: 1_000_000,
    clues: [],
    nationality: partial.nationality ?? `Nation${seq}`, // unique by default → no accidental links
    club: partial.club ?? null,
    league: partial.league ?? null,
    ...partial,
  };
}

/** Build a team by dumping footballers into slots (position is irrelevant to chem). */
function team(players: Footballer[]): AuctionTeam {
  const slots: Record<PositionGroup, Footballer[]> = { GK: [], DEF: [], MID: [], FWD: [] };
  for (const p of players) slots[p.positionGroup].push(p);
  return { formation: FORMATIONS[0], slots };
}

describe('computeSquadChemistry', () => {
  it('gives a club link at 2 sharing players (club thresholds 2/3/4)', () => {
    const t = team([fb({ club: 'Real Madrid CF' }), fb({ club: 'Real Madrid CF' })]);
    const chem = computeSquadChemistry(t);
    // Each earns 1 club point; nations are unique so no nation link.
    expect(chem.total).toBe(2);
    expect(Object.values(chem.perPlayer)).toEqual([1, 1]);
  });

  it('gives a league link at 2 sharing players (league thresholds 2/4/6, rescaled for 7-a-side)', () => {
    const two = team([fb({ league: 'La Liga' }), fb({ league: 'La Liga' })]);
    expect(computeSquadChemistry(two).total).toBe(2); // each earns 1

    const three = team([
      fb({ league: 'La Liga' }),
      fb({ league: 'La Liga' }),
      fb({ league: 'La Liga' }),
    ]);
    expect(computeSquadChemistry(three).total).toBe(3); // still tier 1, each earns 1
  });

  it('gives a nation link at 2 sharing players (nation thresholds 2/4/6)', () => {
    const t = team([fb({ nationality: 'Brazil' }), fb({ nationality: 'Brazil' })]);
    expect(computeSquadChemistry(t).total).toBe(2);
  });

  it('caps a single player at 3 even when club+league+nation all stack', () => {
    // 4 players all sharing club (→2), league (→1) and nation (→1) = 4, capped to 3.
    const shared = { club: 'FC Bayern Munich', league: 'Bundesliga', nationality: 'Germany' };
    const t = team([fb(shared), fb(shared), fb(shared), fb(shared)]);
    const chem = computeSquadChemistry(t);
    expect(Object.values(chem.perPlayer)).toEqual([3, 3, 3, 3]);
    expect(chem.total).toBe(12);
  });
});

describe('chemistryDeltaForAdding', () => {
  it('reports the total chemistry a signing would add, including knock-on', () => {
    const base = team([fb({ club: 'AC Milan' })]); // lone player, 0 chem
    const incoming = fb({ club: 'AC Milan', positionGroup: 'DEF' });
    // Adding a second AC Milan player forms a club link: both reach tier 1 → +2 total.
    expect(chemistryDeltaForAdding(base, incoming)).toBe(2);
  });
});
