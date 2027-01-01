'use client';

import { useEffect, useState } from 'react';
import { useLocale } from '@/contexts/LocaleContext';
import { QuitMatchModal } from '@/components/match/QuitMatchModal';
import type { AvatarCustomization } from '@/types/game';
import { AUCTION_QUIT_MODAL_THEME } from '@/features/auction/constants/auction.constants';
import { GameConnectionIndicator } from '@/features/game/GameConnectionIndicator';
import { AuctionLeaveControl } from '@/features/auction/components/shared/AuctionLeaveControl';
import { Auction2BiddingScreen } from './components/Auction2BiddingScreen';
import { AUCTION2_FORMATION_SHAPES, Auction2FormationScreen, Auction2TacticsScreen } from './components/Auction2SetupScreens';
import { Auction2PackDraft } from './components/Auction2PackDraft';
import { BotTakeoverNotice } from './components/BotTakeover';
import { Auction2TournamentScreen } from './components/Auction2TournamentScreen';
import type { Auction2FormationName, Auction2State } from './types';
import { RankKarmaLine, RankResultPanel } from '@/features/online-kit/RankResultPanel';
import { KarmaVoteNotice } from '@/features/karma/KarmaParts';
import { useMatchKarma } from '@/features/karma/useMatchKarma';
import { useRankResult } from '@/features/online-kit/useRankResult';
import { SEASON_3_ENABLED } from '@/lib/config';
import { useAuction2Audio } from './useAuction2Audio';
import { formatMoney } from '@/features/auction/data';
import { Auction2EloBoard, eloBySeat } from './components/Auction2EloBoard';
import type { RankResultPayload } from '@/lib/realtime/socket.types';
import { refusalLine } from './pace';
import type { UseAuction2MatchResult } from './useAuction2Match';

const ERROR_VISIBLE_MS = 2_500;

interface Auction2FlowProps {
  match: UseAuction2MatchResult;
  state: Auction2State;
  selfCustomization?: AvatarCustomization | null;
  playerClubId?: string | null;
  rematchStatus?: 'pending' | 'unavailable';
  onCreateRoom?: () => void;
  /** The Studio's own result: there is no server to ask. */
  rankPreview?: RankResultPayload | null;
  onPlayAgain: () => void;
  onExit: () => void;
}

