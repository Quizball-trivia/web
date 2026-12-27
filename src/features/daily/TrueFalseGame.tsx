"use client";

import { footballText } from '@/components/game/FootballText';
import { useCallback, useEffect, useMemo, useState } from "react";
import { CheckCircle2, XCircle } from "lucide-react";

import type { TrueFalseSession } from "@/lib/domain/dailyChallenge";
import { getDailyChallengeCopy } from "@/lib/i18n/dailyChallenge";
import { useLocale } from "@/contexts/LocaleContext";
import { QuitGameDialog } from "./QuitGameDialog";
import { DailyChallengeHeader } from "./components/DailyChallengeHeader";
import { DailyGameStage } from "./components/DailyGameStage";
import { EmbeddedCounterPill } from "./components/EmbeddedCounterPill";
import { ResultSplash } from "./components/ResultSplash";
import { useResultSplash } from "./components/useResultSplash";
import { DailyChallengeCompleteModal } from "./components/DailyChallengeCompleteModal";
import { useDailyAttempt } from "./verified/useDailyAttempt";

type TrueFalseQuestion = TrueFalseSession["questions"][number];

const poppins = {
  fontFamily: "'Poppins', sans-serif",
  fontWeight: 600,
  letterSpacing: '0',
  lineHeight: 1,
} as const;

/** True is always the left button and False the right one: positions never swap between
 *  questions, so a fast player can answer by side without re-reading the labels. */
export function trueFalseOptions(trueLabel: string, falseLabel: string): Array<{ value: boolean; label: string }> {
  return [
    { value: true, label: trueLabel },
    { value: false, label: falseLabel },
  ];
}

interface TrueFalseGameProps {
  session: TrueFalseSession;
  onBack: () => void;
  onComplete: (score: number, nextPath?: string) => void;
  /** Sample / training round: the completion modal shows no member prompts and runs no member queries. */
  practice?: boolean;
  /** Skip the daily-challenge completion modal and fire onComplete as soon
   *  as the last question resolves (embedded/promo flows). */
  autoComplete?: boolean;
  /** Render inline (promo flow): global counter pill, no header/timer/back. */
  embedded?: { current: number; total: number };
}

