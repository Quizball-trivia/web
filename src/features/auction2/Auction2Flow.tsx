'use client';

import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { useLocale } from '@/contexts/LocaleContext';
import { QuitMatchModal } from '@/components/match/QuitMatchModal';
import type { AvatarCustomization } from '@/types/game';
import { AUCTION_QUIT_MODAL_THEME } from '@/features/auction/constants/auction.constants';
import { AuctionShowdownScreen } from '@/features/auction/components/AuctionShowdownScreen';
import { AuctionLeaveControl } from '@/features/auction/components/shared/AuctionLeaveControl';
import { MatchCountdown } from '@/features/auction/components/screens/MatchCountdown';
import { randomBotAvatar } from '@/features/auction/data/botAvatars';
import type { AuctionPlayer } from '@/features/auction/types';
import { Auction2BiddingScreen } from './components/Auction2BiddingScreen';
import { AUCTION2_FORMATION_SHAPES, Auction2FormationScreen, Auction2TacticsScreen } from './components/Auction2SetupScreens';
import { Auction2Versus, VERSUS_MAX_SEATS, seatRank } from './components/Auction2Versus';
import { Auction2TournamentScreen } from './components/Auction2TournamentScreen';
import type { Auction2FormationName, Auction2State } from './types';
import { RankResultPanel } from '@/features/online-kit/RankResultPanel';
import { useRankResult } from '@/features/online-kit/useRankResult';
import { useRankStakes } from '@/features/online-kit/useRankStakes';
import { SEASON_3_ENABLED } from '@/lib/config';
import { useAuction2Host } from './host/useAuction2Host';
import { useAuction2Audio } from './useAuction2Audio';
import type { UseAuction2MatchResult } from './useAuction2Match';

const ERROR_VISIBLE_MS = 2_500;

interface Auction2FlowProps {
  match: UseAuction2MatchResult;
  state: Auction2State;
  /** Where the shared pre-match sequence is; null when this screen joined a match already under way. */
  preMatchStage: 'lineup' | 'showdown' | 'countdown' | 'done' | null;
  countdownEndsAtMs: number | null;
  /** The full-table lineup, drawn by the search screen so the handoff does not jump. */
  lineup: ReactNode;
  selfCustomization?: AvatarCustomization | null;
  playerClubId?: string | null;
  rematchStatus?: 'pending' | 'unavailable';
  onCreateRoom?: () => void;
  onPlayAgain: () => void;
  onExit: () => void;
}

