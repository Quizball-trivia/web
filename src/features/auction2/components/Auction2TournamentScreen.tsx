'use client';

import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { buildMatchScript, clockAt, scoreAt, type MatchScript } from '../matchSim';
import { motion } from 'motion/react';
import { Auction2TransferNews, Auction2TransferWindow } from './Auction2TransferWindow';
import { useLocale } from '@/contexts/LocaleContext';
import type { AvatarCustomization } from '@/types/game';
import { poppins } from '@/features/auction/constants/auction.constants';
import { SCREEN_GLOW } from '@/features/auction/components/shared/ScreenBackdrop';
import { AuctionScreen } from '@/features/auction/components/shared/AuctionScreen';
import { AuctionPrimaryButton } from '@/features/auction/components/shared/AuctionPrimaryButton';
import {
  changeMsAfter,
  finalOnTheLine,
  firstMeetingOf,
  formAfter,
  leagueMatchdays,
  matchdayView,
  nextMatchOf,
  restingSeats,
  winStreak,
  type FormResult,
  scoreAtMinute,
  seatOf,
  tableAfter,
  tournamentStageAt,
  tournamentStats,
} from '../logic';
import { paceServer } from '../pace';
import { ResultOffer } from '@/features/store/coins/ResultOffer';
import { preloadSceneKit } from '@/features/zone-match/dark-arts/host/useSceneKit';
import { hasMoment } from '@/features/zone-match/dark-arts/moments';
import { SaveForShirt, WithoutShirt } from '@/features/store/shirts/SaveForShirt';
import { CoinsNote, LEAGUE_BAR_ROOM, LeagueControls, StartsIn } from './Auction2LeagueControls';
import type {
  Auction2ReactionKind,
  Auction2ReactionPayload,
  Auction2Tactic,
  Auction2AwardRow,
  Auction2FinishedPayload,
  Auction2Fixture,
  Auction2Seat,
  Auction2State,
  Auction2TableRow,
  Auction2Tournament,
} from '../types';
import { useServerNow } from '../useAuction2Match';
import { FootballerPhoto, PositionBadge, RatingChip, SeatAvatar, SeatFigure } from './Auction2Bits';
import { Auction2MatchView, colorOfSeat, tacticsOf, teamOf } from './Auction2MatchView';
import { Auction2GoalOfTournament } from './Auction2GoalOfTournament';
import { Auction2MarketReport } from './Auction2MarketReport';
import { ReportFlag } from '@/features/report';
import { Auction2Podium } from './Auction2Podium';
import { MatchPitch } from './MatchPitch';
import { SquadOnPitch, TacticPicker, tacticLabel } from './Auction2SetupScreens';
import { Auction2HalfTime } from './Auction2HalfTime';
import { OpponentScout, RoundLine, RoundOverBanner, WatchFinalNote, WatchSemisNote } from './Auction2TeamTalk';

interface Auction2TournamentScreenProps {
  state: Auction2State;
  tournament: Auction2Tournament;
  selfSeat: Auction2Seat | null;
  serverOffsetMs: number;
  selfCustomization?: AvatarCustomization | null;
  /** Rewards for this player; arrives when the server closes the match. */
  finished: Auction2FinishedPayload | null;
  /** What the table did to the player's Auction rank (Season 3). */
  rankResult?: ReactNode;
  /** What this manager already picked in the change window, when the screen is reopened inside it. */
  pickedTactic?: Auction2Tactic | null;
  /** Change tactic in the window after the first matchday. */
  onTactic?: (tactic: Auction2Tactic) => void;
  /** January transfer window: sign one player in place of one of your own, or nobody (`null`). */
  onTransfer?: (choice: { inId: string; outId: string } | null) => void;
  /** His window pick as the server holds it (sent to him alone), and when the server last refused one. */
  transferHeld?: { inId: string; outId: string } | null;
  /** His own state (with his held pick) has arrived from the server: the window starts again from it once. */
  transferSynced?: boolean;
  transferRefusedAt?: number | null;
  /** When the server last refused a tactic: a pick made before it was not taken. */
  tacticRefusedAt?: number | null;
  rematchStatus?: 'pending' | 'unavailable';
  onCreateRoom?: () => void;
  onPlayAgain: () => void;
  onExit: () => void;
  /** What the match did to each seat's Elo, once it is known. */
  eloDeltas?: Record<string, number>;
  /** The host of a friendly table sets how fast the league plays. */
  onSpeed?: (speed: number) => void;
  /** Every emote this manager has, once he has bought any. */
  emotes?: readonly Auction2ReactionKind[];
  onReact?: (kind: Auction2ReactionKind) => boolean | void;
  reactions?: Auction2ReactionPayload[];
}

/**
 * The league and the final. The server has already played every game; this
 * screen replays them to the server's timetable so every manager sees the
 * same goal at the same moment. A ranked table is four; a friendly one is two
 * to ten, and with an odd number one squad rests each matchday.
 */
