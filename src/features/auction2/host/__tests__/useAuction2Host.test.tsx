import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { setUserPreferences } from '@/lib/preferences/userPreferences';
import type { Auction2Lot, Auction2State } from '../../types';

const voice = vi.hoisted(() => ({
  hostSay: vi.fn(),
  hostHush: vi.fn(),
  hostPreload: vi.fn(),
  hostSetLocale: vi.fn(),
  hostEnter: vi.fn(() => () => {}),
  subscribeHostPresent: vi.fn(() => () => {}),
  isHostPresent: vi.fn(() => true),
}));
const localeRef = vi.hoisted(() => ({ locale: 'ka' }));
vi.mock('../voice', () => voice);
vi.mock('@/contexts/LocaleContext', () => ({ useLocale: () => ({ locale: localeRef.locale, t: (key: string) => key }) }));

import { hostVoiceAvailable, useAuction2Host } from '../useAuction2Host';

const M = 1_000_000;
const lot = (overrides: Partial<Auction2Lot> = {}): Auction2Lot => ({
  lotId: 'lot-1', lotIndex: 0, positionGroup: 'GK',
  footballer: { id: 'f1', name: 'Keeper', positionGroup: 'GK', imageUrl: null, currentClub: null, nationality: null, league: null },
  eligibleSeatIds: ['a', 'b'], outSeatIds: [], bids: [], highestBidderSeatId: null, highestBid: 0, minBid: 3 * M,
  clockEndsAt: null, resolution: null, winnerSeatId: null, winningBid: 0, penalties: [],
  ...overrides,
});
const table = (currentLot: Auction2Lot, phase: Auction2State['phase'] = 'bidding'): Auction2State => ({
  matchId: 'm1', version: 1, phase, formation: '4-3-3', required: { GK: 1, DEF: 4, MID: 3, FWD: 3 }, category: null,
  rules: { minBid: 3 * M, bidStep: M, bidClockMs: 10_000 }, seats: [], currentLot,
  lotsPlayed: 0, lotsRemaining: 20, firstLotAt: null, tournament: null, tournamentStartedAt: null,
  tournamentTimeline: { introMs: 6000, matchdayMs: 11000, tableMs: 5000, finalMs: 14000 },
  rankings: null, createdAt: '', updatedAt: '',
});
const said = () => voice.hostSay.mock.calls.flatMap(([cues]) => (cues as { id: string }[]).map((cue) => cue.id));

describe('useAuction2Host', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localeRef.locale = 'ka';
    setUserPreferences({ hostVoiceEnabled: true });
  });

  it('is offered in Georgian only', () => {
    expect(hostVoiceAvailable('ka')).toBe(true);
    expect(hostVoiceAvailable('en')).toBe(false);
  });

  it('calls a bid and counts the hammer down on the standing bid', () => {
    vi.useFakeTimers();
    try {
      const open = table(lot());
      const { rerender } = renderHook(({ state }) => useAuction2Host(state, 'a', 0, null), { initialProps: { state: open } });
      expect(said()).toEqual([]);
      rerender({ state: table(lot({ bids: [{ seatId: 'b', amount: 7 * M }], highestBidderSeatId: 'b', highestBid: 7 * M, clockEndsAt: new Date(Date.now() + 10_000).toISOString() })) });
      expect(said()).toEqual(['bid-7']);
      expect(voice.hostPreload).toHaveBeenCalledWith(expect.arrayContaining(['bid-8', 'bid-15']));
      act(() => { vi.advanceTimersByTime(6_000); });
      expect(said()).toEqual(['bid-7']);
      act(() => { vi.advanceTimersByTime(600); });
      expect(said()).toEqual(['bid-7', 'going-2']);
    } finally {
      vi.useRealTimers();
    }
  });

  it('stays silent, and stops mid-sentence, once the player switches him off', () => {
    const { rerender } = renderHook(({ state }) => useAuction2Host(state, 'a', 0, null), { initialProps: { state: table(lot()) } });
    act(() => { setUserPreferences({ hostVoiceEnabled: false }); });
    expect(voice.hostHush).toHaveBeenCalled();
    rerender({ state: table(lot({ bids: [{ seatId: 'b', amount: 7 * M }], highestBidderSeatId: 'b', highestBid: 7 * M })) });
    expect(said()).toEqual([]);
  });

  it('does not exist for other languages', () => {
    localeRef.locale = 'en';
    const { rerender } = renderHook(({ state }) => useAuction2Host(state, 'a', 0, null), { initialProps: { state: table(lot()) } });
    rerender({ state: table(lot({ bids: [{ seatId: 'b', amount: 7 * M }], highestBidderSeatId: 'b', highestBid: 7 * M })) });
    expect(said()).toEqual([]);
    expect(voice.hostEnter).not.toHaveBeenCalled();
  });
});
