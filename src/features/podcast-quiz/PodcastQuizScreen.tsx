'use client';

/**
 * The ორშაბათობა quiz in the podcast's own studio: how well do you know the show? One attempt, after every answer
 * the real moment from the episode tells whether it was right, then the verdict; at the end the leaderboard. The clock is the server's: leaving the
 * page does not stop it. Georgian only, like the podcast.
 */

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Clock, Loader2, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { ApiError } from '@/lib/api/api';
import {
  answerPodcastQuiz, getPodcastQuiz, getPodcastQuizBoard, openPodcastQuizQuestion,
  type PodcastQuizAnswer, type PodcastQuizBoard, type PodcastQuizOverview, type PodcastQuizQuestion, type PodcastQuizResult,
} from '@/lib/api/endpoints';
import { queryKeys } from '@/lib/queries/queryKeys';
import { orshabatobaDisplay } from '@/features/orshabatoba/fonts';
import { useGameSounds } from '@/lib/sounds/useGameSounds';
import { directStudio, type CrowdMood } from '@/features/live-show/studioDirector';
import type { ShowScreen } from '@/features/live-show/useShowSim';
import { StudioBackdrop } from '@/features/live-show/views/HostScreen';
import { ClipPlayer } from './ClipPlayer';
import { QuizBoard } from './QuizBoard';
import { QuizQuestion } from './QuizQuestion';
import { quizTime } from './quizFormat';
import { VERDICT_TEXT, verdictFor } from './VerdictStamp';

/** The server, or a stand-in for the demo page. */
export interface QuizApi {
  overview: () => Promise<PodcastQuizOverview>;
  question: (index: number) => Promise<PodcastQuizQuestion>;
  answer: (index: number, answer: PodcastQuizAnswer) => Promise<PodcastQuizResult>;
  board: () => Promise<PodcastQuizBoard>;
}
export const quizApi = (slug: string, userId: string | null): QuizApi => ({
  overview: () => getPodcastQuiz(slug),
  question: (index) => openPodcastQuizQuestion(slug, userId, index),
  answer: (index, answer) => answerPodcastQuiz(slug, userId, index, answer),
  board: () => getPodcastQuizBoard(slug),
});

const RETRIES_MS = [600, 1_500, 3_000];
const wait = (ms: number) => new Promise((resolve) => { window.setTimeout(resolve, ms); });
/** The server looked at it and said no: asking again changes nothing. */
const refused = (e: unknown) => e instanceof ApiError && e.status >= 400 && e.status < 500 && e.status !== 429 && e.status !== 408;

const isMissing = (e: unknown) => e instanceof ApiError && e.status === 404;

/** The clock runs on the server while a reply is lost, so a failed call is repeated by itself before it asks the player. */
async function stubborn<T>(call: () => Promise<T>): Promise<T> {
  for (const ms of RETRIES_MS) {
    try { return await call(); } catch (e) { if (refused(e)) throw e; await wait(ms); }
  }
  return call();
}

type Play = { q: PodcastQuizQuestion; deadline: number; sent: PodcastQuizAnswer | undefined; result: PodcastQuizResult | null; shown: boolean; before: PodcastQuizOverview['you'] };

const SOUNDS = ['dailyCorrect', 'wrongAnswer'] as const;
const CARD = 'mx-auto w-full max-w-2xl rounded-2xl bg-surface-page-alt/90 p-4 ring-1 ring-line backdrop-blur-md sm:p-5';
const PRIMARY = 'flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl bg-brand-yellow px-5 font-poppins text-base font-bold text-play-ink transition-colors hover:bg-brand-yellow-deep disabled:opacity-60';

function Dots({ total, results, current }: { total: number; results: boolean[]; current: number | null }) {
  return (
    <div className="flex gap-1" aria-hidden>
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className={cn('h-1.5 min-w-0 flex-1 rounded-full', i < results.length ? (results[i] ? 'bg-brand-green' : 'bg-brand-red') : i === current ? 'bg-white' : 'bg-line')} />
      ))}
    </div>
  );
}

/** What the hosts do: read the question, cheer a right answer, and smash the laptop over a second miss in a row. */
function useStudioCue(play: Play | null, done: boolean) {
  const result = play?.shown ? play.result : null;
  const results = result?.you.results;
  const index = play?.q.index ?? 0;
  const mood: CrowdMood | null = !result ? null
    : result.correct ? 'great'
      : results && index > 0 && results[index - 1] === false ? 'disaster' : 'bad';
  const phase = !play ? (done ? 'champion' : 'lobby') : result ? 'reveal' : 'question';
  return useMemo(() => {
    const screen: ShowScreen = phase === 'champion' ? { kind: 'champion', board: [] }
      : phase === 'lobby' ? { kind: 'lobby', openedAt: 0, closesAt: 0 }
        : phase === 'reveal' ? { kind: 'reveal', stage: 0, q: index, until: 0 }
          : { kind: 'question', stage: 0, q: index, shownAt: 0, startsAt: 0, deadline: 0 };
    return directStudio({ screen, now: 0, speed: 1, correctShare: null, moodOverride: mood });
  }, [phase, index, mood]);
}