export function Auction2TournamentScreen({
  state,
  tournament,
  selfSeat,
  serverOffsetMs,
  selfCustomization,
  finished,
  rankResult = null,
  pickedTactic = null,
  onTactic,
  onTransfer,
  transferHeld,
  transferSynced = true,
  transferRefusedAt = null,
  tacticRefusedAt = null,
  rematchStatus,
  onCreateRoom,
  onPlayAgain,
  onExit,
  eloDeltas,
  onSpeed,
  emotes,
  onReact,
  reactions,
}: Auction2TournamentScreenProps) {
  const { t, locale } = useLocale();
  // What this manager picked here; until then, what the server says he picked (it can arrive after the screen does).
  // Kept per talk: a pick that reached the server too late must not show as the choice in the next talk.
  const [localPick, setLocalPick] = useState<{ talk: string; tactic: Auction2Tactic; at: number } | null>(null);
  const matchdays = leagueMatchdays(tournament);
  const startedAt = state.tournamentStartedAt ? Date.parse(state.tournamentStartedAt) : null;
  const replayOver = state.phase === 'finished';
  const now = useServerNow(serverOffsetMs, 150, !replayOver);
  // A finished match (or one with no start time) shows the end; nobody is made to sit through a replay twice.
  const timeline = state.tournamentTimeline;
  // The match animations are drawn at normal speed and played that many times faster.
  const speed = timeline.speed ?? 1;
  const onPenalties = Boolean(tournament.final.penalties);
  // Five or six managers: semi-finals between the league and the final.
  const semis = tournament.semis ?? [];
  const hasSemis = semis.length > 0;
  const semiMs = hasSemis ? timeline.semiMs ?? timeline.matchdayMs : 0;
  // A semi-final level after ninety minutes has its shootout played out before the final.
  const semisOnPenalties = semis.some((fixture) => fixture.penalties);
  // The break in the middle of every knockout: in real time, on top of its length.
  const halfTimeMs = timeline.halfTimeMs ?? 0;
  const semiShootoutMs = semisOnPenalties ? timeline.shootoutMs ?? 0 : 0;
  const stage = replayOver || startedAt === null
    ? ({ kind: 'done' } as const)
    : tournamentStageAt(now - startedAt, timeline, matchdays, onPenalties, hasSemis, semisOnPenalties);
  // The last part of the intro is the market report: the steals and the flops, once every rating is out.
  const marketShown = stage.kind === 'intro' && Boolean(timeline.marketMs) && stage.progress * timeline.introMs >= timeline.introMs - (timeline.marketMs ?? 0);

  const completedMatchdays = stage.kind === 'intro'
    ? 0
    : stage.kind === 'matchday'
      ? stage.matchday - 1
      : stage.kind === 'table' || stage.kind === 'change' ? stage.matchday : matchdays;
  // The change window pushes back everything that comes after it.
  const pausedBefore = (matchday: number) => Array.from({ length: Math.max(0, matchday - 1) }, (_, index) => changeMsAfter(timeline, index + 1, matchdays)).reduce((sum, ms) => sum + ms, 0);
  const leagueEndsAt = (startedAt ?? 0) + timeline.introMs + matchdays * (timeline.matchdayMs + timeline.tableMs) + pausedBefore(matchdays + 1);
  const semiShootoutAt = leagueEndsAt + semiMs + halfTimeMs;
  const finalStartsAt = hasSemis ? semiShootoutAt + semiShootoutMs : leagueEndsAt;
  const matchdayStartedAt = (matchday: number) => (startedAt ?? 0) + timeline.introMs + (matchday - 1) * (timeline.matchdayMs + timeline.tableMs) + pausedBefore(matchday);
  const quit = useMemo(() => new Set(state.seats.filter((seat) => seat.forfeited).map((seat) => seat.seatId)), [state.seats]);
  const table = tableAfter(tournament, completedMatchdays, [], quit);
  // Every league game has its own replay clock (it pauses for highlights and reviews): the score of a game
  // this manager is not watching must be read off that game's script, or two screens disagree.
  const scripts = useMemo(() => new Map([...tournament.league, ...(tournament.semis ?? [])].map((fixture) => {
    const home = seatOf(state, fixture.homeSeatId);
    const away = seatOf(state, fixture.awaySeatId);
    return [fixture.fixtureId, buildMatchScript(
      { ...fixture, tactics: tacticsOf(fixture, home, away) },
      [teamOf(fixture, home, fixture.homeSeatId, home?.required ?? state.required), teamOf(fixture, away, fixture.awaySeatId, away?.required ?? state.required)],
      (fixture.stage === 'semi' ? timeline.semiMs ?? timeline.matchdayMs : timeline.matchdayMs) * speed,
      { halfTime: fixture.stage === 'semi' && halfTimeMs > 0 }
    )] as const;
    // The squads are fixed once the league starts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  })), [tournament, timeline.matchdayMs, timeline.semiMs, halfTimeMs, speed]);
  const [liveScore, setLiveScore] = useState<{ fixtureId: string; home: number; away: number } | null>(null);
  const finalId = tournament.final.fixtureId;
  const onFinalScore = useCallback((home: number, away: number) => setLiveScore((old) => (old && old.fixtureId === finalId && old.home === home && old.away === away ? old : { fixtureId: finalId, home, away })), [finalId]);
  const talk = stage.kind === 'change' ? `after-${stage.matchday}` : stage.kind === 'break' ? stage.round : null;
  const changedTo = (talk !== null && localPick?.talk === talk && localPick.at > (tacticRefusedAt ?? 0) ? localPick.tactic : null) ?? pickedTactic;
  const self = selfSeat?.seatId ?? null;
  const pick = (tactic: Auction2Tactic) => {
    if (talk === null || !onTactic) return;
    setLocalPick({ talk, tactic, at: Date.now() });
    onTactic(tactic);
  };
  // The talk after the league is for the sides that play on (the semi-finalists, or the two finalists); before a
  // league match, for every manager still in.
  const playsOn = (fixture: Auction2Fixture) => self !== null && (fixture.homeSeatId === self || fixture.awaySeatId === self);
  const inFinal = hasSemis ? semis.some(playsOn) : playsOn(tournament.final);
  const canChange = Boolean(selfSeat && !selfSeat.forfeited && (stage.kind !== 'change' || stage.matchday < matchdays || inFinal));
  // After the league, a manager who is not playing on has no match to prepare: he is told what is next, nothing to pick.
  const watchingFinal = stage.kind === 'change' && stage.matchday >= matchdays && !inFinal;
  const nextMatch = stage.kind === 'change' && !watchingFinal ? nextMatchOf(tournament, self, stage.matchday) : null;
  // The talk between the two rounds is the January transfer window.
  const transferHere = stage.kind === 'change' && state.transferWindow?.matchday === stage.matchday;
  const avatarFor = (seat: Auction2Seat) => (seat.seatId === self ? selfCustomization : null);
  const seatIds = state.seats.map((seat) => seat.seatId);
  // More than the ranked four: the squads are shown smaller, so the whole table fits.
  const bigTable = state.seats.length > 4;
  const nameOf = (seatId: string) => seatOf(state, seatId)?.displayName ?? '';
  // What the league is on its way to, on every screen it only passes through.
  const upNext: { label: string; ms: number; big: boolean } | null = stage.kind === 'intro'
    ? marketShown || !timeline.marketMs
      ? { label: t('auction2.startsLeague'), ms: stage.remainingMs, big: true }
      : { label: t('auction2.startsMarket'), ms: stage.remainingMs - timeline.marketMs, big: false }
    : stage.kind === 'table' || stage.kind === 'change'
      ? stage.kind === 'table' && changeMsAfter(timeline, stage.matchday, matchdays) > 0
        ? { label: t(stage.matchday >= matchdays && !inFinal ? (hasSemis ? 'auction2.startsSemis' : 'auction2.startsFinal') : 'auction2.startsTalk'), ms: stage.remainingMs + (stage.matchday >= matchdays && !inFinal ? changeMsAfter(timeline, stage.matchday, matchdays) : 0), big: false }
        : { label: stage.matchday < matchdays ? t('auction2.startsMatchday', { n: stage.matchday + 1 }) : t(hasSemis ? 'auction2.startsSemis' : 'auction2.startsFinal'), ms: stage.remainingMs, big: true }
      : stage.kind === 'break'
        ? { label: t('auction2.startsSecondHalf'), ms: stage.remainingMs, big: true }
        : null;
  // Only for a manager with a seat he is still in, while the league is being shown, on a server that knows how.
  const controls = state.phase === 'tournament' && selfSeat && !selfSeat.forfeited && paceServer(state) && stage.kind !== 'awards' && stage.kind !== 'done';
  // The podium's own celebration is fetched ahead: it opens the screen after the final.
  const titled = hasMoment(state.seats.map((seat) => seat.moments), 'auctionTitle');
  useEffect(() => { if (titled) preloadSceneKit(); }, [titled]);
  // His league place once the league is over: final for anyone who is not playing on.
  const settledPlace = watchingFinal && self ? table.find((row) => row.seatId === self)?.position ?? null : null;

  return (
    // (Clipped, not hidden, on a phone held sideways: the pitch of a matchday sticks while the page scrolls.)
    <AuctionScreen glow={SCREEN_GLOW.win} className="flex flex-col sideways:overflow-clip">
      <div className={`relative z-10 mx-auto flex w-full flex-1 flex-col gap-4 px-3 pt-14 sideways:gap-2 sideways:pt-3 sm:px-6 tall:sm:pt-8 ${controls && onReact ? LEAGUE_BAR_ROOM : 'pb-8'} ${stage.kind === 'matchday' || stage.kind === 'semis' || stage.kind === 'semiShootout' || (stage.kind === 'break' && stage.round === 'semi') || (stage.kind === 'intro' && bigTable && !marketShown) ? 'max-w-6xl' : stage.kind === 'awards' || stage.kind === 'done' ? (rankResult ? 'max-w-6xl' : 'max-w-5xl') : marketShown || stage.kind === 'break' ? 'max-w-5xl' : 'max-w-3xl'}`}>
        <h1 className="text-center text-xl text-white sideways:text-base tall:sm:text-2xl" style={poppins}>
          {stage.kind === 'intro' && t(marketShown ? 'auction2.marketReport' : 'auction2.squadsReady')}
          {stage.kind === 'matchday' && t('auction2.matchday', { n: stage.matchday })}
          {stage.kind === 'table' && t('auction2.leagueTable')}
          {stage.kind === 'change' && (watchingFinal ? t(hasSemis ? 'auction2.watchSemisTitle' : 'auction2.watchFinalTitle') : t('auction2.changeTitle'))}
          {(stage.kind === 'semis' || stage.kind === 'semiShootout') && t('auction2.semiFinals')}
          {stage.kind === 'break' && `${t(stage.round === 'semi' ? 'auction2.semiFinals' : 'auction2.final')} · ${t('auction2.halfTime')}`}
          {stage.kind === 'final' && t('auction2.final')}
          {stage.kind === 'shootout' && t('auction2.final')}
          {(stage.kind === 'awards' || stage.kind === 'done') && t('auction2.finalStandings')}
        </h1>
        {controls && (
          <LeagueControls
            key={state.matchId}
            state={state}
            playing={stage.kind === 'matchday' || stage.kind === 'semis' || stage.kind === 'semiShootout' || stage.kind === 'final' || stage.kind === 'shootout'}
            selfSeatId={selfSeat.seatId}
            onSpeed={onSpeed}
            emotes={emotes}
            onReact={onReact}
            reactions={reactions}
          />
        )}
        {upNext && <StartsIn label={upNext.label} remainingMs={upNext.ms} big={upNext.big} />}
        {(stage.kind === 'matchday' || stage.kind === 'table') && <RoundLine tournament={tournament} matchday={stage.matchday} />}
        {stage.kind === 'change' && !watchingFinal && <RoundLine tournament={tournament} matchday={stage.matchday + 1} upcoming />}

        {marketShown && <Auction2MarketReport state={state} selfSeatId={self} />}
        {stage.kind === 'intro' && !marketShown && tournament.titleChances && (
          <p className="-mt-2 text-center text-xs text-white/70" style={poppins}>{t('auction2.titleChanceHint')}</p>
        )}
        {stage.kind === 'intro' && !marketShown && (
          // Every manager's eleven, side by side, with the tactic they chose now revealed.
          <div className={bigTable ? `grid gap-3 sm:grid-cols-2 lg:grid-cols-3 ${state.seats.length > 6 ? 'xl:grid-cols-4' : ''}` : 'grid gap-3 sm:grid-cols-2'}>
            {state.seats.map((seat, index) => {
              const team = tournament.teams.find((entry) => entry.seatId === seat.seatId);
              const tactic = seat.tactic ?? null;
              return (
                <motion.div
                  key={seat.seatId}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.15 }}
                  className={`flex flex-col gap-2 rounded-3xl border p-3 ${seat.seatId === self ? 'border-white bg-raised' : 'border-line bg-black/30'}`}
                >
                  <div className="flex items-center gap-2">
                    <SeatAvatar seat={seat} size={36} selfCustomization={avatarFor(seat)} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate pb-[0.25em] -mb-[0.25em] text-sm text-white" style={poppins}>{seat.displayName}</p>
                      <p className="truncate pb-[0.25em] -mb-[0.25em] text-xs text-white/70" style={poppins}>
                        {seat.formation ?? ''}{tactic ? ` · ${tacticLabel(t, tactic, seat.manager)}` : ''}{seat.manager ? ` · ${seat.manager.name}` : ''}
                      </p>
                    </div>
                    {team && <RatingChip rating={Math.round(team.overall)} />}
                  </div>
                  {typeof tournament.titleChances?.[seat.seatId] === 'number' && (
                    // Simulated when the league started, never a result: how likely this squad is to lift the title.
                    <div className="flex items-center justify-between gap-2 rounded-xl bg-line/30 px-2.5 py-1.5" title={t('auction2.titleChanceHint')}>
                      <span className="text-xs text-white/70" style={poppins}>{t('auction2.titleChance')}</span>
                      <span className="text-base tabular-nums text-brand-yellow" style={poppins}>{tournament.titleChances[seat.seatId]}%</span>
                    </div>
                  )}
                  {/* A big table on a phone: the name, the shape and the numbers; ten pitches would be a long scroll for a few seconds. */}
                  {bigTable
                    ? <div className="hidden sm:block"><SquadOnPitch wide seat={seat} required={seat.required ?? state.required} /></div>
                    : <SquadOnPitch wide seat={seat} required={seat.required ?? state.required} />}
                  {team && (
                    <p className="text-center text-xs tabular-nums text-white/70" style={poppins}>
                      GK {team.gk.toFixed(0)} · DEF {team.def.toFixed(0)} · MID {team.mid.toFixed(0)} · FWD {team.att.toFixed(0)}
                    </p>
                  )}
                </motion.div>
              );
            })}
          </div>
        )}

        {stage.kind === 'matchday' && (() => {
          const fixtures = tournament.league.filter((fixture) => fixture.matchday === stage.matchday);
          // With an odd table one squad has no game this matchday: its manager watches another one.
          const { fixture: mine, resting } = matchdayView(fixtures, seatIds, self);
          if (!mine) return null;
          const minute = Math.min(90, Math.floor((stage.elapsedMs / (timeline.matchdayMs * 0.88)) * 90));
          const scoreOf = (fixture: Auction2Fixture) => {
            const script = scripts.get(fixture.fixtureId);
            return script ? scoreAt(script, fixture, stage.elapsedMs * speed) : scoreAtMinute(fixture, minute);
          };
          const mineScore = liveScore && liveScore.fixtureId === mine.fixtureId ? liveScore : { home: 0, away: 0 };
          const others = fixtures.filter((fixture) => fixture !== mine);
          const liveTable = tableAfter(tournament, stage.matchday - 1, [
            { homeSeatId: mine.homeSeatId, awaySeatId: mine.awaySeatId, home: mineScore.home, away: mineScore.away },
            ...others.map((fixture) => ({ homeSeatId: fixture.homeSeatId, awaySeatId: fixture.awaySeatId, ...scoreOf(fixture) })),
          ], quit);
          return (
            <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_350px]">
              <div className="flex min-w-0 flex-col gap-4">
                {resting && (
                  <p className="rounded-2xl border border-raised bg-raised px-4 py-2 text-center text-sm text-white" style={poppins} role="status">
                    {t('auction2.restThisMatchday', { home: nameOf(mine.homeSeatId), away: nameOf(mine.awaySeatId) })}
                  </p>
                )}
                <Auction2MatchView
                  key={mine.fixtureId}
                  state={state}
                  fixture={mine}
                  stageMs={timeline.matchdayMs * speed}
                  speed={speed}
                  stageStartedAt={matchdayStartedAt(stage.matchday)}
                  now={now}
                  serverOffsetMs={serverOffsetMs}
                  selfSeatId={self}
                  selfCustomization={selfCustomization}
                  note={<MatchNote state={state} tournament={tournament} fixture={mine} quit={quit} />}
                  onScore={(home, away) => setLiveScore((old) => (old && old.fixtureId === mine.fixtureId && old.home === home && old.away === away ? old : { fixtureId: mine.fixtureId, home, away }))}
                />
              </div>
              {/* The league as it stands this minute, with both games counted at their current score. */}
              <aside className="flex flex-col gap-2 lg:sticky lg:top-4">
                <p className="flex items-center gap-2 px-1 text-xs text-white/70" style={poppins}>
                  <span className="size-2 animate-pulse rounded-full bg-tictactoe" aria-hidden="true" />
                  {t('auction2.liveTable')}
                </p>
                <LeagueTable state={state} table={liveTable} selfSeatId={self} finalists form={formAfter(tournament, stage.matchday - 1)} />
                <p className="px-1 text-xs text-white/70" style={poppins}>{t('auction2.finalists')}</p>
                {others.map((fixture) => (
                  <OtherMatch
                    key={fixture.fixtureId}
                    state={state}
                    fixture={fixture}
                    score={scoreOf(fixture)}
                    script={scripts.get(fixture.fixtureId) ?? null}
                    // A big table has several other games: their scores, without a pitch each.
                    pitch={others.length <= 2}
                    elapsedMs={stage.elapsedMs * speed}
                    speed={speed}
                    stageStartedAt={matchdayStartedAt(stage.matchday)}
                    serverOffsetMs={serverOffsetMs}
                  />
                ))}
              </aside>
            </div>
          );
        })()}

        {stage.kind === 'table' && (
          <div className="grid gap-2 sm:grid-cols-2">
            {tournament.league.filter((fixture) => fixture.matchday === stage.matchday).map((fixture) => (
              <FixtureCard key={fixture.fixtureId} state={state} fixture={fixture} minute={90} selfSeatId={self} />
            ))}
          </div>
        )}
        {stage.kind === 'table' && (() => {
          const resting = restingSeats(tournament.league.filter((fixture) => fixture.matchday === stage.matchday), seatIds);
          return resting.length > 0 && (
            <p className="text-center text-xs text-white/70" style={poppins}>{t('auction2.restingManagers', { names: resting.map(nameOf).join(', ') })}</p>
          );
        })()}

        {stage.kind === 'change' && (
          // The team talk before the next match: the table so far, and a few seconds to keep the tactic or change it.
          <div className="flex flex-col gap-3">
            {canChange && !watchingFinal && <p className="text-center text-sm text-white/70" style={poppins}>{t('auction2.changeHint')}</p>}
            {transferHere && selfSeat && !selfSeat.forfeited && onTransfer && (
              // The January window: this talk, between the two rounds, is longer and opens the market.
              <Auction2TransferWindow
                // Remounted when the spin arrives or the server refuses a pick: it then starts from what the server holds.
                key={`${state.transferWindow?.offers ? 'dealt' : 'waiting'}|${transferRefusedAt ?? ''}|${transferSynced ? 'synced' : 'unsynced'}`}
                offer={state.transferWindow?.offers?.[selfSeat.seatId] ?? null}
                selfSeat={selfSeat}
                onTransfer={onTransfer}
                held={transferHeld}
                refused={transferRefusedAt !== null}
              />
            )}
            {state.transferWindow && stage.matchday === state.transferWindow.matchday + 1 && <Auction2TransferNews state={state} />}
            {watchingFinal && settledPlace !== null && (
              // Not in the final: his league is over and his place is known. Said outright.
              <div className="flex flex-col items-center gap-3 rounded-3xl border border-raised bg-raised px-4 py-4 text-center" role="status" data-league-settled>
                <p className="text-4xl tabular-nums text-brand-yellow" style={{ ...poppins, fontWeight: 700 }}>#{settledPlace}</p>
                <p className="text-sm text-white" style={poppins}>{t('auction2.leagueSettled', { n: settledPlace })}</p>
              </div>
            )}
            {watchingFinal && (hasSemis ? <WatchSemisNote state={state} semis={semis} /> : <WatchFinalNote state={state} tournament={tournament} />)}
            <div className="mx-auto flex w-full max-w-xs flex-col items-center gap-1.5">
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-line/50">
                <div className={`h-full rounded-full transition-[width] duration-200 ${stage.remainingMs < 3000 ? 'bg-tictactoe' : 'bg-brand-yellow'}`} style={{ width: `${Math.min(100, (stage.remainingMs / Math.max(1, changeMsAfter(timeline, stage.matchday, matchdays))) * 100)}%` }} />
              </div>
            </div>
            <div className="grid items-start gap-4 md:grid-cols-2">
              <div className="flex flex-col gap-3">
                {nextMatch && self && (
                  <OpponentScout state={state} tournament={tournament} fixture={nextMatch} selfSeatId={self} completed={stage.matchday} selfCustomization={selfCustomization} />
                )}
                {canChange && !watchingFinal && selfSeat && onTactic && (
                  <TacticPicker value={changedTo ?? selfSeat.tactic ?? 'balanced'} manager={selfSeat.manager ?? null} onPick={(tactic) => { pick(tactic); }} />
                )}
              </div>
              <LeagueTable state={state} table={table} selfSeatId={self} finalists={stage.matchday >= matchdays} through={hasSemis ? 4 : 2} form={formAfter(tournament, stage.matchday)} />
            </div>
          </div>
        )}

        {(stage.kind === 'semis' || stage.kind === 'semiShootout') && (() => {
          // Both semi-finals at once, each on its own full pitch: the viewer's own (if he is in one) first.
          const mine = semis.find(playsOn);
          const ordered = mine ? [mine, ...semis.filter((fixture) => fixture !== mine)] : semis;
          return (
            <div className="grid items-start gap-4 lg:grid-cols-2">
              {ordered.map((fixture, index) => (
                <div key={fixture.fixtureId} className="flex min-w-0 flex-col gap-2">
                  <p className="px-1 text-xs text-white/70" style={poppins}>
                    {t('auction2.semiFinalN', { n: semis.indexOf(fixture) + 1 })}{mine === fixture ? ` · ${t('auction2.yourSemi')}` : ''}
                  </p>
                  <Auction2MatchView
                    state={state}
                    fixture={fixture}
                    stageMs={semiMs * speed}
                    halfTimeMs={halfTimeMs}
                    crowd={index === 0}
                    speed={speed}
                    stageStartedAt={leagueEndsAt}
                    now={now}
                    serverOffsetMs={serverOffsetMs}
                    selfSeatId={self}
                    selfCustomization={selfCustomization}
                    // Only a semi-final that ended level has a shootout; the other sits at full time meanwhile.
                    shootout={stage.kind === 'semiShootout' && fixture.penalties ? { startedAt: semiShootoutAt, durationMs: semiShootoutMs } : null}
                    onScore={index === 0 ? (home, away) => setLiveScore((old) => (old && old.fixtureId === fixture.fixtureId && old.home === home && old.away === away ? old : { fixtureId: fixture.fixtureId, home, away })) : undefined}
                  />
                </div>
              ))}
              <p className="text-center text-xs text-white/70 lg:col-span-2" style={poppins}>{t('auction2.semiWinnersHint')}</p>
            </div>
          );
        })()}

        {stage.kind === 'break' && (() => {
          // His own match first. Only a manager still in it has anything to choose.
          const ties = stage.round === 'semi' ? [...semis].sort((a, b) => Number(playsOn(b)) - Number(playsOn(a))) : [tournament.final];
          return ties.map((fixture) => (
            <Auction2HalfTime
              key={fixture.fixtureId}
              state={state}
              fixture={fixture}
              selfSeatId={self}
              tactic={playsOn(fixture) ? changedTo : null}
              onTactic={playsOn(fixture) && selfSeat && !selfSeat.forfeited && onTactic ? pick : undefined}
            />
          ));
        })()}

        {(stage.kind === 'final' || stage.kind === 'shootout') && (
          <Auction2MatchView
            key={tournament.final.fixtureId}
            state={state}
            fixture={tournament.final}
            stageMs={timeline.finalMs * speed}
            halfTimeMs={halfTimeMs}
            speed={speed}
            stageStartedAt={finalStartsAt}
            now={now}
            serverOffsetMs={serverOffsetMs}
            selfSeatId={self}
            selfCustomization={selfCustomization}
            shootout={stage.kind === 'shootout' ? { startedAt: finalStartsAt + timeline.finalMs + halfTimeMs, durationMs: timeline.shootoutMs ?? 0 } : null}
            onScore={onFinalScore}
          />
        )}

        {(stage.kind === 'awards' || stage.kind === 'done') && (
          // One closing screen: the podium, the final, the awards and the numbers. The buttons arrive when the match closes.
          <div className="flex flex-col gap-4">
            {/* A wide screen: his Elo and everybody's stand next to the podium, on screen at once. */}
            <div className={rankResult ? 'grid gap-4 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)] lg:items-start' : 'grid gap-4'}>
              <div className="min-w-0">
              <Auction2Podium state={state} tournament={tournament} selfSeatId={self} selfCustomization={selfCustomization} eloDeltas={eloDeltas}
                finished={rankResult && finished ? { ...finished, auctionPoints: null } : finished} />
              <SaveForShirt ranked={!state.friendly} paying={!finished || Boolean(finished.payoutPending)} className="mt-4" />
              </div>
              {rankResult && <div className="flex min-w-0 flex-col gap-4">{rankResult}</div>}
            </div>
            <CoinsNote finished={finished} friendly={Boolean(state.friendly)} />
            <WithoutShirt ranked={!state.friendly}><ResultOffer className="mx-auto w-full max-w-xl" /></WithoutShirt>
            <FixtureCard state={state} fixture={tournament.final} minute={90} showPenalties selfSeatId={self} />
            {hasSemis && (
              <div className="grid gap-2 sm:grid-cols-2">
                {semis.map((fixture) => <FixtureCard key={fixture.fixtureId} state={state} fixture={fixture} minute={90} showPenalties selfSeatId={self} />)}
              </div>
            )}
            <Awards state={state} tournament={tournament} />
            <Auction2GoalOfTournament state={state} tournament={tournament} />
            <TournamentNumbers state={state} tournament={tournament} selfSeatId={self} />
            {selfSeat && (
              <ReportFlag target={{ game: 'auction', place: 'match', context: state.matchId }} locale={locale} className="mx-auto text-white"
                items={Object.values(selfSeat.squad).flat().filter((footballer) => !footballer.academy).map((footballer) => ({ refId: footballer.id, label: footballer.name }))} />
            )}
            {stage.kind === 'done' && (
              <div className="sticky bottom-3 z-20 flex flex-col gap-2 sm:flex-row">
                <AuctionPrimaryButton disabled={rematchStatus === 'pending'} onClick={onPlayAgain}>
                  {t(rematchStatus === 'pending' ? 'friend.joining' : rematchStatus === 'unavailable' ? 'friend.retry' : 'auction2.playAgain')}
                </AuctionPrimaryButton>
                {rematchStatus === 'unavailable' && onCreateRoom && (
                  <AuctionPrimaryButton onClick={onCreateRoom} variant="outline">{t('friend.inviteNewRoom')}</AuctionPrimaryButton>
                )}
                <AuctionPrimaryButton onClick={onExit} variant="outline">{t('auction2.exit')}</AuctionPrimaryButton>
              </div>
            )}
          </div>
        )}

        {stage.kind === 'table' && <RoundOverBanner tournament={tournament} matchday={stage.matchday} />}
        {/* Between the two rounds (after the banner above) is where the transfer window goes. */}
        {stage.kind === 'table' && (
          <LeagueTable state={state} table={table} selfSeatId={self} finalists={stage.matchday === matchdays} through={hasSemis ? 4 : 2} form={formAfter(tournament, stage.matchday)} />
        )}
        {stage.kind === 'table' && table.filter((row) => winStreak(formAfter(tournament, stage.matchday)[row.seatId]) >= 3).map((row) => (
          <p key={row.seatId} className="text-center text-sm text-brand-yellow" style={poppins}>
            🔥 {t('auction2.winsInARow', { name: seatOf(state, row.seatId)?.displayName ?? '', count: winStreak(formAfter(tournament, stage.matchday)[row.seatId]) })}
          </p>
        ))}
        {stage.kind === 'table' && stage.matchday === matchdays && (
          <p className="text-center text-sm text-white/70" style={poppins}>{t(hasSemis ? 'auction2.semifinalists' : 'auction2.finalists')}</p>
        )}
      </div>
    </AuctionScreen>
  );
}

/** The game the viewer is not watching, as a live score line. */
function OtherMatch({ state, fixture, score, script, pitch = true, elapsedMs, speed, stageStartedAt, serverOffsetMs }: {
  /** Draw the game's own small pitch under the score. */
  pitch?: boolean;
  state: Auction2State;
  fixture: Auction2Fixture;
  score: { home: number; away: number };
  script: MatchScript | null;
  /** At normal speed, like the script. */
  elapsedMs: number;
  speed: number;
  stageStartedAt: number;
  serverOffsetMs: number;
}) {
  const { t } = useLocale();
  // The same replay the two managers in it are watching, on its own clock.
  const getElapsedMs = useCallback(() => (Date.now() + serverOffsetMs - stageStartedAt) * speed, [serverOffsetMs, stageStartedAt, speed]);
  const colors = useMemo<[string, string]>(
    () => [colorOfSeat(state, fixture.homeSeatId), colorOfSeat(state, fixture.awaySeatId)],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [fixture.fixtureId]
  );
  const clock = script ? clockAt(script, elapsedMs) : null;
  // The scorer shown is the latest goal already counted in the score, so the two never disagree.
  const counted = score.home + score.away;
  const last = counted > 0
    ? [...fixture.goals].sort((a, b) => a.minute - b.minute)[Math.min(counted, fixture.goals.length) - 1]
    : undefined;
  const dot = (seatId: string) => <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: colorOfSeat(state, seatId) }} aria-hidden="true" />;
  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-2xl bg-black/30 px-3 py-2 text-xs text-white" style={poppins}>
      <span className="flex w-full items-center justify-between text-xs text-white/70">
        <span>{t('auction2.otherMatch')}</span>
        {clock && <span className="tabular-nums">{clock.fullTime ? t('auction2.fullTime') : clock.extra ? `${Math.floor(clock.minute)}+${clock.extra}'` : `${Math.floor(clock.minute)}'`}</span>}
      </span>
      <span className="flex min-w-0 flex-1 items-center justify-end gap-1.5"><span className="truncate">{seatOf(state, fixture.homeSeatId)?.displayName}</span>{dot(fixture.homeSeatId)}</span>
      <span className="scoreline shrink-0 rounded-md bg-line/50 px-2 py-0.5 tabular-nums">{score.home} – {score.away}</span>
      <span className="flex min-w-0 flex-1 items-center gap-1.5">{dot(fixture.awaySeatId)}<span className="truncate">{seatOf(state, fixture.awaySeatId)?.displayName}</span></span>
      {last && <span className="w-full truncate text-center text-xs text-white/70">{last.minute}&apos; {last.scorerName}</span>}
      {script && pitch && <MatchPitch script={script} colors={colors} getElapsedMs={getElapsedMs} className="mt-1 w-full" />}
    </div>
  );
}

