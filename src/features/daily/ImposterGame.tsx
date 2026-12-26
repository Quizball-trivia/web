"use client";

import { footballText } from '@/components/game/FootballText';
import { useCallback, useEffect, useMemo, useState } from "react";
import { CheckCircle2 } from "lucide-react";

import type { ImposterSession } from "@/lib/domain/dailyChallenge";
import { getDailyChallengeCopy } from "@/lib/i18n/dailyChallenge";
import { playSfx } from "@/lib/sounds/gameSounds";
import { QuitGameDialog } from "./QuitGameDialog";
import { DailyGameStage } from "./components/DailyGameStage";
import { DailyChallengeHeader } from "./components/DailyChallengeHeader";
import { EmbeddedCounterPill } from "./components/EmbeddedCounterPill";
import { ResultSplash } from "./components/ResultSplash";
import { useResultSplash } from "./components/useResultSplash";
import { DailyChallengeCompleteModal } from "./components/DailyChallengeCompleteModal";
import { useDailyAttempt } from "./verified/useDailyAttempt";

type ImposterQuestion = ImposterSession["questions"][number];
import { labelColon } from "@/lib/i18n/typography";
import { useLocale } from "@/contexts/LocaleContext";

// The imposter reveal sting is ~2s long; delay the reveal to match it.
const IMPOSTER_REVEAL_DELAY_MS = 2000;

const poppins = {
  fontFamily: "'Poppins', sans-serif",
  fontWeight: 600,
  letterSpacing: '0',
  lineHeight: 1,
} as const;

