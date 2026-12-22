import { render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { Auction2Position } from '../positions';
import type { Auction2Footballer, PositionGroup } from '../types';

vi.mock('@/contexts/LocaleContext', () => ({
  useLocale: () => ({ locale: 'en', t: (key: string, params?: Record<string, unknown>) => (params ? `${key} ${JSON.stringify(params)}` : key) }),
}));

import { Auction2LineupEditor } from '../components/Auction2LineupEditor';

const card = (id: string, positionGroup: PositionGroup, position: Auction2Position, altPositions?: Auction2Position[]): Auction2Footballer => ({
  id, name: id, positionGroup, position, altPositions, imageUrl: null, currentClub: null, nationality: null, league: null, rating: 85,
});

// A 4-3-3, goalkeeper first: the right winger's place is taken by a striker who also plays on the left.
const order = [
  card('gk', 'GK', 'GK'),
  card('lb', 'DEF', 'LB'), card('cb1', 'DEF', 'CB', ['RB', 'CDM']), card('cb2', 'DEF', 'CB'), card('rb', 'DEF', 'RB'),
  card('cdm', 'MID', 'CDM', ['CB']), card('cm', 'MID', 'CM', ['CM']), card('cam', 'MID', 'CAM'),
  card('lw', 'FWD', 'LW', ['RW']), card('st', 'FWD', 'ST'), card('st2', 'FWD', 'ST', ['LW']),
];

const chip = (name: string) => screen.getByRole('button', { name: new RegExp(`"name":"${name}"`) });
const others = (name: string) => within(chip(name)).queryByTestId('lineup-alt-positions')?.textContent ?? null;

describe('the positions on a lineup chip', () => {
  it('lists where else each player plays, next to the slot he stands in', () => {
    render(<Auction2LineupEditor formation="4-3-3" order={order} onChange={() => {}} />);
    expect(others('cb1')).toBe('RBCDM');
    expect(others('lw')).toBe('RW');
    // In a slot that is not his own position, the card's main position is shown too.
    expect(others('cdm')).toBe('CDMCB');
    // Nothing to add: one position, or an alternate that only repeats it.
    expect(others('st')).toBeNull();
    expect(others('cm')).toBeNull();
    // Out of position the tag already reads "ST → RW"; only the rest is listed.
    expect(chip('st2').textContent).toContain('ST → RW');
    expect(others('st2')).toBe('LW');
  });
});