/** What is riding on a league match: the first meeting's score and who wants revenge, or a place in the final. */
function MatchNote({ state, tournament, fixture, quit }: { state: Auction2State; tournament: Auction2Tournament; fixture: Auction2Fixture; quit: ReadonlySet<string> }) {
  const { t } = useLocale();
  const first = firstMeetingOf(tournament, fixture);
  const name = (seatId: string) => seatOf(state, seatId)?.displayName ?? '';
  const loser = first && first.winnerSeatId ? (first.winnerSeatId === first.homeSeatId ? first.awaySeatId : first.homeSeatId) : null;
  if (!first && !finalOnTheLine(tournament, fixture, quit)) return null;
  return (
    <>
      {finalOnTheLine(tournament, fixture, quit) && <span className="block">{t('auction2.finalOnTheLine')}</span>}
      {first && (
        <span className="block">
          {loser ? t('auction2.rematchRevenge', { name: name(loser) }) : t('auction2.rematchDecider')}
          <span className="text-white/70"> · {t('auction2.firstMeeting')}: {name(first.homeSeatId)} {first.homeGoals}–{first.awayGoals} {name(first.awaySeatId)}</span>
        </span>
      )}
    </>
  );
}

/** The tournament in numbers: each manager's totals, the records, and the leading players. */
function TournamentNumbers({ state, tournament, selfSeatId }: { state: Auction2State; tournament: Auction2Tournament; selfSeatId: string | null }) {
  const { t } = useLocale();
  const numbers = tournamentStats(tournament);
  const nameOf = (seatId: string) => seatOf(state, seatId)?.displayName ?? '';
  const scoreline = (fixture: Auction2Fixture | null) => (fixture ? `${nameOf(fixture.homeSeatId)} ${fixture.homeGoals}–${fixture.awayGoals} ${nameOf(fixture.awaySeatId)}` : '—');
  const players = tournament.awards?.players ?? [];
  const top = (value: (row: Auction2AwardRow) => number) => [...players].filter((row) => value(row) > 0).sort((a, b) => value(b) - value(a) || b.averageRating - a.averageRating).slice(0, 5);
  const list = (title: string, rows: Auction2AwardRow[], value: (row: Auction2AwardRow) => string) => rows.length > 0 && (
    <div className="rounded-2xl bg-black/30 p-3">
      <p className="mb-1.5 text-xs text-brand-yellow">{title}</p>
      <ol className="flex flex-col gap-1">
        {rows.map((row, index) => (
          <li key={row.footballerId} className="flex items-center gap-2 text-xs text-white">
            <span className="w-4 shrink-0 tabular-nums text-white/70">{index + 1}</span>
            <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: colorOfSeat(state, row.seatId) }} aria-hidden="true" />
            <span className="min-w-0 flex-1 truncate">{row.name}</span>
            <span className="shrink-0 tabular-nums">{value(row)}</span>
          </li>
        ))}
      </ol>
    </div>
  );
  const fact = (label: string, value: string) => (
    <div className="rounded-2xl bg-black/30 px-3 py-2">
      <p className="text-xs text-white/70">{label}</p>
      <p className="truncate text-sm text-white">{value}</p>
    </div>
  );
  const columns: [string, (row: (typeof numbers.teams)[number]) => string][] = [
    [t('auction2.played'), (row) => `${row.played}`],
    [t('auction2.statGoalsFor'), (row) => `${row.goalsFor}`],
    [t('auction2.statGoalsAgainst'), (row) => `${row.goalsAgainst}`],
    [t('auction2.statXg'), (row) => row.expectedGoals.toFixed(1)],
    [t('auction2.statShots'), (row) => `${row.shots}`],
    [t('auction2.statOnTarget'), (row) => `${row.shotsOnTarget}`],
    [t('auction2.statPossession'), (row) => `${row.possession}%`],
    [t('auction2.statCleanSheets'), (row) => `${row.cleanSheets}`],
    [t('auction2.statYellowCards'), (row) => `${row.yellowCards}`],
  ];
  return (
    <section className="flex flex-col gap-2" style={poppins}>
      <h2 className="text-center text-sm text-white">{t('auction2.tournamentStats')}</h2>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {fact(t('auction2.statTotalGoals'), `${numbers.totalGoals}`)}
        {fact(t('auction2.statGoalsPerMatch'), (numbers.matches ? numbers.totalGoals / numbers.matches : 0).toFixed(1))}
        {fact(t('auction2.statBiggestWin'), scoreline(numbers.biggestWin))}
        {fact(t('auction2.statMostGoalsMatch'), scoreline(numbers.mostGoals))}
      </div>
      <div className="overflow-x-auto rounded-2xl bg-black/30">
        <table className="w-full min-w-[520px] text-left text-xs text-white">
          <thead>
            <tr className="text-xs text-white/70">
              <th scope="col" className="px-3 py-2 font-normal">{t('auction2.manager')}</th>
              {columns.map(([label]) => <th key={label} scope="col" className="px-1.5 py-2 text-right font-normal leading-tight">{label}</th>)}
            </tr>
          </thead>
          <tbody>
            {numbers.teams.map((row) => (
              <tr key={row.seatId} className={`border-t border-line ${row.seatId === selfSeatId ? 'bg-brand-yellow/10' : ''}`}>
                <td className="max-w-28 truncate px-3 py-2">{nameOf(row.seatId)}</td>
                {columns.map(([label, value]) => <td key={label} className="px-1.5 py-2 text-right tabular-nums">{value(row)}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="grid gap-2 sm:grid-cols-3">
        {list(t('auction2.awardTopScorer'), top((row) => row.goals), (row) => `${row.goals}`)}
        {list(t('auction2.awardTopAssists'), top((row) => row.assists), (row) => `${row.assists}`)}
        {list(t('auction2.bestRated'), [...players].filter((row) => row.games >= 3).sort((a, b) => b.averageRating - a.averageRating).slice(0, 5), (row) => row.averageRating.toFixed(1))}
      </div>
    </section>
  );
}

function Awards({ state, tournament }: { state: Auction2State; tournament: Auction2Tournament }) {
  const { t } = useLocale();
  const awards = tournament.awards;
  if (!awards) return null;
  const footballer = (row: Auction2AwardRow) => {
    const squad = seatOf(state, row.seatId)?.squad;
    return squad ? Object.values(squad).flat().find((player) => player.id === row.footballerId) ?? null : null;
  };
  const card = (label: string, row: Auction2AwardRow | null, value: string, index: number) => {
    if (!row) return null;
    const player = footballer(row);
    return (
      <motion.li
        key={label}
        initial={{ opacity: 0, y: 18, scale: 0.94 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ delay: 0.9 + index * 0.3 }}
        className="flex flex-col items-center gap-1.5 rounded-2xl bg-surface px-2 pb-3 pt-3 text-center"
        style={poppins}
      >
        <p className="text-xs leading-tight text-brand-yellow">{label}</p>
        <div className="relative">
          {player
            ? <FootballerPhoto footballer={player} size={72} className="ring-2 ring-brand-yellow/60" />
            : <span className="block size-[72px] rounded-full bg-line/50" />}
          <span className="absolute -bottom-1 -right-1"><PositionBadge position={row.positionGroup} small /></span>
        </div>
        <p className="max-w-full truncate text-sm text-white">{row.name}</p>
        <p className="flex max-w-full items-center gap-1.5 text-xs text-white/70">
          <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: colorOfSeat(state, row.seatId) }} aria-hidden="true" />
          <span className="truncate">{seatOf(state, row.seatId)?.displayName}</span>
        </p>
        <p className="rounded-full bg-brand-yellow px-3 py-0.5 text-sm tabular-nums text-black">{value}</p>
      </motion.li>
    );
  };
  return (
    <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {card(t('auction2.awardMvp'), awards.mvp, t('auction2.averageRating', { rating: awards.mvp?.averageRating.toFixed(1) ?? '' }), 0)}
      {card(t('auction2.awardTopScorer'), awards.topScorer, t('auction2.goalsCount', { count: awards.topScorer?.goals ?? 0 }), 1)}
      {card(t('auction2.awardTopAssists'), awards.topAssister, t('auction2.assistsCount', { count: awards.topAssister?.assists ?? 0 }), 2)}
      {card(t('auction2.awardGoldenGlove'), awards.goldenGlove, t('auction2.cleanSheetsCount', { count: awards.goldenGlove?.cleanSheets ?? 0 }), 3)}
    </ul>
  );
}

function FixtureCard({
  state,
  fixture,
  minute,
  selfSeatId,
  showPenalties = false,
  big = false,
}: {
  state: Auction2State;
  fixture: Auction2Fixture;
  minute: number;
  selfSeatId: string | null;
  showPenalties?: boolean;
  big?: boolean;
}) {
  const { t } = useLocale();
  const home = seatOf(state, fixture.homeSeatId);
  const away = seatOf(state, fixture.awaySeatId);
  const score = scoreAtMinute(fixture, minute);
  const fullTime = minute >= 90;
  const goals = fixture.goals.filter((goal) => goal.minute <= minute);
  const name = (seatId: string, fallback: string | undefined) => (
    <span className={`min-w-0 flex-1 truncate pb-[0.25em] -mb-[0.25em] ${seatId === selfSeatId ? 'text-brand-yellow' : 'text-white'} ${big ? 'text-base sm:text-lg' : 'text-sm'}`} style={poppins}>
      {fallback ?? ''}
    </span>
  );
  return (
    <div className="rounded-2xl bg-black/40 p-4">
      <div className="flex items-center gap-3">
        <span className="flex min-w-0 flex-1 justify-end text-right">{name(fixture.homeSeatId, home?.displayName)}</span>
        <span className={`scoreline shrink-0 rounded-xl bg-line/50 px-3 py-1 tabular-nums text-white ${big ? 'text-3xl' : 'text-xl'}`} style={poppins} aria-live="polite">
          {score.home} – {score.away}
        </span>
        <span className="flex min-w-0 flex-1">{name(fixture.awaySeatId, away?.displayName)}</span>
      </div>
      <p className="mt-2 text-center text-xs tabular-nums text-white/70" style={poppins}>
        {fullTime ? t('auction2.fullTime') : `${minute}'`}
        {fullTime && showPenalties && fixture.penalties && (
          <span className="ml-2 text-brand-yellow">
            {t('auction2.penalties', { home: fixture.penalties.home, away: fixture.penalties.away })}
          </span>
        )}
      </p>
      <ul className="mt-2 flex min-h-10 flex-col gap-0.5">
        {goals.map((goal) => (
          <li
            key={`${goal.minute}-${goal.seatId}`}
            className={`flex text-xs text-white/70 ${goal.seatId === fixture.homeSeatId ? 'justify-start' : 'justify-end'}`}
            style={poppins}
          >
            {goal.minute}&apos; {goal.scorerName}
          </li>
        ))}
      </ul>
    </div>
  );
}

function LeagueTable({
  state,
  table,
  selfSeatId,
  finalists,
  through: places = 2,
  form,
}: {
  state: Auction2State;
  table: Auction2TableRow[];
  selfSeatId: string | null;
  /** Mark the top `through` (two, or four with semi-finals) as going through. */
  finalists: boolean;
  through?: number;
  /** Results so far per side, oldest first: shown as the last five. */
  form?: Record<string, FormResult[]>;
}) {
  const { t } = useLocale();
  // The leaderboard's own look: labels over a green-bordered board, #rank, the manager's full-body card, his name in capitals.
  // Form sits under each name, so its dots start at the same place on every row.
  const columns = 'grid grid-cols-[2.5rem_minmax(0,1fr)_1.75rem_2.25rem_2.5rem] items-center gap-2';
  return (
    <div role="table" style={poppins}>
      <div role="row" className={`${columns} px-3 pb-2 text-xs font-black text-white/50`}>
        <span role="columnheader" className="text-center">#</span>
        <span role="columnheader">{t('auction2.manager')}{form ? ` · ${t('auction2.form')}` : ''}</span>
        <span role="columnheader" className="text-center">{t('auction2.played')}</span>
        <span role="columnheader" className="text-center">{t('auction2.goalDifference')}</span>
        <span role="columnheader" className="text-center">{t('auction2.points')}</span>
      </div>
      <div className="overflow-hidden rounded-xl bg-surface">
        <div className="divide-y divide-line">
          {table.map((row) => {
            const seat = seatOf(state, row.seatId);
            const difference = row.goalsFor - row.goalsAgainst;
            const mine = row.seatId === selfSeatId;
            const through = finalists && row.position <= places;
            const results = (form?.[row.seatId] ?? []).slice(-5);
            const text = finalists && !through ? 'text-white/70' : 'text-white';
            return (
              <motion.div
                key={row.seatId}
                role="row"
                layout
                transition={{ type: 'spring', stiffness: 260, damping: 26 }}
                className={`relative ${columns} px-3 py-2 ${mine ? 'bg-raised' : ''}`}
              >
                {/* Through to the final: a yellow bar on the left. The others' text fades; their figures and form stay clear. */}
                {through && <span className="absolute inset-y-2 left-1 w-1 rounded-full bg-brand-yellow" aria-hidden="true" />}
                <span role="cell" className={`text-center text-xl tabular-nums ${text}`} style={{ ...poppins, fontWeight: 700 }}>#{row.position}</span>
                <span role="cell" className="flex min-w-0 items-center gap-2.5">
                  {seat && <SeatFigure small seat={seat} />}
                  <span className="flex min-w-0 flex-col gap-1.5">
                    <span className={`truncate pb-[0.25em] -mb-[0.25em] text-sm ${text}`} style={{ ...poppins, fontWeight: 700 }}>{seat?.displayName ?? ''}</span>
                    {form && (
                      <span className="flex h-[18px] w-fit items-center gap-1 rounded-full bg-black/75 px-1.5" role={results.length ? 'img' : undefined} aria-label={results.join(' ') || undefined}>
                        {results.map((result, index) => (
                          <span
                            key={index}
                            className={`size-2.5 shrink-0 rounded-full ${result === 'W' ? 'bg-brand-green' : result === 'D' ? 'bg-white/45' : 'bg-tictactoe'}`}
                          />
                        ))}
                      </span>
                    )}
                  </span>
                </span>
                <span role="cell" className={`text-center text-sm tabular-nums ${text}`}>{row.played}</span>
                <span role="cell" className={`text-center text-sm tabular-nums ${text}`}>{difference > 0 ? `+${difference}` : difference}</span>
                <span role="cell" className={`text-center text-lg tabular-nums ${text}`} style={{ ...poppins, fontWeight: 700 }}>{row.points}</span>
              </motion.div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
