"use client";

import { useState, useEffect, useRef, useCallback } from "react";

import {
  ArrowRight,
  Clock,
  Lightbulb,
} from "lucide-react";
import { QuitGameDialog } from "./QuitGameDialog";
import { DailyChallengeCompleteModal } from "./components/DailyChallengeCompleteModal";
import { DailyGameStage } from "./components/DailyGameStage";
import { CluesBoard } from "@/features/possession/components/live-special/CluesBoard";
import { DailyChallengeHeader } from "./components/DailyChallengeHeader";
import type { CluesSession } from "@/lib/domain/dailyChallenge";
import { calculateCluesDisplayPoints } from "@/utils/cluesScoring";
import { useLocale } from "@/contexts/LocaleContext";
import { fuzzyMatchesAnswer } from "@/lib/answerMatching";
import { playSfx } from "@/lib/sounds/gameSounds";
import { useDailyAttempt } from "./verified/useDailyAttempt";

type CluesQuestion = CluesSession["questions"][number];

interface ClueGameProps {
  session: CluesSession;
  onBack: () => void;
  onComplete: (score: number, nextPath?: string) => void;
  /** Sample / training round: the completion modal finishes immediately. */
  practice?: boolean;
}

function findBestMatch(
  input: string,
  acceptedAnswers: string[]
): string | null {
  for (const answer of acceptedAnswers) {
    if (fuzzyMatchesAnswer(input, [answer])) {
      return answer;
    }
  }

  return null;
}

function getPoints(revealedClues: number): number {
  return calculateCluesDisplayPoints(revealedClues);
}

/** Where a reloaded player is: the server's time runs to the end of the last clue, and may have opened clues meanwhile. */
function cluesNow(item: { revealedClues: number; clues: unknown[] } | null, msLeft: number | null, step: number): { revealed: number; seconds: number } {
  if (!item || msLeft === null) return { revealed: item?.revealedClues ?? 1, seconds: step };
  const later = Math.min(item.clues.length - item.revealedClues, Math.max(0, Math.ceil(msLeft / (step * 1000)) - 1));
  return { revealed: item.clues.length - later, seconds: Math.min(step, Math.max(1, Math.floor(msLeft / 1000 - later * step))) };
}

