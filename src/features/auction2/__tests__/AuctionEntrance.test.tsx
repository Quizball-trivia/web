import { render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { entranceJuggle } from '../components/searchFx';
import { AuctionEntrance, entranceTime } from '../components/AuctionEntrance';
import type { Auction2Seat } from '../types';

vi.mock('@/contexts/LocaleContext', () => ({
  useLocale: () => ({ locale: 'en', t: (key: string) => key.split('.').pop() }),
}));

it('lands both touches before the next seat enters and leaves time to read all four cards', () => {
  for (let i = 0; i < 4; i++) {
    expect(entranceTime(8000 - i * 1450, i)).toBe(0);
    expect(entranceTime(8000 - (i + 1) * 1450, i)).toBeGreaterThan(1.25);
  }
  expect(entranceTime(2150, 3)).toBe(1.5);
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
  expect(screen.getAllByText('2,840 RP')).toHaveLength(3);
  expect(screen.getAllByText('Arsenal')).toHaveLength(4);
  expect(screen.getByText('you')).toBeTruthy();
  view.rerender(<AuctionEntrance seats={seats} self="1" ranked={false} endsAt={Date.now() + 1000} />);
  expect(screen.queryByText('ranked')).toBeNull();
  expect(screen.queryByText('2,840 RP')).toBeNull();
});

it('bounces between the boots and settles on the floor', () => {
  const at = (time: number) => entranceJuggle(time).ball;
  expect(at(.8).x).toBeLessThan(at(1.25).x);
  expect(at(1).y).toBeLessThan(at(.8).y);
  expect(at(1.55).y).toBeLessThan(at(1.25).y);
  expect(at(2.1)).toEqual(at(8));
});