export function PodcastQuizScreen({ slug, api, userId, signedOut, onSignIn, onExit }: {
  slug: string;
  api: QuizApi;
  userId: string | null;
  signedOut: boolean;
  onSignIn: () => void;
  onExit: () => void;
}) {
  const queryClient = useQueryClient();
  const { playSfx } = useGameSounds(SOUNDS);
  const overview = useQuery({
    queryKey: queryKeys.podcastQuiz.overview(slug, userId), queryFn: api.overview, staleTime: 0, refetchOnWindowFocus: false,
    retry: (n, e) => n < 2 && !refused(e),
  });
  const quiz = overview.data;
  const you = quiz?.you ?? null;
  // Closed since this page last saw it: what is remembered of it no longer counts.
  const closed = isMissing(overview.error);

  const [play, setPlay] = useState<Play | null>(null);
  const [opening, setOpening] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const scroll = useRef<HTMLDivElement>(null);
  const verdict = useRef<HTMLDivElement>(null);

  const board = useQuery({
    queryKey: queryKeys.podcastQuiz.board(slug, userId), queryFn: api.board, enabled: !!quiz && !play, staleTime: 15_000,
  });

  const running = !!play && play.sent === undefined;
  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setNow(Date.now()), 200);
    return () => window.clearInterval(id);
  }, [running]);
  const leftMs = play ? Math.max(0, play.deadline - now) : 0;

  const open = async (index: number) => {
    if (opening) return;
    setOpening(true);
    setError(null);
    try {
      const q = await stubborn(() => api.question(index));
      // Counted from the reply: the server allows a few seconds more for the way back.
      const at = Date.now();
      setNow(at);
      setPlay({ q, deadline: at + q.left_ms, sent: undefined, result: null, shown: false, before: you });
      scroll.current?.scrollTo({ top: 0 });
    } catch (e) {
      // Another tab or phone has moved this attempt on: start again from where it is now.
      if (refused(e)) { setPlay(null); void overview.refetch(); }
      setError('კითხვა ვერ ჩაიტვირთა. სცადე თავიდან.');
    } finally {
      setOpening(false);
    }
  };

  const send = useCallback(async (index: number, answer: PodcastQuizAnswer) => {
    setError(null);
    setPlay((p) => (p && p.q.index === index && !p.result ? { ...p, sent: answer } : p));
    try {
      const result = await stubborn(() => api.answer(index, answer));
      // The clip says it first; without one there is nothing to wait for.
      setPlay((p) => (p && p.q.index === index ? { ...p, result, shown: !result.solution.clip } : p));
    } catch (e) {
      if (refused(e)) { setPlay(null); void overview.refetch(); }
      setError('პასუხი ვერ გაიგზავნა. შეამოწმე ინტერნეტი და სცადე თავიდან.');
    }
  }, [api, overview]);

  // The clock running out and a tap can land in the same moment: the first one counts.
  const answered = useRef<PodcastQuizQuestion | null>(null);
  const openQuestion = running ? play.q : null;
  const onAnswer = useCallback((answer: PodcastQuizAnswer) => {
    if (!openQuestion || answered.current === openQuestion) return;
    answered.current = openQuestion;
    void send(openQuestion.index, answer);
  }, [openQuestion, send]);
  const timeUp = running && leftMs === 0;
  useEffect(() => { if (timeUp) onAnswer(null); }, [timeUp, onAnswer]);

  const verdictOf = play?.shown ? play.result : null;
  useEffect(() => {
    if (!verdictOf) return;
    const key = queryKeys.podcastQuiz.overview(slug, userId);
    // A reply still on its way from before this answer must not put the old score back.
    void queryClient.cancelQueries({ queryKey: key }).then(() => queryClient.setQueryData<PodcastQuizOverview>(key, (o) => (o ? { ...o, you: verdictOf.you } : o)));
    if (verdictOf.you.done) void queryClient.invalidateQueries({ queryKey: queryKeys.podcastQuiz.board(slug, userId) });
  }, [verdictOf, queryClient, slug, userId]);
  useEffect(() => { if (verdictOf) playSfx(verdictOf.correct ? 'dailyCorrect' : 'wrongAnswer'); }, [verdictOf, playSfx]);
  const showVerdict = useCallback(() => setPlay((p) => (p?.result && !p.shown ? { ...p, shown: true } : p)), []);

  const settled = play?.result ? `${play.q.index}:${play.shown}` : null;
  const stamped = !!play?.shown;
  // At the verdict the answers come back above the video: it takes its new place at once, so the stamp lands on a still one.
  useLayoutEffect(() => { if (settled !== null) verdict.current?.scrollIntoView({ block: 'nearest', behavior: stamped ? 'instant' : 'smooth' }); }, [settled, stamped]);

  // While the clip plays, a reply in the background may already know the verdict: the page does not.
  const score = play ? (play.shown && play.result ? play.result.you : play.before) : you;
  const cue = useStudioCue(play, !!you?.done);

  const errorLine = error && <p role="alert" className="mt-3 text-center font-poppins text-sm font-bold text-brand-yellow">{error}</p>;
  let panel;
  if (play) {
    const { q, result, sent, shown } = play;
    const seconds = Math.ceil(leftMs / 1000);
    const share = result?.right_share == null ? null : Math.round(result.right_share * 100);
    panel = (
      <div className={CARD}>
        <div className="mb-3 flex items-center justify-between gap-3 font-poppins text-sm font-bold text-white">
          <span>კითხვა {q.index + 1} / {q.total}</span>
          {!result && (
            <span role="timer" className={cn('inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-base tabular-nums', seconds <= 5 ? 'bg-brand-red text-white' : 'bg-line/50')}>
              <Clock className="size-4" aria-hidden /> {seconds}
            </span>
          )}
        </div>
        <Dots total={q.total} results={score?.results ?? []} current={q.index} />
        <div className="mt-4">
          <QuizQuestion key={q.index} q={q} leftMs={leftMs} sent={sent} result={shown ? result : null} watching={!!result && !shown} onAnswer={onAnswer} />
        </div>
        {/* Always there: the clip's player has to outlive the question (see ClipPlayer). */}
        <div ref={verdict} className={result ? 'mt-4 flex scroll-mb-4 flex-col gap-4' : 'hidden'}>
          <ClipPlayer clip={result?.solution.clip ?? null} episode={result?.solution.episode ?? null} verdict={shown && result ? verdictFor(result) : null} onEnd={showVerdict} />
          {result && shown && (
            <div role="status" className={cn('flex items-start gap-3 rounded-2xl border-2 px-4 py-3 font-poppins text-white', result.correct ? 'border-brand-green bg-brand-green/25' : 'border-brand-red bg-brand-red/15')}>
              {result.correct ? <Check className="mt-0.5 size-6 shrink-0 text-brand-green" aria-hidden /> : <X className="mt-0.5 size-6 shrink-0 text-brand-red" aria-hidden />}
              <div className="min-w-0 flex-1">
                <p className="text-base font-bold">{VERDICT_TEXT[verdictFor(result)]}</p>
                <p className="mt-0.5 text-sm font-semibold leading-snug [overflow-wrap:anywhere]">{result.correct ? result.solution.text : `სწორი პასუხი: ${result.solution.text}`}</p>
                {share !== null && <p className="mt-1 text-sm text-white/70">სწორად უპასუხა მოთამაშეების <span className="whitespace-nowrap">{share}%-მა</span></p>}
              </div>
            </div>
          )}
          {result && shown && (
            <button type="button" disabled={opening} className={PRIMARY} onClick={() => { if (result.you.done) { setPlay(null); scroll.current?.scrollTo({ top: 0 }); } else void open(q.index + 1); }}>
              {opening && <Loader2 className="size-5 animate-spin" aria-hidden />}
              {result.you.done ? 'შედეგის ნახვა' : 'შემდეგი კითხვა'}
            </button>
          )}
        </div>
        {errorLine}
        {error && !result && sent !== undefined && (
          <button type="button" className={cn(PRIMARY, 'mt-3')} onClick={() => void send(q.index, sent)}>თავიდან გაგზავნა</button>
        )}
      </div>
    );
  } else if (!quiz || closed) {
    panel = (
      <div className={cn(CARD, 'max-w-md text-center')}>
        {overview.isError ? (
          <>
            <p className="font-poppins text-lg font-bold text-white">{closed ? 'ქვიზი ახლა დახურულია.' : 'ქვიზი ვერ ჩაიტვირთა.'}</p>
            <button type="button" className={cn(PRIMARY, 'mt-4')} onClick={() => (closed ? onExit() : void overview.refetch())}>{closed ? 'უკან' : 'თავიდან ცდა'}</button>
          </>
        ) : <Loader2 className="mx-auto size-8 animate-spin text-white" aria-label="იტვირთება" />}
      </div>
    );
  } else if (you?.done) {
    panel = (
      <div className={cn(CARD, 'max-w-md text-center')}>
        <p className="font-poppins text-base font-semibold text-white/70">შენი შედეგი</p>
        <p className={cn(orshabatobaDisplay.className, 'mt-2 text-6xl leading-none text-white')}>{you.correct}<span className="text-3xl text-white/70"> / {quiz.total}</span></p>
        <p className="mt-3 font-poppins text-base font-semibold text-white">
          {you.rank != null && <span className="text-brand-yellow">#{you.rank} ადგილი · </span>}{quizTime(you.time_ms)}
        </p>
        <div className="mt-4"><Dots total={quiz.total} results={you.results} current={null} /></div>
        {errorLine}
      </div>
    );
  } else {
    const begun = !!you && you.answered > 0;
    panel = (
      <div className={cn(CARD, 'max-w-md text-center')}>
        <h1 className={cn(orshabatobaDisplay.className, 'text-3xl leading-tight text-white sm:text-4xl')}>{quiz.title}</h1>
        <p className="mt-3 font-poppins text-base font-semibold leading-snug text-white">{quiz.total} კითხვა იმაზე, რაც გადაცემაში უთქვამთ.</p>
        <ul className="mt-4 flex flex-col gap-1.5 rounded-2xl bg-line/30 px-4 py-3 text-left font-poppins text-sm font-semibold text-white">
          <li>• მხოლოდ ერთი ცდა გაქვს</li>
          <li>• თითო კითხვაზე {quiz.seconds} წამი</li>
          <li>• თუ გახვალ, კითხვის დრო მაინც გადის</li>
        </ul>
        {begun && <div className="mt-4"><Dots total={quiz.total} results={you.results} current={you.answered} /></div>}
        <button type="button" disabled={opening} className={cn(PRIMARY, 'mt-5')} onClick={() => (signedOut ? onSignIn() : void open(you?.answered ?? 0))}>
          {opening && <Loader2 className="size-5 animate-spin" aria-hidden />}
          {signedOut ? 'შედი და ითამაშე' : begun ? `გაგრძელება: კითხვა ${you.answered + 1}` : 'დაწყება'}
        </button>
        {errorLine}
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[100] overflow-hidden bg-surface-page-alt font-fun">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[60dvh] lg:inset-0 lg:h-auto"><StudioBackdrop cue={cue} /></div>
      <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-black/75 to-transparent" aria-hidden />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[55dvh] bg-gradient-to-t from-surface-page-alt from-[45%] to-transparent lg:h-1/2 lg:from-black/70 lg:from-0%" aria-hidden />
      <div className="absolute inset-0 flex flex-col">
        <header className="flex shrink-0 items-center gap-3 px-3 py-3 sm:px-5">
          <button type="button" onClick={onExit} aria-label="გასვლა" className="flex size-11 shrink-0 items-center justify-center rounded-full bg-black/55 text-white ring-1 ring-line backdrop-blur-md transition-colors hover:bg-black/75">
            <X className="size-5" strokeWidth={2.5} />
          </button>
          <div className="min-w-0 flex-1 truncate font-poppins text-xl font-bold text-white drop-shadow">ორშაბათობა</div>
          {play && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-black/55 px-3 py-1.5 font-poppins text-sm font-bold tabular-nums text-white ring-1 ring-line backdrop-blur-md">
              <Check className="size-4 text-brand-green" aria-hidden /> {score?.correct ?? 0}
            </span>
          )}
        </header>
        <div ref={scroll} className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          {play ? (
            // The studio shows above a short question; a long one covers it rather than push an answer off the screen.
            <main className="flex min-h-full items-end px-3 pb-3 pt-1 sm:px-5 lg:items-center lg:pt-0">{panel}</main>
          ) : (
            <main className="mx-auto flex min-h-full w-full max-w-5xl flex-col items-stretch gap-4 px-3 pb-6 pt-[34dvh] sm:px-5 lg:flex-row lg:items-end lg:justify-center lg:pt-0">
              <div className="w-full lg:max-w-md">{panel}</div>
              {quiz && !closed && <div className="mx-auto w-full max-w-md lg:mx-0"><QuizBoard board={board.data} total={quiz.total} failed={board.isError} onRetry={() => void board.refetch()} /></div>}
            </main>
          )}
        </div>
      </div>
    </div>
  );
}
