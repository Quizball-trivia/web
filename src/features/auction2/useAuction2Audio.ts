'use client';

import { useEffect, useRef } from 'react';
import { useUserPreferences } from '@/lib/preferences/userPreferences';
import { useGameSounds } from '@/lib/sounds/useGameSounds';
import type { Auction2State } from './types';

/**
 * Sound for an Auction 2.0 match: the auction's quiet loop while it runs, and
 * one short cue per real change (a bid, somebody dropping out, the hammer, the
 * last seconds, the final whistle). Cues are derived from the state itself, so
 * a reconnect snapshot or a re-render never plays one twice.
 */
export function useAuction2Audio(state: Auction2State | null, selfSeatId: string | null, serverOffsetMs: number): void {
  const { soundEnabled, musicEnabled } = useUserPreferences();
  const { playBgm, playSfx, stopBgm } = useGameSounds();
  const previous = useRef<{ matchId: string; phase: string; lotId: string | null; bids: number; outs: number } | null>(null);

  const running = Boolean(state && state.phase !== 'finished');
  useEffect(() => {
    if (!running || !musicEnabled) {
      stopBgm(400);
      return;
    }
    playBgm('auction');
    return () => stopBgm(400);
  }, [running, musicEnabled, playBgm, stopBgm]);

  useEffect(() => {
    if (!state) {
      previous.current = null;
      return;
    }
    const lot = state.currentLot;
    const next = {
      matchId: state.matchId,
      phase: state.phase,
      lotId: lot?.lotId ?? null,
      bids: lot?.bids.length ?? 0,
      outs: lot?.outSeatIds.length ?? 0,
    };
    const before = previous.current;
    previous.current = next;
    if (!before || before.matchId !== next.matchId || !soundEnabled) return;

    if (next.phase === 'finished' && before.phase !== 'finished') {
      playSfx('auctionFinished');
      return;
    }
    if (next.phase === 'lot_result' && (before.phase !== 'lot_result' || before.lotId !== next.lotId)) {
      if (lot?.resolution === 'unsold') playSfx('auctionFold');
      else playSfx(lot?.winnerSeatId === selfSeatId ? 'auctionWon' : 'auctionReveal');
      return;
    }
    if (next.lotId !== before.lotId) return;
    if (next.bids > before.bids) playSfx('auctionBid');
    else if (next.outs > before.outs) playSfx('auctionFold');
  }, [playSfx, selfSeatId, soundEnabled, state]);

  // Three seconds left on a lot this manager can still bid on.
  const clockEndsAt = state?.phase === 'bidding' ? state.currentLot?.clockEndsAt ?? null : null;
  const canAct = Boolean(
    state?.currentLot && selfSeatId
    && state.currentLot.eligibleSeatIds.includes(selfSeatId)
    && !state.currentLot.outSeatIds.includes(selfSeatId)
    && state.currentLot.highestBidderSeatId !== selfSeatId,
  );
  useEffect(() => {
    if (!clockEndsAt || !canAct || !soundEnabled) return;
    const inMs = Date.parse(clockEndsAt) - (Date.now() + serverOffsetMs) - 3_000;
    if (inMs < 0) return;
    const id = window.setTimeout(() => playSfx('auctionWarning'), inMs);
    return () => window.clearTimeout(id);
  }, [canAct, clockEndsAt, playSfx, serverOffsetMs, soundEnabled]);
}
