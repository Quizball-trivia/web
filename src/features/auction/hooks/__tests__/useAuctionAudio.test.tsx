import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuctionGameState, AuctionRound } from '../../types';
import { useAuctionAudio } from '../useAuctionAudio';

const audio = vi.hoisted(() => ({
  playSfx: vi.fn(),
  useBgm: vi.fn(),
}));

// Muting and the music and effects settings are the sound engine's own (gameSounds.test.ts).
vi.mock('@/lib/sounds/useGameSounds', () => ({ useGameSounds: () => ({ playSfx: audio.playSfx }), useBgm: audio.useBgm }));

function round(overrides: Partial<AuctionRound> = {}): AuctionRound {
  return {
    positionGroup: 'MID',
    footballer: {
      id: 'footballer-1',
      name: 'Hidden',
      positionGroup: 'MID',
      value: 50,
      startingPrice: 30,
      clues: [],
      nationality: 'Georgia',
    },
    clues: ['one', 'two', 'three'],
    clueRevealIndex: 0,
    bids: [],
    highestBidderId: null,
    highestBid: 30,
    startingPrice: 30,
    winnerId: null,
    winningBid: 0,
    revealed: false,
    countdownEndsAt: null,
    turnOrder: ['human', 'rival'],
    currentTurnId: 'human',
    foldedIds: [],
    turnEndsAt: null,
    biddingStartsAt: null,
    ...overrides,
  };
}

function gameState(overrides: Partial<AuctionGameState> = {}): AuctionGameState {
  return {
    phase: 'bidding',
    players: [],
    formation: { name: '2-2-2', required: { GK: 1, DEF: 2, MID: 2, FWD: 2 }, rows: [] },
    currentRound: round(),
    roundIndex: 1,
    totalRounds: 7,
    completedRounds: [],
    soloPick: null,
    ...overrides,
  };
}

describe('useAuctionAudio', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('plays one short cue for stat, bid and fold state changes', () => {
    const first = gameState();
    const { rerender } = renderHook(
      ({ state }) => useAuctionAudio({ state, humanPlayerId: 'human' }),
      { initialProps: { state: first } },
    );

    rerender({ state: gameState({ currentRound: round({ clueRevealIndex: 1 }) }) });
    expect(audio.playSfx).toHaveBeenLastCalledWith('auctionClue');

    rerender({
      state: gameState({
        currentRound: round({
          clueRevealIndex: 1,
          bids: [{ playerId: 'human', amount: 35 }],
          highestBid: 35,
          highestBidderId: 'human',
        }),
      }),
    });
    expect(audio.playSfx).toHaveBeenLastCalledWith('auctionBid');

    rerender({
      state: gameState({
        currentRound: round({
          clueRevealIndex: 1,
          bids: [{ playerId: 'human', amount: 35 }],
          highestBid: 35,
          highestBidderId: 'human',
          foldedIds: ['rival'],
        }),
      }),
    });
    expect(audio.playSfx).toHaveBeenLastCalledWith('auctionFold');
  });

  it('uses the winning sting on a human lot win and stops music for results', () => {
    const first = gameState();
    const { rerender } = renderHook(
      ({ state }) => useAuctionAudio({ state, humanPlayerId: 'human' }),
      { initialProps: { state: first } },
    );
    expect(audio.useBgm).toHaveBeenLastCalledWith('match', true);

    rerender({
      state: gameState({
        phase: 'reveal',
        currentRound: round({ winnerId: 'human', revealed: true }),
      }),
    });
    expect(audio.playSfx).toHaveBeenLastCalledWith('auctionWon');

    rerender({ state: gameState({ phase: 'results' }) });
    expect(audio.playSfx).toHaveBeenLastCalledWith('auctionFinished');
    expect(audio.useBgm).toHaveBeenLastCalledWith('match', false);
  });
});
