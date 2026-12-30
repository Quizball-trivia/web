import { fireEvent, render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { Auction2Footballer, Auction2Lot, Auction2Seat, Auction2State } from '../types';

vi.mock('@/contexts/LocaleContext', () => ({ useLocale: () => ({ locale: 'en', t: (key: string) => key }) }));

import { Auction2ManagerBar } from '../components/Auction2ManagerBar';

const M = 1_000_000;
const player = (id: string): Auction2Footballer => ({ id, name: id, positionGroup: 'DEF', imageUrl: null, currentClub: null, nationality: null, league: null });
const seat = (n: number, defenders: number, over: Partial<Auction2Seat> = {}): Auction2Seat => ({
  seatId: `s${n}`, displayName: `Manager ${n}`, budget: n * 10 * M, forfeited: false, paid: {},
  squad: { GK: [], DEF: Array.from({ length: defenders }, (_, at) => player(`${n}-${at}`)), MID: [], FWD: [] }, ...over,
} as unknown as Auction2Seat);
const lot = (over: Partial<Auction2Lot> = {}): Auction2Lot => ({
  lotId: 'l1', positionGroup: 'DEF', resolution: null, highestBidderSeatId: null, winnerSeatId: null, penalties: [], ...over,
} as unknown as Auction2Lot);
const show = (seats: Auction2Seat[], current: Auction2Lot | null, onView = vi.fn()) => {
  const state = { seats, required: { GK: 1, DEF: 4, MID: 3, FWD: 3 } } as unknown as Auction2State;
  const { container } = render(<Auction2ManagerBar state={state} lot={current} selfSeatId="s1" viewSeatId={null} onView={onView} />);
  const cell = (id: string) => container.querySelector<HTMLElement>(`[data-manager="${id}"]`)!;
  return { container, cell, onView, line: (id: string) => cell(id).querySelector('[data-line-filled]')?.textContent };
};

describe('the managers over the controls on a phone', () => {
  it('says how much of the line being bought each manager has filled, by his own formation', () => {
    const { cell, line } = show([seat(1, 2), seat(2, 3, { required: { GK: 1, DEF: 3, MID: 5, FWD: 2 } })], lot());
    expect(line('s1')).toBe('DEF 2/4');
    expect(line('s2')).toBe('DEF 3/3');
    expect(cell('s2').textContent).toContain('Manager 2');
    expect(cell('s2').textContent).toContain('€20M');
  });

  it('counts the bench in a manager lot and the whole squad between lots', () => {
    const managed = seat(1, 2, { manager: { id: 'm', name: 'M', style: 'gegenpress' } } as unknown as Partial<Auction2Seat>);
    expect(show([managed, seat(2, 0)], lot({ positionGroup: 'MGR' })).line('s1')).toBe('MGR 1/1');
    expect(show([managed], null).line('s1')).toBe('2/11');
  });

  it('keeps the count for a manager whose connection dropped, not for one who left', () => {
    const { cell, line } = show([seat(1, 1, { away: true }), seat(2, 1, { forfeited: true })], lot());
    expect(cell('s1').textContent).toContain('auction2.away');
    expect(line('s1')).toBe('DEF 1/4');
    expect(cell('s2').textContent).toContain('auction2.left');
    expect(line('s2')).toBeUndefined();
  });

  it('stands a big table in the rows it has in the room, the gallery on top, and opens a squad on a tap', () => {
    const { container, cell, onView } = show(Array.from({ length: 7 }, (_, at) => seat(at + 1, 0)), lot());
    expect([...container.querySelectorAll('[data-manager]')].map((el) => el.getAttribute('data-manager'))).toEqual(['s4', 's5', 's6', 's7', 's1', 's2', 's3']);
    fireEvent.click(cell('s5'));
    expect(onView).toHaveBeenCalledWith('s5');
  });
});
