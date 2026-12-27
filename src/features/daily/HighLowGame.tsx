"use client";

import { footballText } from '@/components/game/FootballText';
import { useCallback, useEffect, useMemo, useState } from "react";

import type { HighLowSession } from "@/lib/domain/dailyChallenge";
import { shuffleArray } from "@/lib/utils";
import { getDailyChallengeCopy } from "@/lib/i18n/dailyChallenge";
import { QuitGameDialog } from "./QuitGameDialog";
import { DailyGameStage } from "./components/DailyGameStage";
import { DailyChallengeHeader } from "./components/DailyChallengeHeader";
import { ResultSplash } from "./components/ResultSplash";
import { useResultSplash } from "./components/useResultSplash";
import { DailyChallengeCompleteModal } from "./components/DailyChallengeCompleteModal";
import { useDailyAttempt } from "./verified/useDailyAttempt";

type HighLowRound = HighLowSession["rounds"][number];

const poppins = {
  fontFamily: "'Poppins', sans-serif",
  fontWeight: 600,
  letterSpacing: '0',
  lineHeight: 1,
} as const;

interface HighLowGameProps {
  session: HighLowSession;
  onBack: () => void;
  onComplete: (score: number, nextPath?: string) => void;
  /** Sample / training round: the completion modal shows no member prompts and runs no member queries. */
  practice?: boolean;
}

