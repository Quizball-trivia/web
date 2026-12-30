import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LastDealDock, LastDealStage, useLastDeal } from '../components/Auction2LastDeal';
import { dealCardSize, dealRoomBelow } from '../lastDeal';
import type { Auction2DealPick, Auction2Footballer, Auction2Lot, Auction2Seat, Auction2State } from '../types';

vi.mock('@/contexts/LocaleContext', () => ({ useLocale: () => ({ locale: 'en', t: (key: string, values?: Record<string, unknown>) => `${key}${values ? ` ${Object.values(values).join(' ')}` : ''}` }) }));
vi.mock('@/lib/sounds/useGameSounds', () => ({ useGameSounds: () => ({ playSfx: () => {} }) }));

const M = 1_000_000;
const player = (id: string, name: string, rating?: number): Auction2Footballer => ({ id, name, positionGroup: 'DEF', position: 'CB', altPositions: [], imageUrl: null, currentClub: null, nationality: 'Italy', league: null, version: 'prime', ...(rating ? { rating } : {}) });
const seat = (seatId: string, name: string) => ({ seatId, userId: seatId, displayName: name, avatarUrl: null, avatarCustomization: null, budget: 90 * M, maxBid: 60 * M, emptySlots: 5, forfeited: false, squad: { GK: [], DEF: [], MID: [], FWD: [] }, paid: {} }) as unknown as Auction2Seat;
const seats = [seat('a', 'Ana'), seat('b', 'Ben')];

function lotOf(pick: Auction2DealPick | null): Auction2Lot {
  return {
    lotId: 'lot-1', lotIndex: 3, positionGroup: 'DEF', footballer: player('n', 'Named Man'), eligibleSeatIds: ['a'], outSeatIds: [], bids: [], highestBidderSeatId: null, highestBid: 0, minBid: 3 * M,
    clockEndsAt: pick ? null : new Date(Date.now() + 12_000).toISOString(), clockMs: 12_000, resolution: pick ? 'assigned' : null, winnerSeatId: pick ? 'a' : null, winningBid: 0, penalties: [],
    deal: {
      seatId: 'a', pick, named: { footballer: player('n', 'Named Man', pick ? 88 : undefined), price: 34 * M },
      mystery: { footballer: pick ? player('m', 'Secret Man', 80) : null, price: 3 * M, clues: [{ kind: 'region', value: 'africa' }, { kind: 'born', value: 1980 }] },
    },
  };
}

function Screen({ pick, self, onDeal }: { pick: Auction2DealPick | null; self: string; onDeal: (pick: Auction2DealPick) => void }) {
  const lot = lotOf(pick);
  const mine = seats.find((entry) => entry.seatId === self)!;
  const choice = useLastDeal(lot, mine, 0, onDeal);
  const state = { seats } as unknown as Auction2State;
  return (
    <>
      <LastDealStage state={state} lot={lot} deal={lot.deal!} choice={choice} photoRef={{ current: null }} photoGone={false} />
      <LastDealDock state={state} lot={lot} deal={lot.deal!} selfSeat={mine} choice={choice} />
    </>
  );
}

describe('the last deal', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(390);
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(300);
  });
  afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

  it('takes the picked card only once it is confirmed, and says what is left', () => {
    const onDeal = vi.fn();
    const { container } = render(<Screen pick={null} self="a" onDeal={onDeal} />);
    expect(screen.getByText('auction2.dealFromAfrica')).toBeTruthy();
    expect(screen.getByText('auction2.dealBorn 1980')).toBeTruthy();
    fireEvent.click(container.querySelector('[data-deal-card=named] button')!);
    expect(onDeal).not.toHaveBeenCalled();
    expect(screen.getByText('auction2.dealLeft €56M 4')).toBeTruthy();
    fireEvent.click(screen.getByText('auction2.dealTake Named Man €34M'));
    fireEvent.click(screen.getByText('auction2.dealTake Named Man €34M'));
    expect(onDeal.mock.calls).toEqual([['named']]);
  });

  it('is not for anyone else to press', () => {
    const { container } = render(<Screen pick={null} self="b" onDeal={vi.fn()} />);
    expect(container.querySelector('button')).toBeNull();
    expect(screen.getAllByText('auction2.dealTheirs Ana').length).toBeGreaterThan(0);
  });

  it('opens the card he took first, then the other one', () => {
    const { container, rerender } = render(<Screen pick={null} self="b" onDeal={vi.fn()} />);
    rerender(<Screen pick="mystery" self="b" onDeal={vi.fn()} />);
    const ratings = () => [...container.querySelectorAll('[data-deal-rating]')].map((el) => el.getAttribute('data-deal-rating'));
    expect(ratings()).toEqual([]);
    act(() => { vi.advanceTimersByTime(500); });
    expect(ratings()).toEqual(['mystery']);
    act(() => { vi.advanceTimersByTime(1_500); });
    expect(ratings()).toEqual(['named', 'mystery']);
  });

  it('fits two cards side by side in any space', () => {
    for (const [width, height] of [[320, 260], [390, 330], [430, 280], [1280, 420]]) {
      const card = dealCardSize(width, height);
      expect(card.width * 2.09).toBeLessThanOrEqual(width);
      expect(card.height * 1.08).toBeLessThanOrEqual(height);
    }
    // On the lowest phones the card gets less tall, not too narrow to read.
    expect(dealCardSize(320, 160).width).toBeGreaterThanOrEqual(125);
    expect(dealCardSize(0, 0)).toEqual({ width: 0, height: 0 });
    expect(dealRoomBelow(300)).toBe(0);
  });
});
