import { act, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuctionActions } from '../../../hooks/useAuctionGame';
import { FORMATIONS } from '../../../data';
import type { AuctionGameState, AuctionPlayer, AuctionRound } from '../../../types';
import { REVEAL_HOLD_MS, RevealScreen } from '../RevealScreen';

vi.mock('@/contexts/LocaleContext', () => ({
  useLocale: () => ({
    locale: 'en',
    t: (key: string, params?: Record<string, unknown>) => {
      if (key === 'auctionGame.trueValue') return 'True Value';
      if (key === 'auctionGame.valueInSeason') return `Value · ${String(params?.season)}`;
      if (key === 'auctionGame.revealScoutValue') return `Scouting card · ${String(params?.season)}`;
      if (key === 'auctionGame.revealStartingPrice') return `Starting price · ${String(params?.season)}`;
      if (key === 'auctionGame.startingPriceLabel') return 'Starting price';
      if (key === 'auctionGame.soldFor') return 'Sold For';
      if (key === 'auctionGame.joinedYourSquad') return `${String(params?.name ?? 'Player')} joined your squad`;
      if (key === 'auctionGame.joinedSquad') return `${String(params?.name ?? 'Player')} joined ${String(params?.owner ?? 'opponent')}`;
      if (key === 'auctionGame.nextRound') return 'Next Round';
      if (key === 'auctionGame.confirmingTransfer') return 'Confirming transfer…';
      return key;
    },
  }),
}));

const formation = FORMATIONS[0];

function player(id: string, username: string): AuctionPlayer {
  return {
    id,
    username,
    avatarSeed: id,
    budget: 80_000_000,
    isBot: false,
    isEliminated: false,
    team: {
      formation,
      slots: {
        GK: [],
        DEF: [],
        MID: [],
        FWD: [],
      },
    },
  };
}

function round(): AuctionRound {
  return {
    positionGroup: 'FWD',
    footballer: {
      id: 'footballer-1',
      name: 'Test Striker',
      positionGroup: 'FWD',
      value: 100_000_000,
      startingPrice: 20_000_000,
      clues: ['clue 1', 'clue 2', 'clue 3'],
      nationality: 'Georgia',
    },
    clues: ['clue 1', 'clue 2', 'clue 3'],
    clueRevealIndex: 3,
    bids: [{ playerId: 'seat-human', amount: 30_000_000 }],
    highestBidderId: 'seat-human',
    highestBid: 30_000_000,
    startingPrice: 20_000_000,
    winnerId: 'seat-human',
    winningBid: 30_000_000,
    revealed: true,
    countdownEndsAt: null,
    turnOrder: ['seat-human', 'seat-bot'],
    currentTurnId: null,
    foldedIds: ['seat-bot'],
    turnEndsAt: null,
    biddingStartsAt: null,
  };
}

function state(): AuctionGameState {
  const currentRound = round();
  return {
    phase: 'reveal',
    players: [player('seat-human', 'Human'), player('seat-bot', 'Bot')],
    formation,
    currentRound,
    roundIndex: 0,
    totalRounds: 1,
    completedRounds: [currentRound],
    soloPick: null,
  };
}

function actions(): AuctionActions {
  return {
    startGame: vi.fn(),
    placeBid: vi.fn(),
    fold: vi.fn(),
    confirmReveal: vi.fn(),
    pickSoloOption: vi.fn(),
    setPhase: vi.fn(),
  };
}

describe('RevealScreen', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('restages a new reveal identity instead of acking it instantly', () => {
    const testActions = actions();

    const { rerender } = render(
      <RevealScreen
        state={state()}
        actions={testActions}
        humanPlayerId="seat-human"
        serverDrivenTransitions
      />,
    );

    act(() => {
      vi.advanceTimersByTime(REVEAL_HOLD_MS);
    });
    expect(testActions.confirmReveal).toHaveBeenCalledTimes(1);

    // Next lot arrives while the screen stays mounted: new identity must run
    // its own full staged reveal, not inherit the finished stage/holdDone.
    const nextState = state();
    nextState.roundIndex = 1;
    rerender(
      <RevealScreen
        state={nextState}
        actions={testActions}
        humanPlayerId="seat-human"
        serverDrivenTransitions
      />,
    );

    act(() => {
      vi.advanceTimersByTime(REVEAL_HOLD_MS - 1);
    });
    expect(testActions.confirmReveal).toHaveBeenCalledTimes(1);

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(testActions.confirmReveal).toHaveBeenCalledTimes(2);
  });
});
