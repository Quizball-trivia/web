import { describe, expect, it } from 'vitest';
import { arrangeLineup, lineupShape, lineupSlots, lineupStrength, LINEUP_FORMATIONS, slotPenalty, type Auction2Position } from '../positions';
import type { Auction2Footballer, PositionGroup } from '../types';

const card = (id: string, positionGroup: PositionGroup, position: Auction2Position | null, rating = 85): Auction2Footballer => ({
  id, name: id, positionGroup, position, imageUrl: null, currentClub: null, nationality: null, league: null, rating,
});

const squad = [
  card('gk', 'GK', 'GK'),
  card('lb', 'DEF', 'LB'), card('cb1', 'DEF', 'CB'), card('cb2', 'DEF', 'CB'), card('rb', 'DEF', 'RB'),
  card('cdm', 'MID', 'CDM'), card('cm', 'MID', 'CM'), card('cam', 'MID', 'CAM'),
  card('lw', 'FWD', 'LW'), card('st', 'FWD', 'ST', 90), card('rw', 'FWD', 'RW'),
];

describe('the lineup a manager sets himself', () => {
  it('has eleven slots in every shape', () => {
    for (const formation of LINEUP_FORMATIONS) {
      expect(lineupSlots(formation)).toHaveLength(11);
      const shape = lineupShape(formation);
      expect(shape.GK + shape.DEF + shape.MID + shape.FWD).toBe(11);
    }
  });

  it('charges a player by how far the slot is from what he plays (as the server does)', () => {
    expect(slotPenalty(card('st', 'FWD', 'ST'), 'ST', 'FWD')).toBe(0);
    expect(slotPenalty(card('st', 'FWD', 'ST'), 'LW', 'FWD')).toBe(1);
    expect(slotPenalty(card('st', 'FWD', 'ST'), 'CAM', 'MID')).toBe(3);
    expect(slotPenalty(card('st', 'FWD', 'ST'), 'CB', 'DEF')).toBe(6);
    expect(slotPenalty(card('lw', 'FWD', 'LW'), 'LM', 'MID')).toBe(0);
    expect(slotPenalty(card('lw', 'FWD', 'LW'), 'RM', 'MID')).toBe(3);
    expect(slotPenalty({ ...card('cb', 'DEF', 'CB'), altPositions: ['CDM'] }, 'CDM', 'MID')).toBe(0);
    expect(slotPenalty(card('gk', 'GK', 'GK'), 'ST', 'FWD')).toBe(15);
    expect(slotPenalty(card('mid', 'MID', null), 'LM', 'MID')).toBe(0);
    expect(slotPenalty(card('mid', 'MID', null), 'ST', 'FWD')).toBe(3);
  });

  it('leaves a squad that already fits where it stands', () => {
    expect(arrangeLineup(squad, '4-3-3').map((footballer) => footballer.id)).toEqual(squad.map((footballer) => footballer.id));
  });

  it('finds the cheapest way into another shape', () => {
    const order = arrangeLineup(squad, '4-4-2');
    const slots = lineupSlots('4-4-2');
    const cost = order.reduce((sum, footballer, at) => sum + slotPenalty(footballer, slots[at].slot, slots[at].line), 0);
    // Six players for wide midfield, the middle and two strikers: a winger up front and a midfielder wide is the least it can cost.
    expect(cost).toBe(2);
    expect(new Set(order.map((footballer) => footballer.id)).size).toBe(11);
  });

  it('shows the line averages the lineup will play with', () => {
    expect(lineupStrength(squad, '4-3-3')).toEqual({ GK: 85, DEF: 85, MID: 85, FWD: 87 });
    const striker = [...squad];
    // The striker and the goalkeeper swapped: both lines pay for it.
    [striker[0], striker[9]] = [striker[9], striker[0]];
    expect(lineupStrength(striker, '4-3-3')).toEqual({ GK: 75, DEF: 85, MID: 85, FWD: 80 });
  });
});
