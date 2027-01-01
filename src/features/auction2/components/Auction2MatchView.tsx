'use client';

import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Star } from 'lucide-react';
import { useLocale } from '@/contexts/LocaleContext';
import type { AvatarCustomization } from '@/types/game';
import { poppins } from '@/features/auction/constants/auction.constants';
import { randomBotAvatar } from '@/features/auction/data/botAvatars';
import { MOMENT_TIMING, hasMoment, pickMoment } from '@/features/zone-match/dark-arts/moments';
import { MomentTheatre } from '@/features/zone-match/dark-arts/host/MomentTheatre';
import { useSceneKit } from '@/features/zone-match/dark-arts/host/useSceneKit';
import { useGameSounds } from '@/lib/sounds/useGameSounds';
import { fadeOutSfx, preloadSfx } from '@/lib/sounds/gameSounds';
import { buildMatchScript, clockAt, kickOutcome, kickoffMsOf, KICKOFF_MS, penaltyGivenAt, redShownAt, scoreAt, shootoutClock, shootoutRows, SHOOTOUT_INTRO_MS, statAt, tacticsAt, underReview, VAR_GOAL_CALL, VAR_VERDICT, walksOff, type SimTeam } from '../matchSim';
import { playedMs, SPECTACULAR_STYLES } from '../logic';
import { lineBySlot } from '../positions';
import type { Auction2Fixture, Auction2GoalStyle, Auction2MatchEvent, Auction2MatchStats, Auction2Odds, Auction2Seat, Auction2State, PositionGroup } from '../types';
import { FullTimeLine, KickoffTactics, TacticIcon, TacticsStrip, tacticWorked, type MatchTactics } from './Auction2MatchTactics';
import { tacticLabel } from './Auction2SetupScreens';
import { MatchPitch, TEAM_COLORS } from './MatchPitch';

type Translate = ReturnType<typeof useLocale>['t'];

const ORDER: PositionGroup[] = ['GK', 'DEF', 'MID', 'FWD'];

/** The eleven of a seat as the server fielded them (academy fill-ins included). */
export function teamOf(fixture: Auction2Fixture, seat: Auction2Seat | null, seatId: string, required: Record<PositionGroup, number>): SimTeam {
  // Left-back on the left: each line in the order of its slots. The away side attacks the other way, so its left is the far touchline.
  const flip = seatId === fixture.awaySeatId ? -1 : 1;
  const slotOf = new Map(ORDER.flatMap((position) => (seat?.squad[position] ?? []).map((footballer, at) => [footballer.id, footballer.slotIndex ?? at] as const)));
  const fielded = (fixture.players ?? []).filter((player) => player.seatId === seatId)
    .map((player, at) => ({ player, at }))
    .sort((a, b) => flip * ((slotOf.get(a.player.footballerId) ?? 99) - (slotOf.get(b.player.footballerId) ?? 99)) || a.at - b.at)
    .map((entry) => entry.player);
  if (fielded.length > 0) {
    return {
      seatId,
      players: ORDER.flatMap((position) => fielded.filter((player) => player.positionGroup === position)
        .map((player) => ({ id: player.footballerId, name: player.name, position }))),
    };
  }
  return {
    seatId,
    players: ORDER.flatMap((position) => {
      const line: (Auction2Seat['squad'][PositionGroup][number] | null)[] = seat ? lineBySlot(seat, position, required[position]) : Array.from({ length: required[position] }, () => null);
      // Ids of empty slots keep their place in the line, whichever way it is laid out.
      const players = line.map((footballer, index) => ({ id: footballer?.id ?? `${seatId}-${position}-${index}`, name: footballer?.name ?? '', position }));
      return flip < 0 ? players.reverse() : players;
    }),
  };
}

/** What both managers played. An older server does not say it with the match: then it is what each seat plays now. */
export function tacticsOf(fixture: Auction2Fixture, home: Auction2Seat | null, away: Auction2Seat | null): Auction2Fixture['tactics'] {
  return fixture.tactics ?? (home?.tactic && away?.tactic ? { home: home.tactic, away: away.tactic } : undefined);
}

export function colorOfSeat(state: Auction2State, seatId: string): string {
  const index = state.seats.findIndex((seat) => seat.seatId === seatId);
  return TEAM_COLORS[(index < 0 ? 0 : index) % TEAM_COLORS.length];
}

/** 67', or 90+3' in added time. */
export const minuteText = (event: { minute: number; extra?: number }) => (event.extra ? `${event.minute}+${event.extra}'` : `${event.minute}'`);

const STYLE_KEY = {
  bicycle: 'auction2.styleBicycle', solo: 'auction2.styleSolo', chip: 'auction2.styleChip', screamer: 'auction2.styleScreamer',
  header: 'auction2.styleHeader', keeper_error: 'auction2.styleKeeperError', scramble: 'auction2.styleScramble',
  volley: 'auction2.styleVolley', curler: 'auction2.styleCurler', panenka: 'auction2.stylePanenka', top_corner: 'auction2.styleTopCorner',
} as const satisfies Record<Auction2GoalStyle, string>;
/** A newer server can name a kind of goal this page has never heard of: then it is simply a goal. */
const styleKey = (event: Auction2MatchEvent) => (event.style && event.style in STYLE_KEY ? STYLE_KEY[event.style] : null);

/** What kind of goal it was, when it was anything out of the ordinary. */
export function goalTag(t: Translate, event: Auction2MatchEvent): string | null {
  const key = styleKey(event);
  if (key) return t(key);
  return event.deflected ? t('auction2.styleDeflected') : null;
}

const VAR_REASONS = ['offside', 'handball', 'foul'] as const;

function checkText(t: Translate, reason: NonNullable<Auction2MatchEvent['reason']>): string {
  return t(reason === 'offside' ? 'auction2.varPossibleOffside' : reason === 'handball' ? 'auction2.varPossibleHandball' : 'auction2.varPossibleFoul');
}

function reasonText(t: Translate, reason: NonNullable<Auction2MatchEvent['reason']>): string {
  return t(reason === 'offside' ? 'auction2.varOffside' : reason === 'handball' ? 'auction2.varHandball' : 'auction2.varFoul');
}

export function eventText(t: Translate, event: Auction2MatchEvent): string {
  const values = { player: event.playerName, other: event.otherName ?? '' };
  if (event.type === 'disallowed') return t('auction2.evDisallowed', values);
  if (event.type === 'red') return t(event.second ? 'auction2.evSecondYellow' : 'auction2.evRed', values);
  if (event.type === 'goal' && event.ownGoal) return t('auction2.evOwnGoal', values);
  if (event.how === 'penalty' && event.type === 'save' && event.otherName) return t('auction2.evPenaltySaved', values);
  if (event.how === 'penalty' && (event.type === 'save' || event.type === 'miss')) return t('auction2.evPenaltyMissed', values);
  if (event.type === 'goal' && event.keeperUp) return t('auction2.evGoalKeeper', values);
  if (event.type === 'goal') {
    const key = event.how === 'penalty' ? 'auction2.evGoalPenalty'
      : event.how === 'free_kick' ? 'auction2.evGoalFreeKick'
        : event.how === 'corner' ? 'auction2.evGoalCorner'
          : event.how === 'long_shot' ? 'auction2.evGoalLong' : 'auction2.evGoal';
    return t(key, values);
  }
  if (event.type === 'save') return t(event.otherName ? 'auction2.evSave' : 'auction2.evSaveNoKeeper', values);
  if (event.type === 'miss') return t(event.how === 'free_kick' ? 'auction2.evMissFreeKick' : 'auction2.evMiss', values);
  if (event.type === 'block') return t('auction2.evBlock', values);
  if (event.type === 'woodwork') return t('auction2.evWoodwork', values);
  if (event.type === 'corner') return t('auction2.evCorner', values);
  if (event.type === 'offside') return t('auction2.evOffside', values);
  return t('auction2.evYellow', values);
}

