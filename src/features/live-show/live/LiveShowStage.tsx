'use client';

/**
 * The ორშაბათობა live show on the real server: the 3D studio (Tato and Kala reacting to the crowd) with the round,
 * leaders and lobby drawn over it, and the interactive question beside it (below it on a phone). Everyone — hosts,
 * players and spectators — sees the same studio and the same question; only registered players get answer buttons.
 *
 * Data comes in as plain props (the WL live state, the clock, the lobby slots), so a dev page can drive it from a
 * fake stream exactly as the server would.
 */

import { useImmersiveStore } from '@/stores/immersive.store';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Crown, LogOut, Users, X } from 'lucide-react';
import { LayoutGroup, motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import type { WlAnswerAck, WlBoardRow, WlDispatchEventPayload, WlSkyLatePayload } from '@/lib/realtime/socket.types';
import type { WlLiveScreen } from '@/features/weekend-league/live/useWlLive';
import { SHOW_COPY } from '../show.copy';
import type { SimPlayer } from '../show.sim';
import type { ShowAnswer, ShowLocale } from '../show.types';
import type { ShowScreen, ShowState } from '../useShowSim';
import { HostScreen } from '../views/HostScreen';
import { QuestionView } from '../views/QuestionViews';
import { ShowHeader, StageIntro } from '../views/ShowScreens';
import { ArenaScoreSplash } from '@/components/game/ArenaScoreSplash';
import { WlKindQuestion } from './WlKindQuestion';
import { ClipReveal } from './ClipReveal';
import { SkyShotShowStage, skyShotHeightOf } from './SkyShotShowStage';
import {
  awaitsClip, bigRounds, clipOf, correctIdOf, showKindOf, WL_SHOW_KINDS, toBoard, toRevealStats, toShowQuestion, toStages, type LiveShowKind, type ShowRound,
} from './showLive.adapter';

export type LiveShowPhase = 'pregame' | 'countdown' | 'game';

export interface LiveShowStageProps {
  locale: ShowLocale;
  title: string;
  phase: LiveShowPhase;
  /** Server-clock now (ms). */
  now: number;
  kickoffMs: number | null;
  registered: number | null;
  /** The WL live screen + board for this event. */
  screen: WlLiveScreen;
  board: WlBoardRow[];
  score: number;
  selfUserId: string | null;
  /** Registered and seated: may answer. Spectators see the same screens without buttons. */
  canAnswer: boolean;
  onAnswer: (answer: unknown) => void;
  /** Bumps when a rejected answer unlocks the question again. */
  retryNonce: number;
  /** The latest answer ack (Sky Shot shows a wrong typed answer from it). */
  lastAck?: WlAnswerAck | null;
  /** The attempt whose typed answer is being asked about again after a disconnect. */
  recovering?: string | null;
  /** Your Sky Shot answers that were settled in the background. */
  late?: WlSkyLatePayload[];
  rounds?: ShowRound[] | null;
  /** Before kickoff: the registration / host Start panel. */
  pregamePanel: ReactNode;
  /** During the Start countdown: big seconds + late registration. */
  countdownPanel: ReactNode;
  lobbyLine: string;
  onExit: () => void;
  /** The /orshabatoba page: the 3D studio fills the whole screen and the panel floats over it, with an X to leave. */
  fullPage?: boolean;
  /** Cut at a round end: watches from then on (the server refuses this player's answers). */
  eliminated?: boolean;
  /** Clips start with sound (the hosts' screen, which the stream takes its sound from). */
  clipSound?: boolean;
}

const DISPATCH_LEAD_MS = 3_000;
const REVEAL_HOLD_MS = 5_000;
/** The round card gives way this long before the window opens, so the first question still gets reading time. */
const INTRO_READ_MS = 1_500;
/** Server: a round's first question carries this intro lead (WL_ROUND_INTRO_MS) on top of DISPATCH_LEAD_MS. */
const ROUND_INTRO_MS = 2_200;

function youOf(selfUserId: string | null, score: number): SimPlayer {
  return {
    id: selfUserId ?? 'you', name: '', skill: 0, alive: true, outAfterStage: null,
    points: score, timeMs: 0, finalPoints: score, finalTimeMs: 0,
  };
}

function promptOf(attempt: WlDispatchEventPayload, locale: ShowLocale): string {
  const prompt = attempt.question?.['prompt'] as { ka?: unknown; en?: unknown } | null | undefined;
  return String((locale === 'ka' ? prompt?.ka : prompt?.en) ?? prompt?.ka ?? '');
}

function ackResult(ack: WlAnswerAck | null): { points: number; correct: boolean } | null {
  return ack && ack.accepted ? { points: ack.points, correct: ack.correct } : null;
}

const NO_BOARD: WlBoardRow[] = [];

export function LiveShowStage(props: LiveShowStageProps) {
  const { locale, title, phase, now, kickoffMs, registered, screen: liveScreen, board: incomingBoard, score: liveScore, selfUserId, canAnswer, onAnswer, retryNonce, rounds } = props;
  // A reveal that opens with a clip: until it has played, this screen must not say who was right, so the verdict, the
  // score and the board stay as they were when the question went out.
  const [clipSound, setClipSound] = useState(props.clipSound ?? false);
  const [clipDone, setClipDone] = useState<string | null>(null);
  const clipAttempt = (liveScreen.kind === 'question' || liveScreen.kind === 'reveal') && awaitsClip(liveScreen.attempt) ? liveScreen.attempt : null;
  const clip = liveScreen.kind === 'reveal' ? clipOf(liveScreen.reveal) : null;
  const clipKey = liveScreen.kind === 'reveal' ? liveScreen.reveal.attempt_id : null;
  const clipPlaying = clip != null && clipKey != null && clipDone !== clipKey;
  const verdictHeld = clipPlaying || (clipAttempt != null && liveScreen.kind === 'question');
  const [before, setBefore] = useState<{ attemptId: string; board: WlBoardRow[]; score: number } | null>(null);
  if (clipAttempt && liveScreen.kind === 'question' && before?.attemptId !== clipAttempt.attempt_id) {
    // Joined or reconnected with the answer already in: its points are in the score, so take them back out.
    const counted = liveScreen.answer?.accepted ? liveScreen.answer.points : 0;
    setBefore({ attemptId: clipAttempt.attempt_id, board: incomingBoard, score: Math.max(0, liveScore - counted) });
  }
  const snapshot = before && before.attemptId === (clipAttempt?.attempt_id ?? clipKey) ? before : null;
  // Arrived in the middle of the clip: there is no board from before it, so none is shown until it has played.
  const arrivedLate = clipPlaying && !snapshot && liveScreen.kind === 'reveal'
    ? { board: NO_BOARD, score: Math.max(0, liveScore - (liveScreen.answer?.accepted ? liveScreen.answer.points : 0)) }
    : null;
  const kept = verdictHeld ? snapshot ?? arrivedLate : null;
  const liveBoard = kept?.board ?? incomingBoard;
  const score = kept?.score ?? liveScore;
  // A cut flips an eliminated player to the (slightly delayed) spectator feed, and that resubscribe starts empty. Hold
  // the last screen and leaderboard until the new feed catches up, so the round break shows their fate instead of a
  // blank round-1 card and an empty board.
  const [held, setHeld] = useState<{ screen: typeof liveScreen; board: typeof liveBoard; from: typeof liveBoard } | null>(null);
  // `from` is the board prop this was taken from, so an empty incoming board can't re-trigger the update forever.
  if (liveScreen.kind !== 'waiting' && (held?.screen !== liveScreen || held.from !== liveBoard)) {
    setHeld({ screen: liveScreen, board: liveBoard.length > 0 ? liveBoard : held?.board ?? liveBoard, from: liveBoard });
  }
  const screen = phase === 'game' && liveScreen.kind === 'waiting' && held ? held.screen : liveScreen;
  const board = liveBoard.length > 0 ? liveBoard : held?.board ?? liveBoard;
  // Rounds seen so far (round_index → kind), for headers when the server sends no layout.
  const [seen, setSeen] = useState<Map<number, ShowRound>>(() => new Map());
  // The answer key rides on the reveal: merge it into the attempt so every view (incl. the WL kinds) can show it.
  const rawAttempt = screen.kind === 'question' || screen.kind === 'reveal' ? screen.attempt : null;
  const attempt: typeof rawAttempt = rawAttempt && screen.kind === 'reveal'
    ? { ...rawAttempt, evaluation: { ...(rawAttempt.evaluation ?? {}), ...(screen.reveal.evaluation ?? {}) } }
    : rawAttempt;
  if (attempt) {
    const prev = seen.get(attempt.round_index);
    const kind: LiveShowKind = showKindOf(attempt);
    const count = Math.max(prev?.count ?? 0, attempt.question_index + 1);
    if (!prev || prev.kind !== kind || prev.count !== count) setSeen(new Map(seen).set(attempt.round_index, { kind, count }));
  }
  const stages = useMemo(() => toStages(rounds, seen), [rounds, seen]);

  // Your tap, per attempt (the server's ack follows; a rejection clears it).
  const [picked, setPicked] = useState<{ attemptId: string; answer: ShowAnswer } | null>(null);
  const [nonceSeen, setNonceSeen] = useState(retryNonce);
  // An attempt whose ack went missing and was retried: the server keeps the FIRST accepted answer, which may not be
  // the latest tap, so that attempt waits for the shared reveal instead of colouring a possibly wrong option.
  const [retriedAttempt, setRetriedAttempt] = useState<string | null>(null);
  if (nonceSeen !== retryNonce) {
    setNonceSeen(retryNonce);
    if (picked) setRetriedAttempt(picked.attemptId);
    setPicked(null);
  }
  const serverAck = screen.kind === 'question' || screen.kind === 'reveal' ? screen.answer : null;
  // The option the server actually accepted wins over this tab's tap (a retry or a second tab may have tapped
  // another); without one (an older server), the local tap stands in, except on a retried attempt.
  const acceptedId = serverAck?.accepted ? serverAck.answer_id ?? null : null;
  const localTap = picked && attempt && picked.attemptId === attempt.attempt_id ? picked.answer : null;
  // The server already holds an answer (e.g. after a reconnect): lock the buttons even without the local tap.
  const yourAnswer: ShowAnswer | null = acceptedId && serverAck?.accepted
    ? { kind: 'choice', optionId: acceptedId, elapsedMs: serverAck.elapsedMs }
    : localTap ?? (serverAck?.accepted ? { kind: 'choice', optionId: '', elapsedMs: serverAck.elapsedMs } : null);

  // Ranked feel: your option turns green/red the moment the server's ack lands (the correct option itself waits for
  // the shared reveal), and a correct tap splashes its points.
  const immersive = phase !== 'pregame';
  const enterImmersive = useImmersiveStore((s) => s.enter);
  const leaveImmersive = useImmersiveStore((s) => s.leave);
  useEffect(() => {
    if (!immersive) return;
    enterImmersive();
    return leaveImmersive;
  }, [immersive, enterImmersive, leaveImmersive]);

  const verdictId = acceptedId
    ?? (localTap && retriedAttempt !== attempt?.attempt_id && (localTap.kind === 'choice' || localTap.kind === 'reveal_choice')
      ? localTap.optionId
      : null);
  const verdict = !verdictHeld && attempt && serverAck?.accepted && verdictId
    ? { optionId: verdictId, correct: serverAck.correct, correctId: serverAck.correct_id ?? null }
    : null;

  // A new question starts at the top (prompt and timer in view); the reveal keeps the scroll.
  // The page may scroll inside the app shell's pane, not the window: bring the stage itself into view.
  const rootRef = useRef<HTMLDivElement>(null);
  /** Full page: the element that actually scrolls (the root is overflow-hidden). */
  const scrollRef = useRef<HTMLDivElement>(null);
  const questionId = screen.kind === 'question' ? screen.attempt.attempt_id : null;
  useEffect(() => {
    if (!questionId || !rootRef.current) return;
    // Full screen, the stage is its own scroller; inline (pre-game) the app pane scrolls.
    if (phase === 'pregame') rootRef.current.scrollIntoView({ block: 'start' });
    else (scrollRef.current ?? rootRef.current).scrollTo({ top: 0 });
  }, [questionId, phase]);

  const reveal = screen.kind === 'reveal' && !clipPlaying ? screen.reveal : null;
  const question = attempt ? toShowQuestion(attempt, correctIdOf(reveal)) : null;
  const revealStats = reveal ? toRevealStats(reveal) : null;
  const showBoard = useMemo(() => {
    const final = screen.kind === 'final_result' ? screen.result.board : screen.kind === 'game_result' ? screen.result.board : null;
    return toBoard(final ?? board, locale);
  }, [screen, board, locale]);

  // Between rounds: the next round's first question arrives early (server adds ROUND_BREAK_MS); until its intro would
  // start, show the leaderboard and a countdown to the next round.
  const roundBreak = (() => {
    if (phase !== 'game' || screen.kind !== 'question') return null;
    const a = screen.attempt;
    if (a.round_index === 0 || a.question_index !== 0) return null;
    const ended = rounds?.[a.round_index - 1];
    if (!ended?.cut) return null;
    const introAt = a.playableAt - DISPATCH_LEAD_MS - ROUND_INTRO_MS;
    const big = bigRounds(rounds);
    return now < introAt ? { finished: big.of[a.round_index - 1] ?? a.round_index, total: big.total, cut: ended.cut, round: a.round_index, until: introAt } : null;
  })();

  const showScreen: ShowScreen = (() => {
    if (phase !== 'game') return { kind: 'lobby', openedAt: 0, closesAt: kickoffMs ?? now };
    switch (screen.kind) {
      case 'question': {
        const a = screen.attempt;
        if (a.question_index === 0 && now < a.playableAt - INTRO_READ_MS) return { kind: 'stage_intro', stage: a.round_index, until: a.playableAt - INTRO_READ_MS };
        return { kind: 'question', stage: a.round_index, q: a.question_index, shownAt: a.playableAt - DISPATCH_LEAD_MS, startsAt: a.playableAt, deadline: a.deadlineAt };
      }
      case 'reveal':
        // The clip is still part of the question: the studio reacts once the answer is out.
        if (clipPlaying) return { kind: 'question', stage: screen.reveal.round_index, q: screen.reveal.question_index, shownAt: now, startsAt: now - 1, deadline: now };
        return { kind: 'reveal', stage: screen.reveal.round_index, q: screen.reveal.question_index, until: now + REVEAL_HOLD_MS };
      case 'game_result':
      case 'final_result':
        return { kind: 'champion', board: showBoard };
      default:
        return { kind: 'stage_intro', stage: 0, until: now };
    }
  })();

  const stageIndex = 'stage' in showScreen ? showScreen.stage : 0;
  // No round badge before the game or on the final board.
  const inRound = phase === 'game' && showScreen.kind !== 'champion';
  const stage = inRound ? stages[stageIndex] ?? stages[0] ?? null : null;
  const you = youOf(selfUserId, score);
  const rank = selfUserId ? showBoard.find((r) => r.id === selfUserId)?.rank ?? null : null;
  const field = Math.max(registered ?? 0, showBoard.length);
  // Players still in: the starting field cut down by every cut before the current round (the server rounds % up).
  const aliveBefore = (roundIndex: number) => {
    let n = field;
    for (let i = 0; i < roundIndex; i += 1) {
      const c = rounds?.[i]?.cut;
      if (!c) continue;
      n = c.keep_count != null ? Math.min(n, c.keep_count) : Math.ceil((n * (c.keep_percent ?? 100)) / 100);
    }
    return n;
  };
  const alive = phase === 'game' ? aliveBefore(showScreen.kind === 'champion' ? (rounds?.length ?? 0) : stageIndex) : field;
  // Your fate at a cut, from your place against the cut line (the role flip from /current can lag the break).
  const breakStatus = (() => {
    if (!roundBreak) return null;
    if (props.eliminated) return 'out' as const;
    if (!canAnswer || rank == null) return null;
    return rank <= aliveBefore(roundBreak.round) ? 'through' as const : 'out' as const;
  })();

  const state = {
    pack: { id: 'live', title: { en: title, ka: title }, stages },
    settings: { title, joinMinutes: 0, georgiaOnly: false },
    screen: showScreen,
    now,
    paused: false,
    speed: 1,
    fieldSize: field,
    players: [],
    you,
    youAlive: canAnswer,
    yourAnswer,
    yourResult: verdictHeld ? null : ackResult(serverAck),
    reveal: revealStats,
    answeredCount: revealStats?.answered ?? 0,
    aliveCount: alive,
    board: showBoard,
    stage,
    question,
  } satisfies ShowState;

  const windowMs = attempt ? Math.max(1_000, attempt.deadlineAt - attempt.playableAt) : 10_000;
  // Zoom out eases over five steps; evolution shows one era per step, however many there are.
  const steps = question?.kind === 'evolution' ? Math.max(1, question.eras.length) : 5;
  const stepMs = windowMs / steps;
  // Answers are open only inside the server window: a late reveal or a stalled socket must not leave taps live.
  const windowOpen = showScreen.kind === 'question' && now >= showScreen.startsAt && now < showScreen.deadline;
  const submit = (a: ShowAnswer) => {
    if (!attempt || !canAnswer || yourAnswer || !windowOpen) return;
    if (a.kind !== 'choice' && a.kind !== 'reveal_choice') return;
    setPicked({ attemptId: attempt.attempt_id, answer: a });
    onAnswer(a.optionId);
  };

  let panel: ReactNode;
  if (phase === 'pregame') panel = props.pregamePanel;
  else if (phase === 'countdown') panel = props.countdownPanel;
  else if (screen.kind === 'cancelled') {
    panel = (
      <PanelCard>
        <p className="font-poppins text-lg font-black text-white">{locale === 'ka' ? 'თამაში გაუქმდა.' : 'The game was cancelled.'}</p>
        <button type="button" onClick={props.onExit} className="mt-4 rounded-xl bg-line/50 px-6 py-3 font-poppins text-sm font-black text-white hover:bg-line/80">
          {locale === 'ka' ? 'გასვლა' : 'Exit'}
        </button>
      </PanelCard>
    );
  } else if (showScreen.kind === 'champion') {
    panel = <FinalBoard locale={locale} board={showBoard} selfUserId={selfUserId} yourScore={canAnswer ? score : null} onExit={props.onExit} />;
  } else if (roundBreak) {
    panel = (
      <RoundBreak
        locale={locale}
        finished={roundBreak.finished}
        total={roundBreak.total}
        cut={roundBreak.cut}
        status={breakStatus}
        secondsLeft={Math.max(0, Math.ceil((roundBreak.until - now) / 1000))}
        board={showBoard}
        selfUserId={selfUserId}
      />
    );
  } else if (showScreen.kind === 'stage_intro' && stage) {
    panel = <StageIntro locale={locale} stage={stage} index={showScreen.stage} count={Math.max(stages.length, 1)} />;
  } else if (clipPlaying && clip && attempt) {
    panel = (
      <div className="flex flex-col gap-4">
        <p className="text-center font-poppins text-base font-bold leading-snug text-white [overflow-wrap:anywhere] sm:text-xl">{promptOf(attempt, locale)}</p>
        <ClipReveal key={clipKey} clip={clip} locale={locale} soundOn={clipSound} onSound={setClipSound} onDone={() => setClipDone(clipKey)} />
      </div>
    );
  } else if (attempt && WL_SHOW_KINDS.has(attempt.kind) && (showScreen.kind === 'question' || showScreen.kind === 'reveal')) {
    // Put in order / career path / who am I: the Weekend League views, inside the studio panel.
    const secondsLeft = showScreen.kind === 'question' ? Math.max(0, Math.ceil((showScreen.deadline - Math.max(now, showScreen.startsAt)) / 1000)) : null;
    panel = (
      <div className="relative pb-4">
        {stage && (
          <ShowHeader
            locale={locale}
            stageIndex={showScreen.stage}
            stageCount={Math.max(stages.length, 1)}
            stage={stage}
            qIndex={showScreen.q}
            secondsLeft={secondsLeft}
            points={score}
            rank={canAnswer ? rank : null}
            alive={alive}
            spectating={!canAnswer}
          />
        )}
        <div className="mx-auto mt-4 w-full max-w-xl px-1">
          <WlKindQuestion
            key={`${attempt.attempt_id}:${retryNonce}`}
            attempt={attempt}
            now={now}
            canAnswer={canAnswer}
            ack={serverAck}
            revealed={showScreen.kind === 'reveal'}
            onAnswer={onAnswer}
            held={verdictHeld}
          />
        </div>
        {canAnswer && !verdictHeld && (
          <div className="pointer-events-none absolute inset-x-0 top-1/2 z-20 flex justify-center">
            <ArenaScoreSplash key={attempt.attempt_id} show={serverAck?.accepted === true && serverAck.correct === true} points={serverAck?.accepted ? serverAck.points : null} side="right" />
          </div>
        )}
      </div>
    );
  } else if (question && (showScreen.kind === 'question' || showScreen.kind === 'reveal')) {
    const secondsLeft = showScreen.kind === 'question' ? Math.max(0, Math.ceil((showScreen.deadline - Math.max(now, showScreen.startsAt)) / 1000)) : null;
    panel = (
      <div className="relative pb-16">
        {stage && (
          <ShowHeader
            locale={locale}
            stageIndex={showScreen.stage}
            stageCount={Math.max(stages.length, 1)}
            stage={stage}
            qIndex={showScreen.q}
            secondsLeft={secondsLeft}
            points={score}
            rank={canAnswer ? rank : null}
            alive={alive}
            spectating={!canAnswer}
          />
        )}
        <div className="mx-auto mt-4 w-full max-w-xl px-1">
          {canAnswer && showScreen.kind === 'question' && now < showScreen.startsAt && (
            <p className="mb-2 text-center font-poppins text-sm font-bold text-brand-yellow">
              {locale === 'ka'
                ? `პასუხი იხსნება ${Math.ceil((showScreen.startsAt - now) / 1000)} წამში`
                : `Answers open in ${Math.ceil((showScreen.startsAt - now) / 1000)}`}
            </p>
          )}
          <QuestionView
            key={question.id}
            q={question}
            locale={locale}
            now={now}
            startsAt={showScreen.kind === 'question' ? showScreen.startsAt : 0}
            deadline={showScreen.kind === 'question' ? showScreen.deadline : 0}
            answer={yourAnswer}
            verdict={verdict}
            onAnswer={canAnswer && windowOpen ? submit : undefined}
            reveal={revealStats}
            stepMs={stepMs}
            hideWorth
            // Zoom out / evolution: compact art and 2x2 answers, so a phone sees the buttons without scrolling.
            variant={question.kind === 'zoom_out' || question.kind === 'evolution' ? 'host' : 'phone'}
          />
        </div>
        {canAnswer && attempt && !verdictHeld && (
          <div className="pointer-events-none absolute inset-x-0 top-1/2 z-20 flex justify-center">
            <ArenaScoreSplash key={attempt.attempt_id} show={verdict?.correct === true} points={serverAck?.accepted ? serverAck.points : null} side="right" />
          </div>
        )}
      </div>
    );
  } else {
    panel = <PanelCard><p className="font-poppins text-lg font-black text-white">{locale === 'ka' ? 'მოემზადე…' : 'Get ready…'}</p></PanelCard>;
  }

  // Sky Shot plays in its own screen (the 3D pitch and the climbing ball), with the show's clock and leaderboard.
  if (phase === 'game' && attempt?.kind === 'sky_shot' && screen.kind !== 'cancelled' && showScreen.kind !== 'champion' && !roundBreak) {
    return (
      <SkyShotShowStage
        attempt={attempt}
        total={rounds?.[attempt.round_index]?.count ?? 10}
        now={now}
        intro={showScreen.kind === 'stage_intro'}
        revealed={showScreen.kind === 'reveal'}
        canAnswer={canAnswer}
        eliminated={props.eliminated ?? false}
        ack={serverAck}
        lastAck={props.lastAck ?? null}
        recovering={props.recovering != null && props.recovering === attempt.attempt_id}
        late={props.late}
        retryNonce={retryNonce}
        onAnswer={onAnswer}
        score={score}
        rank={canAnswer ? rank : null}
        alive={alive}
        selfUserId={selfUserId}
        board={<LiveBoard locale={locale} board={showBoard} selfUserId={selfUserId} yourScore={canAnswer ? score : null} rows={SKY_SHOT_BOARD_ROWS}
          // Board points add up over the whole game: they read as this round's height only when Sky Shot opens it.
          formatPoints={attempt.round_index === 0 ? (p) => skyShotHeightOf(p, rounds?.[0]?.count ?? 10) : undefined} />}
        onExit={props.onExit}
      />
    );
  }

  if (props.fullPage) {
    const inGame = phase === 'game' && screen.kind !== 'cancelled';
    return (
      <div ref={rootRef} className="fixed inset-0 z-[100] overflow-hidden bg-surface-page-alt font-fun">
        {/* The studio is the page: it fills the whole screen. */}
        {/* The 3D camera frames the set to the screen's own shape, so a phone in portrait still sees both hosts. */}
        {/* Phones: the studio takes the top of the screen (both hosts big enough to see) and fades into the panel area;
            desktop: the whole screen. */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[60dvh] lg:inset-0 lg:h-auto">
          <HostScreen
            state={state}
            locale={locale}
            live={{
              hideQuestion: true,
              bare: true,
              lobbyLine: props.lobbyLine,
              countdownTo: phase === 'countdown' ? kickoffMs : null,
              joined: registered,
              joinLine: locale === 'ka' ? 'დარეგისტრირდი და ითამაშე ჩვენთან ერთად!' : 'Register and play along with us!',
            }}
          />
        </div>
        {/* Darken the top and bottom just enough for the bar and panels to read. */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-black/75 to-transparent" aria-hidden />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[55dvh] bg-gradient-to-t from-surface-page-alt from-[45%] to-transparent lg:h-1/2 lg:from-black/70 lg:from-0%" aria-hidden />

        <div className="absolute inset-0 flex flex-col">
          {/* Top bar: leave, title, and either the registered count or your live place + points. */}
          <header className="flex shrink-0 items-center gap-3 px-3 py-3 sm:px-5">
            <button
              type="button"
              onClick={props.onExit}
              aria-label={locale === 'ka' ? 'გასვლა' : 'Exit'}
              className="flex size-11 shrink-0 items-center justify-center rounded-full bg-black/55 text-white ring-1 ring-line backdrop-blur-md transition-colors hover:bg-black/75"
            >
              <X className="size-5" strokeWidth={2.5} />
            </button>
            <div className="min-w-0 flex-1 truncate font-poppins text-xl font-bold text-white drop-shadow">{title}</div>
            {inGame && props.eliminated ? (
              <span className="rounded-full bg-red-600/90 px-3 py-1.5 font-poppins text-sm font-bold text-white">
                {locale === 'ka' ? 'გავარდი · უყურებ' : 'Out · watching'}
              </span>
            ) : inGame && canAnswer ? (
              <div className="flex items-center gap-2 rounded-full bg-black/55 py-1 pl-1 pr-3 font-poppins text-sm font-bold text-white ring-1 ring-line backdrop-blur-md">
                <span className="rounded-full bg-brand-yellow px-2.5 py-0.5 text-black">#{rank ?? '–'}</span>
                <span className="tabular-nums">{score}</span>
              </div>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-black/55 px-3 py-1.5 font-poppins text-sm font-semibold text-white ring-1 ring-line backdrop-blur-md">
                <Users className="size-4" aria-hidden /> {alive}
              </span>
            )}
          </header>

          <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
            {inGame ? (
              // Game: the question in the middle on a solid card (readability first); the live board on the right
              // (below on a phone). Nothing overlaps: they are separate columns.
              <div className="mx-auto grid min-h-full w-full max-w-[1400px] items-end gap-4 px-3 pb-4 sm:px-5 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-center">
                <main className="min-w-0">
                  <div className="mx-auto w-full max-w-2xl rounded-xl bg-surface-page-alt/90 p-4 ring-1 ring-line backdrop-blur-md sm:p-5">{panel}</div>
                </main>
                {showScreen.kind !== 'champion' && !roundBreak && (
                  <aside className="min-w-0">
                    <LiveBoard locale={locale} board={showBoard} selfUserId={selfUserId} yourScore={canAnswer ? score : null} />
                  </aside>
                )}
              </div>
            ) : (
              // Before the game: the hosts stay in view; the register / countdown panel sits low in the middle.
              <div className="flex min-h-full items-start justify-center px-3 pb-6 pt-[38dvh] lg:items-end lg:pb-10 lg:pt-0">
                <div className="w-full max-w-md">{panel}</div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    // From the host's Start on, the show takes the whole screen (no app sidebar), like Weekend League and Ranked.
    <div
      ref={rootRef}
      className={cn(
        'bg-surface-page-alt font-fun',
        phase === 'pregame' ? 'min-h-[100dvh]' : 'fixed inset-0 z-50 overflow-y-auto overscroll-contain',
      )}
    >
      <div className="mx-auto flex w-full max-w-[1500px] flex-col gap-4 px-3 py-3 sm:px-4 sm:py-5 lg:flex-row lg:items-start">
        <div className="w-full min-w-0 lg:sticky lg:top-4 lg:flex-1">
          <HostScreen
            state={state}
            locale={locale}
            live={{
              hideQuestion: true,
              lobbyLine: props.lobbyLine,
              countdownTo: phase === 'countdown' ? kickoffMs : null,
              joined: registered,
              joinLine: locale === 'ka' ? 'დარეგისტრირდი და ითამაშე ჩვენთან ერთად!' : 'Register and play along with us!',
            }}
          />
        </div>
        <aside className="w-full shrink-0 lg:w-[440px]">{panel}</aside>
      </div>
    </div>
  );
}

const BOARD_ROWS = 10;
/** Sky Shot's board: the show's winners all in view. */
const SKY_SHOT_BOARD_ROWS = 20;
/** The show's winners: the top of the final board. */
const WINNERS = 20;

/** The live leaderboard: top 10 (or `rows`), rows slide when places change, and your row is always shown (pinned when outside). */
function LiveBoard({ locale, board, selfUserId, yourScore, title, rows = BOARD_ROWS, formatPoints = String }: {
  locale: ShowLocale;
  board: ReturnType<typeof toBoard>;
  selfUserId: string | null;
  yourScore: number | null;
  title?: string;
  rows?: number;
  /** How a score reads (Sky Shot shows it as the height reached). */
  formatPoints?: (points: number) => string;
}) {
  const top = board.slice(0, rows);
  const dense = rows > BOARD_ROWS;
  const me = selfUserId ? board.find((r) => r.id === selfUserId) : undefined;
  const meShown = me && top.some((r) => r.id === me.id);
  return (
    <section className="rounded-2xl bg-surface-page-alt/90 p-3 ring-1 ring-line backdrop-blur-md">
      <div className="mb-2 flex items-center justify-between px-1">
        <h3 className="font-poppins text-sm font-bold text-white/70">{title ?? (locale === 'ka' ? 'ლაივ ლიდერბორდი' : 'Live leaderboard')}</h3>
        <span className="relative flex size-2"><span className="absolute inline-flex size-full animate-ping rounded-full bg-red-500 opacity-75" /><span className="relative inline-flex size-2 rounded-full bg-red-500" /></span>
      </div>
      {top.length === 0 ? (
        <p className="px-1 py-3 font-poppins text-sm font-semibold text-white/70">{locale === 'ka' ? 'ქულები პირველი კითხვის შემდეგ გამოჩნდება.' : 'Scores appear after the first question.'}</p>
      ) : (
        <LayoutGroup>
          <ol className={cn('flex flex-col', dense ? 'gap-0.5' : 'gap-1')}>
            {top.map((r) => (
              <motion.li key={r.id} layout transition={{ type: 'spring', stiffness: 500, damping: 40 }}>
                <BoardLine row={r} mine={r.id === selfUserId} dense={dense} formatPoints={formatPoints} />
              </motion.li>
            ))}
          </ol>
        </LayoutGroup>
      )}
      {/* Your own place under the top rows. Pinned to the bottom of whatever scrolls the board (the desktop panel, the
          phone's reveal sheet), so a long board never pushes you out of view. */}
      {me && !meShown && (
        <div className="sticky bottom-[calc(-1px-var(--sheet-pad,0px))] z-10 -mx-3 -mb-3 mt-2 rounded-b-2xl border-t border-line bg-surface-page-alt px-3 pb-[calc(0.75rem+var(--sheet-pad,0px))] pt-2">
          <BoardLine row={me} mine dense={dense} formatPoints={formatPoints} />
        </div>
      )}
      {!me && yourScore != null && (
        <div className="mt-2 flex items-center justify-between rounded-xl bg-raised px-3 py-2 ring-2 ring-brand-green">
          <span className="font-poppins text-sm font-bold text-white">{locale === 'ka' ? 'შენი ქულა' : 'Your score'}</span>
          <span className="font-poppins text-sm font-bold tabular-nums text-white">{formatPoints(yourScore)}</span>
        </div>
      )}
    </section>
  );
}

/** Between rounds: what just finished, the standings, and when the next round starts. */
function RoundBreak({ locale, finished, total, cut, status, secondsLeft, board, selfUserId }: {
  locale: ShowLocale;
  /** The round that just finished, 1-based. */
  finished: number;
  total: number;
  cut: { keep_percent?: number; keep_count?: number };
  /** Your fate at this cut; null for spectators who never registered. */
  status: 'through' | 'out' | null;
  secondsLeft: number;
  board: ReturnType<typeof toBoard>;
  selfUserId: string | null;
}) {
  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-line/30 px-5 py-5 text-center ring-1 ring-line">
        <div className="font-poppins text-sm font-semibold text-white/70">
          {locale === 'ka' ? `რაუნდი ${finished} / ${total} დასრულდა` : `Round ${finished} of ${total} finished`}
        </div>
        <div className="mt-2 font-poppins text-sm font-semibold text-brand-yellow">
          {cut.keep_count != null
            ? (locale === 'ka' ? `შემდეგ რაუნდში გადადის ტოპ ${cut.keep_count}` : `Top ${cut.keep_count} go through`)
            : (locale === 'ka' ? `შემდეგ რაუნდში გადადის ტოპ ${cut.keep_percent}%` : `Top ${cut.keep_percent}% go through`)}
        </div>
        {status && (
        <div
          className={cn(
            'mx-auto mt-3 w-fit rounded-full px-4 py-1.5 font-poppins text-base font-bold',
            status === 'out' ? 'bg-red-600/90 text-white' : 'bg-brand-green text-play-ink',
          )}
        >
          {status === 'out'
            ? (locale === 'ka' ? 'გავარდი — შეგიძლია უყურო ბოლომდე' : "You're out — keep watching")
            : (locale === 'ka' ? 'გადახვედი შემდეგ რაუნდში!' : "You're through!")}
        </div>
        )}
        <div className="mt-4 font-poppins text-xl font-bold text-white">
          {locale === 'ka' ? 'შემდეგი რაუნდი იწყება' : 'Next round starts in'}
        </div>
        <div className="mt-1 font-poppins text-6xl font-bold leading-none tabular-nums text-brand-yellow">{secondsLeft}</div>
      </div>
      <LiveBoard locale={locale} board={board} selfUserId={selfUserId} yourScore={null} title={locale === 'ka' ? 'ლიდერბორდი' : 'Leaderboard'} />
    </div>
  );
}

function PanelCard({ children }: { children: ReactNode }) {
  return <div className="rounded-xl border-2 border-line bg-surface-card-deep p-6 text-center">{children}</div>;
}

function FinalBoard({ locale, board, selfUserId, yourScore, onExit }: {
  locale: ShowLocale;
  board: ReturnType<typeof toBoard>;
  selfUserId: string | null;
  /** Your points, shown even when the board (server top 24) doesn't list you. */
  yourScore: number | null;
  onExit: () => void;
}) {
  const copy = SHOW_COPY[locale];
  const top = board.slice(0, WINNERS);
  const me = selfUserId ? board.find((r) => r.id === selfUserId) : undefined;
  const meShown = me && top.some((r) => r.id === me.id);
  return (
    <div className="rounded-xl border-2 border-line bg-surface-card-deep p-5">
      <div className="flex flex-col items-center gap-1 pb-3 text-center">
        <Crown className="size-12 text-brand-yellow" />
        <div className="font-poppins text-sm font-black text-brand-yellow">{copy.champion}</div>
        <div className="font-poppins text-3xl font-black leading-tight text-white">{board[0]?.name ?? '—'}</div>
        {board[0] && <div className="font-poppins text-base font-bold tabular-nums text-white/70">{copy.points(board[0].points)}</div>}
        <div className="mt-2 rounded-full bg-brand-yellow/15 px-3 py-1 font-poppins text-xs font-black text-brand-yellow">
          {locale === 'ka' ? `ტოპ ${WINNERS} იგებს` : `Top ${WINNERS} win`}
        </div>
      </div>
      <ol className="flex flex-col gap-1.5">
        {top.map((r) => <li key={r.id}><BoardLine row={r} mine={r.id === selfUserId} /></li>)}
        {me && !meShown && (
          <>
            <li className="text-center font-poppins text-xs font-bold text-white/50">…</li>
            <li><BoardLine row={me} mine /></li>
          </>
        )}
      </ol>
      {!me && yourScore != null && (
        <div className="mt-3 flex items-center justify-between rounded-xl bg-raised px-3 py-2 ring-2 ring-brand-green">
          <span className="font-poppins text-sm font-black text-white">{locale === 'ka' ? 'შენი ქულა' : 'Your score'}</span>
          <span className="font-poppins text-sm font-black tabular-nums text-white">{yourScore}</span>
        </div>
      )}
      <button
        type="button"
        onClick={onExit}
        className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-line/50 py-3 font-poppins text-sm font-black text-white hover:bg-line/80"
      >
        <LogOut className="size-4" /> {locale === 'ka' ? 'გასვლა' : 'Exit'}
      </button>
    </div>
  );
}

function BoardLine({ row, mine, dense = false, formatPoints = String }: { row: ReturnType<typeof toBoard>[number]; mine: boolean; dense?: boolean; formatPoints?: (points: number) => string }) {
  return (
    <div className={cn('flex items-center gap-3 rounded-xl px-3', dense ? 'py-1.5' : 'py-2', mine ? 'bg-brand-green/25 ring-2 ring-brand-green' : 'bg-line/30')}>
      <span className={cn('w-7 font-poppins text-base font-black tabular-nums', row.rank <= 3 ? 'text-brand-yellow' : 'text-white/70')}>{row.rank}</span>
      <span className="min-w-0 flex-1 truncate font-poppins text-sm font-black text-white">{row.name}</span>
      <span className="font-poppins text-sm font-black tabular-nums text-white">{formatPoints(row.points)}</span>
    </div>
  );
}