export function HighLowGame({
  session,
  onBack,
  onComplete, practice = false, }: HighLowGameProps) {
  // Season 3: a server-verified attempt — each pick is judged on the server, values arrive only once picked.
  const verified = useDailyAttempt(session);
  const [currentRoundIndex, setCurrentRoundIndex] = useState(() => verified?.startIndex ?? 0);
  const [currentMatchupIndex, setCurrentMatchupIndex] = useState(() => (verified ? verified.item<{ matchupIndex: number }>(verified.startIndex)?.matchupIndex ?? 0 : 0));
  const [timeLeft, setTimeLeft] = useState(() => verified?.startSeconds(session.secondsPerRound) ?? session.secondsPerRound);
  const [roundScore, setRoundScore] = useState(() => verified?.pointsBefore(verified.startIndex) ?? 0);
  const [pending, setPending] = useState(false);
  const [revealedValues, setRevealedValues] = useState<{ left: number; right: number } | null>(null);
  const [roundResolved, setRoundResolved] = useState(false);
  const [showQuitDialog, setShowQuitDialog] = useState(false);
  const [finished, setFinished] = useState(false);
  const { splashProps, fire } = useResultSplash();
  const copy = getDailyChallengeCopy();

  const roundCount = verified ? verified.attempt.itemCount : session.rounds.length;
  const currentRound = verified ? verified.item<HighLowRound>(currentRoundIndex) ?? undefined : session.rounds[currentRoundIndex];
  const currentMatchup = currentRound?.matchups[currentMatchupIndex];

  // Randomize which option renders on the left so the higher value isn't always
  // positionally predictable. Stable per matchup (keyed on its id) so it doesn't
  // reshuffle on timer ticks. Correctness compares values, so display side is cosmetic.
  const displaySides = useMemo(() => {
    if (!currentMatchup) {
      return null;
    }
    // Verified: the server shuffled the sides once; they show as served.
    const swap = verified ? false : shuffleArray([false, true])[0];
    const original = {
      left: { name: currentMatchup.leftName, value: currentMatchup.leftValue },
      right: { name: currentMatchup.rightName, value: currentMatchup.rightValue },
    };
    return swap
      ? { left: original.right, right: original.left }
      : original;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentMatchup?.id]);

  const advanceRound = useCallback(() => {
    if (currentRoundIndex >= roundCount - 1) {
      setFinished(true);
      return;
    }

    const next = () => {
      setCurrentRoundIndex((previous) => previous + 1);
      setCurrentMatchupIndex(0);
      setRevealedValues(null);
      setTimeLeft(session.secondsPerRound);
      setRoundResolved(false);
    };
    // Verified: the next round is served (and its clock started) only now.
    if (verified) void verified.open(currentRoundIndex + 1).then(next, next);
    else next();
  }, [currentRoundIndex, roundCount, session.secondsPerRound, verified]);

  const resolveRound = useCallback(
    (passed: boolean) => {
      if (roundResolved) {
        return;
      }

      if (passed) {
        setRoundScore((previous) => previous + 1);
      }

      setRoundResolved(true);
    },
    [roundResolved]
  );

  const handlePick = (displaySide: "left" | "right") => {
    if (!currentMatchup || !displaySides || roundResolved || pending) {
      return;
    }

    if (verified) {
      setPending(true);
      const matchupIndex = currentMatchupIndex;
      void verified.act<{ correct: boolean; leftValue: number; rightValue: number }, { cleared: boolean }>(currentRoundIndex, { type: "pick", matchupIndex, side: displaySide })
        .then((step) => {
          if (!step.feedback) {
            // Stale (the round's time ran out first): show what the server recorded.
            if (step.resolved) {
              fire("wrong", "right");
              resolveRound(Boolean(step.reveal?.cleared));
            }
            return;
          }
          const { correct, leftValue, rightValue } = step.feedback;
          const higherDisplaySide = leftValue >= rightValue ? "left" : "right";
          if (!correct) {
            setRevealedValues({ left: leftValue, right: rightValue });
            fire("wrong", higherDisplaySide);
            resolveRound(false);
            return;
          }
          if (step.resolved) {
            setRevealedValues({ left: leftValue, right: rightValue });
            fire("correct", higherDisplaySide);
            resolveRound(true);
            return;
          }
          setCurrentMatchupIndex((previous) => previous + 1);
        })
        .catch(() => undefined)
        .finally(() => setPending(false));
      return;
    }

    const pickedValue =
      displaySide === "left" ? displaySides.left.value : displaySides.right.value;
    const otherValue =
      displaySide === "left" ? displaySides.right.value : displaySides.left.value;
    const isCorrect = pickedValue >= otherValue;
    // Which on-screen column holds the higher value (for the splash origin).
    const higherDisplaySide =
      displaySides.left.value >= displaySides.right.value ? "left" : "right";

    if (!isCorrect) {
      // Wrong: splash flies in from the side that was actually higher.
      fire("wrong", higherDisplaySide);
      resolveRound(false);
      return;
    }

    if (currentMatchupIndex >= currentRound.matchups.length - 1) {
      // Whole chain cleared: correct splash from the winning side.
      fire("correct", higherDisplaySide);
      resolveRound(true);
      return;
    }

    setCurrentMatchupIndex((previous) => previous + 1);
  };

  useEffect(() => {
    if (roundResolved || !currentRound) {
      return;
    }

    const timer = window.setInterval(() => {
      setTimeLeft((previous) => {
        if (previous <= 1) {
          window.clearInterval(timer);
          window.setTimeout(() => {
            fire("wrong", "right");
            resolveRound(false);
            // Verified: the round ends on the server too.
            if (verified) void verified.act(currentRoundIndex, { type: "timeout" }).catch(() => undefined);
          }, 0);
          return 0;
        }
        return previous - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [currentRound, resolveRound, roundResolved, fire, verified, currentRoundIndex]);

  useEffect(() => {
    if (!roundResolved) {
      return;
    }

    const timeout = window.setTimeout(() => {
      advanceRound();
    }, 1400);

    return () => window.clearTimeout(timeout);
  }, [advanceRound, roundResolved]);

  if (!currentRound || !currentMatchup || !displaySides) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-40 flex flex-col bg-surface-page-alt bg-[url('/assets/bg-pattern.webp')] bg-cover bg-center bg-no-repeat text-white">
      {/* Header + gameplay as one centred composition (shared daily stage). */}
      <DailyGameStage
        header={
          <DailyChallengeHeader
            onQuit={() => setShowQuitDialog(true)}
            currentIndex={currentRoundIndex}
            total={session.roundCount}
            timeLeft={timeLeft}
            centerLabel={`${copy.round} ${currentRoundIndex + 1}/${session.roundCount}`}
            className="px-0 pt-0"
          />
        }
      >
        <HighLowBoard
          statLabel={currentRound.statLabel}
          prompt={currentRound.prompt}
          matchupIndex={currentMatchupIndex}
          matchupCount={currentRound.matchups.length}
          leftName={displaySides.left.name}
          rightName={displaySides.right.name}
          disabled={roundResolved || pending}
          onPick={handlePick}
          score={roundScore}
          revealedValues={roundResolved ? revealedValues : null}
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
        open={finished}
        title={session.title}
        correct={verified?.attempt.result?.score ?? roundScore}
        total={session.roundCount}
        onDone={(nextPath) => onComplete(verified?.attempt.result?.score ?? roundScore, nextPath)}
      />
    </div>
  );
}

export interface HighLowBoardProps {
  statLabel: string;
  prompt: string;
  matchupIndex: number;
  matchupCount: number;
  leftName: string;
  rightName: string;
  disabled: boolean;
  onPick: (side: "left" | "right") => void;
  score: number;
  /** Values of the matchup just picked, when the server reveals them (partner play). */
  revealedValues?: { left: number; right: number } | null;
}

/** Stat card and the two pick buttons, shared by the daily game and its Freecroco partner version. */
export function HighLowBoard({
  statLabel,
  prompt,
  matchupIndex,
  matchupCount,
  leftName,
  rightName,
  disabled,
  onPick,
  score,
  revealedValues = null,
}: HighLowBoardProps) {
  const copy = getDailyChallengeCopy();
  return (
    <div className="w-full">
    {/* Question card */}
    <div
      className="rounded-[24px] border border-white/10 bg-white/5 px-5 py-5 text-center text-white backdrop-blur-sm sm:px-6 sm:py-6"
      style={{
        fontFamily: "'Poppins', sans-serif",
        fontWeight: 700,
        fontSize: 'clamp(15px, 1.9vw, 26px)',
      }}
    >
      <p className="text-white/50 uppercase tracking-wider mb-1" style={{ fontSize: 'clamp(10px, 1.2vw, 14px)', fontWeight: 600 }}>
        {statLabel}
      </p>
      <p className="leading-snug">{footballText(prompt)}</p>
    </div>

    {/* Matchup counter */}
    <div className="mt-3 text-center text-sm text-white/50" style={poppins}>
      {copy.matchup} {matchupIndex + 1}/{matchupCount}
    </div>

    {/* VS buttons — two big yellow-bordered cards */}
    <div className="mt-3 grid grid-cols-[1fr_auto_1fr] items-center gap-2.5">
      <button
        type="button"
        disabled={disabled}
        onClick={() => onPick("left")}
        data-testid="daily-highlow-pick" data-side="left"
        className="flex flex-col items-center justify-center rounded-[16px] px-4 py-6 transition-shadow duration-150 sm:py-8"
        style={{
          border: '2px solid #FFE500',
          boxShadow: '0 0 6.334px 1.32px rgba(255,229,0,0.25)',
          cursor: disabled ? 'default' : 'pointer',
          opacity: disabled ? 0.6 : 1,
        }}
      >
        <span className="text-white/45 uppercase tracking-wider mb-2" style={{ ...poppins, fontSize: 'clamp(9px, 1vw, 12px)' }}>
          {copy.pick}
        </span>
        <span style={{ ...poppins, fontSize: 'clamp(18px, 2.5vw, 32px)', fontWeight: 700 }}>
          {leftName}
        </span>
        {revealedValues && (
          <span className="mt-2 text-brand-yellow" style={{ ...poppins, fontSize: 'clamp(16px, 2vw, 26px)' }}>
            {revealedValues.left}
          </span>
        )}
      </button>

      <span className="text-white/35" style={{ ...poppins, fontSize: 'clamp(14px, 1.6vw, 20px)' }}>VS</span>

      <button
        type="button"
        disabled={disabled}
        onClick={() => onPick("right")}
        data-testid="daily-highlow-pick" data-side="right"
        className="flex flex-col items-center justify-center rounded-[16px] px-4 py-6 transition-shadow duration-150 sm:py-8"
        style={{
          border: '2px solid #FFE500',
          boxShadow: '0 0 6.334px 1.32px rgba(255,229,0,0.25)',
          cursor: disabled ? 'default' : 'pointer',
          opacity: disabled ? 0.6 : 1,
        }}
      >
        <span className="text-white/45 uppercase tracking-wider mb-2" style={{ ...poppins, fontSize: 'clamp(9px, 1vw, 12px)' }}>
          {copy.pick}
        </span>
        <span style={{ ...poppins, fontSize: 'clamp(18px, 2.5vw, 32px)', fontWeight: 700 }}>
          {rightName}
        </span>
        {revealedValues && (
          <span className="mt-2 text-brand-yellow" style={{ ...poppins, fontSize: 'clamp(16px, 2vw, 26px)' }}>
            {revealedValues.right}
          </span>
        )}
      </button>
    </div>

    {/* Instruction (result is shown via the fly-in splash). */}
    {!disabled && (
      <p className="mt-3 text-center text-sm text-white/50" style={poppins}>
        {copy.higherValueInstruction}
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
