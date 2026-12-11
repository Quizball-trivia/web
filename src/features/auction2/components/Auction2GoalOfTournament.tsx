'use client';

import { useCallback, useMemo, useRef } from 'react';
import { useLocale } from '@/contexts/LocaleContext';
import { poppins } from '@/features/auction/constants/auction.constants';
import { goalOfTournament, seatOf } from '../logic';
import { buildMatchScript } from '../matchSim';
import type { Auction2State, Auction2Tournament } from '../types';
import { colorOfSeat, goalTag, minuteText, teamOf } from './Auction2MatchView';
import { MatchPitch } from './MatchPitch';

/** Long enough that the goal keeps its full-length build-up when the script is cut to fit. */
const REPLAY_STAGE_MS = 120_000;

/** The best goal of the tournament, named and replayed on a loop on the closing screen. */
export function Auction2GoalOfTournament({ state, tournament }: { state: Auction2State; tournament: Auction2Tournament }) {
  const { t } = useLocale();
  const best = useMemo(() => goalOfTournament(tournament), [tournament]);
  const fixture = best?.fixture ?? null;
  const goal = best?.goal ?? null;
  const home = fixture ? seatOf(state, fixture.homeSeatId) : null;
  const away = fixture ? seatOf(state, fixture.awaySeatId) : null;
  const script = useMemo(() => (fixture ? buildMatchScript(
    fixture,
    [teamOf(fixture, home, fixture.homeSeatId, home?.required ?? state.required), teamOf(fixture, away, fixture.awaySeatId, away?.required ?? state.required)],
    REPLAY_STAGE_MS
    // The squads are fixed; the fixture identifies the match.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  ) : null), [fixture?.fixtureId, state.tournamentRevised, state.tournamentRevisions]);
  const highlight = script && goal
    ? script.highlights.find((entry) => entry.event.type === 'goal' && entry.event.minute === goal.minute && (entry.event.extra ?? 0) === (goal.extra ?? 0) && entry.event.playerId === goal.playerId) ?? null
    : null;
  const startedAt = useRef(0);
  const from = highlight?.startMs ?? 0;
  const length = highlight ? highlight.buildMs + highlight.shotMs + highlight.afterMs : 0;
  // The move, the finish, the celebration, a short breath, and round again.
  const getElapsedMs = useCallback(() => {
    if (!startedAt.current) startedAt.current = Date.now();
    return from + Math.min(length - 30, (Date.now() - startedAt.current) % (length + 900));
  }, [from, length]);
  const colors = useMemo<[string, string]>(
    () => (fixture ? [colorOfSeat(state, fixture.homeSeatId), colorOfSeat(state, fixture.awaySeatId)] : ['#fff', '#fff']),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [fixture?.fixtureId]
  );
  if (!fixture || !goal || !script || !highlight) return null;
  const tag = goalTag(t, goal);

  return (
    <section className="grid items-center gap-3 rounded-3xl border border-brand-yellow/30 bg-gradient-to-b from-brand-yellow/10 to-black/40 p-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]" style={poppins}>
      <div className="flex min-w-0 flex-col gap-1 text-center sm:text-left">
        <p className="text-[10px] uppercase tracking-[0.2em] text-brand-yellow">{t('auction2.goalOfTournament')}</p>
        <p className="truncate text-2xl text-white">{goal.playerName}</p>
        {tag && <p className="text-sm text-brand-yellow">{tag}</p>}
        <p className="flex items-center justify-center gap-1.5 truncate text-xs text-white/70 sm:justify-start">
          <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: colorOfSeat(state, goal.seatId) }} aria-hidden="true" />
          <span className="truncate">{seatOf(state, goal.seatId)?.displayName}</span>
          <span className="shrink-0 tabular-nums text-white/50">· {minuteText(goal)}</span>
        </p>
        <p className="truncate text-xs tabular-nums text-white/50">
          {home?.displayName} {fixture.homeGoals}–{fixture.awayGoals} {away?.displayName}
          {fixture.stage === 'final' ? ` · ${t('auction2.final')}` : ` · ${t('auction2.matchday', { n: fixture.matchday })}`}
        </p>
      </div>
      <MatchPitch script={script} colors={colors} getElapsedMs={getElapsedMs} />
    </section>
  );
}