/** One Auction 2.0 match from the formation pick to the final standings; the showdown before it is the search screen's. */
export function Auction2Flow({
  match,
  state,
  selfCustomization,
  playerClubId,
  rematchStatus,
  onCreateRoom,
  rankPreview = null,
  onPlayAgain,
  onExit,
}: Auction2FlowProps) {
  const { t, locale } = useLocale();
  const [showQuit, setShowQuit] = useState(false);
  const [hiddenErrorAt, setHiddenErrorAt] = useState<number | null>(null);
  const error = match.error;
  useEffect(() => {
    if (!error) return;
    const id = window.setTimeout(() => setHiddenErrorAt(error.at), ERROR_VISIBLE_MS);
    return () => window.clearTimeout(id);
  }, [error]);
  const errorVisible = error !== null && error.at !== hiddenErrorAt;
  // Each refusal in its own words: "you already lead", "above your maximum of €41M", "too late"…
  const refusal = refusalLine(error);
  const errorText = t(refusal.key, refusal.amount === undefined ? undefined : { amount: formatMoney(refusal.amount) });
  // Until the first lot the server shows every seat as the default shape; this screen remembers its own pick.
  const [pickedFormation, setPickedFormation] = useState<Auction2FormationName>('4-3-3');
  // Ready pressed here, before the server's own answer arrived: that answer must not unlock the screen again.
  const [pressedReady, setPressedReady] = useState(false);
  // When Ready was last taken back here: a refusal after it (everyone was ready already) puts the screen back to ready.
  // A Ready taken back at the formation pick, until the server answers it: the shape held then, and when it was sent.
  const [takeBack, setTakeBack] = useState<{ at: number; formation: Auction2FormationName } | null>(null);

  const selfSeatId = match.selfSeat?.seatId ?? null;
  // The pack draft: seen being held here (a page opened after it goes straight to the formations), and its end shown.
  const draft = state.packDraft ?? null;
  const [draftWatched, setDraftWatched] = useState<string | null>(null);
  const [draftShown, setDraftShown] = useState<string | null>(null);
  if (state.phase === 'created' && draft && draft.turnSeatId !== null && draftWatched !== state.matchId) setDraftWatched(state.matchId);
  const auctioning = state.phase !== 'tournament' && state.phase !== 'finished';
  const karma = useMatchKarma('auction', state.matchId, !state.friendly && auctioning);
  const asked = useRankResult(state.matchId, SEASON_3_ENABLED && !state.friendly && !rankPreview && state.phase === 'finished', 'auction');
  const rank = rankPreview ?? asked;
  useAuction2Audio(state, selfSeatId, match.serverOffsetMs);
  // The server refuses a take-back only once the whole table is ready (the auction is starting): told by its reason, never by how long it took.
  const unreadyRefused = error !== null && takeBack !== null && error.at >= takeBack.at && state.phase === 'created' && /every manager is ready/i.test(error.message);
  const ownFormation = match.own && match.own.formation in AUCTION2_FORMATION_SHAPES ? (match.own.formation as Auction2FormationName) : null;

  // Below the lot clock, the squad button and the way out, which all sit along the top.
  const connectionNotice = (
    <>
    <BotTakeoverNotice seats={state.seats} />
    {auctioning && <KarmaVoteNotice karma={karma} />}
    <div className="pointer-events-none fixed inset-x-0 top-[calc(env(safe-area-inset-top)+3.75rem)] z-[100] flex justify-center px-3">
      <GameConnectionIndicator inline />
    </div>
    </>
  );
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
      karma={karma}
      karmaLoss={t('karma.leaveAuction')}
    />
  );

  if (state.phase === 'created' && draft && (draft.turnSeatId !== null || (draftWatched === state.matchId && draftShown !== state.matchId))) {
    // Ranked: the managers block packs in turns; the one left over is held up for a moment, then the formations.
    return (
      <>
        <Auction2PackDraft
          key={state.matchId}
          state={state}
          draft={draft}
          selfSeatId={selfSeatId}
          selfCustomization={selfCustomization}
          serverOffsetMs={match.serverOffsetMs}
          refusedAt={error?.at ?? null}
          onBan={match.banPack}
          onDone={() => setDraftShown(state.matchId)}
        />
        <AuctionLeaveControl ariaLabel={t('auction2.leaveMatch')} onClick={() => setShowQuit(true)} />
        {connectionNotice}
        {quitModal}
      </>
    );
  }

  if (state.phase === 'created') {
    // The showdown is over (or was missed): the last seconds before the first lot are for the formation.
    return (
      <>
        <Auction2FormationScreen
          endsAtMs={state.firstLotAt ? Date.parse(state.firstLotAt) : null}
          serverOffsetMs={match.serverOffsetMs}
          packTitle={state.category ? state.category.title[locale] ?? state.category.title.en ?? null : null}
          packSlug={state.category?.slug ?? null}
          // (A pack the table settled by blocking was just watched: it is named, not drawn again.)
          drawnFrom={draft ? undefined : state.category?.drawnFrom}
          settled={Boolean(draft)}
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
        {connectionNotice}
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
        {connectionNotice}
        {quitModal}
      </>
    );
  }

  if ((state.phase === 'tournament' || state.phase === 'finished') && state.tournament) {
    // Settled: the change itself, as large as it is, and everybody's. Until then (or with no contest) the usual panel says so.
    const settled = rank?.state === 'settled' && rank.deltaRp !== undefined;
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
          transferRefusedAt={match.refusedAt.transfer}
          tacticRefusedAt={match.refusedAt.tactic}
          finished={match.finished}
          eloDeltas={eloBySeat(state, rank)}
          rankResult={rank && rank.state !== 'unrated' ? settled && !rank.provisional ? <><Auction2EloBoard state={state} result={rank} selfSeat={match.selfSeat} /><RankKarmaLine karma={rank.karma} /></> : <>{settled && <Auction2EloBoard state={state} result={rank} selfSeat={match.selfSeat} />}<RankResultPanel result={rank} locale={locale} returnTo="/auction" className="mx-auto mt-4 w-full max-w-md" /></> : null}
          rematchStatus={rematchStatus}
          onCreateRoom={onCreateRoom}
          onPlayAgain={onPlayAgain}
          onExit={onExit}
          onSpeed={match.setSpeed}
          emotes={match.own?.emotes}
          onReact={match.react}
          reactions={match.reactions}
        />
        {state.phase === 'tournament' && connectionNotice}
        {/* The squad is bought and the result will be settled either way: leaving here never forfeits. */}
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
        errorMessage={errorVisible ? errorText : null}
        onBid={match.bid}
        onOut={match.out}
        onDeal={match.takeDeal}
        sealedHeld={match.own?.sealed ?? null}
        emotes={match.own?.emotes}
        onReact={match.react}
        reactions={match.reactions}
      />
      <AuctionLeaveControl ariaLabel={t('auction2.leaveMatch')} onClick={() => setShowQuit(true)} />
      {connectionNotice}
      {quitModal}
    </>
  );
}