interface ImposterGameProps {
  session: ImposterSession;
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

export function ImposterGame({
  session,
  onBack,
  onComplete,
  autoComplete = false,
  embedded, practice = false, }: ImposterGameProps) {
  // Season 3: a server-verified attempt (the right options arrive only once a selection is judged); null = legacy.
  const verified = useDailyAttempt(session);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(() => verified?.startIndex ?? 0);
  const [revealedIds, setRevealedIds] = useState<string[] | null>(null);
  const [selectedOptionIds, setSelectedOptionIds] = useState<string[]>([]);
  const [timeLeft, setTimeLeft] = useState(() => verified?.startSeconds(session.secondsPerQuestion) ?? session.secondsPerQuestion);
  const [resolved, setResolved] = useState(false);
  const [revealing, setRevealing] = useState(false);
  const [correctCount, setCorrectCount] = useState(() => verified?.pointsBefore(verified.startIndex) ?? 0);
  const [showQuitDialog, setShowQuitDialog] = useState(false);
  const [finished, setFinished] = useState(false);
  const { splashProps, fire } = useResultSplash();
  const copy = getDailyChallengeCopy();
  const { locale } = useLocale();
  const questionTotal = verified ? verified.attempt.itemCount : session.questions.length;

  // Embedded flows: report completion immediately instead of holding on the
  // daily-challenge modal ("see you tomorrow" makes no sense there).
  useEffect(() => {
    if (autoComplete && finished) onComplete(correctCount);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoComplete, finished]);

  const currentQuestion: ImposterQuestion | null | undefined = verified
    ? (() => {
      const item = verified.item<Omit<ImposterQuestion, "correctOptionIds">>(currentQuestionIndex);
      return item ? { ...item, correctOptionIds: revealedIds ?? [] } : null;
    })()
    : session.questions[currentQuestionIndex];
  const correctIdsSource = currentQuestion?.correctOptionIds;
  const correctOptionIds = useMemo(
    () => [...(correctIdsSource ?? [])].sort(),
    [correctIdsSource]
  );

  const isCorrectSelection = useMemo(() => {
    const normalizedSelection = [...selectedOptionIds].sort();
    return (
      normalizedSelection.length === correctOptionIds.length
      && normalizedSelection.every((optionId, index) => optionId === correctOptionIds[index])
    );
  }, [correctOptionIds, selectedOptionIds]);

  const advance = useCallback(() => {
    if (currentQuestionIndex >= questionTotal - 1) {
      setFinished(true);
      return;
    }

    const next = () => {
      setCurrentQuestionIndex((previous) => previous + 1);
      setSelectedOptionIds([]);
      setRevealedIds(null);
      setResolved(false);
      setRevealing(false);
      setTimeLeft(session.secondsPerQuestion);
    };
    // Verified: the next question is served (and its clock started) only now.
    if (verified) void verified.open(currentQuestionIndex + 1).then(next, next);
    else next();
  }, [currentQuestionIndex, questionTotal, session.secondsPerQuestion, verified]);

  // Lock input and play the 2s reveal sting; the actual result flips after it.
  const handleResolve = useCallback(() => {
    if (resolved || revealing) {
      return;
    }
    setRevealing(true);
    playSfx("imposterReveal");
    if (verified) {
      // The server judges the selection while the sting plays.
      void verified.act<unknown, { correctOptionIds: string[]; picked: string[] }>(currentQuestionIndex, {
        type: "select",
        optionIds: selectedOptionIds.length > 0 ? selectedOptionIds : null,
      }).then((step) => {
        if (!step.reveal) return;
        if (step.stale) setSelectedOptionIds(step.reveal.picked ?? []);
        setRevealedIds(step.reveal.correctOptionIds);
      }).catch(() => {
        // No verdict came back: once the server closes the question (its deadline), its answer can be read.
        const index = currentQuestionIndex;
        window.setTimeout(() => {
          void verified.refresh().then((view) => {
            const reveal = view.reveals[index] as { correctOptionIds: string[] } | null;
            setRevealedIds(reveal?.correctOptionIds ?? []);
          }).catch(() => setRevealedIds([]));
        }, 2000);
      });
    }
  }, [resolved, revealing, verified, currentQuestionIndex, selectedOptionIds]);

  // After the sting finishes, score and reveal.
  useEffect(() => {
    if (!revealing || resolved || (verified && !revealedIds)) {
      return;
    }
    const timeout = window.setTimeout(() => {
      if (isCorrectSelection) {
        setCorrectCount((previous) => previous + 1);
        // Chime ONLY when the full set is correct, timed to the reveal beat (the
        // answers appear now, after the 2s sting). Imposter already plays its own
        // reveal sting, so the splash stays silent to avoid stacking sounds — and
        // a wrong answer gets no extra buzzer, just the sting.
        playSfx("dailyCorrect");
      }
      // Submit button sits on the right → splash flies in from the right.
      fire(isCorrectSelection ? "correct" : "wrong", "right", { silent: true });
      setResolved(true);
    }, IMPOSTER_REVEAL_DELAY_MS);
    return () => window.clearTimeout(timeout);
  }, [revealing, resolved, isCorrectSelection, fire, verified, revealedIds]);

  useEffect(() => {
    if (resolved) {
      // Embedded (promo): resolve immediately, operator advances manually.
      const timeout = window.setTimeout(() => {
        advance();
      }, embedded ? 0 : 1400);
      return () => window.clearTimeout(timeout);
    }

    // Pause the countdown while the reveal sting is playing.
    if (revealing || embedded) {
      return;
    }

    const timer = window.setInterval(() => {
      setTimeLeft((previous) => {
        if (previous <= 1) {
          window.clearInterval(timer);
          window.setTimeout(() => handleResolve(), 0);
          return 0;
        }
        return previous - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [advance, handleResolve, resolved, revealing, embedded]);

  const toggleOption = (optionId: string) => {
    if (resolved || revealing) {
      return;
    }

    setSelectedOptionIds((previous) =>
      previous.includes(optionId)
        ? previous.filter((value) => value !== optionId)
        : [...previous, optionId]
    );
  };

  if (!currentQuestion) {
    return null;
  }

  return (
    <div className={embedded ? "flex flex-col text-white" : "fixed inset-0 z-40 flex flex-col bg-surface-page-alt bg-[url('/assets/bg-pattern.webp')] bg-cover bg-center bg-no-repeat text-white"}>
      {/* Header + gameplay as one centred composition (shared daily stage). */}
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
        <ImposterBoard
          prompt={currentQuestion.prompt}
          instruction={copy.imposterInstruction}
          options={currentQuestion.options}
          selectedOptionIds={selectedOptionIds}
          correctOptionIds={currentQuestion.correctOptionIds}
          resolved={resolved}
          locked={resolved || revealing}
          onToggle={toggleOption}
          onSubmit={handleResolve}
          submitLabel={copy.submitSelection}
          scoreSlot={
            !embedded && (
              <>
                {copy.score}{labelColon(locale)} <span className="text-white">{correctCount}</span>
              </>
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

export interface ImposterBoardProps {
  prompt: string;
  instruction: string;
  options: Array<{ id: string; text: string }>;
  selectedOptionIds: string[];
  /** Null while the browser does not know them (partner play: revealed by the server after answering). */
  correctOptionIds: string[] | null;
  resolved: boolean;
  locked: boolean;
  onToggle: (optionId: string) => void;
  onSubmit: () => void;
  submitLabel: string;
  scoreSlot?: React.ReactNode;
}

/** Question card, option grid and submit row, shared by the daily game and its Freecroco partner version. */
export function ImposterBoard({
  prompt,
  instruction,
  options,
  selectedOptionIds,
  correctOptionIds,
  resolved,
  locked,
  onToggle,
  onSubmit,
  submitLabel,
  scoreSlot,
}: ImposterBoardProps) {
  return (
    <div className="w-full">
    {/* Question card */}
    <div
      className="flex flex-col rounded-[24px] border border-white/10 bg-white/5 px-5 py-5 text-white backdrop-blur-sm sm:px-6 sm:py-6"
      style={{
        fontFamily: "'Poppins', sans-serif",
        fontWeight: 700,
        fontSize: 'clamp(15px, 1.9vw, 26px)',
        minHeight: 'clamp(80px, 12vw, 140px)',
      }}
    >
      <p className="text-center leading-snug">{footballText(prompt)}</p>
      <p className="mt-2 text-center text-white/50" style={{ fontSize: 'clamp(11px, 1.3vw, 16px)', fontWeight: 500 }}>
        {instruction}
      </p>
    </div>

    {/* Options — 2 column grid, yellow border like ranked MC */}
    <div className="mt-3 grid grid-cols-2 gap-2.5">
      {options.map((option) => {
        const isSelected = selectedOptionIds.includes(option.id);
        const isCorrect = correctOptionIds?.includes(option.id) ?? false;
        const isRevealCorrect = resolved && isCorrect;
        const isRevealWrong = resolved && isSelected && !isCorrect;

        return (
          <button
            key={option.id}
            data-testid="daily-imposter-option"
            type="button"
            disabled={locked}
            onClick={() => onToggle(option.id)}
            className="relative flex h-[60px] appearance-none items-center justify-center overflow-hidden rounded-[16px] bg-transparent px-3 transition-shadow duration-150 sm:h-[78px] md:h-[94px]"
            style={{
              ...poppins,
              fontSize: 'clamp(13px, 1.7vw, 22px)',
              textTransform: 'uppercase',
              color: isRevealWrong ? '#FB3101' : '#FFFFFF',
              backgroundColor: isRevealCorrect
                ? '#38B60E'
                : isSelected && !resolved
                  ? 'rgba(255,229,0,0.18)'
                  : 'transparent',
              border: isRevealCorrect
                ? 'none'
                : isRevealWrong
                  ? '2px solid #FB3101'
                  : isSelected
                    ? '3px solid #FFE500'
                    : '2px solid rgba(255,229,0,0.4)',
              boxShadow: isRevealCorrect
                ? '0 1.76px 6.334px 1.32px rgba(56,182,14,0.25)'
                : isRevealWrong
                  ? '0 1.76px 6.334px 1.32px rgba(251,49,1,0.25)'
                  : isSelected
                    ? '0 0 12px 2px rgba(255,229,0,0.55)'
                    : '0 0 6.334px 1.32px rgba(255,229,0,0.18)',
              cursor: resolved ? 'default' : 'pointer',
            }}
          >
            <div className="flex items-center gap-2">
              <span className="text-center leading-tight">{footballText(option.text)}</span>
              {(isSelected || isRevealCorrect) && (
                <CheckCircle2 className="size-5 shrink-0" />
              )}
            </div>
          </button>
        );
      })}
    </div>

    {/* Submit + score */}
    <div className="mt-4 flex items-center justify-between">
      <p className="text-sm text-white/55" style={poppins}>
        {scoreSlot}
      </p>
      <button
        type="button"
        disabled={locked}
        onClick={onSubmit}
        data-testid="daily-imposter-submit"
        className="flex items-center justify-center rounded-[16px] px-6 h-[40px] sm:h-[48px] transition-shadow duration-150"
        style={{
          ...poppins,
          fontSize: 'clamp(13px, 1.7vw, 20px)',
          textTransform: 'uppercase',
          backgroundColor: '#38B60E',
          color: '#FFFFFF',
          boxShadow: '0 1.76px 6.334px 1.32px rgba(56,182,14,0.25)',
          cursor: locked ? 'default' : 'pointer',
          opacity: locked ? 0.5 : 1,
        }}
      >
        {submitLabel}
      </button>
    </div>
    </div>
  );
}
