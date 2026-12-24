import { create } from 'zustand';
import { forgetLiveMatch, rememberLiveMatch } from './liveMatchHint';
import { logger } from '@/utils/logger';
import type {
  AuctionRejoinAvailablePayload,
  AuctionStatePayload,
  PublicAuctionMatchState,
} from '@/lib/realtime/socket.types';

/**
 * Out-of-match descriptor for a live auction the user is still seated in.
 *
 * The auction realtime layer (`useRealtimeAuctionMatch`) only mounts on the
 * `/auction` route, so nothing captures the server's connect-time handshake
 * (`auction:state` / `auction:rejoin_available`) once the user navigates away or
 * reloads onto home. This tiny store is populated by the app-wide socket
 * handlers and read by AppShell to render the "you're still in an auction —
 * rejoin" banner, giving auction the same out-of-match affordance as ranked.
 *
 * Kept separate from `useRealtimeMatchStore` on purpose: that store is
 * possession-shaped (single opponent, finalResults, remainingReconnects) and
 * doesn't map onto auction's multi-seat model.
 */

export interface AuctionActiveMatch {
  matchId: string;
  /** Best-effort opponent label for the banner ("Match still active against …"). */
  opponentName: string | null;
  /** `active` = auto-attachable state snapshot; `rejoin` = server prompted opt-in. */
  source: 'active' | 'rejoin';
  /** Auction 2.0: after a reconnect the server is asked whether this match is still theirs (it answers on `auction2:*`). */
  v2?: true;
}

interface AuctionActiveMatchState {
  activeAuctionMatch: AuctionActiveMatch | null;
  /**
   * Populate from an `auction:state` snapshot. A finished match clears instead
   * of showing a stale banner (covers "match ended while the user was away").
   */
  setFromState: (payload: AuctionStatePayload, selfUserId: string | null) => void;
  /**
   * Populate from an Auction 2.0 snapshot. Cleared once the match is over or
   * this user has left it: there is nothing to come back to.
   */
  setFromAuction2State: (
    payload: { matchId: string; state: { phase: string; seats: { userId: string | null; displayName: string; forfeited: boolean }[] } },
    selfUserId: string | null,
  ) => void;
  /** Populate from the server's `auction:rejoin_available` opt-in prompt. */
  setFromRejoinAvailable: (payload: AuctionRejoinAvailablePayload) => void;
  clear: () => void;
  /**
   * Auction 2.0: a league this user left for his result has ended. The app shell says where he came and links to the
   * podium; the auction screen reads the match id from here on mount (as it does for a match still on) and clears it.
   */
  finishedAuctionMatch: { matchId: string; rank: number } | null;
  setFinished: (matchId: string, rank: number) => void;
  clearFinished: () => void;
}

/** First human opponent seat (not this user, not a bot), for the banner label. */
function deriveOpponentName(
  state: PublicAuctionMatchState,
  selfUserId: string | null,
): string | null {
  const opponent = state.seats.find(
    (seat) => !seat.isBot && seat.userId && seat.userId !== selfUserId,
  );
  return opponent?.displayName ?? null;
}

/** sessionStorage key for the last auction match id (rejoin after reload); cleared with the identity. */
export const LAST_AUCTION_MATCH_KEY = 'auction:last_match_id';

export const useAuctionActiveMatchStore = create<AuctionActiveMatchState>((set) => ({
  activeAuctionMatch: null,
  setFromState: (payload, selfUserId) => {
    if (payload.state.phase === 'finished') {
      logger.info('Auction active-match store cleared (finished snapshot)', {
        matchId: payload.matchId,
      });
      set({ activeAuctionMatch: null });
      return;
    }
    set({
      activeAuctionMatch: {
        matchId: payload.matchId,
        opponentName: deriveOpponentName(payload.state, selfUserId),
        source: 'active',
      },
    });
  },
  setFromAuction2State: (payload, selfUserId) => {
    const self = payload.state.seats.find((seat) => seat.userId !== null && seat.userId === selfUserId);
    if (payload.state.phase === 'finished' || !self || self.forfeited) {
      set((current) => (
        current.activeAuctionMatch?.matchId === payload.matchId ? { activeAuctionMatch: null } : current
      ));
      return;
    }
    // Seats are never told apart as human or bot here, so the banner names nobody.
    set({ activeAuctionMatch: { matchId: payload.matchId, opponentName: null, source: 'active', v2: true } });
  },
  setFromRejoinAvailable: (payload) => {
    set({
      activeAuctionMatch: {
        matchId: payload.matchId,
        opponentName: null,
        source: 'rejoin',
      },
    });
  },
  clear: () => {
    set({ activeAuctionMatch: null });
  },
  finishedAuctionMatch: null,
  setFinished: (matchId, rank) => {
    set({ finishedAuctionMatch: { matchId, rank } });
  },
  clearFinished: () => {
    set({ finishedAuctionMatch: null });
  },
}));

useAuctionActiveMatchStore.subscribe(({ activeAuctionMatch: active }, { activeAuctionMatch: previous }) => {
  if (active) rememberLiveMatch('auction', active.matchId);
  else if (previous) forgetLiveMatch('auction', previous.matchId);
});
