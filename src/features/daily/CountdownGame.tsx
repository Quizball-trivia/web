"use client";

import { answerInputProps, composingAnswer } from '@/lib/answerKeyboard';

import { footballText } from '@/components/game/FootballText';
import { useState, useEffect, useRef, useCallback, useMemo } from "react";

import { QuitGameDialog } from "./QuitGameDialog";
import { DailyChallengeHeader } from "./components/DailyChallengeHeader";
import { DailyGameStage } from "./components/DailyGameStage";
import { DailyChallengeCompleteModal } from "./components/DailyChallengeCompleteModal";
import { PersonalBestNote } from "./components/PersonalBestNote";
import { useDailyAttempt } from "./verified/useDailyAttempt";
import { LoadingScreen } from "@/components/shared/LoadingScreen";
import { Check, Lightbulb, ArrowRight, Send, X } from "lucide-react";
import type { CountdownSession } from "@/lib/domain/dailyChallenge";
import { SEASON_3_ENABLED } from "@/lib/config";
import { OffSet } from "@/features/stage/set/OffSet";
import { SoloStage } from "@/features/wordgames/SoloStage";
import { useStageDeadline } from "./stage/useStageDeadline";
import { countdownStage } from "./stage/countdown.stage";
import type { CountdownSetView } from "./stage/CountdownSetPins";
import { useLocale } from "@/contexts/LocaleContext";
import { playSfx } from "@/lib/sounds/gameSounds";
import {
  countdownMatch,
  normalizeAnswer,
} from "@/lib/answerMatching";

interface AnswerGroup {
  display: string;
  acceptedAnswers: string[];
}

interface CountdownQuestion {
  id: string;
  category: string;
  prompt: string;
  answerGroups: AnswerGroup[];
}

interface CountdownGameProps {
  session: CountdownSession;
  onBack: () => void;
  onComplete: (score: number, nextPath?: string) => void;
  /** Sample / training round: the completion modal shows no member prompts and runs no member queries. */
  practice?: boolean;
}

/** The beat between two lists: the last one is over, the next one (and its clock) has not started. */
const NEXT_LIST_BEAT_MS = 2_500;

function Retry({ onRetry }: { onRetry: () => void }) {
  const { t } = useLocale();
  return (
    <div className="mt-4 flex flex-col items-center gap-2">
      <p className="text-sm text-white/70">{t("common.tryAgainHint")}</p>
      <button type="button" onClick={onRetry} className="h-10 rounded-xl bg-brand-yellow px-5 text-sm font-black text-black">{t("common.tryAgain")}</button>
    </div>
  );
}

