import { render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { ARMS_BID } from '../components/AuctionRoom';
import { entranceJuggle, paddleTrick } from '../components/searchFx';
import { AuctionEntrance, entranceTime } from '../components/AuctionEntrance';
import type { Auction2Seat } from '../types';

vi.mock('@/contexts/LocaleContext', () => ({
  useLocale: () => ({ locale: 'en', t: (key: string) => key.split('.').pop() }),
}));

it('finishes the fourth trick with three seconds left', () => {
  for (let i = 0; i < 4; i++) expect(entranceTime(10_000 - i * 1800, i)).toBe(0);
  expect(entranceTime(3000, 3)).toBe(1.6);
});

it('renders all managers, real budgets and only supplied ranks and hides ranks in practice', () => {
  const seats: Auction2Seat[] = ['Varelo9', 'Zorvik_11', 'Luka7', 'Marco'].map((displayName, i) => ({
    seatId: String(i), displayName, userId: null, avatarUrl: null, avatarCustomization: null,
    tier: i ? 'Legend' : null, rp: i ? 2840 : null, country: 'AR', favoriteClub: 'arsenal',
    budget: 300000000, maxBid: 270000000, emptySlots: 11, forfeited: false,
    squad: { GK: [], DEF: [], MID: [], FWD: [] }, paid: {},
  }));
  const view = render(<AuctionEntrance seats={seats} self="1" ranked endsAt={Date.now() + 1000} />);
  expect(screen.getAllByRole('article')).toHaveLength(4);
  const balls = view.container.querySelectorAll<HTMLImageElement>('[data-auction-ball]');
  expect(balls).toHaveLength(4);
  balls.forEach(ball => expect(ball.style.transform).toContain("translate("));
  expect(screen.getAllByText('€300M')).toHaveLength(4);
  expect(screen.getAllByText('2,840 Elo')).toHaveLength(3);
  expect(screen.getAllByText('Arsenal')).toHaveLength(4);
  expect(screen.getByText('you')).toBeTruthy();
  view.rerender(<AuctionEntrance seats={seats} self="1" ranked={false} endsAt={Date.now() + 1000} />);
  expect(screen.queryByText('ranked')).toBeNull();
  expect(screen.queryByText('2,840 Elo')).toBeNull();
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