/** How it ended, for whoever is watching: his own goals first when he played, the winner's otherwise. */
function resultOf(t: Translate, fixture: Auction2Fixture, home: Auction2Seat | null, away: Auction2Seat | null, selfSeatId: string | null, onPenalties: boolean): { title: string; score: string; tone: 'won' | 'lost' | 'other' } {
  const goals = onPenalties && fixture.penalties ? fixture.penalties : { home: fixture.homeGoals, away: fixture.awayGoals };
  const winner = goals.home > goals.away ? fixture.homeSeatId : goals.home < goals.away ? fixture.awaySeatId : null;
  const line = (first: number, second: number) => `${first}–${second}`;
  const mine = selfSeatId === fixture.homeSeatId ? line(goals.home, goals.away) : selfSeatId === fixture.awaySeatId ? line(goals.away, goals.home) : null;
  if (winner === null) return { title: t('auction2.ftDraw'), score: line(goals.home, goals.away), tone: 'other' };
  if (mine !== null) return winner === selfSeatId ? { title: t('auction2.ftWon'), score: mine, tone: 'won' } : { title: t('auction2.ftLost'), score: mine, tone: 'lost' };
  return { title: t('auction2.ftOtherWon', { name: (winner === fixture.homeSeatId ? home : away)?.displayName ?? '' }), score: line(Math.max(goals.home, goals.away), Math.min(goals.home, goals.away)), tone: 'other' };
}

/** The ball is in the net this long before the scorer's manager starts on the other one (ms). */
const GOAL_SCENE_AFTER_MS = 300;

interface Auction2MatchViewProps {
  /** Told the score as it stands whenever it changes: what the live table counts. */
  onScore?: (home: number, away: number) => void;
  /** A line under the scoreboard: what is riding on this match. */
  note?: ReactNode;
  state: Auction2State;
  fixture: Auction2Fixture;
  /** Length of the stage this match is replayed in, at normal speed. */
  stageMs: number;
  /** The half-time break in the middle of this match, on top of its length: real time, never sped up. */
  halfTimeMs?: number;
  /** The crowd is heard: not for the second of two matches shown at once. */
  crowd?: boolean;
  /** How many times faster it plays (a friendly table's host). */
  speed?: number;
  /** Server time (epoch ms) the stage began. */
  stageStartedAt: number;
  /** Server time now; re-rendered a few times a second for the board. The pitch reads its own clock. */
  now: number;
  serverOffsetMs: number;
  selfSeatId: string | null;
  selfCustomization?: AvatarCustomization | null;
  /** The penalty shootout after this match, once it has begun: played on the same pitch. */
  shootout?: { startedAt: number; durationMs: number } | null;
}