/** One Auction 2.0 match from the showdown to the final standings. */
export function Auction2Flow({
  match,
  state,
  preMatchStage,
  countdownEndsAtMs,
  lineup,
  selfCustomization,
  playerClubId,
  rematchStatus,
  onCreateRoom,
  onPlayAgain,
  onExit,
}: Auction2FlowProps) {
  const { t, locale } = useLocale();
  const [showQuit, setShowQuit] = useState(false);
  const [, forceRender] = useState(0);
  const [hiddenErrorAt, setHiddenErrorAt] = useState<number | null>(null);
  const error = match.error;
  useEffect(() => {
    if (!error) return;
    const id = window.setTimeout(() => setHiddenErrorAt(error.at), ERROR_VISIBLE_MS);
    return () => window.clearTimeout(id);
  }, [error]);
  const errorVisible = error !== null && error.at !== hiddenErrorAt;
  // Until the first lot the server shows every seat as the default shape; this screen remembers its own pick.
  const [pickedFormation, setPickedFormation] = useState<Auction2FormationName>('4-3-3');
  // Ready pressed here, before the server's own answer arrived: that answer must not unlock the screen again.
  const [pressedReady, setPressedReady] = useState(false);
  // When Ready was last taken back here: a refusal after it (everyone was ready already) puts the screen back to ready.
  // A Ready taken back at the formation pick, until the server answers it: the shape held then, and when it was sent.
  const [takeBack, setTakeBack] = useState<{ at: number; formation: Auction2FormationName } | null>(null);

  const selfSeatId = match.selfSeat?.seatId ?? null;
  const stakes = useRankStakes('auction', state.matchId, !state.friendly);
  const rank = useRankResult(state.matchId, SEASON_3_ENABLED && !state.friendly && state.phase === 'finished', 'auction');
  useAuction2Audio(state, selfSeatId, match.serverOffsetMs);
  useAuction2Host(state, selfSeatId, match.serverOffsetMs, preMatchStage);
  // The showdown and countdown are the existing auction screens; they only need who is at the table.
  const tablePlayers = useMemo<AuctionPlayer[]>(() => state.seats.map((seat) => {
    // Season 3: only a confirmed rank of this table, never the old ladder's points as Elo.
    const rank = SEASON_3_ENABLED ? seatRank(state.seats, seat, selfSeatId, stakes, !state.friendly) : { tier: seat.tier, elo: seat.rp };
    return {
    id: seat.seatId,
    username: seat.displayName,
    ballId: seat.ballId,
    avatarSeed: seat.seatId,
    avatarCustomization: (seat.avatarCustomization as AvatarCustomization | null)
      ?? (seat.seatId === selfSeatId ? selfCustomization ?? undefined : undefined)
      ?? randomBotAvatar(seat.seatId),
    tier: rank?.tier ?? null,
    rp: rank?.elo ?? null,
    budget: seat.budget,
    startingBudget: seat.budget,
    team: { formation: { name: state.formation, required: state.required, rows: [] }, slots: { GK: [], DEF: [], MID: [], FWD: [] } },
    // Never told apart on the client.
    isBot: false,
    isEliminated: false,
    };
  }), [selfCustomization, selfSeatId, stakes, state.formation, state.friendly, state.required, state.seats]);

  // The server refuses a take-back only once the whole table is ready (the auction is starting): told by its reason, never by how long it took.
  const unreadyRefused = error !== null && takeBack !== null && error.at >= takeBack.at && state.phase === 'created' && /every manager is ready/i.test(error.message);
  const ownFormation = match.own && match.own.formation in AUCTION2_FORMATION_SHAPES ? (match.own.formation as Auction2FormationName) : null;

  const quitModal = (
    <QuitMatchModal
      open={showQuit}
      onOpenChange={setShowQuit}
      onConfirm={() => {
        setShowQuit(false);
        match.forfeit();
        match.reset();
        onExit();
      }}
      onSecondaryConfirm={() => {
        setShowQuit(false);
        onExit();
      }}
      playerClubId={playerClubId ?? null}
      theme={AUCTION_QUIT_MODAL_THEME}
    />
  );

  if (state.phase === 'created' && preMatchStage === 'lineup') return <>{lineup}</>;
  if (state.phase === 'created' && preMatchStage === 'showdown' && selfSeatId) {
    if (SEASON_3_ENABLED && state.seats.length <= VERSUS_MAX_SEATS) return <Auction2Versus state={state} selfSeatId={selfSeatId} looks={tablePlayers} stakes={stakes} rated={!state.friendly} />;
    return (
      <AuctionShowdownScreen players={tablePlayers} humanPlayerId={selfSeatId} readyMode="seated" onComplete={() => {}} />
    );
  }
  if (state.phase === 'created' && preMatchStage === 'countdown') {
    return (
      <MatchCountdown
        players={tablePlayers}
        endsAtMs={countdownEndsAtMs}
        onComplete={() => forceRender((n) => n + 1)}
      />
    );
  }

  if (state.phase === 'created') {
    // The shared pre-match sequence is over (or was missed): the last seconds before the first lot are for the formation.
    return (
      <>
        <Auction2FormationScreen
          endsAtMs={state.firstLotAt ? Date.parse(state.firstLotAt) : null}
          serverOffsetMs={match.serverOffsetMs}
          packTitle={state.category ? state.category.title[locale] ?? state.category.title.en ?? null : null}
          drawKey={state.matchId}
          // Remounted when the server's answer arrives, so the screen starts from what the server holds.
          key={`${ownFormation ? 'synced' : 'fresh'}|${unreadyRefused ? error?.at : ''}`}
          initial={unreadyRefused ? takeBack!.formation : pressedReady ? pickedFormation : ownFormation ?? undefined}
          initialReady={pressedReady || unreadyRefused || (match.own?.formationReady ?? false)}
          onPick={(formation, ready) => {
            // Taking Ready back, whether pressed on this screen or held from before a rejoin.
            const wasReady = pressedReady || unreadyRefused || (match.own?.formationReady ?? false);
            if (!ready && wasReady) setTakeBack({ at: Date.now(), formation });
            else if (ready) setTakeBack(null);
            setPickedFormation(formation);
            setPressedReady(ready);
            match.setFormation(formation, ready);
          }}
        />
        <AuctionLeaveControl ariaLabel={t('auction2.leaveMatch')} onClick={() => setShowQuit(true)} />
        {quitModal}
      </>
    );
  }

  if (state.phase === 'tactics') {
    return (
      <>
        <Auction2TacticsScreen
          seat={match.selfSeat}
          rivals={state.seats.filter((seat) => seat.seatId !== match.selfSeat?.seatId)}
          required={match.selfSeat?.required ?? AUCTION2_FORMATION_SHAPES[ownFormation ?? pickedFormation]}
          endsAtMs={state.tacticsEndsAt ? Date.parse(state.tacticsEndsAt) : null}
          serverOffsetMs={match.serverOffsetMs}
          key={match.own ? 'synced' : 'fresh'}
          initialTactic={match.own?.tactic ?? undefined}
          initialReady={match.own?.tacticReady ?? false}
          onTactic={match.setTactic}
          onLineup={match.setLineup}
          initialLineup={match.own?.lineup ?? null}
        />
        <AuctionLeaveControl ariaLabel={t('auction2.leaveMatch')} onClick={() => setShowQuit(true)} />
        {quitModal}
      </>
    );
  }

  if ((state.phase === 'tournament' || state.phase === 'finished') && state.tournament) {
    return (
      <>
        <Auction2TournamentScreen
          state={state}
          tournament={state.tournament}
          selfSeat={match.selfSeat}
          serverOffsetMs={match.serverOffsetMs}
          selfCustomization={selfCustomization}
          pickedTactic={match.own?.nextTactic ?? null}
          onTactic={(tactic) => match.setTactic(tactic, true)}
          onTransfer={match.setTransfer}
          transferHeld={match.own?.transfer}
          transferSynced={match.own !== null}
          transferRefusedAt={error?.code === 'auction2_transfer_refused' ? error.at : null}
          finished={match.finished}
          rankResult={rank && rank.state !== 'unrated' ? <RankResultPanel result={rank} locale={locale} returnTo="/auction" className="mx-auto mt-4 w-full max-w-md" /> : null}
          rematchStatus={rematchStatus}
          onCreateRoom={onCreateRoom}
          onPlayAgain={onPlayAgain}
          onExit={onExit}
        />
        {/* The auction is over and the result is settled: leaving now costs nothing. */}
        <AuctionLeaveControl ariaLabel={t('auction2.exit')} onClick={onExit} />
      </>
    );
  }

  return (
    <>
      <Auction2BiddingScreen
        state={state}
        selfSeat={match.selfSeat}
        serverOffsetMs={match.serverOffsetMs}
        selfCustomization={selfCustomization}
        errorMessage={errorVisible ? t('auction2.bidRejected') : null}
        onBid={match.bid}
        onOut={match.out}
      />
      <AuctionLeaveControl ariaLabel={t('auction2.leaveMatch')} onClick={() => setShowQuit(true)} />
      {quitModal}
    </>
  );
}