export function TrueFalseGame({
  session,
  onBack,
  onComplete,
  autoComplete = false,
  embedded, practice = false, }: TrueFalseGameProps) {
  // Season 3: a server-verified attempt (answers arrive only once a statement is answered); null = legacy session.
  const verified = useDailyAttempt(session);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(() => verified?.startIndex ?? 0);
  const [timeLeft, setTimeLeft] = useState(() => verified?.startSeconds(session.secondsPerQuestion) ?? session.secondsPerQuestion);
  const [selectedAnswer, setSelectedAnswer] = useState<boolean | null>(null);
  const [showResult, setShowResult] = useState(false);
  const [correctCount, setCorrectCount] = useState(() => verified?.pointsBefore(verified.startIndex) ?? 0);
  // Verified: the statement's answer once the server has judged it.
  const [revealed, setRevealed] = useState<boolean | null>(null);
  const [pending, setPending] = useState(false);
  const [showQuitDialog, setShowQuitDialog] = useState(false);
  const [finished, setFinished] = useState(false);
  const { splashProps, fire } = useResultSplash();
  const copy = getDailyChallengeCopy();

  // Embedded flows: report completion immediately instead of holding on the
  // daily-challenge modal ("see you tomorrow" makes no sense there).
  useEffect(() => {
    if (autoComplete && finished) onComplete(correctCount);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoComplete, finished]);

  const questionTotal = verified ? verified.attempt.itemCount : session.questions.length;
  const currentQuestion: TrueFalseQuestion | null | undefined = verified
    ? (() => {
      const item = verified.item<Omit<TrueFalseQuestion, "correctAnswer">>(currentQuestionIndex);
      return item ? { ...item, correctAnswer: revealed as boolean } : null;
    })()
    : session.questions[currentQuestionIndex];
  // Verified: unknown until judged (the board shows no right answer before that).
  const knownAnswer: boolean | null = verified ? revealed : currentQuestion?.correctAnswer ?? null;
  const answerOptions = useMemo(
    () => (currentQuestion ? trueFalseOptions(currentQuestion.trueLabel, currentQuestion.falseLabel) : []),
    [currentQuestion]
  );
  const isAnswerCorrect = useMemo(
    () =>
      selectedAnswer !== null && knownAnswer !== null
        ? selectedAnswer === knownAnswer
        : false,
    [knownAnswer, selectedAnswer]
  );
  const resultTone = showResult
    ? selectedAnswer === null
      ? "timeout"
      : isAnswerCorrect
        ? "correct"
        : "wrong"
    : null;

  const goToNextQuestion = useCallback(() => {
    if (currentQuestionIndex >= questionTotal - 1) {
      setFinished(true);
      return;
    }

    const advance = () => {
      setCurrentQuestionIndex((previous) => previous + 1);
      setSelectedAnswer(null);
      setRevealed(null);
      setShowResult(false);
      setTimeLeft(session.secondsPerQuestion);
    };
    // Verified: the next statement is served (and its clock started) only now.
    if (verified) void verified.open(currentQuestionIndex + 1).then(advance, advance);
    else advance();
  }, [
    currentQuestionIndex,
    questionTotal,
    session.secondsPerQuestion,
    verified,
  ]);

  const resolveAnswer = useCallback(
    (answer: boolean | null, correctAnswer: boolean) => {
      // The correct button's column decides which side the splash flies from.
      const correctIndex = answerOptions.findIndex((option) => option.value === correctAnswer);
      const from: "left" | "right" = correctIndex === 0 ? "left" : "right";
      if (answer !== null && answer === correctAnswer) {
        setCorrectCount((previous) => previous + 1);
        fire("correct", from);
      } else {
        fire("wrong", from);
      }
      setShowResult(true);
    },
    [answerOptions, fire]
  );

  const handleAnswer = useCallback(
    (answer: boolean | null) => {
      if (!currentQuestion || showResult || pending) {
        return;
      }

      setSelectedAnswer(answer);
      if (verified) {
        setPending(true);
        const index = currentQuestionIndex;
        void verified.act<unknown, { correctAnswer: boolean; picked: boolean | null }>(index, { type: "answer", value: answer })
          .then((step) => {
            if (!step.reveal) return;
            // A stale step (a deadline that got there first) shows what the server recorded.
            const picked = step.stale ? step.reveal.picked : answer;
            setSelectedAnswer(picked);
            setRevealed(step.reveal.correctAnswer);
            resolveAnswer(picked, step.reveal.correctAnswer);
          })
          .catch(() => undefined)
          .finally(() => setPending(false));
        return;
      }
      resolveAnswer(answer, currentQuestion.correctAnswer);
    },
    [currentQuestion, showResult, pending, verified, currentQuestionIndex, resolveAnswer]
  );

  useEffect(() => {
    if (showResult || !currentQuestion || embedded) {
      return;
    }

    const timer = window.setInterval(() => {
      setTimeLeft((previous) => {
        if (previous <= 1) {
          window.clearInterval(timer);
          window.setTimeout(() => handleAnswer(null), 0);
          return 0;
        }
        return previous - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [currentQuestion, handleAnswer, showResult, embedded]);

  useEffect(() => {
    if (!showResult) {
      return;
    }
    // Embedded (promo): a single question per round, so resolve immediately
    // and let the operator advance manually — never auto-advance.
    const delay = embedded ? 0 : 1200;

    const timeout = window.setTimeout(() => {
      goToNextQuestion();
    }, delay);

    return () => window.clearTimeout(timeout);
  }, [goToNextQuestion, showResult, embedded]);

  if (!currentQuestion) {
    return null;
  }

  return (
    <div className={embedded ? "flex flex-col text-white" : "fixed inset-0 z-40 flex flex-col bg-surface-page-alt bg-[url('/assets/bg-pattern.webp')] bg-cover bg-center bg-no-repeat text-white"}>
      {/* Header + question + answers are ONE centred composition (the shared
          daily stage) so the counter/timer never floats away from the game. */}
      <DailyGameStage
        header={
          embedded ? (
            <EmbeddedCounterPill current={embedded.current} total={embedded.total} />
          ) : (
            <DailyChallengeHeader
              onQuit={() => setShowQuitDialog(true)}
              currentIndex={currentQuestionIndex}
              total={session.questionCount}
              timeLeft={timeLeft}
              className="px-0 pt-0"
            />
          )
        }
      >
        <TrueFalseBoard
          prompt={currentQuestion.prompt}
          options={answerOptions}
          selected={selectedAnswer}
          correctAnswer={knownAnswer}
          showResult={showResult}
          timedOut={resultTone === "timeout"}
          timeoutAnswerLabel={knownAnswer === null ? null : knownAnswer ? currentQuestion.trueLabel : currentQuestion.falseLabel}
          onAnswer={handleAnswer}
          disabled={pending}
          footer={
            !embedded && (
              <div className="mt-4 flex items-center justify-between text-sm" style={poppins}>
                <span className="text-white/55">{copy.correctAnswers}</span>
                <span className="text-white">{correctCount}</span>
              </div>
            )
          }
        />
      </DailyGameStage>

      <QuitGameDialog
        open={showQuitDialog}
        onOpenChange={setShowQuitDialog}
        onQuit={onBack}
      />

      <ResultSplash {...splashProps} />

      <DailyChallengeCompleteModal
        attempt={verified?.attempt}
        practice={practice}
        challengeType={session.challengeType}
        open={finished && !autoComplete}
        title={session.title}
        correct={verified?.attempt.result?.score ?? correctCount}
        total={questionTotal}
        onDone={(nextPath) => onComplete(verified?.attempt.result?.score ?? correctCount, nextPath)}
      />
    </div>
  );
}

export interface TrueFalseBoardProps {
  prompt: string;
  options: Array<{ value: boolean; label: string }>;
  selected: boolean | null;
  /** Null while the answer is not known to the browser (partner play: revealed by the server after answering). */
  correctAnswer: boolean | null;
  showResult: boolean;
  timedOut: boolean;
  timeoutAnswerLabel: string | null;
  onAnswer: (value: boolean) => void;
  disabled?: boolean;
  footer?: React.ReactNode;
}

/** The question card and the two answer buttons, shared by the daily game and its Freecroco partner version. */
export function TrueFalseBoard({
  prompt,
  options,
  selected,
  correctAnswer,
  showResult,
  timedOut,
  timeoutAnswerLabel,
  onAnswer,
  disabled = false,
  footer,
}: TrueFalseBoardProps) {
  const { t } = useLocale();
  return (
    <div className="w-full">
    {/* Question card */}
    <div
      className="flex items-center justify-center rounded-[24px] border border-white/10 bg-white/5 px-5 py-5 text-center text-white backdrop-blur-sm sm:px-6 sm:py-6"
      style={{
        fontFamily: "'Poppins', sans-serif",
        fontWeight: 700,
        fontSize: 'clamp(15px, 1.9vw, 26px)',
        minHeight: 'clamp(108px, 15vw, 176px)',
      }}
    >
      <p className="leading-snug">{footballText(prompt)}</p>
    </div>

    {/* Timeout-only inline note (correct/wrong use the fly-in splash). */}
    {showResult && timedOut && (
      <div
        className="mt-3 flex items-center justify-between gap-4 rounded-[16px] px-4 py-3"
        style={{
          ...poppins,
          fontSize: 'clamp(13px, 1.7vw, 20px)',
          backgroundColor: 'rgba(255,150,0,0.15)',
          border: '2px solid rgba(255,150,0,0.5)',
          color: '#FF9600',
        }}
      >
        <span>{t('dailyGames.timesUp')}</span>
        <span className="text-white/70" style={{ fontSize: 'clamp(11px, 1.4vw, 16px)' }}>
          {timeoutAnswerLabel !== null && t('dailyGames.answerColon', { answer: timeoutAnswerLabel })}
        </span>
      </div>
    )}

    {/* Answer buttons — 2 column grid matching ranked style */}
    <div dir="ltr" className="mt-3 grid grid-cols-2 gap-2.5">
      {options.map((option) => {
        const isSelected = selected === option.value;
        const shouldShowCorrect = showResult && option.value === correctAnswer;
        const shouldShowWrong = showResult && isSelected && correctAnswer !== null && option.value !== correctAnswer;

        return (
          <button
            key={String(option.value)}
            data-testid="daily-tf-option"
            type="button"
            disabled={showResult || disabled}
            onClick={() => onAnswer(option.value)}
            className="relative flex items-center justify-center overflow-hidden rounded-[16px] px-3 py-2 transition-shadow duration-150 min-h-[60px] sm:min-h-[78px] md:min-h-[94px]"
            style={{
              ...poppins,
              fontSize: 'clamp(14px, 2vw, 28px)',
              textTransform: 'uppercase',
              color: shouldShowWrong ? '#FB3101' : '#FFFFFF',
              backgroundColor: shouldShowCorrect ? '#38B60E' : 'transparent',
              border: shouldShowCorrect
                ? 'none'
                : shouldShowWrong
                  ? '2px solid #FB3101'
                  : '2px solid #FFE500',
              boxShadow: shouldShowCorrect
                ? '0 1.76px 6.334px 1.32px rgba(56,182,14,0.25)'
                : shouldShowWrong
                  ? '0 1.76px 6.334px 1.32px rgba(251,49,1,0.25)'
                  : '0 0 6.334px 1.32px rgba(255,229,0,0.25)',
              cursor: showResult ? 'default' : 'pointer',
            }}
          >
            <div className="flex min-w-0 items-center gap-2 sm:gap-3">
              <span dir="auto" className="min-w-0 leading-tight [overflow-wrap:anywhere]">{option.label}</span>
              {showResult && shouldShowCorrect && <CheckCircle2 className="size-6 shrink-0" />}
              {showResult && shouldShowWrong && <XCircle className="size-6 shrink-0" />}
            </div>
          </button>
        );
      })}
    </div>

    {footer}
    </div>
  );
}