export function CountdownGame({ session, onBack, onComplete, practice = false }: CountdownGameProps) {
  const { t, locale } = useLocale();
  const TIME_PER_ROUND = session.secondsPerRound;
  // Season 3: a server-verified attempt — guesses are judged on the server, a round's answers arrive once it is over.
  const verified = useDailyAttempt(session, { followsServer: true });
  // Daily Countdown is exactly 2 rounds — cap here so it stays consistent even
  // if the backend config ever returns more.
  const [legacyQuestions] = useState<CountdownQuestion[]>(() =>
    verified ? [] : session.rounds.slice(0, 2).map((round) => ({
      ...round,
      answerGroups: round.answerGroups.map((group) => ({
        display: group.display,
        acceptedAnswers: group.acceptedAnswers,
      })),
    }))
  );
  const questions: CountdownQuestion[] = verified
    ? Array.from({ length: verified.attempt.itemCount }, (_, i) => {
      const item = verified.item<{ id: string; category: string; prompt: string }>(i);
      const reveal = verified.reveal<{ answerGroups: Array<{ display: string }> }>(i);
      return {
        id: item?.id ?? `round-${i}`,
        category: item?.category ?? "",
        prompt: item?.prompt ?? "",
        answerGroups: (reveal?.answerGroups ?? []).map((group) => ({ display: group.display, acceptedAnswers: [] })),
      };
    })
    : legacyQuestions;
  const [currentRound, setCurrentRound] = useState(() => verified?.startIndex ?? 0);
  const [timeRemaining, setTimeRemaining] = useState(() => verified?.startSeconds(TIME_PER_ROUND) ?? TIME_PER_ROUND);
  const [inputValue, setInputValue] = useState("");
  const [composing, setComposing] = useState(false);
  const [foundAnswers, setFoundAnswers] = useState<string[]>(() => (verified ? verified.item<{ found: string[] }>(verified.startIndex)?.found ?? [] : []));
  const [recentAnswer, setRecentAnswer] = useState<string | null>(null);
  const [showQuitDialog, setShowQuitDialog] = useState(false);
  const [played, setFinished] = useState(false);
  /** The list coming up, during the beat before it; null while a list is being played. */
  const [upNext, setUpNext] = useState<number | null>(null);
  /** The next list could not be served: the beat waits for a retry instead of starting a round with no list. */
  const [openFailed, setOpenFailed] = useState(false);
  const [openTry, setOpenTry] = useState(0);
  /** The end of this round could not be confirmed: it waits for a retry instead of showing a result nobody has. */
  const [endFailed, setEndFailed] = useState(false);
  // A resumed run brings the lists that were over before it.
  const [allRoundAnswers, setAllRoundAnswers] = useState<string[][]>(() => Array.from({ length: verified?.startIndex ?? 0 }, (_, i) => verified!.item<{ found?: string[] }>(i)?.found ?? []));
  const inputRef = useRef<HTMLInputElement>(null);
  // Guards round advancement against double-fire: handleRoundEnd is reachable
  // both from the timer hitting 0 AND a manual "next" press. Without this, two
  // calls for the same round both append foundAnswers and double-increment,
  // pushing currentRound past questions.length and stranding the loading state.
  const advancedFromRoundRef = useRef(-1);

  // Verified: a round is playable once the server has served it.
  const currentQuestion = verified && !verified.item(currentRound) ? undefined : questions[currentRound];
  // Over on the server while the list was still on its way: there is nothing left to play.
  const finished = played || (verified?.attempt.state === "finished" && !currentQuestion);
  const isGameActive =
    !finished && currentQuestion !== undefined && upNext === null && questions.length > 0 && currentRound < questions.length && timeRemaining > 0;
  const totalRounds = questions.length;
  // Final tally for the result screen: answers the player found across all
  // rounds vs the total findable across every round.
  const totalFound = allRoundAnswers.reduce((sum, arr) => sum + arr.length, 0);
  const totalAnswerSlots = useMemo(
    () => questions.reduce((sum, q) => sum + (q.answerGroups?.length ?? 0), 0),
    [questions],
  );
  const handleRoundEnd = useCallback(() => {
    if (questions.length === 0) return;
    // Already advanced past this round (e.g. timer + manual press raced) — no-op.
    if (advancedFromRoundRef.current === currentRound) return;
    advancedFromRoundRef.current = currentRound;

    const nextRound = (found: string[]) => {
      // A short beat first: the next list is asked for (which starts its clock) only once the beat is over.
      setAllRoundAnswers((prev) => [...prev, found]);
      setFoundAnswers([]);
      setComposing(false);
      setInputValue("");
      setRecentAnswer(null);
      setUpNext(currentRound + 1);
    };
    const finish = (found: string[]) => {
      // Last round done — record the final tally and show the result screen
      // (like the other daily challenges) instead of leaving immediately.
      setAllRoundAnswers((prev) => [...prev, found]);
      setFinished(true);
    };
    const last = currentRound >= questions.length - 1;
    if (verified) {
      // The round ends on the server too (its answers come back with it), and is over only once the server says so.
      const round = currentRound;
      setEndFailed(false);
      void verified.end(round).then((over) => {
        if (!over) {
          advancedFromRoundRef.current = -1;
          setEndFailed(true);
          return;
        }
        // What counts is what the server has, another tab's answers too.
        const foundIn = (i: number) => (over.items[i] as { found?: string[] } | null)?.found;
        if (!last && over.state === "finished") {
          // The lists after this one were played elsewhere.
          setAllRoundAnswers((prev) => [...prev, ...over.items.slice(round).map((_, i) => foundIn(round + i) ?? [])]);
          setFinished(true);
          return;
        }
        (last ? finish : nextRound)(foundIn(round) ?? foundAnswers);
      });
      return;
    }
    (last ? finish : nextRound)(foundAnswers);
  }, [currentRound, foundAnswers, questions, verified]);

  // The end of the beat: the next list is served, its clock starts with it.
  const openRef = useRef(verified?.open);
  useEffect(() => { openRef.current = verified?.open; });
  useEffect(() => {
    if (upNext === null) return;
    let live = true;
    const start = (served?: { state: string; items: unknown[] }) => {
      if (!live) return;
      // Its time ran out before it got here.
      if (served?.state === "finished") {
        setAllRoundAnswers((prev) => [...prev, (served.items[upNext] as { found?: string[] } | null)?.found ?? []]);
        setUpNext(null);
        setFinished(true);
        return;
      }
      setCurrentRound(upNext);
      setTimeRemaining(TIME_PER_ROUND);
      setUpNext(null);
      setOpenFailed(false);
      setOpenTry(0);
    };
    const timer = setTimeout(() => {
      if (openRef.current) void openRef.current(upNext).then(start, () => { if (live) setOpenFailed(true); });
      else start();
    }, openTry === 0 ? NEXT_LIST_BEAT_MS : 0);
    return () => { live = false; clearTimeout(timer); };
  }, [TIME_PER_ROUND, upNext, openTry]);

  // A list whose answer was slow, or got lost and was asked for again, has less time left than a full round.
  const msLeft = verified?.msLeft;
  const served = currentQuestion !== undefined;
  useEffect(() => {
    if (!served || upNext !== null) return;
    const left = msLeft?.(currentRound) ?? null;
    if (left !== null) queueMicrotask(() => setTimeRemaining((prev) => Math.min(prev, Math.ceil(left / 1000))));
  }, [served, upNext, currentRound, msLeft]);

  // Tick down once per second while the round is live.
  useEffect(() => {
    if (!isGameActive) return;
    const timer = setInterval(() => {
      setTimeRemaining((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [isGameActive]);

  // When the timer hits 0 (whether or not the player found anything), auto-advance
  // to the next round / finish — no need to press "Next Round". Guard so it fires
  // exactly once per round.
  const roundEndedRef = useRef(false);
  useEffect(() => {
    roundEndedRef.current = false;
  }, [currentRound]);
  useEffect(() => {
    if (finished || upNext !== null || timeRemaining > 0 || questions.length === 0 || roundEndedRef.current) return;
    // Defer out of the effect body so the round-advance state updates don't
    // cascade synchronously during this render pass. Marked only when it runs:
    // a letter typed in between draws again and would cancel it for good.
    const id = setTimeout(() => {
      roundEndedRef.current = true;
      handleRoundEnd();
    }, 0);
    return () => clearTimeout(id);
  }, [timeRemaining, finished, upNext, questions.length, handleRoundEnd]);

  useEffect(() => {
    if (inputRef.current && !finished) {
      inputRef.current.focus();
    }
  }, [currentRound, finished]);

  const handleRoundEndRef = useRef(handleRoundEnd);
  useEffect(() => { handleRoundEndRef.current = handleRoundEnd; });
  // Verified: the server judges each guess (one at a time, in order); a found answer comes back by name.
  const checkVerified = useCallback(
    async (answer: string): Promise<boolean> => {
      if (!verified || !normalizeAnswer(answer)) return false;
      const step = await verified.act<{ accepted: boolean; display?: string }>(currentRound, { type: "guess", text: answer.trim().slice(0, 80) })
        .catch(() => null);
      const display = step?.feedback?.accepted ? step.feedback.display : undefined;
      if (!display) {
        // The verdict got lost on the way: what the server has found by now, and whether the list is over.
        // (Not once this list is over here: the next one starts empty.)
        if (advancedFromRoundRef.current === currentRound) return false;
        const has = step?.stale ? (step.attempt.items[currentRound] as { found?: string[] } | null)?.found : undefined;
        if (has) setFoundAnswers((prev) => (has.length > prev.length ? has : prev));
        if (step?.resolved) handleRoundEndRef.current();
        return false;
      }
      setFoundAnswers((prev) => (prev.includes(display) ? prev : [...prev, display]));
      setRecentAnswer(display);
      setTimeout(() => setRecentAnswer(null), 1500);
      if (step?.resolved) handleRoundEndRef.current();
      return true;
    },
    [verified, currentRound]
  );

  const checkAnswer = useCallback(
    (answer: string) => {
      const normalizedInput = normalizeAnswer(answer);
      if (!normalizedInput) return false;
      if (!currentQuestion || !currentQuestion.answerGroups) {
        return false;
      }

      const matchedDisplay = countdownMatch(answer, currentQuestion.answerGroups, foundAnswers);
      if (matchedDisplay) {
        setFoundAnswers((prev) => (prev.includes(matchedDisplay) ? prev : [...prev, matchedDisplay]));
        setRecentAnswer(matchedDisplay);
        setTimeout(() => setRecentAnswer(null), 1500);
        return true;
      }

      return false;
    },
    [currentQuestion, foundAnswers]
  );

  // Auto-accept while typing, like the ranked countdown: once the input is 3+
  // chars, after a short debounce we test it against the answers — a match is
  // added and the field clears, so the player never has to press Enter/Send.
  const autoCheckDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastAutoCheckedRef = useRef("");
  useEffect(() => {
    if (autoCheckDebounceRef.current) clearTimeout(autoCheckDebounceRef.current);
    const trimmed = inputValue.trim();
    // Reset the de-dupe guard whenever the field empties (manual clear, Send, or
    // a round change), so the same word can be retried on the next question.
    if (trimmed.length === 0) {
      lastAutoCheckedRef.current = "";
      return;
    }
    if (composing || trimmed.length < 3 || trimmed.toLowerCase() === lastAutoCheckedRef.current) return;

    autoCheckDebounceRef.current = setTimeout(() => {
      autoCheckDebounceRef.current = null;
      lastAutoCheckedRef.current = trimmed.toLowerCase();
      if (verified) {
        void checkVerified(trimmed).then((ok) => {
          // Clear only if the field still holds what was checked (the player may have typed on).
          if (!ok) return;
          playSfx("dailyCorrect");
          setInputValue((current) => (current.trim() === trimmed ? "" : current));
          lastAutoCheckedRef.current = "";
        });
        return;
      }
      if (checkAnswer(trimmed)) {
        playSfx("dailyCorrect");
        setInputValue("");
        lastAutoCheckedRef.current = "";
      }
    }, verified ? 300 : 150);

    return () => {
      if (autoCheckDebounceRef.current) clearTimeout(autoCheckDebounceRef.current);
    };
  }, [composing, inputValue, checkAnswer, checkVerified, verified]);

  // Manual submit on Enter or the Send button. No answer suggestions are
  // ever shown (they'd leak the answers); a guess is only revealed once accepted.
  const submitInput = () => {
    if (inputValue.trim()) {
      if (verified) {
        const value = inputValue;
        setInputValue("");
        void checkVerified(value).then((ok) => playSfx(ok ? "dailyCorrect" : "wrongAnswer"));
        return;
      }
      playSfx(checkAnswer(inputValue) ? "dailyCorrect" : "wrongAnswer");
      setInputValue("");
    }
  };

  const handleSkipRound = () => {
    handleRoundEnd();
  };

  // Season 3: the rounds play on the show set; the clock and the answers found are up there.
  const deadline = useStageDeadline(SEASON_3_ENABLED && currentQuestion && !finished && upNext === null && timeRemaining > 0 ? `${currentRound}` : null, timeRemaining);
  const foundBefore = allRoundAnswers.reduce((sum, arr) => sum + arr.length, 0);
  const onStage = useMemo<CountdownSetView>(() => ({
    round: currentRound, rounds: totalRounds, found: foundAnswers, score: foundBefore + foundAnswers.length, deadline, seconds: timeRemaining, total: TIME_PER_ROUND,
  }), [currentRound, totalRounds, foundAnswers, foundBefore, deadline, timeRemaining, TIME_PER_ROUND]);

  // When the game has finished, render only the result modal over a clean
  // backdrop — never fall through to the "loading questions" fallback below.
  if (finished) {
    return (
      <div className="fixed inset-0 z-40 bg-surface-page-alt">
        <DailyChallengeCompleteModal
        attempt={verified?.attempt}
        practice={practice}
        challengeType={session.challengeType}
          open
          title={session.title}
          correct={verified?.attempt.result?.score ?? totalFound}
          total={totalAnswerSlots}
          details={
            <CountdownReview
              questions={questions}
              foundByRound={allRoundAnswers}
              score={totalFound}
              personalBest={session.personalBest}
            />
          }
          // Score = raw answers found; the backend pays the per-answer coin
          // reward (COINS_PER_SCORE_POINT.countdown), so no client multiplier.
          onDone={(nextPath) => onComplete(verified?.attempt.result?.score ?? totalFound, nextPath)}
        />
      </div>
    );
  }

  if (!currentQuestion) {
    return (
      <LoadingScreen
        className="bg-surface-page-alt"
      />
    );
  }

  const game = (
    <div className={SEASON_3_ENABLED ? "flex w-full flex-1 flex-col font-poppins text-white" : "fixed inset-0 z-40 flex flex-col bg-surface-page-alt font-poppins text-white"}>
      {/* Header + gameplay travel together inside the shared stage. */}
      <DailyGameStage
        header={
          <DailyChallengeHeader
            onQuit={() => setShowQuitDialog(true)}
            currentIndex={currentRound}
            total={totalRounds}
            timeLeft={timeRemaining}
            hideTimer={upNext !== null}
            centerLabel={t("dailyGames.roundOf", { n: currentRound + 1, total: totalRounds })}
            className="px-0 pt-0"
          />
        }
      >
        {upNext !== null ? (
          <div role="status" data-testid="countdown-next-list" className="w-full rounded-xl bg-surface-card/40 px-5 py-8 text-center backdrop-blur-sm">
            <p className="text-sm font-semibold text-brand-green-light">{t("dailyGames.countdownListFound", { n: allRoundAnswers.at(-1)?.length ?? 0 })}</p>
            <p className="mt-2 text-2xl font-black text-white">{t("dailyGames.countdownNext", { n: upNext + 1, total: totalRounds })}</p>
            <p className="mt-2 text-sm font-medium text-white/70">{t("dailyGames.countdownNextNote")}</p>
            {openFailed && <Retry onRetry={() => { setOpenFailed(false); setOpenTry((n) => n + 1); }} />}
          </div>
        ) : endFailed ? (
          <div role="alert" className="w-full rounded-xl bg-surface-card/40 px-5 py-8 text-center"><Retry onRetry={handleRoundEnd} /></div>
        ) : <CountdownBoard
          category={currentQuestion.category}
          prompt={currentQuestion.prompt}
          inputRef={inputRef}
          inputValue={inputValue}
          onInputChange={setInputValue}
          onComposingChange={setComposing}
          onSubmit={submitInput}
          recentAnswer={recentAnswer}
          foundAnswers={foundAnswers}
          isLastRound={currentRound >= totalRounds - 1}
          onSkip={handleSkipRound}
        />}
      </DailyGameStage>
    </div>
  );

  return (
    <>
      <SoloStage plays="countdown_daily" spec={countdownStage} view={onStage} run={`countdown:${questions[0].id}`} locale={locale}>{game}</SoloStage>

      <QuitGameDialog
        open={showQuitDialog}
        onOpenChange={setShowQuitDialog}
        onQuit={onBack}
      />
    </>
  );
}

/**
 * The learning half of the result: every round's answers, the ones found and
 * every one missed (the round is over, so nothing is given away), and how the
 * score compares with the player's best on earlier days (members only).
 */
export function CountdownReview({
  questions,
  foundByRound,
  score,
  personalBest,
}: {
  questions: ReadonlyArray<{ id: string; prompt: string; answerGroups: ReadonlyArray<{ display: string }> }>;
  foundByRound: ReadonlyArray<ReadonlyArray<string>>;
  score: number;
  /** Most answers found on an earlier day; null = first run on record; undefined = unknown (guests). */
  personalBest?: number | null;
}) {
  const { t } = useLocale();
  return (
    <div className="space-y-3" data-testid="countdown-review">
      <PersonalBestNote score={score} previous={personalBest} format={(value) => String(value)} />
      <p className="font-poppins text-xs font-black text-white/70">
        {t("dailyGames.countdownReviewTitle")}
      </p>
      {questions.map((question, index) => {
        const mine = new Set(foundByRound[index] ?? []);
        const found = question.answerGroups.filter((group) => mine.has(group.display));
        const missed = question.answerGroups.filter((group) => !mine.has(group.display));
        return (
          <section key={question.id} className="rounded-xl bg-black/18 px-4 py-3" data-testid="countdown-review-round">
            <div className="flex items-start justify-between gap-2">
              <p className="font-poppins text-sm font-bold leading-snug text-white">{footballText(question.prompt)}</p>
              <span className="shrink-0 rounded-lg bg-raised px-2 py-0.5 font-poppins text-xs font-black text-white/70">
                {t("dailyGames.countdownRoundFound", { found: found.length, total: question.answerGroups.length })}
              </span>
            </div>
            {found.length > 0 && (
              <>
                <p className="mt-3 font-poppins text-xs font-black text-white/70">{t("dailyGames.answersFound")}</p>
                <ul className="mt-1.5 flex flex-wrap gap-1.5">
                  {found.map((group, i) => (
                    <li key={`${i}-${group.display}`} className="flex items-center gap-1 rounded-lg bg-raised px-2 py-1 font-poppins text-xs font-bold text-white" data-countdown-answer="found">
                      <Check className="size-3 text-brand-green-light" aria-hidden />{group.display}
                    </li>
                  ))}
                </ul>
              </>
            )}
            {missed.length > 0 ? (
              <>
                <p className="mt-3 font-poppins text-xs font-black text-white/70">{t("dailyGames.countdownMissed")}</p>
                <ul className="mt-1.5 flex flex-wrap gap-1.5">
                  {missed.map((group, i) => (
                    <li key={`${i}-${group.display}`} className="flex items-center gap-1 rounded-lg border border-dashed border-line px-2 py-1 font-poppins text-xs font-semibold text-white/70" data-countdown-answer="missed">
                      <X className="size-3 text-white/50" aria-hidden />{group.display}
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <p className="mt-3 font-poppins text-xs font-semibold text-brand-green-light">{t("dailyGames.countdownAllFound")}</p>
            )}
          </section>
        );
      })}
    </div>
  );
}

export interface CountdownBoardProps {
  category: string;
  prompt: string;
  inputRef: React.RefObject<HTMLInputElement | null>;
  inputValue: string;
  onInputChange: (value: string) => void;
  onComposingChange?: (composing: boolean) => void;
  onSubmit: () => void;
  recentAnswer: string | null;
  foundAnswers: string[];
  isLastRound: boolean;
  onSkip: () => void;
}

/** Prompt, answer input, found list and next-round button, shared by the daily game and its Freecroco partner version. */
export function CountdownBoard({
  category,
  prompt,
  inputRef,
  inputValue,
  onInputChange,
  onComposingChange,
  onSubmit,
  recentAnswer,
  foundAnswers,
  isLastRound,
  onSkip,
}: CountdownBoardProps) {
  const { t } = useLocale();
  return (
    <div className="w-full space-y-2.5">
    {/* Category badge + prompt — plain text, no card chrome (like ranked) */}
    <div className="space-y-1.5 px-1 text-center">
      <span className="inline-flex items-center rounded-lg bg-brand-cyan px-2.5 py-1 text-xs font-fun font-black text-white">
        {category}
      </span>
      <p className="text-lg font-black font-fun leading-snug text-white">{footballText(prompt)}</p>
    </div>

    {/* Input — flat blue Figma pill with Send icon, matching ranked. */}
    <div>
      <div className="relative">
        <input
          ref={inputRef}
          type="text"
          value={inputValue}
          onChange={(e) => onInputChange(e.target.value)}
          onCompositionStart={() => onComposingChange?.(true)}
          onCompositionEnd={() => onComposingChange?.(false)}
          onBlur={() => onComposingChange?.(false)}
          {...answerInputProps}
          onKeyDown={(e) => {
            if (composingAnswer(e)) return;
            if (e.key === "Enter") onSubmit();
          }}
          placeholder={t("dailyGames.pressEnterPlaceholder")}
          autoCapitalize="off"
          className="font-poppins h-14 w-full rounded-xl border-none bg-raised px-5 pr-14 text-center text-base text-white outline-none placeholder:text-white/70 focus:outline-none"
         
        />
        <button
          type="button"
          onClick={onSubmit}
          disabled={!inputValue.trim()}
          aria-label={t("dailyGames.submitAnswer")}
          className="absolute right-3 top-1/2 -translate-y-1/2 inline-flex size-9 items-center justify-center rounded-full text-white transition-colors hover:bg-line/50 disabled:opacity-40 disabled:hover:bg-transparent"
        >
          <Send className="size-4" />
        </button>
      </div>
      <p className="mt-1.5 flex items-center gap-1 text-xs font-fun font-black text-white/50">
        <Lightbulb className="size-3.5 text-brand-orange" />{t('dailyGames.spellingTip')}
      </p>
    </div>

    {/* Recent Answer Feedback */}
    {recentAnswer && <OffSet>
      <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-50 animate-in fade-in zoom-in duration-300">
        <div className="bg-surface-card rounded-xl p-6 px-8">
          <div className="flex items-center gap-3">
            <div className="size-12 rounded-full bg-brand-green-light flex items-center justify-center">
              <Check className="size-6 text-play-ink" />
            </div>
            <div>
              <div className="text-sm text-brand-slate">{t('dailyGames.correctExclaim')}</div>
              <div className="text-xl font-black text-white">{recentAnswer}</div>
            </div>
          </div>
        </div>
      </div>
    </OffSet>}

    {/* Answers found — soft list with green chips, matching ranked. */}
    <div className="px-1.5 sm:px-0">
      <div className="mb-2 flex items-center justify-between gap-2 px-1">
        <h3 className="text-xs font-fun font-black text-white/70">
          {t("dailyGames.answersFound")}
        </h3>
        <span className="inline-flex items-center rounded-lg bg-raised px-2 py-0.5 text-xs font-fun font-black text-white/70">
          {foundAnswers.length}
        </span>
      </div>
      {foundAnswers.length === 0 ? (
        <p className="py-2.5 text-center text-xs font-fun font-black text-white/50">
          {t("dailyGames.noAnswersYet")}
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-1.5">
          {foundAnswers.map((answer) => (
            <div
              key={answer}
              className="rounded-lg border border-line bg-transparent px-3 py-2 text-sm font-fun font-black text-brand-green"
            >
              {answer}
            </div>
          ))}
        </div>
      )}
    </div>

    {/* Skip / Next Round — green submit-button style, matching the other
        daily challenges' primary action. */}
    <button
      onClick={onSkip}
      data-testid="daily-countdown-skip"
      className="w-full py-3.5 rounded-xl font-black text-play-ink bg-brand-yellow hover:bg-brand-yellow-deep active:translate-y-[1px] transition-all flex items-center justify-center gap-2"
    >
      <ArrowRight className="size-4" />
      {isLastRound
        ? t("dailyGames.countdownFinish")
        : t("dailyGames.skipToNextRound")}
    </button>
    </div>
  );
}
