import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { LOCALES } from '@/lib/i18n/locale';
import type { Auction2Footballer, Auction2Seat, Auction2TransferOffer, PositionGroup } from '../types';

vi.mock('@/contexts/LocaleContext', () => ({ useLocale: () => ({ locale: 'en', t: (key: string) => key }) }));

import { Auction2TransferWindow } from '../components/Auction2TransferWindow';
import { changeMsAfter, tournamentStageAt } from '../logic';
import { TRANSFER_WINDOW_COPY } from '../transferWindow.copy';

const M = 1_000_000;
// Invented players only.
const own = (id: string, name: string, line: PositionGroup, rating: number): Auction2Footballer => ({
  id, name, positionGroup: line, imageUrl: null, currentClub: null, nationality: null, league: null, rating,
});
const seat: Auction2Seat = {
  seatId: 's1', userId: 'u1', displayName: 'Nova', avatarUrl: null, avatarCustomization: null, tier: null, rp: null,
  budget: 30 * M, maxBid: 0, emptySlots: 0, forfeited: false, paid: {},
  squad: {
    GK: [own('g1', 'Ivo Keeper', 'GK', 80)],
    DEF: [own('d1', 'Rem Back', 'DEF', 81)],
    MID: [own('m1', 'Sol Middle', 'MID', 79)],
    FWD: [own('f1', 'Kai Front', 'FWD', 82), own('f2', 'Lee Wide', 'FWD', 76)],
  },
};
const offer: Auction2TransferOffer = {
  clubId: 'c', club: 'Lumen Athletic', season: '2004/05', leagueId: 'lg',
  players: [
    { id: 'p-star', name: 'Tarin Velloso', lines: ['FWD'], position: 'ST', rating: 93, fee: 46 * M, apps: 30, goals: 21 },
    { id: 'p-mid', name: 'Okon Brask', lines: ['MID', 'FWD'], position: 'CM', rating: 84, fee: 20 * M, apps: 25, goals: 4 },
  ],
};

describe('Auction 2.0 January transfer window', () => {
  it('starts from the pick the server holds, and says so when the server refused the last one', () => {
    const { unmount } = render(<Auction2TransferWindow offer={offer} selfSeat={seat} onTransfer={vi.fn()} held={{ inId: 'p-mid', outId: 'f2' }} />);
    expect(screen.getByRole('status')).toHaveTextContent('Okon Brask arrives for');
    unmount();
    render(<Auction2TransferWindow offer={offer} selfSeat={seat} onTransfer={vi.fn()} held={null} refused />);
    expect(screen.getByRole('alert')).toHaveTextContent(TRANSFER_WINDOW_COPY.en.refused);
    expect(screen.getByRole('status')).toHaveTextContent(TRANSFER_WINDOW_COPY.en.skipped);
  });

  it('lengthens only the talk between the two rounds, and pushes back everything after it', () => {
    const timeline = { introMs: 1000, matchdayMs: 40_000, tableMs: 5000, finalMs: 14_000, changeAfterMatchday: 1, changeEvery: true, changeMs: 7000, transferAfterMatchday: 3, transferMs: 30_000 };
    expect([1, 2, 3, 4, 5, 6].map((matchday) => changeMsAfter(timeline, matchday, 6))).toEqual([7000, 7000, 30_000, 7000, 7000, 7000]);
    const windowOpens = 1000 + 3 * 45_000 + 2 * 7000;
    expect(tournamentStageAt(windowOpens + 29_000, timeline, 6)).toMatchObject({ kind: 'change', matchday: 3, remainingMs: 1000 });
    expect(tournamentStageAt(windowOpens + 30_000, timeline, 6)).toMatchObject({ kind: 'matchday', matchday: 4 });
    expect(changeMsAfter({ ...timeline, transferAfterMatchday: undefined }, 3, 6)).toBe(7000);
  });

  it('signs in two taps: the newcomer, then who makes way among the men of a line he plays', () => {
    const onTransfer = vi.fn();
    render(<Auction2TransferWindow offer={offer} selfSeat={seat} onTransfer={onTransfer} />);
    expect(screen.getByText('Lumen Athletic')).toBeInTheDocument();
    // Too dear: disabled.
    expect(screen.getByRole('button', { name: /Tarin Velloso.*Too expensive/ })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: /Okon Brask/ }));
    // He plays midfield and up front: those players only.
    expect(screen.getByRole('button', { name: /Sol Middle/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Kai Front/ })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Rem Back/ })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /Lee Wide/ }));
    expect(onTransfer).toHaveBeenLastCalledWith({ inId: 'p-mid', outId: 'f2' });
    expect(screen.getByRole('status')).toHaveTextContent('Okon Brask arrives for');
    fireEvent.click(screen.getByRole('button', { name: 'Change' }));
    fireEvent.click(screen.getByRole('button', { name: 'Sign nobody' }));
    expect(onTransfer).toHaveBeenLastCalledWith(null);
  });

  it('says so when the scouts found nobody', () => {
    render(<Auction2TransferWindow offer={null} selfSeat={seat} onTransfer={vi.fn()} />);
    expect(screen.getByText('Your scouts found nobody this time.')).toBeInTheDocument();
  });

  it('has every line in every language, with the same placeholders', () => {
    const keys = Object.keys(TRANSFER_WINDOW_COPY.en) as (keyof typeof TRANSFER_WINDOW_COPY.en)[];
    for (const locale of LOCALES) {
      const copy = TRANSFER_WINDOW_COPY[locale];
      for (const key of keys) {
        expect(copy[key], `${locale}.${key}`).toBeTruthy();
        expect((copy[key].match(/\{\w+\}/g) ?? []).sort(), `${locale}.${key}`).toEqual((TRANSFER_WINDOW_COPY.en[key].match(/\{\w+\}/g) ?? []).sort());
      }
    }
  });
});
