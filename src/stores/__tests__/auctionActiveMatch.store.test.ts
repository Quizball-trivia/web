import { beforeEach, describe, expect, it } from 'vitest';
import { useAuctionActiveMatchStore } from '../auctionActiveMatch.store';
import type {
  AuctionStatePayload,
  PublicAuctionMatchState,
  PublicAuctionPlayer,
  PublicAuctionTeam,
} from '@/lib/realtime/socket.types';

const SELF = 'user-self';

const EMPTY_TEAM: PublicAuctionTeam = {
  formation: { name: '2-2-2', required: { GK: 1, DEF: 2, MID: 2, FWD: 2 }, rows: [] },
  slots: { GK: [], DEF: [], MID: [], FWD: [] },
};

function seat(overrides: Partial<PublicAuctionPlayer> & { seatId: string }): PublicAuctionPlayer {
  return {
    userId: null,
    displayName: 'Seat',
    isBot: false,
    budget: 1_000_000_000,
    team: EMPTY_TEAM,
    isEliminated: false,
    ...overrides,
  };
}

function matchState(overrides: Partial<PublicAuctionMatchState> = {}): PublicAuctionMatchState {
  return {
    matchId: 'match-1',
    version: 3,
    phase: 'bidding',
    formation: '2-2-2',
    seats: [
      seat({ seatId: 's1', userId: SELF, displayName: 'Me' }),
      seat({ seatId: 's2', userId: 'user-rival', displayName: 'Rival' }),
      seat({ seatId: 's3', userId: 'bot-1', displayName: 'Bot', isBot: true }),
    ],
    currentRound: null,
    completedRounds: [],
    soloPick: null,
    usedClueCardIds: [],
    rankings: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    ...overrides,
  };
}

function statePayload(state: PublicAuctionMatchState): AuctionStatePayload {
  return { matchId: state.matchId, state, stateVersion: state.version };
}

describe('auctionActiveMatch.store', () => {
  beforeEach(() => {
    useAuctionActiveMatchStore.setState({ activeAuctionMatch: null });
  });

  it('setFromState derives the human opponent name and marks source active', () => {
    useAuctionActiveMatchStore.getState().setFromState(statePayload(matchState()), SELF);

    expect(useAuctionActiveMatchStore.getState().activeAuctionMatch).toEqual({
      matchId: 'match-1',
      opponentName: 'Rival',
      source: 'active',
    });
  });

  it('setFromState ignores bots and self when picking the opponent name', () => {
    const onlyBots = matchState({
      seats: [
        seat({ seatId: 's1', userId: SELF, displayName: 'Me' }),
        seat({ seatId: 's3', userId: 'bot-1', displayName: 'Bot', isBot: true }),
      ],
    });
    useAuctionActiveMatchStore.getState().setFromState(statePayload(onlyBots), SELF);

    expect(useAuctionActiveMatchStore.getState().activeAuctionMatch?.opponentName).toBeNull();
  });

  it('setFromState clears the banner on a finished snapshot', () => {
    useAuctionActiveMatchStore.setState({
      activeAuctionMatch: { matchId: 'match-1', opponentName: 'Rival', source: 'active' },
    });

    useAuctionActiveMatchStore
      .getState()
      .setFromState(statePayload(matchState({ phase: 'finished' })), SELF);

    expect(useAuctionActiveMatchStore.getState().activeAuctionMatch).toBeNull();
  });

  it('an Auction 2.0 match is marked as one, and clears once it is over or the player is out', () => {
    const { setFromAuction2State } = useAuctionActiveMatchStore.getState();
    const payload = (phase: string, forfeited = false) => ({ matchId: 'table-1', state: { phase, seats: [{ userId: SELF, displayName: 'Me', forfeited }, { userId: 'user-rival', displayName: 'Rival', forfeited: false }] } });
    const active = () => useAuctionActiveMatchStore.getState().activeAuctionMatch;
    setFromAuction2State(payload('bidding'), SELF);
    expect(active()).toMatchObject({ matchId: 'table-1', v2: true });
    setFromAuction2State(payload('bidding', true), SELF);
    expect(active()).toBeNull();
    setFromAuction2State(payload('bidding'), SELF);
    setFromAuction2State(payload('finished'), SELF);
    expect(active()).toBeNull();
  });
});
