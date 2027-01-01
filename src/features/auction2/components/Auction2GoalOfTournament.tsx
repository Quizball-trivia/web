'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Download, Share2, Video } from 'lucide-react';
import { useLocale } from '@/contexts/LocaleContext';
import { poppins } from '@/features/auction/constants/auction.constants';
import { goalOfTournament, seatOf } from '../logic';
import { goalVideoType, recordGoalVideo } from '../goalVideo';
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
    <section className="grid items-center gap-3 rounded-3xl bg-surface p-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]" style={poppins}>
      <div className="flex min-w-0 flex-col gap-1 text-center sm:text-left">
        <p className="text-xs text-brand-yellow">{t('auction2.goalOfTournament')}</p>
        <p className="truncate text-2xl text-white">{goal.playerName}</p>
        {tag && <p className="text-sm text-brand-yellow">{tag}</p>}
        <p className="flex items-center justify-center gap-1.5 truncate text-xs text-white/70 sm:justify-start">
          <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: colorOfSeat(state, goal.seatId) }} aria-hidden="true" />
          <span className="truncate">{seatOf(state, goal.seatId)?.displayName}</span>
          <span className="shrink-0 tabular-nums text-white/70">· {minuteText(goal)}</span>
        </p>
        <p className="truncate text-xs tabular-nums text-white/70">
          {home?.displayName} {fixture.homeGoals}–{fixture.awayGoals} {away?.displayName}
          {fixture.stage === 'final' ? ` · ${t('auction2.final')}` : fixture.stage === 'semi' ? ` · ${t('auction2.semiFinals')}` : ` · ${t('auction2.matchday', { n: fixture.matchday })}`}
        </p>
        {/* (A video belongs to one goal: the card naming another one, or the same match played again, starts afresh.) */}
        <GoalVideo key={[state.tournamentRevisions ?? 0, fixture.fixtureId, goal.playerId, goal.minute, goal.extra ?? 0, fixture.homeGoals, fixture.awayGoals].join('|')} make={(type, onProgress, signal) => recordGoalVideo({
          script, highlight, colors, type, onProgress, signal,
          text: {
            title: t('auction2.goalOfTournament'), player: goal.playerName, kind: tag,
            manager: `${seatOf(state, goal.seatId)?.displayName ?? ''} · ${minuteText(goal)}`,
            home: home?.displayName ?? '', away: away?.displayName ?? '', score: `${fixture.homeGoals}–${fixture.awayGoals}`,
            invite: t('auction2.videoInvite'),
          },
        })} shareText={t('auction2.videoText', { player: goal.playerName })} />
      </div>
      <MatchPitch script={script} colors={colors} getElapsedMs={getElapsedMs} />
    </section>
  );
}

/** Turns the goal into a video, then hands it to the phone's share sheet or saves it. Not offered where the browser cannot record one. */
function GoalVideo({ make, shareText }: { make: (type: string, onProgress: (share: number) => void, signal: AbortSignal) => Promise<File>; shareText: string }) {
  const { t } = useLocale();
  const [type, setType] = useState<string | null>(null);
  const [share, setShare] = useState<number | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [failed, setFailed] = useState(false);
  const running = useRef<AbortController | null>(null);
  // (Known in the browser only: the server's page has no button.)
   
  useEffect(() => { setType(goalVideoType()); }, []);
  useEffect(() => () => running.current?.abort(), []);
  if (!type) return null;

  const start = async () => {
    const control = new AbortController();
    running.current = control;
    setFailed(false);
    setShare(0);
    try {
      const made = await make(type, (value) => { if (!control.signal.aborted) setShare(value); }, control.signal);
      if (!control.signal.aborted) setFile(made);
    } catch {
      if (!control.signal.aborted) setFailed(true);
    } finally {
      if (!control.signal.aborted) setShare(null);
    }
  };
  const save = () => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    const link = document.createElement('a');
    link.href = url;
    link.download = file.name;
    document.body.appendChild(link);
    link.click();
    link.remove();
    // Some browsers start the download after this turn: the address has to outlive the click.
    window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
  };
  const send = async () => {
    if (!file) return;
    try {
      await navigator.share({ files: [file], text: shareText });
    } catch (error) {
      // Closing the share sheet is a choice; anything else, and he still gets his video.
      if (!(error instanceof DOMException && error.name === 'AbortError')) save();
    }
  };
  const canSend = file !== null && typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] });
  const button = 'flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm';
  return (
    <div className="mt-2 flex flex-wrap items-center justify-center gap-2 sm:justify-start" data-goal-video={file ? 'ready' : share !== null ? 'making' : 'idle'}>
      {!file && share === null && (
        <button type="button" onClick={() => void start()} className={`${button} bg-brand-yellow text-black`}><Video className="size-5 shrink-0" aria-hidden="true" />{t('auction2.videoMake')}</button>
      )}
      {share !== null && (
        <span className={`${button} relative overflow-hidden bg-line/50 text-white`} role="status">
          <span className="absolute inset-y-0 left-0 bg-brand-green/50" style={{ width: `${Math.round(share * 100)}%` }} aria-hidden="true" />
          <span className="relative">{t('auction2.videoMaking')}</span>
        </span>
      )}
      {canSend && <button type="button" onClick={() => void send()} className={`${button} bg-brand-green text-black`}><Share2 className="size-5 shrink-0" aria-hidden="true" />{t('auction2.videoSend')}</button>}
      {file && <button type="button" onClick={save} className={`${button} ${canSend ? 'bg-line/50 text-white' : 'bg-brand-green text-black'}`}><Download className="size-5 shrink-0" aria-hidden="true" />{t('auction2.videoSave')}</button>}
      {failed && <p className="w-full text-xs text-white/70" role="alert">{t('auction2.videoFailed')}</p>}
    </div>
  );
}
