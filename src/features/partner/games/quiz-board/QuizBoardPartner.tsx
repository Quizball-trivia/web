"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { Loader2 } from "lucide-react";
import { useLocale } from "@/contexts/LocaleContext";
import { QuitGameDialog } from "@/features/daily/QuitGameDialog";
import { createRealtimeCommandId } from "@/lib/realtime/command-id";
import { money } from "@/features/mini-games/lib/odds";
import { playSfx } from "@/lib/sounds/gameSounds";
import { PartnerGameIntro } from "../../game-kit/PartnerGameIntro";
import { playCopy } from "../../game-kit/play/playCopy";
import { PlayFrame, VerdictSticker, type StepMark } from "../../game-kit/play/PlayFrame";
import { PartnerApiError } from "../../api/partnerApiClient";
import { partnerGameTitle } from "../../partnerGames";
import { partnerCopy, toPartnerLocale } from "../../partnerCopy";
import type { PartnerGameScreenProps } from "../../game-kit/types";
import {
  isStale,
  QUIZ_BOARD_GRACE_MS,
  serverOffset,
  shownOwners,
  shownScore,
  type QuizBoardQuestion,
  type QuizBoardResponse,
  type QuizBoardView,
} from "./quizBoardApi";
import { dailyCopy } from "../dailies/dailyCopy";
import { quizBoardCopy } from "./quizBoardCopy";
import { PaperBoard, PaperQuestion } from "./QuizBoardPaper";

/** How long an answered question stays on screen showing right / wrong before the board takes picks again. */
const REVEAL_MS = 1_700;
/** Seconds the server gives for a question. */
const QUESTION_SECONDS = 20;

type Reveal = { question: QuizBoardQuestion; choice: number | null; correctIndex: number };

type Screen = "loading" | "intro" | "starting" | "board" | "no-plays";