/** One match, live: scoreboard, pitch, commentary and the numbers as they build. */
export function Auction2MatchView({ state, fixture, stageMs, speed = 1, stageStartedAt, now, serverOffsetMs, selfSeatId, selfCustomization = null, shootout = null, onScore, note, halfTimeMs = 0, crowd = true }: Auction2MatchViewProps) {
  const { t } = useLocale();
  const { playSfx } = useGameSounds();
  const home = state.seats.find((seat) => seat.seatId === fixture.homeSeatId) ?? null;
  const away = state.seats.find((seat) => seat.seatId === fixture.awaySeatId) ?? null;
  const played = tacticsOf(fixture, home, away);
  const script = useMemo(() => buildMatchScript(
    { ...fixture, tactics: played },
    [teamOf(fixture, home, fixture.homeSeatId, home?.required ?? state.required), teamOf(fixture, away, fixture.awaySeatId, away?.required ?? state.required)],
    stageMs, { halfTime: halfTimeMs > 0 }
    // The squads are fixed once the tournament starts; the fixture identifies the match. The team talk can
    // replay the rest of the league under the same fixture ids, so a revised tournament is a new script.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  ), [fixture.fixtureId, fixture.firstHalfOnly, stageMs, halfTimeMs, state.tournamentRevised, state.tournamentRevisions, played?.home, played?.away]);
  const colors = useMemo<[string, string]>(
    () => [colorOfSeat(state, fixture.homeSeatId), colorOfSeat(state, fixture.awaySeatId)],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [fixture.fixtureId]
  );
  // The match's own clock: at normal speed, and standing still during the break.
  const elapsedAt = useCallback((at: number) => playedMs(at - stageStartedAt, stageMs / speed, halfTimeMs) * speed, [stageStartedAt, stageMs, speed, halfTimeMs]);
  const getElapsedMs = useCallback(() => elapsedAt(Date.now() + serverOffsetMs), [elapsedAt, serverOffsetMs]);

  const elapsed = elapsedAt(now);
  const clock = clockAt(script, elapsed);
  const score = scoreAt(script, fixture, elapsed);
  useEffect(() => { onScore?.(score.home, score.away); }, [onScore, score.home, score.away]);
  const shown = script.timeline.filter((entry) => entry.atMs <= elapsed);
  const latest = shown[shown.length - 1] ?? null;
  const fresh = latest && elapsed - latest.atMs < 3200 && !clock.fullTime ? latest : null;
  // The video referee: from the moment the ball is in until the highlight ends, first the wait, then the verdict.
  const reviewed = clock.highlight && underReview(clock.highlight.event) && clock.into >= clock.highlight.buildMs + clock.highlight.shotMs ? clock.highlight : null;
  const reviewAt = reviewed ? (clock.into - reviewed.buildMs - reviewed.shotMs) / reviewed.afterMs : 0;
  const review = reviewed && !shootout ? {
    event: reviewed.event,
    // The ball is in and the goal is called; then the referee stops the game for the screen; then his decision.
    stage: reviewAt < VAR_GOAL_CALL ? 'goal' as const : reviewAt < VAR_VERDICT ? 'check' as const : 'verdict' as const,
    stands: reviewed.event.type === 'goal',
    // A goal that stands was still looked at for something.
    reason: reviewed.event.reason ?? VAR_REASONS[reviewed.event.minute % VAR_REASONS.length],
  } : null;
  // His decision is told by the card: the line at the foot of the pitch must not get there first.
  const decisionPending = review !== null && (review.stage !== 'verdict' || (reviewAt - VAR_VERDICT) * (reviewed?.afterMs ?? 0) < 700);
  // The moments worth a headline: a hat-trick, a goal at the death, a goal to remember.
  const freshGoal = fresh && fresh.event.type === 'goal' ? fresh.event : null;
  const lead = freshGoal ? (freshGoal.seatId === fixture.homeSeatId ? score.home - score.away : score.away - score.home) : 0;
  const headline = !freshGoal ? null
    : !freshGoal.ownGoal && freshGoal.playerId && shown.filter((entry) => entry.event.type === 'goal' && !entry.event.ownGoal && entry.event.playerId === freshGoal.playerId).length === 3 ? t('auction2.hatTrick')
      : freshGoal.minute >= 88 && lead === 1 ? t('auction2.lateWinner')
        : freshGoal.minute >= 88 && lead === 0 ? t('auction2.lateEqualiser')
          : styleKey(freshGoal) && SPECTACULAR_STYLES.includes(freshGoal.style!) ? `${t(styleKey(freshGoal)!)}!` : null;
  // The goal came out of the tactic that beats the other side's: said there and then.
  const madeBy = freshGoal && freshGoal.tactic && !freshGoal.ownGoal ? freshGoal.tactic : null;
  // A sending-off changes the match: it takes the whole screen from the moment the card is up.
  const sending = clock.highlight?.event.type === 'red' && !shootout && elapsed >= redShownAt(clock.highlight) ? clock.highlight : null;
  const sentOff = (seatId: string) => shown.filter((entry) => entry.event.type === 'red' && entry.event.seatId === seatId).length;
  const menLeft = (seatId: string) => script.teams[seatId === fixture.homeSeatId ? 0 : 1].players.length - sentOff(seatId);
  const inPlay = tacticsAt(script, clock.half > 0 ? 90 : clock.minute);
  const tactics: MatchTactics | null = inPlay ? [
    { seat: home, tactic: inPlay[0], color: colors[0], self: fixture.homeSeatId === selfSeatId, changed: clock.half > 0 && script.tactics?.[0] !== inPlay[0] },
    { seat: away, tactic: inPlay[1], color: colors[1], self: fixture.awaySeatId === selfSeatId, changed: clock.half > 0 && script.tactics?.[1] !== inPlay[1] },
  ] : null;
  // A penalty: the whistle goes and the word stays up until everybody is out of the box.
  const spotKick = clock.highlight && clock.highlight.leadMs > 0 && !shootout ? clock.highlight : null;
  const penaltyUp = spotKick !== null && elapsed >= penaltyGivenAt(spotKick) && clock.into < spotKick.leadMs + 250;
  const penaltyKey = penaltyUp ? `${spotKick.event.minute}-${spotKick.event.seatId}` : null;
  // The stand rises while an attack is on its way, and hushes once the ball has been struck.
  const attackKey = clock.highlight && clock.highlight.event.type !== 'red' && !shootout && clock.into >= clock.highlight.leadMs && clock.into < clock.highlight.buildMs + clock.highlight.shotMs * 0.7
    ? `${script.highlights.indexOf(clock.highlight)}` : null;
  useEffect(() => { if (crowd) preloadSfx('crowdBuild', 'crowdGroan', 'crowdPenalty'); }, [crowd]);
  useEffect(() => {
    if (!attackKey || !crowd) return;
    playSfx('crowdBuild');
    return () => fadeOutSfx('crowdBuild');
  }, [attackKey, crowd, playSfx]);
  useEffect(() => {
    if (!penaltyKey) return;
    playSfx('whistle');
    if (crowd) playSfx('crowdPenalty');
  }, [penaltyKey, crowd, playSfx]);
  const liningUp = clock.kickoff !== undefined && elapsed >= 0;
  const sendingKey = sending ? `${sending.event.minute}-${sending.event.seatId}` : null;
  useEffect(() => { if (sendingKey) playSfx('whistle'); }, [sendingKey, playSfx]);
  const freshKey = fresh ? `${fresh.event.minute}-${fresh.event.extra ?? 0}-${fresh.event.type}-${fresh.event.seatId}` : null;
  const freshType = fresh?.event.type ?? null;
  const freshOwn = fresh?.event.ownGoal === true;
  useEffect(() => {
    if (!freshKey) return;
    if (freshType === 'goal') playSfx(freshOwn ? 'codenamesOwnGoal' : 'draftGoal');
    else if (freshType === 'disallowed') playSfx('whistle');
    // So close: the whole stand groans.
    if (crowd && (freshType === 'miss' || freshType === 'woodwork' || freshType === 'save' || freshType === 'disallowed')) playSfx('crowdGroan');
  }, [freshKey, freshType, freshOwn, crowd, playSfx]);
  // A goal the scorer's manager has a celebration for: its stage is set while the move is built up, and it plays over the
  // pitch once the ball is in. Never for an own goal or one the video referee looks at, nor when the replay runs too fast.
  const still = useReducedMotion();
  const kit = useSceneKit(!still && hasMoment([home?.moments, away?.moments], 'auctionGoal'));
  const coming = clock.highlight;
  const goalAt = coming ? coming.startMs + coming.buildMs + coming.shotMs + GOAL_SCENE_AFTER_MS : 0;
  const scorerSeat = coming?.event.seatId === fixture.homeSeatId ? home : away;
  const beatenSeat = scorerSeat === home ? away : home;
  const after = coming ? scoreAt(script, fixture, goalAt) : score;
  const goalScore: [number, number] = scorerSeat === home ? [after.home, after.away] : [after.away, after.home];
  // (By its place in the match: one side can score twice in the same added minute.)
  const goalKey = coming ? `${fixture.fixtureId}:${script.highlights.indexOf(coming)}:${coming.event.seatId}` : '';
  const goalArt = kit && coming && coming.event.type === 'goal' && !coming.event.ownGoal && !underReview(coming.event) && !shootout
    && (coming.afterMs - GOAL_SCENE_AFTER_MS) / speed >= 1200 ? pickMoment(scorerSeat?.moments, 'auctionGoal', goalKey) : null;
  const [celebrated, setCelebrated] = useState('');
  const celebrating = goalArt !== null && celebrated !== goalKey && elapsed >= goalAt;
  const manager = (seat: Auction2Seat | null) => ({
    name: seat?.displayName ?? '', color: colors[seat === home ? 0 : 1],
    look: (seat?.avatarCustomization as AvatarCustomization | null) ?? (seat && seat.seatId === selfSeatId ? selfCustomization : null) ?? randomBotAvatar(seat?.seatId ?? ''),
  });
  const inForm = (fixture.inForm ?? []).map((id) => script.teams.flatMap((team) => team.players).find((player) => player.id === id)?.name.split(' ').slice(-1)[0]).filter(Boolean);
  const added = fixture.addedTime;
  const motm = clock.fullTime ? fixture.players?.find((player) => player.footballerId === fixture.manOfTheMatchId) ?? null : null;
  const minute = Math.floor(clock.minute);

  // Penalties: same pitch, same players. The board counts the kicks as they are decided.
  const kicks = useMemo(() => fixture.shootout ?? [], [fixture.shootout]);
  const shootoutStartedAt = shootout?.startedAt ?? null;
  const shootoutMs = shootout?.durationMs ?? 0;
  const pitchShootout = useMemo(() => (shootoutStartedAt === null ? null : {
    kicks, totalMs: shootoutMs, getElapsedMs: () => Date.now() + serverOffsetMs - shootoutStartedAt,
  }), [kicks, serverOffsetMs, shootoutMs, shootoutStartedAt]);
  const pens = shootout ? shootoutClock(kicks.length, now - shootout.startedAt, shootout.durationMs) : null;
  // Little of the stage is left once the last kick is in: the board waits for a third of that, however fast the shootout is played.
  const boardDelay = shootout ? Math.min(1.2, (shootout.durationMs * 0.02) / 1000) : 0;
  const pensElapsed = shootout ? now - shootout.startedAt : 0;
  const pensScore = (seatId: string) => kicks.slice(0, pens?.decided ?? 0).filter((kick) => kick.seatId === seatId && kick.scored).length;
  const lastKick = pens && pens.decided > 0 && pens.index >= 0 && pens.decided === pens.index + 1 ? { kick: kicks[pens.index], outcome: kickOutcome(script, kicks, pens.index) } : null;
  const lastKeeper = lastKick ? script.teams[lastKick.kick.seatId === fixture.homeSeatId ? 1 : 0].players.find((player) => player.position === 'GK')?.name ?? '' : '';
  const inShootout = pens !== null;
  const struck = pens?.struck ?? 0;
  useEffect(() => { if (inShootout) playSfx('whistle'); }, [inShootout, playSfx]);
  useEffect(() => { if (struck > 0) playSfx('kick'); }, [struck, playSfx]);

  // (Until the second half is decided there are only the numbers at the break.)
  const numbers = fixture.stats ?? fixture.atBreak?.stats ?? null;
  const result = resultOf(t, fixture, home, away, selfSeatId, pens !== null);

  const name = (seat: Auction2Seat | null, seatId: string, color: string, align: 'left' | 'right') => (
    <span className={`flex min-w-0 flex-1 items-center gap-2 ${align === 'right' ? 'flex-row-reverse text-right' : ''}`}>
      <span className="size-3 shrink-0 rounded-full ring-2 ring-white/80" style={{ backgroundColor: color }} aria-hidden="true" />
      <span className={`truncate pb-[0.25em] -mb-[0.25em] text-sm sideways:text-xs tall:sm:text-base ${seatId === selfSeatId ? 'text-brand-yellow' : 'text-white'}`} style={poppins}>
        {seat?.displayName ?? ''}
      </span>
      {sentOff(seatId) > 0 && (
        <span className="flex shrink-0 gap-0.5" role="img" aria-label={t('auction2.menLeft', { name: seat?.displayName ?? '', count: menLeft(seatId) })}>
          {Array.from({ length: sentOff(seatId) }, (_, index) => <span key={index} className="block h-4 w-3 rounded-[2px] bg-[#E5322D] ring-1 ring-black/60" />)}
        </span>
      )}
    </span>
  );

  return (
    // On a phone held sideways the pitch stands beside everything about the match, and stays while that is scrolled.
    <div className="flex flex-col gap-3 sideways:grid sideways:grid-cols-[min(60%,calc((100dvh-4.5rem)*1.5))_minmax(0,1fr)] sideways:grid-rows-[auto_1fr] sideways:gap-2">
      <div className="rounded-2xl bg-black/50 px-3 py-2 sideways:col-start-2 sideways:row-start-1">
        <div className="flex items-center gap-3 sideways:flex-wrap sideways:justify-center sideways:gap-y-1">
          {name(home, fixture.homeSeatId, colors[0], 'right')}
          <span className="scoreline shrink-0 rounded-xl bg-line/50 px-3 py-1 text-2xl tabular-nums text-white sideways:-order-1 sideways:w-full sideways:py-0.5 sideways:text-center tall:sm:text-3xl" style={poppins} aria-live="polite">
            {score.home}{pens && <span className="text-base text-brand-yellow sm:text-lg"> ({pensScore(fixture.homeSeatId)})</span>}
            {' – '}
            {pens && <span className="text-base text-brand-yellow sm:text-lg">({pensScore(fixture.awaySeatId)}) </span>}{score.away}
          </span>
          {name(away, fixture.awaySeatId, colors[1], 'left')}
        </div>
        <p className="mt-1 text-center text-xs tabular-nums text-white/70" style={poppins}>
          {pens ? t('auction2.shootout') : clock.fullTime ? t('auction2.fullTime') : clock.halfTime ? t('auction2.halfTime') : clock.extra ? `${minute}+${clock.extra}'` : `${minute}'`}
          {!pens && !clock.fullTime && !clock.halfTime && !liningUp && added && ((minute >= 43 && minute <= 45) || minute >= 88) && (
            <span className="ml-1.5 rounded bg-brand-yellow px-1 text-black">+{added[minute >= 88 ? 1 : 0]}</span>
          )}
        </p>
        {note && <div className="mt-1 text-center text-xs text-brand-yellow" style={poppins}>{note}</div>}
        {/* (Its place is kept while the big one is up, so the pitch does not move.) */}
        {tactics && !pens && <div className={liningUp ? 'invisible' : ''}><TacticsStrip sides={tactics} /></div>}
        {inForm.length > 0 && !pens && (
          <p className="mt-0.5 truncate pb-[0.25em] -mb-[0.25em] text-center text-xs text-white/70" style={poppins}>🔥 {t('auction2.inForm')}: {inForm.join(', ')}</p>
        )}
      </div>

      <div className="relative sideways:sticky sideways:top-2 sideways:col-start-1 sideways:row-span-2 sideways:row-start-1 sideways:self-start">
        <MatchPitch script={script} colors={colors} getElapsedMs={getElapsedMs} shootout={pitchShootout} />
        {kit && goalArt && celebrated !== goalKey && coming && elapsed < goalAt + 900 * speed + coming.afterMs && (
          <MomentTheatre
            key={goalKey}
            kit={kit}
            className="absolute inset-0 overflow-hidden rounded-2xl"
            colors={{ you: [colors[0], '#FFFFFF'], them: [colors[1], '#FFFFFF'] }}
            // (The scorer's line stays at the bottom of the pitch.)
            open={{ left: 0, top: 0, right: 0, bottom: 36 }}
            zoom={1.18}
            go={elapsed >= goalAt}
            play={{
              key: goalKey, art: goalArt, scorer: manager(scorerSeat), victim: manager(beatenSeat), dir: scorerSeat === home ? 1 : -1,
              score: goalScore,
              ...MOMENT_TIMING.auctionGoal, length: Math.min(MOMENT_TIMING.auctionGoal.length, (coming.afterMs - GOAL_SCENE_AFTER_MS) / speed / 1000),
            }}
            onDone={() => setCelebrated(goalKey)}
          />
        )}
        <AnimatePresence>
          {pens && pensElapsed < SHOOTOUT_INTRO_MS - 500 && (
            <motion.div
              key="pens-banner"
              initial={{ opacity: 0, scale: 1.4 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ type: 'spring', stiffness: 260, damping: 20 }}
              className="pointer-events-none absolute inset-0 flex items-center justify-center"
            >
              <span className="-rotate-2 rounded-2xl bg-brand-yellow px-6 py-3 text-2xl text-black shadow-2xl sm:text-4xl" style={poppins}>
                {t('auction2.shootout')}
              </span>
            </motion.div>
          )}
          {lastKick && (
            <motion.div
              key={`pen-${pens?.index}`}
              initial={{ opacity: 0, y: 14, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              // Gone at once: the next kick's line takes the same place.
              exit={{ opacity: 0, transition: { duration: 0 } }}
              className="pointer-events-none absolute inset-x-3 bottom-3 flex justify-center"
            >
              <span
                className={`max-w-full text-balance rounded-xl px-3 py-1.5 text-center leading-tight shadow-lg ${lastKick.outcome === 'goal' ? 'text-base sm:text-lg' : 'bg-black/75 text-sm text-white'}`}
                style={{ ...poppins, ...(lastKick.outcome === 'goal' ? { backgroundColor: lastKick.kick.seatId === fixture.homeSeatId ? colors[0] : colors[1], color: '#0B0F12' } : {}) }}
              >
                {lastKick.outcome === 'goal' && t('auction2.evGoal', { player: lastKick.kick.playerName })}
                {lastKick.outcome === 'save' && t(lastKeeper ? 'auction2.evSave' : 'auction2.evSaveNoKeeper', { player: lastKick.kick.playerName, other: lastKeeper })}
                {lastKick.outcome === 'miss' && t('auction2.evMiss', { player: lastKick.kick.playerName })}
              </span>
            </motion.div>
          )}
        </AnimatePresence>
        <AnimatePresence>
          {liningUp && tactics && !shootout && <KickoffTactics key={`kickoff-tactics-${clock.half}`} sides={tactics} quick={clock.half > 0 || kickoffMsOf(fixture) < KICKOFF_MS} secondHalf={clock.half > 0} />}
        </AnimatePresence>
        {/* The break: the whistle, and whatever the server still has to send for the second half. */}
        <AnimatePresence>
          {clock.halfTime && (
            <motion.div key="half-time" initial={{ opacity: 0, scale: 1.3 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 20 }}
              className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <span className="-rotate-2 rounded-2xl bg-white px-6 py-3 text-2xl text-black shadow-2xl sm:text-4xl" style={poppins}>{t('auction2.halfTime')}</span>
            </motion.div>
          )}
        </AnimatePresence>
        {/* A penalty is given before it is taken. */}
        <AnimatePresence>
          {penaltyUp && spotKick && (
            <motion.div key={`penalty-${penaltyKey}`} initial={{ opacity: 0, scale: 2, rotate: -6 }} animate={{ opacity: 1, scale: 1, rotate: -3 }} exit={{ opacity: 0, scale: 0.8, transition: { duration: 0.18 } }}
              transition={{ type: 'spring', stiffness: 420, damping: 18 }} className="pointer-events-none absolute inset-x-0 top-3 flex justify-center px-3 sm:top-6" role="status">
              <span className="flex max-w-full flex-col items-center rounded-2xl border-4 border-black bg-brand-yellow px-5 py-1.5 text-black shadow-2xl sm:px-8 sm:py-3" style={poppins}>
                <span className="text-3xl leading-none sm:text-5xl">{t('auction2.penaltyTitle')}</span>
                <span className="mt-1 flex max-w-full items-center gap-1.5 text-xs leading-tight sm:text-base">
                  <span className="size-2.5 shrink-0 rounded-full ring-2 ring-black" style={{ backgroundColor: colors[spotKick.side] }} aria-hidden="true" />
                  <span className="truncate">{(spotKick.side === 0 ? home : away)?.displayName ?? ''}</span>
                </span>
              </span>
            </motion.div>
          )}
        </AnimatePresence>
        <AnimatePresence>
          {sending && (
            <motion.div
              key={`red-edge-${sendingKey}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: [0, 1, 0.45, 1, 0.45] }}
              exit={{ opacity: 0 }}
              transition={{ duration: 1.3 }}
              className="pointer-events-none absolute inset-0 rounded-2xl shadow-[inset_0_0_0_6px_#E5322D,inset_0_0_70px_rgba(229,50,45,0.75)]"
              aria-hidden="true"
            />
          )}
          {sending && (
            <motion.div
              key={`red-${sendingKey}`}
              initial={{ opacity: 0, y: walksOff(script, sending) < 0 ? 30 : -30, scale: 1.25 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ type: 'spring', stiffness: 320, damping: 20 }}
              // (Clear of the touchline he walks off over.)
              className={`pointer-events-none absolute inset-x-0 flex justify-center px-3 ${walksOff(script, sending) < 0 ? 'bottom-3 sm:bottom-5' : 'top-3 sm:top-5'}`}
            >
              <div className="flex max-w-full items-center gap-3 rounded-2xl border-4 border-[#E5322D] bg-[#0B0F12] py-2 pl-3 pr-4 shadow-2xl sm:gap-4 sm:py-3 sm:pl-4 sm:pr-6" style={poppins} role="status">
                <motion.span
                  initial={{ rotate: -50, y: 24 }}
                  animate={{ rotate: -8, y: 0 }}
                  transition={{ type: 'spring', stiffness: 260, damping: 14 }}
                  className="relative block h-12 w-9 shrink-0 sm:h-20 sm:w-14"
                  aria-hidden="true"
                >
                  {sending.event.second && <span className="absolute -left-1.5 top-1 block size-full -rotate-12 rounded-md border-2 border-black bg-[#FFD84D]" />}
                  <span className="absolute inset-0 rounded-md border-2 border-black bg-[#E5322D]" />
                </motion.span>
                <span className="min-w-0">
                  <span className="block text-xl leading-none text-[#FF6660] sm:text-4xl">{t('auction2.redTitle')}</span>
                  <span className="mt-1 block text-sm leading-tight text-white sm:text-xl">{sending.event.playerName}{sending.event.second ? ` · ${t('auction2.redSecond')}` : ''}</span>
                  <span className="mt-0.5 block text-xs leading-tight text-white/70 sm:text-sm">{t('auction2.menLeft', { name: (sending.side === 0 ? home : away)?.displayName ?? '', count: menLeft(sending.event.seatId) })}</span>
                </span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        {/* The video referee, in three beats: the goal is called, the game stops for the screen, the decision. */}
        <AnimatePresence>
          {review && review.stage === 'verdict' && (
            <motion.div key="var-dim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="pointer-events-none absolute inset-0 rounded-[inherit] bg-black/60" />
          )}
        </AnimatePresence>
        {/* The first beat has no panel of its own to announce it: the goal is called here, before the screen comes up. */}
        <span className="sr-only" role="status">
          {review && review.stage === 'goal' ? t('auction2.evGoal', { player: review.event.playerName ?? '' }) : ''}
        </span>
        <AnimatePresence mode="wait">
          {review && review.stage === 'goal' && (
            <motion.div
              key={`var-goal-${review.event.minute}`}
              initial={{ opacity: 0, scale: 1.5, rotate: -4 }}
              animate={{ opacity: 1, scale: 1, rotate: -2 }}
              exit={{ opacity: 0, scale: 0.8 }}
              transition={{ type: 'spring', stiffness: 320, damping: 18 }}
              className="pointer-events-none absolute inset-0 flex items-center justify-center px-3"
              aria-hidden="true"
            >
              <span className="max-w-full text-balance rounded-2xl bg-brand-yellow px-5 py-2 text-center text-xl leading-tight text-black shadow-2xl sm:text-3xl" style={poppins}>
                {t('auction2.evGoal', { player: review.event.playerName ?? '' })}
              </span>
            </motion.div>
          )}
          {review && review.stage !== 'goal' && (
            <motion.div
              key={`var-${review.event.minute}-${review.stage}`}
              initial={review.stage === 'check' ? { opacity: 0, y: -40, scale: 0.8 } : { opacity: 0, scale: 1.25 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95, transition: { duration: 0.12 } }}
              transition={{ type: 'spring', stiffness: 300, damping: 20 }}
              // (While he looks at the screen the picture is on him: the panel keeps to the foot of the pitch.)
              className={`pointer-events-none absolute flex justify-center px-3 ${review.stage === 'check' ? 'inset-x-0 bottom-2 sm:bottom-4' : 'inset-0 items-center'}`}
            >
              <div
                className={`relative w-full max-w-sm overflow-hidden rounded-2xl border-4 text-center shadow-2xl ${review.stage === 'check' ? 'border-white bg-[#0B0F12]' : review.stands ? 'border-brand-green bg-[#0d2a08]' : 'border-[#FF6660] bg-[#2a0808]'}`}
                style={poppins}
                role="status"
              >
                {review.stage === 'verdict' && (
                  <div className={`flex items-center justify-center py-1.5 text-black ${review.stands ? 'bg-brand-green' : 'bg-brand-red-soft'}`}>
                    <span className="text-2xl leading-none sm:text-3xl">VAR</span>
                  </div>
                )}
                <div className={review.stage === 'check' ? '' : 'px-4 py-3 sm:py-4'}>
                  {review.stage === 'check' ? (
                    <div className="flex items-stretch text-left">
                      <span className="flex items-center gap-2 bg-white px-3 text-xl leading-none text-black sm:text-3xl">
                        <span className="size-2.5 animate-pulse rounded-full bg-[#FF3B3B]" aria-hidden="true" />VAR
                      </span>
                      <span className="min-w-0 flex-1 px-3 py-2">
                        <span className="block text-xs leading-tight text-white/70">{t('auction2.varChecking')}</span>
                        <span className="mt-0.5 block text-balance text-sm leading-tight text-white sm:text-xl">{checkText(t, review.reason)}</span>
                        <span className="relative mt-1.5 block h-1 overflow-hidden rounded-full bg-line/80">
                          <motion.span
                            className="absolute inset-y-0 w-1/3 rounded-full bg-white"
                            animate={{ left: ['-35%', '100%'] }}
                            transition={{ duration: 0.9, repeat: Infinity, ease: 'linear' }}
                          />
                        </span>
                      </span>
                    </div>
                  ) : (
                    <>
                      <p className={`text-2xl leading-tight sm:text-4xl ${review.stands ? 'text-brand-green' : 'text-[#FF6660]'}`}>
                        {review.stands ? t('auction2.varStands') : t('auction2.varNoGoal')}
                      </p>
                      <p className="mt-1 text-sm text-white sm:text-base">
                        {review.stands ? t('auction2.varCleared') : reasonText(t, review.reason)}
                      </p>
                    </>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        <AnimatePresence>
          {(headline || madeBy) && !review && (
            <motion.div
              key={`headline-${freshKey}`}
              initial={{ opacity: 0, scale: 1.5, rotate: -4 }}
              animate={{ opacity: 1, scale: 1, rotate: -2 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ type: 'spring', stiffness: 280, damping: 18 }}
              // (A small pitch has the two names of the celebration there meanwhile: it takes the line's place under them.)
              className={`pointer-events-none absolute inset-x-0 top-4 flex justify-center ${celebrating ? 'max-sm:bottom-2 max-sm:top-auto sideways:bottom-2 sideways:top-auto' : ''}`}
            >
              <span className="flex max-w-full flex-col items-center gap-1.5 px-3 text-center" style={poppins}>
                {headline && <span className="text-balance rounded-xl border-2 border-black bg-brand-yellow px-4 py-1.5 text-lg leading-tight text-black shadow-2xl sm:text-2xl">{headline}</span>}
                {madeBy && (
                  <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: headline ? 0.35 : 0, type: 'spring', stiffness: 340, damping: 16 }}
                    className={`flex items-center gap-1.5 rounded-xl border-2 border-black px-3 py-1 text-base leading-tight text-black shadow-2xl sm:text-xl ${freshGoal?.seatId !== selfSeatId && (fixture.homeSeatId === selfSeatId || fixture.awaySeatId === selfSeatId) ? 'bg-brand-red-soft' : 'bg-brand-green'}`}>
                    <TacticIcon tactic={madeBy} className="size-5 shrink-0" />{tacticWorked(t, madeBy)}
                  </motion.span>
                )}
              </span>
            </motion.div>
          )}
        </AnimatePresence>
        {/* One line at a time: the old one leaves before the new one comes in, so two never sit on top of each other
            (two moments of the same minute used to cross here), and none while a shootout kick has the place. */}
        <AnimatePresence mode="wait">
          {fresh && !lastKick && !sending && !decisionPending && !liningUp && (
            <motion.div
              key={freshKey}
              initial={{ opacity: 0, y: 14, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, transition: { duration: 0.1 } }}
              className={`pointer-events-none absolute inset-x-3 bottom-3 flex justify-center ${celebrating && headline ? 'max-sm:invisible sideways:invisible' : ''}`}
            >
              <span
                // (Never cut off: a long line takes two on a small pitch.)
                className={`max-w-full text-balance rounded-xl px-3 py-1.5 text-center leading-tight text-white shadow-lg ${fresh.event.type === 'goal' ? 'text-sm sm:text-lg' : 'bg-black/70 text-xs sm:text-sm'}`}
                style={{ ...poppins, ...(fresh.event.type === 'goal' ? { backgroundColor: fresh.event.seatId === fixture.homeSeatId ? colors[0] : colors[1], color: '#0B0F12' } : {}) }}
              >
                {minuteText(fresh.event)} {eventText(t, fresh.event)}
                {fresh.event.type === 'goal' && goalTag(t, fresh.event) ? ` · ${goalTag(t, fresh.event)}` : ''}
                {fresh.event.type === 'goal' && fresh.event.otherName ? ` · ${t('auction2.assistBy', { player: fresh.event.otherName })}` : ''}
              </span>
            </motion.div>
          )}
        </AnimatePresence>
        {clock.fullTime && (!pens || pens.over) && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: boardDelay }}
            className="absolute inset-0 flex items-center justify-center rounded-2xl bg-black/60 p-2"
          >
            <motion.div initial={{ scale: 0.8 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 300, damping: 20, delay: boardDelay }}
              className={`flex max-w-full flex-col items-center gap-1 rounded-2xl border-4 bg-[#0B0F12] px-4 py-2 text-center sm:gap-2 sm:px-8 sm:py-4 ${result.tone === 'won' ? 'border-brand-green' : result.tone === 'lost' ? 'border-[#FF6660]' : 'border-white'}`} style={poppins} role="status">
              <p className={`flex max-w-full flex-wrap items-baseline justify-center gap-x-2.5 text-2xl leading-tight sm:text-4xl ${result.tone === 'won' ? 'text-brand-green' : result.tone === 'lost' ? 'text-[#FF6660]' : 'text-white'}`}>
                <span className="min-w-0 break-words">{result.title}</span>
                <span className="scoreline shrink-0 tabular-nums text-white">{result.score}</span>
              </p>
              {pens && <p className="text-xs text-white/70 sm:text-sm">{t('auction2.shootout')}</p>}
              {!pens && <FullTimeLine fixture={fixture} home={home} away={away} selfSeatId={selfSeatId} />}
              {motm && !pens && (
                <p className="flex max-w-full flex-wrap items-center justify-center gap-x-1.5 border-t border-line pt-1 text-xs leading-tight text-white/70 sm:pt-2 sm:text-sm">
                  <Star className="size-4 shrink-0 fill-brand-yellow text-brand-yellow" aria-hidden="true" />
                  <span className="text-brand-yellow">{t('auction2.manOfTheMatch')}</span>
                  <span className="text-white">{motm.name}</span>
                  <span className="tabular-nums">
                    {motm.rating.toFixed(1)}
                    {motm.goals > 0 && ` · ${t('auction2.goalsCount', { count: motm.goals })}`}
                    {motm.assists > 0 && ` · ${t('auction2.assistsCount', { count: motm.assists })}`}
                    {motm.saves > 0 && ` · ${t('auction2.savesCount', { count: motm.saves })}`}
                  </span>
                </p>
              )}
            </motion.div>
          </motion.div>
        )}
      </div>

      <div className="flex min-w-0 flex-col gap-3 sideways:col-start-2 sideways:row-start-2">
      {pens && (
        <div className="grid gap-2 rounded-2xl bg-black/30 p-3 tall:sm:grid-cols-2">
          {[fixture.homeSeatId, fixture.awaySeatId].map((seatId, sideIndex) => {
            const mine = kicks.map((kick, index) => ({ kick, index })).filter((entry) => entry.kick.seatId === seatId);
            const taking = pens.index >= 0 && !pens.over && kicks[pens.index]?.seatId === seatId && pens.decided === pens.index ? kicks[pens.index] : null;
            return (
              <div key={seatId} className="flex items-center gap-2">
                <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: colors[sideIndex] }} aria-hidden="true" />
                <span className="flex gap-1">
                  {Array.from({ length: shootoutRows(pens) }, (_, round) => {
                    // A kick that was never needed stays an empty circle.
                    const entry = mine[round];
                    const done = entry !== undefined && entry.index < pens.decided;
                    return (
                      <motion.span
                        key={`${round}-${done}`}
                        initial={done ? { scale: 0.2 } : false}
                        animate={{ scale: 1 }}
                        className={`size-3.5 rounded-full ${!done ? 'border border-line' : entry.kick.scored ? 'bg-brand-green' : 'bg-tictactoe'}`}
                      />
                    );
                  })}
                </span>
                <span className="min-w-0 flex-1 truncate pb-[0.25em] -mb-[0.25em] text-right text-xs text-white/70" style={poppins}>{taking?.playerName ?? ''}</span>
              </div>
            );
          })}
        </div>
      )}

      {!pens && <MatchSummary fixture={fixture} shown={shown.map((entry) => entry.event)} minute={clock.fullTime ? 90 : clock.minute} fullTime={clock.fullTime} />}

      {fixture.odds && !pens && <OddsStrip odds={fixture.odds} home={home?.displayName ?? ''} away={away?.displayName ?? ''} />}

      {numbers && !pens && (
        <StatsSheet home={numbers.home} away={numbers.away} atBreak={fixture.atBreak?.stats} minute={clock.fullTime ? 90 : clock.minute} fullTime={clock.fullTime} colors={colors} shown={shown.map((entry) => entry.event)} fixture={fixture} />
      )}

      <ul className="flex max-h-32 flex-col-reverse gap-0.5 overflow-hidden rounded-2xl bg-black/30 px-3 py-2" aria-label={t('auction2.commentary')}>
        {[...shown].reverse().slice(0, 5).map((entry, index) => (
          <li key={`${entry.event.minute}-${entry.event.type}-${index}`} className={`flex items-center gap-2 text-xs ${entry.event.type === 'goal' ? 'text-white' : 'text-white/70'}`} style={poppins}>
            <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: entry.event.seatId === fixture.homeSeatId ? colors[0] : colors[1] }} aria-hidden="true" />
            <span className="w-9 shrink-0 tabular-nums">{minuteText(entry.event)}</span>
            <span className="min-w-0 leading-tight">{eventText(t, entry.event)}</span>
          </li>
        ))}
      </ul>
      </div>
    </div>
  );
}

/** The match so far the way a live-score app lists it: goals with the running score and the cards, by minute, each on its team's side. */
function MatchSummary({ fixture, shown, minute, fullTime }: { fixture: Auction2Fixture; shown: Auction2MatchEvent[]; minute: number; /** The replay has reached the final whistle (not merely the 90th minute: stoppage time is still play). */ fullTime: boolean }) {
  const { t } = useLocale();
  const key = shown.filter((event) => event.type === 'goal' || event.type === 'yellow' || event.type === 'disallowed' || event.type === 'red')
    .sort((a, b) => a.minute - b.minute || (a.extra ?? 0) - (b.extra ?? 0));
  let home = 0, away = 0;
  const rows = key.map((event) => {
    const isHome = event.seatId === fixture.homeSeatId;
    if (event.type === 'goal') { if (isHome) home++; else away++; }
    return { event, isHome, score: `${home} – ${away}` };
  });
  const atBreak = rows.filter((row) => row.event.minute <= 45).filter((row) => row.event.type === 'goal');
  const breakScore = atBreak.length > 0 ? atBreak[atBreak.length - 1].score : '0 – 0';
  const icon = (event: Auction2MatchEvent) => (event.type === 'goal'
    ? <span className="text-sm leading-none" aria-hidden="true">⚽</span>
    : event.type === 'disallowed'
      ? <span className="shrink-0 rounded-[3px] border border-[#FF6660] px-1 text-xs leading-4 text-[#FF6660]">VAR</span>
      : event.type === 'red'
        ? (
          <span className="flex shrink-0 gap-0.5" aria-hidden="true">
            {event.second && <span className="block h-3.5 w-2.5 rounded-[2px] bg-[#FFD84D]" />}
            <span className="block h-3.5 w-2.5 rounded-[2px] bg-[#E5322D]" />
          </span>
        )
        : <span className="block h-3.5 w-2.5 shrink-0 rounded-[2px] bg-[#FFD84D]" aria-hidden="true" />);
  const hot = new Set(fixture.inForm ?? []);
  const side = (row: (typeof rows)[number], mine: boolean, align: 'left' | 'right') => (
    <div className={`flex min-w-0 flex-1 items-center gap-2 ${mine ? '' : 'sideways:hidden'} ${align === 'right' ? 'flex-row-reverse text-right' : ''}`}>
      {mine && (
        <>
          {icon(row.event)}
          <span className="min-w-0">
            <span className={`block break-words leading-tight text-xs ${row.event.type === 'goal' ? 'text-white' : row.event.type === 'disallowed' ? 'text-white/70 line-through' : 'text-white/70'}`}>{row.event.playerName}{row.event.ownGoal ? ` (${t('auction2.ownGoalShort')})` : ''}{row.event.type === 'goal' && !row.event.ownGoal && row.event.playerId && hot.has(row.event.playerId) ? ' 🔥' : ''}</span>
            {row.event.type === 'goal' && goalTag(t, row.event) && <span className="block break-words leading-tight text-xs text-brand-yellow">{goalTag(t, row.event)}</span>}
            {row.event.type === 'disallowed' && <span className="block break-words leading-tight text-xs text-[#FF6660]">{t('auction2.varNoGoal')}{row.event.reason ? ` · ${reasonText(t, row.event.reason)}` : ''}</span>}
            {row.event.type === 'goal' && row.event.var && <span className="block break-words leading-tight text-xs text-brand-green">VAR · {t('auction2.varStands')}</span>}
            {row.event.type === 'goal' && row.event.tactic && <span className={`flex items-center gap-1 text-xs leading-tight text-brand-green ${align === 'right' ? 'flex-row-reverse' : ''}`}><TacticIcon tactic={row.event.tactic} className="size-3 shrink-0" />{tacticLabel(t, row.event.tactic)}</span>}
            {row.event.type === 'goal' && row.event.otherName && <span className="block break-words leading-tight text-xs text-white/70">{t('auction2.assistBy', { player: row.event.otherName })}</span>}
          </span>
        </>
      )}
    </div>
  );
  const line = (row: (typeof rows)[number], index: number) => (
    <li key={`${row.event.minute}-${row.event.type}-${index}`} className="flex items-center gap-2">
      {side(row, row.isHome, 'left')}
      {/* (The running score stands under the minute: beside the name it left a phone no room for the name.) */}
      <span className="flex w-12 shrink-0 flex-col items-center gap-0.5 text-center text-xs tabular-nums text-white/70">
        {minuteText(row.event)}
        {row.event.type === 'goal' && <span className="scoreline whitespace-nowrap rounded-md bg-line/50 px-1.5 py-0.5 tabular-nums text-white">{row.score}</span>}
      </span>
      {side(row, !row.isHome, 'right')}
    </li>
  );
  const first = rows.filter((row) => row.event.minute <= 45);
  const second = rows.filter((row) => row.event.minute > 45);
  return (
    <section className="rounded-2xl bg-black/30 px-3 py-2.5" style={poppins} aria-label={t('auction2.matchSummary')}>
      <p className="mb-1.5 text-center text-xs text-white/70">{t('auction2.matchSummary')}</p>
      <ol className="flex flex-col gap-1.5">
        {first.map(line)}
        {minute >= 45 && (
          <li className="flex items-center gap-2 text-xs text-white/70">
            <span className="h-px flex-1 bg-line/50" />
            {t('auction2.halfTime')} · <span className="scoreline tabular-nums text-white/70">{breakScore}</span>
            <span className="h-px flex-1 bg-line/50" />
          </li>
        )}
        {second.map(line)}
        {fullTime && (
          <li className="flex items-center gap-2 text-xs text-white/70">
            <span className="h-px flex-1 bg-line/50" />
            {t('auction2.fullTime')} · <span className="scoreline tabular-nums text-white/70">{home} – {away}</span>
            <span className="h-px flex-1 bg-line/50" />
          </li>
        )}
        {rows.length === 0 && minute < 45 && <li className="text-center text-xs text-white/50">—</li>}
      </ol>
    </section>
  );
}

/** The bookmaker's board for this match, set before kick-off: who is fancied, the draw, and both teams to score. */
function OddsStrip({ odds, home, away }: { odds: Auction2Odds; home: string; away: string }) {
  const { t } = useLocale();
  const price = (label: string, value: number, wide = false) => (
    <li className={`flex min-w-0 items-center justify-between gap-2 rounded-xl bg-line/50 px-2.5 py-1.5 ${wide ? 'flex-[1.4]' : 'flex-1'}`}>
      <span className="truncate text-xs text-white/70">{label}</span>
      <span className="shrink-0 text-sm tabular-nums text-brand-yellow">{value.toFixed(2)}</span>
    </li>
  );
  return (
    <div className="flex flex-col gap-1.5 rounded-2xl bg-black/30 p-2.5" style={poppins} aria-label={t('auction2.odds')}>
      <ul className="flex gap-1.5">
        {price(home, odds.home, true)}
        {price(t('auction2.oddsDraw'), odds.draw)}
        {price(away, odds.away, true)}
      </ul>
      <ul className="flex items-center gap-1.5">
        <li className="min-w-0 flex-[1.4] truncate px-1 text-xs text-white/70">{t('auction2.oddsBothScore')}</li>
        {price(t('auction2.oddsYes'), odds.bothScore)}
        {price(t('auction2.oddsNo'), odds.bothScoreNo)}
      </ul>
    </div>
  );
}

export function StatsSheet({ home, away, atBreak, minute, fullTime, colors, shown, fixture }: {
  /** The numbers at half-time, when the match has a break: they are reached then, and grow on from there. */
  atBreak?: { home: Auction2MatchStats; away: Auction2MatchStats };
  fullTime: boolean;
  home: Auction2MatchStats;
  away: Auction2MatchStats;
  minute: number;
  colors: [string, string];
  shown: Auction2MatchEvent[];
  fixture: Auction2Fixture;
}) {
  const { t } = useLocale();
  // What has been seen is counted exactly; the rest of the sheet grows with the clock and never runs behind the pitch.
  const seen = (seatId: string, types: Auction2MatchEvent['type'][]) => shown.filter((event) => event.seatId === seatId && types.includes(event.type)).length;
  type Key = Exclude<keyof Auction2MatchStats, 'possession' | 'passAccuracy'>;
  const upTo = (side: 'home' | 'away', key: Key): number => {
    const total = (side === 'home' ? home : away)[key] ?? 0;
    if (!atBreak) return total * Math.min(1, Math.max(0, minute) / 90);
    const half = atBreak[side][key] ?? 0;
    return minute <= 45 ? half * (Math.max(0, minute) / 45) : half + (total - half) * Math.min(1, (minute - 45) / 45);
  };
  const live = (side: 'home' | 'away', key: Key, floor: number) => {
    const total = (side === 'home' ? home : away)[key] ?? 0;
    return Math.min(total, Math.max(floor, atBreak ? Math.floor(upTo(side, key) + 1e-6) : statAt(total, minute)));
  };
  /** A share does not add up: the first half's, then towards the whole match's. */
  const share = (side: 'home' | 'away', key: 'possession' | 'passAccuracy') => {
    const total = (side === 'home' ? home : away)[key] ?? 0;
    const half = atBreak?.[side][key] ?? total;
    return Math.round(half + (total - half) * Math.min(1, Math.max(0, (minute - 45) / 45)));
  };
  // Expected goals build up through the match, shown to one decimal.
  const tenth = (side: 'home' | 'away') => Math.round(upTo(side, 'expectedGoals') * 10) / 10;
  const row = (label: string, a: number, b: number, suffix = '') => {
    const sum = a + b;
    const share = sum === 0 ? 50 : (a / sum) * 100;
    return (
      <li key={label} className="flex flex-col gap-0.5">
        {/* (Figures read left to right in every language, but each stays on its own team's side, over its bar.) */}
        <div className="flex items-center justify-between text-xs text-white" style={poppins}>
          <span className="tabular-nums">{a}{suffix}</span>
          <span className="text-white/70">{label}</span>
          <span className="tabular-nums">{b}{suffix}</span>
        </div>
        <div className="flex h-1.5 overflow-hidden rounded-full bg-line/50">
          <div className="h-full transition-[width] duration-500" style={{ width: `${share}%`, backgroundColor: colors[0] }} />
          <div className="h-full flex-1" style={{ backgroundColor: colors[1] }} />
        </div>
      </li>
    );
  };
  const h = fixture.homeSeatId, a = fixture.awaySeatId;
  const onTarget = (seatId: string) => seen(seatId, ['goal', 'save']);
  const shots = (seatId: string) => seen(seatId, ['goal', 'save', 'miss', 'block', 'woodwork']);
  return (
    <ul className="grid gap-2 rounded-2xl bg-black/30 p-3 tall:sm:grid-cols-2">
      {row(t('auction2.statPossession'), share('home', 'possession'), share('away', 'possession'), '%')}
      {row(t('auction2.statShots'), live('home', 'shots', shots(h)), live('away', 'shots', shots(a)))}
      {row(t('auction2.statOnTarget'), live('home', 'shotsOnTarget', onTarget(h)), live('away', 'shotsOnTarget', onTarget(a)))}
      {row(t('auction2.statCorners'), live('home', 'corners', seen(h, ['corner'])), live('away', 'corners', seen(a, ['corner'])))}
      {row(t('auction2.statSaves'), live('home', 'saves', seen(a, ['save'])), live('away', 'saves', seen(h, ['save'])))}
      {row(t('auction2.statFouls'), live('home', 'fouls', seen(h, ['yellow'])), live('away', 'fouls', seen(a, ['yellow'])))}
      {home.expectedGoals !== undefined && away.expectedGoals !== undefined && row(t('auction2.statXg'), tenth('home'), tenth('away'))}
      {home.bigChances !== undefined && away.bigChances !== undefined && row(t('auction2.statBigChances'), live('home', 'bigChances', seen(h, ['goal'])), live('away', 'bigChances', seen(a, ['goal'])))}
      {home.passes !== undefined && away.passes !== undefined && row(t('auction2.statPasses'), live('home', 'passes', 0), live('away', 'passes', 0))}
      {home.passAccuracy !== undefined && away.passAccuracy !== undefined && row(t('auction2.statPassAccuracy'), share('home', 'passAccuracy'), share('away', 'passAccuracy'), '%')}
      {home.tackles !== undefined && away.tackles !== undefined && row(t('auction2.statTackles'), live('home', 'tackles', 0), live('away', 'tackles', 0))}
      {row(t('auction2.statOffsides'), live('home', 'offsides', seen(h, ['offside'])), live('away', 'offsides', seen(a, ['offside'])))}
      {row(t('auction2.statYellowCards'), seen(h, ['yellow']) + (fullTime ? home.yellowCards - seen(h, ['yellow']) : 0), seen(a, ['yellow']) + (fullTime ? away.yellowCards - seen(a, ['yellow']) : 0))}
      {((home.redCards ?? 0) + (away.redCards ?? 0) > 0) && row(t('auction2.statRedCards'), seen(h, ['red']), seen(a, ['red']))}
    </ul>
  );
}
