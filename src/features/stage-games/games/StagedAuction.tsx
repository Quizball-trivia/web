'use client';

/**
 * Auction on the stage: the real auction screens and the real local engine (useAuctionGame, bots bidding) on invented
 * lots. The showdown is the walk-on with every manager raising a paddle in their tifo (kept up through the formation); the highest bidder holds theirs
 * up while the bid is theirs; a sale goes on the scoreboard, your buys are celebrated, a rival's get a hop; the best
 * manager lifts the trophy at the end.
 */

import { useEffect, useRef } from 'react';
import { useAuctionGame } from '@/features/auction/hooks/useAuctionGame';
import { AuctionGameScreen } from '@/features/auction/components/AuctionGameScreen';
import { AuctionShowdownScreen } from '@/features/auction/components/AuctionShowdownScreen';
import { AuctionResultsScreen } from '@/features/auction/components/AuctionResultsScreen';
import { randomBotAvatar } from '@/features/auction/data/botAvatars';
import type { AuctionGameState } from '@/features/auction/types';
import { INVENTED_LOTS } from '../fixtures';
import type { StageGameProps } from '../types';

const PADDLE_STAGGER_MS = 500;
const millions = (eur: number) => `€${Math.round(eur / 1_000_000)}M`;

/** The mock flow's winner (the results screen adds chemistry; close enough to pick who lifts the cup on the stage). */
function bestManager(state: AuctionGameState): string | null {
  if (state.rankings?.length) return state.rankings[0];
  let best: { id: string; profit: number } | null = null;
  for (const p of state.players) {
    const squad = Object.values(p.team.slots).flat();
    const paid = state.completedRounds.filter((r) => r.winnerId === p.id).reduce((m, r) => m + r.winningBid, 0);
    const profit = squad.reduce((m, f) => m + f.value, 0) - paid;
    if (!best || profit > best.profit) best = { id: p.id, profit };
  }
  return best?.id ?? null;
}

export function StagedAuction({ cue, setSeats }: StageGameProps) {
  const { state, actions, humanPlayerId } = useAuctionGame('You', 'stage-you', INVENTED_LOTS);
  const seatOf = (id: string | null | undefined) => (id ? state.players.findIndex((p) => p.id === id) : -1);

  useEffect(() => {
    actions.startGame(3);
    const t = window.setTimeout(() => actions.setPhase('showdown'), 500);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, as the mock flow does
  }, []);

  const ids = state.players.map((p) => p.id).join('|');
  useEffect(() => {
    if (!state.players.length) return;
    setSeats(state.players.map((p) => (p.id === humanPlayerId ? { name: 'You' } : { name: p.username, look: p.avatarCustomization ?? randomBotAvatar(p.avatarSeed) })));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the seats change only with the line-up
  }, [ids]);

  // Showdown: the walk-on, then each manager raises their paddle in turn.
  useEffect(() => {
    if (state.phase !== 'showdown') return;
    cue.onIntro();
    const timers = state.players.map((_, i) => window.setTimeout(() => cue.setProp(i, 'paddle'), 2000 + i * PADDLE_STAGGER_MS));
    return () => timers.forEach((t) => window.clearTimeout(t));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per showdown
  }, [state.phase === 'showdown']);

  const round = state.currentRound;
  useEffect(() => {
    cue.onTurn(state.phase === 'bidding' && round?.currentTurnId ? seatOf(round.currentTurnId) : null);
  });
  // While a bid is someone's, their paddle is up.
  useEffect(() => {
    if (state.phase !== 'bidding' && state.phase !== 'clue-reveal') return;
    state.players.forEach((_, i) => cue.setProp(i, null));
    const leader = seatOf(round?.highestBidderId);
    if (leader >= 0) cue.setProp(leader, 'paddle');
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the leader and the lot
  }, [round?.highestBidderId, state.roundIndex, state.phase]);

  // Sold: the scoreboard, and the buyer's moment (your buy is a celebration; a rival's, a hop).
  const soldFor = useRef(-1);
  useEffect(() => {
    if (state.phase !== 'reveal' || !round || soldFor.current === state.roundIndex) return;
    soldFor.current = state.roundIndex;
    state.players.forEach((_, i) => cue.setProp(i, null));
    const buyer = seatOf(round.winnerId);
    if (buyer < 0) {
      cue.setBoard(`Unsold · ${round.footballer.name}`);
      return;
    }
    cue.setBoard(`Sold · ${round.footballer.name} · ${millions(round.winningBid)}`);
    if (buyer === 0) cue.onCelebrate(0);
    else cue.onCorrect(buyer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per lot
  }, [state.phase, state.roundIndex]);

  useEffect(() => {
    if (state.phase !== 'results') return;
    const winner = seatOf(bestManager(state));
    cue.setBoard('Full time · the auction is over');
    if (winner >= 0) {
      cue.setProp(winner, 'trophy');
      cue.onWin(winner);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per result
  }, [state.phase === 'results']);

  if (state.phase === 'showdown') {
    return <AuctionShowdownScreen players={state.players} humanPlayerId={humanPlayerId} onComplete={() => actions.setPhase('formation')} />;
  }
  if (state.phase === 'results') {
    return (
      <AuctionResultsScreen
        state={state}
        humanPlayerId={humanPlayerId}
        onPlayAgain={() => {
          cue.onReset();
          cue.setBoard(null);
          actions.startGame(3);
          window.setTimeout(() => actions.setPhase('showdown'), 500);
        }}
        onExit={() => undefined}
      />
    );
  }
  if (['formation', 'clue-reveal', 'bidding', 'reveal', 'solo-pick'].includes(state.phase)) {
    return <AuctionGameScreen state={state} actions={actions} humanPlayerId={humanPlayerId} />;
  }
  return <p className="m-auto p-8 text-center text-sm font-bold text-white/60">Finding two managers…</p>;
}