export function ClueGame({ session, onBack, onComplete, practice = false }: ClueGameProps) {
  const { t } = useLocale();
  const secondsPerClueStep = session.secondsPerClueStep;
  // Season 3: a server-verified attempt — clues are served as they open, the player is named once the item closes.
  const verified = useDailyAttempt(session);
  const questions: Array<CluesQuestion | null> = verified
    ? Array.from({ length: verified.attempt.itemCount }, (_, i) => {
      const item = verified.item<Omit<CluesQuestion, "displayAnswer" | "acceptedAnswers">>(i);
      if (!item) return null;
      const reveal = verified.reveal<{ displayAnswer: string; clues: CluesQuestion["clues"] }>(i);
      return { ...item, displayAnswer: reveal?.displayAnswer ?? "", acceptedAnswers: [], clues: reveal?.clues ?? item.clues };
    })
    : session.questions;
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(() => verified?.startIndex ?? 0);
  const [userAnswer, setUserAnswer] = useState("");
  const [score, setScore] = useState(() => verified?.pointsBefore(verified.startIndex) ?? 0);
  const [correctCount, setCorrectCount] = useState(() => (verified ? verified.attempt.points.slice(0, verified.startIndex).filter((p) => (p ?? 0) > 0).length : 0));
  const [pending, setPending] = useState(false);
  const [finished, setFinished] = useState(false);
  const [showResult, setShowResult] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  const [resumed] = useState(() => cluesNow(verified?.item<{ revealedClues: number; clues: unknown[] }>(verified.startIndex) ?? null, verified?.startMs() ?? null, secondsPerClueStep));
  const [revealedClues, setRevealedClues] = useState(resumed.revealed);
  const [timeRemaining, setTimeRemaining] = useState(resumed.seconds);
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [showQuitDialog, setShowQuitDialog] = useState(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const currentQuestion = questions[currentQuestionIndex];
  const clueCount = currentQuestion?.clues.length ?? 0;
  const handleTimeOut = useCallback(() => {
    if (revealedClues < clueCount) {
      return;
    }
    if (timerRef.current) {
      clearInterval(timerRef.current);
    }
    if (verified) {
      // The last clue's time ran out: the server closes the item and names the player.
      void verified.act(currentQuestionIndex, { type: "timeout" }).catch(() => undefined).finally(() => {
        setIsCorrect(false);
        setShowResult(true);
      });
      return;
    }
    setIsCorrect(false);
    setShowResult(true);
  }, [clueCount, revealedClues, verified, currentQuestionIndex]);

  // Verified: a clue the clock opened is fetched from the server (its text is not in the browser before).
  const serverRevealed = verified ? (verified.item<{ revealedClues: number }>(currentQuestionIndex)?.revealedClues ?? 0) : revealedClues;
  const verifiedRef = useRef(verified);
  useEffect(() => { verifiedRef.current = verified; });
  useEffect(() => {
    if (!verified || showResult || serverRevealed >= revealedClues) return;
    let tries = 0;
    const id = window.setInterval(() => {
      tries += 1;
      if (tries > 6) window.clearInterval(id);
      void verifiedRef.current?.refresh().catch(() => undefined);
    }, 500);
    void verifiedRef.current?.refresh().catch(() => undefined);
    return () => window.clearInterval(id);
  }, [verified !== null, serverRevealed, revealedClues, showResult]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (showResult && currentQuestionIndex === questions.length - 1) {
      const timeout = setTimeout(() => setFinished(true), 1500);
      return () => clearTimeout(timeout);
    }
  }, [showResult, currentQuestionIndex, questions.length]);

  useEffect(() => {
    if (showResult || hasSubmitted) {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
      return;
    }

    timerRef.current = setInterval(() => {
      setTimeRemaining((prev) => {
        if (prev <= 1) {
          if (revealedClues < clueCount) {
            setRevealedClues((r) => r + 1);
            setHasSubmitted(false);
            return secondsPerClueStep;
          } else {
            handleTimeOut();
            return 0;
          }
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, [secondsPerClueStep, revealedClues, showResult, hasSubmitted, clueCount, handleTimeOut]);

  const handleSubmit = () => {
    if (!currentQuestion || !userAnswer.trim() || hasSubmitted || pending) return;

    if (verified) {
      setPending(true);
      void verified.act<{ correct: boolean; points?: number; revealed?: number }>(currentQuestionIndex, { type: "guess", text: userAnswer.trim() })
        .then((step) => {
          const correct = step.feedback?.correct === true || (step.stale && Boolean((step.reveal as { solved?: boolean } | null)?.solved));
          if (correct) {
            playSfx("dailyCorrect");
            setHasSubmitted(true);
            setIsCorrect(true);
            setShowResult(true);
            setScore((prev) => prev + (step.feedback?.points ?? (step.reveal as { points?: number } | null)?.points ?? 0));
            setCorrectCount((prev) => prev + 1);
            if (timerRef.current) clearInterval(timerRef.current);
          } else if (!step.resolved) {
            setHasSubmitted(true);
            setRevealedClues(step.feedback?.revealed ?? revealedClues + 1);
            setUserAnswer("");
            setTimeRemaining(secondsPerClueStep);
            setTimeout(() => setHasSubmitted(false), 100);
          } else {
            playSfx("wrongAnswer");
            setHasSubmitted(true);
            setIsCorrect(false);
            setShowResult(true);
            if (timerRef.current) clearInterval(timerRef.current);
          }
        })
        .catch(() => undefined)
        .finally(() => setPending(false));
      return;
    }

    const bestMatch = findBestMatch(userAnswer, currentQuestion.acceptedAnswers);
    const correct = bestMatch !== null;

    if (correct) {
      playSfx("dailyCorrect");
      setHasSubmitted(true);
      setIsCorrect(true);
      setShowResult(true);

      setScore((prev) => prev + getPoints(revealedClues));
      setCorrectCount((prev) => prev + 1);

      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    } else {
      if (revealedClues < currentQuestion.clues.length) {
        setHasSubmitted(true);
        setRevealedClues((prev) => prev + 1);
        setUserAnswer("");
        setTimeRemaining(secondsPerClueStep);
        setTimeout(() => {
          setHasSubmitted(false);
        }, 100);
      } else {
        // Final wrong: no clues left to reveal — play the buzzer.
        playSfx("wrongAnswer");
        setHasSubmitted(true);
        setIsCorrect(false);
        setShowResult(true);

        if (timerRef.current) {
          clearInterval(timerRef.current);
        }
      }
    }
  };


  const handleNext = () => {
    if (currentQuestionIndex < questions.length - 1) {
      const next = () => {
        setRevealedClues(1);
        setUserAnswer("");
        setShowResult(false);
        setIsCorrect(false);
        setTimeRemaining(secondsPerClueStep);
        setHasSubmitted(false);
        setCurrentQuestionIndex((prev) => prev + 1);
      };
      // Verified: the next player is served (and its clock started) only now.
      if (verified) void verified.open(currentQuestionIndex + 1).then(next, next);
      else next();
    }
  };


  if (!currentQuestion) {
    return (
      <div className="fixed inset-0 z-40 bg-surface-deep font-fun flex items-center justify-center">
        <div className="bg-surface-card rounded-xl border-b-4 border-surface-card-deeper p-6">
          <p className="text-center text-brand-slate">
            {t('dailyGames.loadingQuestions')}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-40 flex flex-col bg-surface-page-alt bg-[url('/assets/bg-pattern.webp')] bg-cover bg-center bg-no-repeat font-poppins text-white">
      {/* Header + gameplay as one centred composition (shared daily stage). */}
      <DailyGameStage
        header={
          <DailyChallengeHeader
            onQuit={() => setShowQuitDialog(true)}
            currentIndex={currentQuestionIndex}
            total={questions.length}
            timeLeft={timeRemaining}
            className="px-0 pt-0"
          />
        }
      >
        <div className="w-full space-y-4">
          {/* Same board ranked renders — one component, two drivers. */}
          <CluesBoard
            qIndex={currentQuestionIndex}
            clues={currentQuestion.clues}
            revealedClues={revealedClues}
            resolved={showResult}
            guess={userAnswer}
            onGuessChange={setUserAnswer}
            onSubmit={handleSubmit}
            inputLocked={(hasSubmitted && !showResult) || pending}
            displayAnswer={currentQuestion.displayAnswer}
            answeredCorrectly={isCorrect}
            earnedPoints={isCorrect ? getPoints(revealedClues) : null}
            footer={
              showResult ? (
                currentQuestionIndex < questions.length - 1 ? (
                  <button
                    onClick={handleNext}
                    className="font-poppins flex h-14 w-full items-center justify-center gap-2 rounded-[20px] bg-brand-green text-white transition-colors hover:bg-brand-green-deep"
                    style={{ fontWeight: 600, fontSize: 16, letterSpacing: '0.06em' }}
                  >
                    {t("dailyGames.nextQuestion")}
                    <ArrowRight className="size-4" />
                  </button>
                ) : (
                  <div className="py-3 text-center text-sm text-brand-slate">
                    {t('dailyGames.loadingResults')}
                  </div>
                )
              ) : null
            }
          />

          {/* Hints */}
          <div className="space-y-1 text-center text-xs text-brand-slate">
            <p className="flex items-center justify-center gap-1"><Clock className="size-3.5 text-brand-cyan" /> {t('dailyGames.cluesPerStepTip', { seconds: secondsPerClueStep })}</p>
            <p className="flex items-center justify-center gap-1"><Lightbulb className="size-3.5 text-brand-orange" /> {t('dailyGames.fewerCluesMorePoints')}</p>
          </div>
        </div>
      </DailyGameStage>

      <QuitGameDialog
        open={showQuitDialog}
        onOpenChange={setShowQuitDialog}
        onQuit={onBack}
      />

      <DailyChallengeCompleteModal
        attempt={verified?.attempt}
        practice={practice}
        open={finished}
        title={session.title}
        correct={correctCount}
        total={questions.length}
        challengeType={session.challengeType}
        onDone={(nextPath) => onComplete(verified?.attempt.result?.score ?? score, nextPath)}
      />
    </div>
  );
}
