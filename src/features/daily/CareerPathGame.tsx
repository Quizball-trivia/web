"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { DailyAnswerInput } from "./components/DailyAnswerInput";
import type { CareerPathSession } from "@/lib/domain/dailyChallenge";
import { getDailyChallengeCopy } from "@/lib/i18n/dailyChallenge";
import { fuzzyMatchesAnswer } from "@/lib/answerMatching";
import { ArrowRight, CheckCircle2, XCircle } from "lucide-react";
import { SEASON_3_ENABLED } from "@/lib/config";
import { useStageSet } from "@/features/stage/set/stageSet";
import { cn } from "@/lib/utils";
import { SoloStage } from "@/features/wordgames/SoloStage";
import { useStageDeadline } from "./stage/useStageDeadline";
import { careerStage } from "./stage/career.stage";
import type { CareerSetView } from "./stage/CareerSetPins";
import { useLocale } from "@/contexts/LocaleContext";
import { CareerChip } from "@/features/weekend-league/gauntlet/RoundViews";
import { QuitGameDialog } from "./QuitGameDialog";
import { DailyGameStage } from "./components/DailyGameStage";
import { DailyChallengeHeader } from "./components/DailyChallengeHeader";
import { ResultSplash } from "./components/ResultSplash";
import { useResultSplash } from "./components/useResultSplash";
import { DailyChallengeCompleteModal } from "./components/DailyChallengeCompleteModal";
import { labelColon } from "@/lib/i18n/typography";
import { useDailyAttempt } from "./verified/useDailyAttempt";

type CareerPathQuestion = CareerPathSession["questions"][number];

const poppins = {
  fontFamily: "'Poppins', sans-serif",
  fontWeight: 600,
  letterSpacing: '0',
  lineHeight: 1,
} as const;

/** One resolved career, kept for the results review. */
export interface CareerPathReviewItem {
  id: string;
  clubs: string[];
  displayAnswer: string;
  correct: boolean;
  /** What the player typed ("" on a timeout). */
  given: string;
}

interface CareerPathGameProps {
  session: CareerPathSession;
  onBack: () => void;
  onComplete: (score: number, nextPath?: string) => void;
  /** Sample / training round: the completion modal shows no member prompts and runs no member queries. */
  practice?: boolean;
}