export function QuizBoardPartner({ gameId, api, onFinished, onExit }: PartnerGameScreenProps) {
  const { locale } = useLocale();
  const partnerLocale = toPartnerLocale(locale);
  const copy = quizBoardCopy(partnerLocale);
  const shellCopy = partnerCopy(partnerLocale);
  // The same leave dialog copy as the Freecroco dailies, so every partner game asks the same way.
  const quitCopy = dailyCopy(partnerLocale);
  const copyRef = useRef(copy);
  copyRef.current = copy;

  const [screen, setScreen] = useState<Screen>("loading");
  const [view, setView] = useState<QuizBoardView | null>(null);
  const viewRef = useRef<QuizBoardView | null>(null);
  const [reveal, setReveal] = useState<Reveal | null>(null);
  const [shownSeq, setShownSeq] = useState(0);
  const shownSeqRef = useRef(0);
  const soundedSeqRef = useRef(-1);
  const streakRef = useRef(0);
  const lastQuestionRef = useRef<QuizBoardQuestion | null>(null);
  const [lastQuestion, setLastQuestion] = useState<QuizBoardQuestion | null>(null);
  const [pendingChoice, setPendingChoice] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const clockOffsetRef = useRef<number | null>(null);
  const startIdRef = useRef<string | null>(null);
  const [now, setNow] = useState(() => Date.now());

  const markShown = (seq: number) => {
    shownSeqRef.current = seq;
    setShownSeq(seq);
  };

  const receive = useCallback((next: QuizBoardView | null, opts: { resume?: boolean; sentAt?: number } = {}) => {
    if (!next || isStale(viewRef.current, next)) return;
    viewRef.current = next;
    const receivedAt = Date.now();
    clockOffsetRef.current = serverOffset(clockOffsetRef.current, next.serverNow, opts.sentAt ?? receivedAt, receivedAt);
    if (opts.resume) markShown(next.events.at(-1)?.seq ?? 0);
    setPendingChoice(null);
    if (next.question) setLastQuestion(next.question);
    setView(next);
    setScreen("board");
  }, []);

  const fail = useCallback(
    (err: unknown) => {
      if (err instanceof PartnerApiError && err.code === "quota_exhausted") {
        setScreen("no-plays");
        return;
      }
      setError(copyRef.current.error);
    },
    [],
  );

  const request = useCallback(
    async (run: () => Promise<QuizBoardResponse>, opts: { resume?: boolean } = {}) => {
      setBusy(true);
      setError(null);
      try {
        const sentAt = Date.now();
        const res = await run();
        receive(res.board, { ...opts, sentAt });
        return res.board;
      } catch (err) {
        fail(err);
        return null;
      } finally {
        setBusy(false);
      }
    },
    [receive, fail],
  );

  // Resume an unfinished board (a reload or a dropped connection), else the intro.
  useEffect(() => {
    let cancelled = false;
    const sentAt = Date.now();
    api
      .get<QuizBoardResponse>("current")
      .then((res) => {
        if (cancelled) return;
        if (res.board) receive(res.board, { resume: true, sentAt });
        else setScreen("intro");
      })
      .catch((err) => {
        if (cancelled) return;
        setScreen("intro");
        fail(err);
      });
    return () => {
      cancelled = true;
    };
  }, [api, receive, fail]);

  // Show the outcome of each newly answered (or timed-out) question before the board takes picks again.
  useEffect(() => {
    if (!view) return;
    const answered = lastQuestionRef.current;
    if (view.question) lastQuestionRef.current = view.question;
    const fresh = view.events.filter((e) => e.seq > shownSeqRef.current);
    const shown = fresh.find((e) => (e.kind === "answer" || e.kind === "timeout") && answered?.tile === e.tile);
    if (!shown || !answered) {
      if (fresh.length > 0) markShown(fresh[fresh.length - 1].seq);
      setReveal(null);
      return;
    }
    setReveal({ question: answered, choice: shown.choice, correctIndex: shown.correctIndex ?? -1 });
    // A refresh during the reveal runs this again for the same answer.
    if (soundedSeqRef.current !== shown.seq) {
      soundedSeqRef.current = shown.seq;
      const right = shown.choice != null && shown.choice === shown.correctIndex;
      streakRef.current = right ? streakRef.current + 1 : 0;
      if (right) playSfx("playRight", { rate: 1 + Math.min(6, streakRef.current - 1) * 0.06 });
      else playSfx(shown.choice == null ? "playTimeup" : "playWrong");
    }
    const id = window.setTimeout(() => {
      markShown(fresh[fresh.length - 1].seq);
      setReveal(null);
    }, REVEAL_MS);
    return () => window.clearTimeout(id);
  }, [view]);

  // Countdown, and a refresh just after a deadline so the server's timeout (and what follows) shows up.
  const deadline = view?.deadlineAt ? new Date(view.deadlineAt).getTime() : null;
  useEffect(() => {
    if (!deadline || view?.phase === "finished") return;
    const id = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(id);
  }, [deadline, view?.phase]);
  const serverNow = now + (clockOffsetRef.current ?? 0);
  const overdue = deadline !== null && serverNow > deadline + QUIZ_BOARD_GRACE_MS + 300;
  const refreshing = useRef(false);
  const lastRefreshAt = useRef(0);
  useEffect(() => {
    if (!overdue || refreshing.current || busy || reveal) return;
    if (now - lastRefreshAt.current < 1_000) return;
    lastRefreshAt.current = now;
    refreshing.current = true;
    const playId = viewRef.current?.playId;
    void request(() => api.get<QuizBoardResponse>(playId ? `current?playId=${playId}` : "current")).finally(() => {
      refreshing.current = false;
    });
  }, [overdue, busy, reveal, api, request, now]);

  const start = () => {
    startIdRef.current ??= createRealtimeCommandId();
    const startId = startIdRef.current;
    setScreen("starting");
    void request(() => api.post<QuizBoardResponse>("start", { startId })).then((board) => {
      if (!board) setScreen((s) => (s === "starting" ? "intro" : s));
    });
  };

  const pick = (tile: number) => {
    if (!view || busy) return;
    playSfx("playOpen");
    void request(() => api.post<QuizBoardResponse>("pick", { playId: view.playId, turn: view.turn, tile }));
  };

  const answer = (choice: number) => {
    if (!view || busy || pendingChoice !== null) return;
    setPendingChoice(choice);
    playSfx("gameTap");
    void request(() => api.post<QuizBoardResponse>("answer", { playId: view.playId, turn: view.turn, choice })).then(
      (board) => {
        if (!board) setPendingChoice(null);
      },
    );
  };

  const leave = () => {
    if (!view) return;
    setConfirmLeave(false);
    void request(() => api.post<QuizBoardResponse>("leave", { playId: view.playId })).then((board) => {
      if (board?.result && board.result.endReason !== "cancelled") onFinished({ playId: board.playId, score: board.result.score });
    });
  };

  const inPlay = view !== null && view.phase !== "finished";
  const onBack = () => (inPlay ? setConfirmLeave(true) : onExit());

  const title = partnerGameTitle(gameId, partnerLocale);
  const score = view ? shownScore(view, shownSeq) : 0;
  const owners = view ? shownOwners(view, shownSeq) : new Map();
  const canPick = !!view && !reveal && !busy && view.phase === "pick";
  const secondsLeft =
    deadline !== null && view?.phase === "answer" ? Math.max(0, Math.ceil((deadline - serverNow) / 1000)) : null;

  const hurry = secondsLeft !== null && !reveal && pendingChoice === null && secondsLeft > 0 && secondsLeft <= 5 ? secondsLeft : null;
  useEffect(() => { if (hurry !== null) playSfx("gameTick"); }, [hurry]);

  const errorRow = error ? (
    <div className="flex items-center justify-center gap-3 font-poppins text-xs text-brand-red-soft" role="alert">
      <span>{error}</span>
      {screen === "board" ? (
        <button
          type="button"
          className="rounded-full bg-white/10 px-3 py-1 font-semibold text-white"
          onClick={() => void request(() => api.get<QuizBoardResponse>(view ? `current?playId=${view.playId}` : "current"))}
        >
          {copy.retry}
        </button>
      ) : null}
    </div>
  ) : null;

  if (screen === "board" && view) {
    const texts = playCopy(partnerLocale);
    const max = view.tiles.reduce((sum, tile) => sum + tile.value, 0);
    const marks: StepMark[] = [...owners.values()].filter((owner) => owner !== null).map((owner) => (owner === "player" ? "right" : "wrong"));
    const right = reveal !== null && reveal.choice !== null && reveal.choice === reveal.correctIndex;
    // Answered, but its reveal has not started yet: the sheet must not leave for that moment.
    const settling = reveal || !lastQuestion ? undefined : view.events.find((e) => e.seq > shownSeq && (e.kind === "answer" || e.kind === "timeout") && e.tile === lastQuestion.tile);
    const question = reveal?.question ?? (settling ? lastQuestion : view.phase === "answer" ? view.question : null);
    return (
      <>
        <PlayFrame
          data-testid="quiz-board-partner"
          data-screen="board"
          onBack={onBack}
          backLabel={copy.back}
          locale={partnerLocale}
          score={score}
          scoreTestId="quiz-board-score"
          scoreLabel={copy.pointsLabel}
          steps={{ index: marks.length, marks: view.tiles.map((_, i) => marks[i] ?? null) }}
          clock={question ? { left: Math.min(QUESTION_SECONDS, secondsLeft ?? 0), total: QUESTION_SECONDS, stopped: reveal !== null || settling !== undefined, key: question.tile } : null}
        >
          <div className="relative flex min-h-0 flex-1 flex-col justify-center gap-4">
            <div className={question ? "hidden" : "flex min-h-0 flex-1 flex-col justify-center gap-4"}>
              <PaperBoard
                categories={view.categories}
                tiles={view.tiles.map((tile) => ({ tile: tile.tile, value: tile.value, owner: owners.get(tile.tile) ?? null }))}
                canPick={canPick}
                onPick={pick}
              />
              {view.phase === "pick" && <p className="shrink-0 text-center text-lg font-black text-[var(--cream)]">{copy.pickTile}</p>}
            </div>
            {question && (
              // The same sheet before and after the answer: it stays put while it turns right / wrong.
              <PaperQuestion key={question.tile} question={question} selected={reveal ? reveal.choice : settling ? settling.choice : pendingChoice} correctIndex={reveal ? reveal.correctIndex : null} locked={busy || settling !== undefined} onAnswer={answer} />
            )}
            {!question && view.phase === "finished" && view.result && (view.result.endReason === "cancelled" ? (
              <div className="flex flex-col items-center gap-2 rounded-[28px] bg-white/10 p-5 text-center" data-testid="quiz-board-cancelled">
                <p className="text-lg font-black">{copy.cancelledTitle}</p>
                <p className="text-sm text-white/75">{copy.cancelledBody}</p>
                <button type="button" onClick={onExit} className="mt-2 h-12 rounded-[16px] bg-[var(--cream)] px-6 text-base font-black text-[var(--navy)]">{copy.back}</button>
              </div>
            ) : (
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="flex shrink-0 flex-col items-center gap-1 rounded-[28px] bg-[var(--cream)] p-5 text-center text-[var(--navy)]" data-testid="quiz-board-over">
                <p className="text-2xl font-black">{view.result.endReason === "completed" ? copy.completedTitle : copy.endedTitle}</p>
                <p className="text-base font-bold" data-testid="quiz-board-final-score">{copy.finalScore(money(view.result.score), money(max))}</p>
                <button type="button" onClick={() => onFinished({ playId: view.playId, score: view.result!.score })} data-testid="quiz-board-see-points" className="mt-3 h-14 w-full max-w-[360px] rounded-[18px] bg-[var(--sun)] text-lg font-black transition-[filter] hover:brightness-105">{copy.seePoints}</button>
              </motion.div>
            ))}
            {errorRow}
            <VerdictSticker rays={reveal?.question.tile} verdict={reveal ? { right, text: right ? `+${reveal.question.value}` : reveal.choice === null ? copy.timesUp : texts.wrong } : null} />
          </div>
        </PlayFrame>

        <QuitGameDialog
          open={confirmLeave && inPlay}
          onOpenChange={setConfirmLeave}
          title={quitCopy.quitTitle}
          description={quitCopy.quitBody}
          onQuit={leave}
        />
      </>
    );
  }

  return (
    <div className="mt-4 flex flex-col gap-5" data-testid="quiz-board-partner" data-screen={screen}>
      {screen === "intro" ? (
        <PartnerGameIntro
          gameId={gameId}
          title={title}
          description={copy.subtitle}
          rules={copy.rules}
          note={quitCopy.usesPlay}
          startLabel={copy.start}
          backLabel={shellCopy.backToGames}
          busy={busy}
          onStart={start}
          onBack={onExit}
          startTestId="quiz-board-start"
          backTestId="quiz-board-intro-back"
        />
      ) : screen === "no-plays" ? (
        <div className="mt-6 flex flex-col items-center gap-3 text-center" data-testid="quiz-board-no-plays">
          <p className="font-poppins text-lg font-semibold text-white">{copy.noPlaysTitle}</p>
          <p className="font-poppins text-sm text-white/70">{copy.noPlaysBody}</p>
          <button
            type="button"
            onClick={onExit}
            className="mt-2 h-10 rounded-full bg-white/[0.08] px-5 font-poppins text-sm font-semibold text-white transition-colors hover:bg-white/[0.14]"
          >
            {shellCopy.backToGames}
          </button>
        </div>
      ) : (
        <div className="mt-12 flex flex-col items-center gap-3 text-white/70">
          <Loader2 className="size-8 animate-spin text-brand-yellow" aria-hidden />
          {screen === "starting" ? <p className="font-poppins text-sm">{copy.starting}</p> : null}
        </div>
      )}
      {errorRow}
    </div>
  );
}
