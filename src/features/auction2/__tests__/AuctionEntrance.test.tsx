import { render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { ARMS_BID } from '../components/AuctionRoom';
import { entranceJuggle, paddleTrick } from '../components/searchFx';
import { AuctionEntrance, entranceTime } from '../components/AuctionEntrance';
import { onlineCopy } from '@/features/online-kit/copy';
import type { Auction2Seat } from '../types';
import type { RankStakesPayload } from '@/lib/realtime/socket.types';

vi.mock('@/contexts/LocaleContext', () => ({
  useLocale: () => ({ locale: 'en', t: (key: string) => key.split('.').pop() }),
}));

it('finishes the fourth trick with three seconds left', () => {
  for (let i = 0; i < 4; i++) expect(entranceTime(10_000 - i * 1800, i)).toBe(0);
  expect(entranceTime(3000, 3)).toBe(1.6);
});

const stakes = (over: Partial<RankStakesPayload> = {}): RankStakesPayload => ({
  source: 'auction', matchId: 'm', game: 'auction', state: 'rated', elo: 1500, tier: 'Legend', stakes: [20, 7, -7, -20],
  rivals: [{ userId: 'u0', elo: 2840, tier: 'Legend' }, { userId: 'u2', elo: 2840, tier: 'Legend' }, { userId: 'u3', elo: 2840, tier: 'Legend' }], ...over,
});

it('renders all managers and the Elo pinned at admission, never the old points, and nothing for an unrated table', () => {
  const seats: Auction2Seat[] = ['Varelo9', 'Zorvik_11', 'Luka7', 'Marco'].map((displayName, i) => ({
    seatId: String(i), displayName, userId: `u${i}`, avatarUrl: null, avatarCustomization: null,
    tier: 'Legend', rp: 999, country: 'AR', favoriteClub: 'arsenal',
    budget: 300000000, maxBid: 270000000, emptySlots: 11, forfeited: false,
    squad: { GK: [], DEF: [], MID: [], FWD: [] }, paid: {},
  }));
  const view = render(<AuctionEntrance seats={seats} self="1" stakes={stakes()} endsAt={Date.now() + 1000} />);
  expect(screen.getAllByRole('article')).toHaveLength(4);
  const balls = view.container.querySelectorAll<HTMLImageElement>('[data-auction-ball]');
  expect(balls).toHaveLength(4);
  balls.forEach(ball => expect(ball.style.transform).toContain("translate("));
  expect(screen.getAllByText('€300M')).toHaveLength(4);
  expect(screen.getAllByText('2,840 Elo')).toHaveLength(3);
  expect(screen.getByText('1,500 Elo')).toBeTruthy();
  expect(screen.queryByText(/999/)).toBeNull();
  expect(view.container.querySelector('[data-rank-stakes="places"]')).toBeTruthy();
  expect(screen.getAllByText('Arsenal')).toHaveLength(4);
  expect(screen.getByText('you')).toBeTruthy();
  view.rerender(<AuctionEntrance seats={seats} self="1" stakes={stakes({ state: 'unrated' })} endsAt={Date.now() + 1000} />);
  expect(screen.queryByText('ranked')).toBeNull();
  expect(screen.queryByText('2,840 Elo')).toBeNull();
  expect(view.container.querySelector('[data-rank-stakes]')).toBeNull();
});

it('says which placement game this is, or that the rank waits for another table', () => {
  const seat: Auction2Seat = {
    seatId: '1', displayName: 'Me', userId: 'u1', avatarUrl: null, avatarCustomization: null, tier: null, rp: 1000,
    budget: 1, maxBid: 1, emptySlots: 11, forfeited: false, squad: { GK: [], DEF: [], MID: [], FWD: [] }, paid: {},
  };
  const at = (played: number) => stakes({ elo: undefined, tier: undefined, placement: { played, needed: 3 } });
  const copy = onlineCopy('en').result;
  const view = render(<AuctionEntrance seats={[seat]} self="1" stakes={at(0)} endsAt={Date.now() + 1000} />);
  expect(screen.getByText(copy.placement(1, 3))).toBeTruthy();
  view.rerender(<AuctionEntrance seats={[seat]} self="1" stakes={at(3)} endsAt={Date.now() + 1000} />);
  expect(screen.queryByText(copy.placement(3, 3))).toBeNull();
  expect(screen.getByText(copy.placementWaiting)).toBeTruthy();
});

it('shows a roster bot its own flag and club from its card', () => {
  const seat: Auction2Seat = {
    seatId: 'b', displayName: 'Bot', userId: 'u9', avatarUrl: null, avatarCustomization: null, tier: null, rp: null,
    country: null, favoriteClub: null, card: { country: 'FR', clubId: 'arsenal', flair: null },
    budget: 1, maxBid: 1, emptySlots: 11, forfeited: false, squad: { GK: [], DEF: [], MID: [], FWD: [] }, paid: {},
  };
  render(<AuctionEntrance seats={[seat]} self={null} stakes={null} endsAt={Date.now() + 1000} />);
  expect(screen.getByText('Arsenal')).toBeTruthy();
});

it('gives each seat different touches and paddle work, then settles all four', () => {
  const seats = [0, 1, 2, 3];
  const draw = (time: number, i: number) => paddleTrick(time, i, ARMS_BID.R);
  expect(new Set(seats.map(i => draw(.55, i).right.upper)).size).toBe(4);
  expect(draw(1.1, 2).right.shape).toBe('open');
  expect(draw(1.1, 2).lift).toBeCloseTo(170);
  expect(new Set(seats.map(i => entranceJuggle(.67, i).ball.y)).size).toBe(4);
  expect(new Set(seats.map(i => JSON.stringify(draw(1.09, i)))).size).toBe(4);
  for (const i of seats) {
    expect(entranceJuggle(1.6, i).ball).toEqual(entranceJuggle(10, i).ball);
    expect(draw(0, i).opacity).toBe(0);
    expect(draw(1.6, i)).toEqual(draw(10, i));
  }
});