export function CareerPathGame({
  session,
  onBack,
  onComplete, practice = false, }: CareerPathGameProps) {
  // Season 3: a server-verified attempt (the player is named only once the guess is judged); null = legacy.
  const verified = useDailyAttempt(session);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(() => verified?.startIndex ?? 0);
  const [revealedAnswer, setRevealedAnswer] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [timeLeft, setTimeLeft] = useState(() => verified?.startSeconds(session.secondsPerQuestion) ?? session.secondsPerQuestion);
  const [answer, setAnswer] = useState("");
  const [resolved, setResolved] = useState(false);
  const [correctCount, setCorrectCount] = useState(() => verified?.pointsBefore(verified.startIndex) ?? 0);
  const [showQuitDialog, setShowQuitDialog] = useState(false);
  const [finished, setFinished] = useState(false);
  const [review, setReview] = useState<CareerPathReviewItem[]>([]);
  const { splashProps, fire } = useResultSplash();
  const { t, locale } = useLocale();
  const questionTotal = verified ? verified.attempt.itemCount : session.questions.length;

  const currentQuestion: CareerPathQuestion | null | undefined = verified
    ? (() => {
      const item = verified.item<Omit<CareerPathQuestion, "displayAnswer" | "acceptedAnswers">>(currentQuestionIndex);
      return item ? { ...item, displayAnswer: revealedAnswer ?? "", acceptedAnswers: [] } : null;
    })()
    : session.questions[currentQuestionIndex];
  // English names for crest lookup (the generated API type lags the backend field;
  // regen is not possible in this repo, so widen locally).
  const clubMatchNames = (currentQuestion as { clubMatchNames?: string[] } | undefined)?.clubMatchNames;

  const advance = useCallback(() => {
    if (currentQuestionIndex >= questionTotal - 1) {
      setFinished(true);
      return;
    }

    const next = () => {
      setCurrentQuestionIndex((previous) => previous + 1);
      setTimeLeft(session.secondsPerQuestion);
      setAnswer("");
      setRevealedAnswer(null);
      setResolved(false);
    };
    // Verified: the next career is served (and its clock started) only now.
    if (verified) void verified.open(currentQuestionIndex + 1).then(next, next);
    else next();
  }, [currentQuestionIndex, questionTotal, session.secondsPerQuestion, verified]);

  const resolveGuess = useCallback((isCorrect: boolean, displayAnswer: string, given: string) => {
    if (!currentQuestion) return;
    if (isCorrect) {
      setCorrectCount((previous) => previous + 1);
    }
    setReview((previous) => [
      ...previous,
      { id: currentQuestion.id, clubs: currentQuestion.clubs, displayAnswer, correct: isCorrect, given },
    ]);
    fire(isCorrect ? "correct" : "wrong", "right");
    setResolved(true);
  }, [currentQuestion, fire]);

  const submitAnswer = useCallback(() => {
    if (resolved || !currentQuestion || pending) {
      return;
    }

    if (verified) {
      setPending(true);
      const given = answer.trim();
      void verified.act<unknown, { displayAnswer: string; correct: boolean }>(currentQuestionIndex, { type: "guess", text: given || null })
        .then((step) => {
          if (!step.reveal) return;
          setRevealedAnswer(step.reveal.displayAnswer);
          resolveGuess(step.reveal.correct, step.reveal.displayAnswer, given);
        })
        .catch(() => undefined)
        .finally(() => setPending(false));
      return;
    }

    const isCorrect = fuzzyMatchesAnswer(answer, currentQuestion.acceptedAnswers);

    if (isCorrect) {
      setCorrectCount((previous) => previous + 1);
    }
    setReview((previous) => [
      ...previous,
      { id: currentQuestion.id, clubs: currentQuestion.clubs, displayAnswer: currentQuestion.displayAnswer, correct: isCorrect, given: answer.trim() },
    ]);

    // Submit button sits on the right → splash flies in from the right.
    fire(isCorrect ? "correct" : "wrong", "right");
    setResolved(true);
  }, [answer, currentQuestion, resolved, fire, pending, verified, currentQuestionIndex, resolveGuess]);

  // The clock runs by itself: typing (a new submitAnswer per letter) must not restart its second.
  const submitRef = useRef(submitAnswer);
  useEffect(() => { submitRef.current = submitAnswer; }, [submitAnswer]);
  // (A question still on its way has no clock yet.)
  const playing = !resolved && Boolean(currentQuestion);
  useEffect(() => {
    if (!playing) {
      return;
    }

    const timer = window.setInterval(() => {
      setTimeLeft((previous) => {
        if (previous <= 1) {
          // (Runs on at zero: a guess still on its way, or one that failed to send, is asked for again a second later.)
          window.setTimeout(() => submitRef.current(), 0);
          return 0;
        }
        return previous - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [playing, currentQuestionIndex]);

  // No auto-advance: the revealed player stays on screen until the player taps Next.

  // Season 3: the careers play on the show set; the road of crests and the mystery card are up there.
  const staged = SEASON_3_ENABLED;
  const deadline = useStageDeadline(staged && currentQuestion && !resolved && !finished ? `${currentQuestionIndex}` : null, timeLeft);
  const clubsKey = JSON.stringify((currentQuestion?.clubs ?? []).map((label, i) => ({ label, matchName: clubMatchNames?.[i] ?? label })));
  const shownAnswer = resolved ? currentQuestion?.displayAnswer ?? null : null;
  const wasRight = resolved && (review.at(-1)?.correct ?? false);
  const onStage = useMemo<CareerSetView>(() => ({
    index: currentQuestionIndex, total: questionTotal, clubs: JSON.parse(clubsKey) as CareerSetView["clubs"], answer: shownAnswer, correct: wasRight, score: correctCount, deadline,
  }), [currentQuestionIndex, questionTotal, clubsKey, shownAnswer, wasRight, correctCount, deadline]);

  if (!currentQuestion) {
    return null;
  }

  const game = (
    <div className={staged ? "flex w-full flex-1 flex-col text-white" : "fixed inset-0 z-40 flex flex-col bg-surface-page-alt bg-[url('/assets/bg-pattern.webp')] bg-cover bg-center bg-no-repeat text-white"}>
      {/* Header + gameplay as one centred composition (shared daily stage). */}
      <DailyGameStage
        header={
          <DailyChallengeHeader
            onQuit={() => setShowQuitDialog(true)}
            currentIndex={currentQuestionIndex}
            total={session.questionCount}
            timeLeft={timeLeft}
            className="px-0 pt-0"
          />
        }
      >
        <CareerPathBoard
          clubs={currentQuestion.clubs}
          clubMatchNames={clubMatchNames}
          answer={answer}
          onAnswerChange={setAnswer}
          onSubmit={submitAnswer}
          disabled={resolved || pending}
          revealedAnswer={resolved ? currentQuestion.displayAnswer : null}
          score={correctCount}
        />
        {resolved && (
          <button
            type="button"
            autoFocus
            onClick={advance}
            className="font-poppins mt-4 flex h-14 w-full items-center justify-center gap-2 rounded-[20px] bg-brand-blue uppercase text-white outline-none transition-colors hover:bg-brand-blue/90 focus-visible:ring-2 focus-visible:ring-white/70"
            style={{ fontWeight: 600, fontSize: 16, letterSpacing: "0.06em", boxShadow: "0 1.76px 6.334px 1.32px rgba(22, 69, 255, 0.25)" }}
          >
            {currentQuestionIndex >= questionTotal - 1 ? t("dailyGames.viewResults") : t("careerPath.next")}
            <ArrowRight className="size-4" aria-hidden />
          </button>
        )}
      </DailyGameStage>
    </div>
  );

  return (
    <>
      <SoloStage spec={careerStage} view={onStage} run="career" locale={locale}>{game}</SoloStage>

      <QuitGameDialog
        open={showQuitDialog}
        onOpenChange={setShowQuitDialog}
        onQuit={onBack}
      />

      {/* The stage plays the moment itself. */}
      {!staged && <ResultSplash {...splashProps} />}

      <DailyChallengeCompleteModal
        attempt={verified?.attempt}
        practice={practice}
        challengeType={session.challengeType}
        open={finished}
        title={session.title}
        correct={verified?.attempt.result?.score ?? correctCount}
        total={questionTotal}
        details={review.length > 0 ? <CareerPathReview items={review} /> : undefined}
        onDone={(nextPath) => onComplete(verified?.attempt.result?.score ?? correctCount, nextPath)}
      />
    </>
  );
}

/** Results review: every career of the day with its clubs and the player, so a miss can be absorbed. */
export function CareerPathReview({ items }: { items: CareerPathReviewItem[] }) {
  const { t } = useLocale();
  return (
    <div>
      <p className="font-poppins text-xs font-semibold uppercase tracking-wide text-white/60">{t("careerPath.reviewTitle")}</p>
      <ol className="mt-2 max-h-[40vh] space-y-2 overflow-y-auto pr-1">
        {items.map((item) => (
          <li key={item.id} className="flex items-start gap-2.5 rounded-[14px] bg-black/18 px-3 py-2.5">
            {item.correct
              ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-brand-green-light" aria-label={t("dailyChallenge.correct")} />
              : <XCircle className="mt-0.5 size-4 shrink-0 text-brand-red-soft" aria-hidden />}
            <div className="min-w-0">
              <p className="font-poppins text-sm font-bold text-white">{item.displayAnswer}</p>
              <p className="font-poppins text-[11px] font-medium leading-snug text-white/60">{item.clubs.join(" → ")}</p>
              {!item.correct && (
                <p className="mt-0.5 font-poppins text-[11px] font-medium text-brand-red-soft/90">
                  {t("careerPath.youAnswered", { answer: item.given || t("careerPath.noAnswer") })}
                </p>
              )}
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

export interface CareerPathBoardProps {
  clubs: string[];
  clubMatchNames?: string[];
  answer: string;
  onAnswerChange: (value: string) => void;
  onSubmit: () => void;
  disabled: boolean;
  /** Shown once the question is resolved. */
  revealedAnswer: string | null;
  score: number;
}

/** Club path, answer input and reveal, shared by the daily game and its Freecroco partner version. */
export function CareerPathBoard({
  clubs,
  clubMatchNames,
  answer,
  onAnswerChange,
  onSubmit,
  disabled,
  revealedAnswer,
  score,
}: CareerPathBoardProps) {
  const copy = getDailyChallengeCopy();
  const { locale } = useLocale();
  // Beside the stage's own road of crests the column needs no second one, but only once the stage is wide enough for
  // the pins' names to be read (they scale with it); until then the club names are read here.
  const onSet = useStageSet() !== null;
  return (
    <div className="w-full">
    {/* Club path chips — the question itself (no separate prompt card). */}
    <div className={cn("flex flex-wrap items-center justify-center gap-2.5", onSet && "min-[1600px]:hidden")}>
      {clubs.map((club, index) => (
        <div key={`${club}-${index}`} className="flex items-center gap-2.5">
          <CareerChip item={{ label: club, matchName: clubMatchNames?.[index] ?? club }} />
          {index < clubs.length - 1 && (
            <ArrowRight className="size-4 shrink-0 text-brand-yellow" />
          )}
        </div>
      ))}
    </div>

    <DailyAnswerInput
      value={answer}
      onChange={onAnswerChange}
      onSubmit={onSubmit}
      placeholder={copy.typePlayerName}
      submitLabel={copy.submit}
      disabled={disabled}
    />

    {/* Reveal the answer on a wrong/timeout result (correct uses the splash). */}
    {revealedAnswer !== null && (
      <p className="mt-3 text-center text-white/55" style={{ ...poppins, fontSize: 'clamp(12px, 1.4vw, 16px)' }}>
        {`${copy.answerPrefix}${labelColon(locale)} ${revealedAnswer}`}
      </p>
    )}

    {/* Score */}
    <div className="mt-4 flex items-center justify-between text-sm" style={poppins}>
      <span className="text-white/55">{copy.score}</span>
      <span className="text-white">{score}</span>
    </div>
    </div>
  );
}
