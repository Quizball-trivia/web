"use client";

import { footballText } from '@/components/game/FootballText';
import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";

import { Slider } from "@/components/ui/slider";
import { QuitGameDialog } from "./QuitGameDialog";
import { DailyChallengeCompleteModal } from "./components/DailyChallengeCompleteModal";
import { DailyGameStage } from "./components/DailyGameStage";
import { DailyChallengeHeader } from "./components/DailyChallengeHeader";
import { PersonalBestNote } from "./components/PersonalBestNote";
import {
  ArrowRight,
  Split,
  Lightbulb,
  RefreshCw,
  Trophy,
  Hourglass,
  XOctagon,
  Target,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { MoneyDropSession } from "@/lib/domain/dailyChallenge";
import { useLocale } from "@/contexts/LocaleContext";
import { trackLifelineUsed } from "@/lib/analytics/game-events";
import { playSfx } from "@/lib/sounds/gameSounds";
import { labelColon } from "@/lib/i18n/typography";
import { upperText } from "@/lib/i18n/typography";
import type { DailyAttemptView } from "./verified/attemptApi";
import { useDailyAttempt } from "./verified/useDailyAttempt";

type MoneyDropQuestion = MoneyDropSession["questions"][number];
type MoneyDropView = Omit<MoneyDropQuestion, "correctAnswerIndex" | "clue"> & { hasClue: boolean; clue: string | null; hiddenAnswers?: number[] };

interface MoneyDropGameProps {
  session: MoneyDropSession;
  onBack: () => void;
  onComplete: (finalMoney: number, nextPath?: string) => void;
  /** Sample / training round: the completion modal finishes immediately. */
  practice?: boolean;
}

const OPTION_COLORS = [
  { bg: "bg-emerald-500", light: "bg-emerald-500/15", text: "text-emerald-400", sliderRange: "[&_[data-slot=slider-range]]:bg-emerald-500", sliderThumb: "[&_[data-slot=slider-thumb]]:border-emerald-500" },
  { bg: "bg-blue-500", light: "bg-blue-500/15", text: "text-blue-400", sliderRange: "[&_[data-slot=slider-range]]:bg-blue-500", sliderThumb: "[&_[data-slot=slider-thumb]]:border-blue-500" },
  { bg: "bg-yellow-500", light: "bg-yellow-500/15", text: "text-yellow-400", sliderRange: "[&_[data-slot=slider-range]]:bg-yellow-500", sliderThumb: "[&_[data-slot=slider-thumb]]:border-yellow-500" },
  { bg: "bg-purple-500", light: "bg-purple-500/15", text: "text-purple-400", sliderRange: "[&_[data-slot=slider-range]]:bg-purple-500", sliderThumb: "[&_[data-slot=slider-thumb]]:border-purple-500" },
];

/* ── Shared card row (letter badge + option text) ── */
const OptionRow = ({ index, option, color, textClass = "text-white" }: { index: number; option: string; color: typeof OPTION_COLORS[0]; textClass?: string }) => (
  <div className="flex items-center gap-2.5 md:gap-3 lg:gap-4 min-w-0">
    <div className={cn("flex size-8 md:size-9 lg:size-11 shrink-0 items-center justify-center rounded-lg md:rounded-xl text-sm lg:text-base font-black", color.light, color.text)}>
      {String.fromCharCode(65 + index)}
    </div>
    <span className={cn("text-sm md:text-base lg:text-lg font-bold min-w-0 whitespace-normal [overflow-wrap:anywhere] leading-snug", textClass)} title={option}>{footballText(option)}</span>
  </div>
);

/* ── Dollar Bill Sub-components (unchanged animation) ── */

function DollarBill() {
  return (
    <div className="w-8 h-5 lg:w-10 lg:h-6 bg-gradient-to-br from-brand-green-light to-brand-green rounded-sm shadow-sm flex items-center justify-center">
      <span className="text-white text-xs lg:text-sm font-bold">$</span>
    </div>
  );
}

function BillStack({ amount }: { amount: number }) {
  const dollarCount = Math.min(Math.ceil(amount / 100), 10);

  // Generate stable rotations using a seeded approach based on index
  const rotations = useMemo(() => {
    return Array.from({ length: dollarCount }, (_, i) => {
      // Deterministic pseudo-random rotation based on index
      const seed = (i * 7 + 3) % 10;
      return (seed - 5) * 0.5; // Range: -2.5 to 2.5 degrees
    });
  }, [dollarCount]);

  if (dollarCount === 0) return null;
  return (
    <div className="flex items-end pointer-events-none">
      {[...Array(dollarCount)].map((_, i) => (
        <motion.div
          key={i}
          initial={{ opacity: 0, scale: 0, y: -20 }}
          animate={{
            opacity: 1,
            scale: 1,
            y: 0,
            rotate: rotations[i],
          }}
          transition={{
            duration: 0.3,
            delay: i * 0.05,
            type: "spring",
            stiffness: 300,
          }}
          className="relative"
          style={{
            marginLeft: i > 0 ? "-8px" : "0",
            zIndex: dollarCount - i,
          }}
        >
          <DollarBill />
        </motion.div>
      ))}
    </div>
  );
}

function FallingBills({ amount }: { amount: number }) {
  const count = Math.max(1, Math.min(8, Math.floor(amount / 100)));
  return (
    <div className="absolute inset-0 pointer-events-none overflow-visible">
      {Array.from({ length: count }, (_, i) => (
        <motion.div
          key={i}
          className="absolute"
          style={{ left: `${15 + (i * 70) / count}%`, top: "50%" }}
          initial={{ y: 0, opacity: 1, rotate: 0 }}
          animate={{
            y: [0, 200, 400],
            opacity: [1, 0.8, 0],
            rotate: [0, -15 + i * 8, -30 + i * 12],
          }}
          transition={{ duration: 1.2, delay: i * 0.08, ease: "easeIn" }}
        >
          <DollarBill />
        </motion.div>
      ))}
    </div>
  );
}

/* ── Help Buttons ── */

function HelpButtons({
  fiftyFiftyUsed,
  clueUsed,
  clueDisabled = false,
  changeQuestionUsed,
  changeQuestionDisabled = false,
  onFiftyFifty,
  onClue,
  onChangeQuestion,
  disabled = false,
}: {
  fiftyFiftyUsed: boolean;
  clueUsed: boolean;
  clueDisabled?: boolean;
  changeQuestionUsed: boolean;
  changeQuestionDisabled?: boolean;
  onFiftyFifty: () => void;
  onClue: () => void;
  onChangeQuestion: () => void;
  disabled?: boolean;
}) {
  const { t } = useLocale();
  const btnBase =
    "flex items-center justify-center gap-1 md:gap-1.5 lg:gap-2 px-3 py-2 md:px-4 md:py-2.5 lg:px-5 lg:py-3 rounded-xl font-poppins font-semibold text-xs md:text-sm lg:text-sm text-white transition-colors";
  const btnActive = "bg-line/50 hover:bg-line/50";
  const btnUsed = "bg-line/30 opacity-40";

  return (
    <div className="flex gap-2">
      <button onClick={onFiftyFifty} disabled={fiftyFiftyUsed || disabled} className={cn(btnBase, fiftyFiftyUsed ? btnUsed : btnActive)}>
        <Split className="size-3.5 lg:size-4" />
        <span className={cn(fiftyFiftyUsed && "line-through")}>{t('dailyGames.fiftyFifty')}</span>
      </button>
      {/* Under 2% of the MCQ pool carries an explanation, so an always-visible
          lifeline was a dead control on nearly every question: show it only
          when this question actually has a clue to reveal. */}
      {!clueDisabled && (
        <button onClick={onClue} disabled={clueUsed || disabled} className={cn(btnBase, clueUsed ? btnUsed : btnActive)}>
          <Lightbulb className="size-3.5 lg:size-4" />
          <span className={cn(clueUsed && "line-through")}>{t('dailyGames.clue')}</span>
        </button>
      )}
      <button
        onClick={onChangeQuestion}
        disabled={changeQuestionUsed || changeQuestionDisabled || disabled}
        className={cn(btnBase, changeQuestionUsed || changeQuestionDisabled ? btnUsed : btnActive)}
      >
        <RefreshCw className="size-3.5 lg:size-4" />
        <span className={cn(changeQuestionUsed && "line-through")}>{t('dailyGames.skip')}</span>
      </button>
    </div>
  );
}

/** The bank split over the answers still on the board, in the sliders' steps of 10 (the first takes what is left over). */
export function splitBank(bank: number, options: number, hidden: readonly number[]): number[] {
  const open = Array.from({ length: options }, (_, i) => i).filter((i) => !hidden.includes(i));
  const share = Math.floor(bank / open.length / 10) * 10;
  return Array.from({ length: options }, (_, i) => (hidden.includes(i) ? 0 : i === open[0] ? bank - share * (open.length - 1) : share));
}

interface RecapRow { prompt: string; answer: string; before: number; after: number; bet: boolean }

/** The run in a few lines: each question's right answer and what the bank did there. */
function MoneyDropRecap({ rows }: { rows: readonly RecapRow[] }) {
  const { t } = useLocale();
  return (
    <section data-testid="money-drop-recap" className="rounded-xl bg-black/18 px-4 py-3 font-poppins">
      <p className="text-xs font-bold text-white/70">{t("dailyGames.moneyDropRecap")}</p>
      <ol className="mt-2 space-y-2">
        {rows.map((row, i) => (
          <li key={i} className="flex items-start justify-between gap-3 text-xs">
            <span className="min-w-0">
              <span className="block font-semibold leading-snug text-white/70">{footballText(row.prompt)}</span>
              <span className="block font-bold text-brand-green-light">{footballText(row.answer)}</span>
            </span>
            <span className={cn("shrink-0 font-bold tabular-nums", row.after < row.before ? "text-brand-red-soft" : "text-white")}>
              {row.bet ? `${row.before.toLocaleString()} → ${row.after.toLocaleString()}` : t("dailyGames.moneyDropNoBet")}
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}

/* ── Main Component ── */

export function MoneyDropGame({ session, onBack, onComplete, practice = false }: MoneyDropGameProps) {
  const { t, locale } = useLocale();
  // The run's final bank once it ends; the completion modal reports it and
  // only then hands the score to the page.
  const [finalMoney, setFinalMoney] = useState<number | null>(null);
  const STARTING_MONEY = session.startingMoney;
  const QUESTION_TIME = session.secondsPerQuestion;

  // Season 3: a server-verified attempt — bets and lifelines are judged on the server; the right answer arrives with
  // the result. null = legacy session.
  const verified = useDailyAttempt(session, { followsServer: true });
  // Verified: the right option and the clue of each question as the server revealed them.
  const [revealedCorrect, setRevealedCorrect] = useState<Record<number, number>>({});
  const [clueText, setClueText] = useState<Record<number, string>>({});
  const questions: MoneyDropQuestion[] = verified
    ? Array.from({ length: verified.attempt.itemCount }, (_, i) => {
      const view = verified.item<MoneyDropView>(i);
      return {
        ...(view ?? { id: `q-${i}`, category: "", difficulty: "easy", prompt: "", options: ["", "", "", ""] }),
        correctAnswerIndex: revealedCorrect[i] ?? -1,
        clue: clueText[i] ?? view?.clue ?? null,
      } as MoneyDropQuestion;
    })
    : session.questions;
  // Best final bank on an earlier day (null = first run, undefined = history unavailable).
  const personalBest = session.personalBest;
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(() => verified?.startIndex ?? 0);
  const [currentMoney, setCurrentMoney] = useState(() => (verified ? (verified.attempt.run as { bank?: number } | null)?.bank ?? STARTING_MONEY : STARTING_MONEY));
  const [bets, setBets] = useState<number[]>([0, 0, 0, 0]);
  const [recap, setRecap] = useState<RecapRow[]>([]);
  const [showResult, setShowResult] = useState(false);
  const [hasConfirmed, setHasConfirmed] = useState(false);
  // Render-safe mirror of anyManualConfirmRef (refs must not be read in render).
  const [hasEngaged, setHasEngaged] = useState(() => Boolean((verified?.attempt.run as Record<string, unknown> | null)?.manual));
  const [isAnimating, setIsAnimating] = useState(false);
  const [droppedAnswers, setDroppedAnswers] = useState<number[]>([]);
  const [showQuitDialog, setShowQuitDialog] = useState(false);
  // A resumed question goes on with the time the server still gives it.
  const [firstSeconds] = useState(() => (verified?.startMs() ?? QUESTION_TIME * 1000) / 1000);
  const [firstIndex] = useState(currentQuestionIndex);
  const secondsFor = useCallback((index: number) => (index === firstIndex ? firstSeconds : QUESTION_TIME), [firstIndex, firstSeconds, QUESTION_TIME]);
  const [timeLeft, setTimeLeft] = useState(() => Math.ceil(firstSeconds));

  const [fiftyFiftyUsed, setFiftyFiftyUsed] = useState(() => Boolean((verified?.attempt.run as Record<string, unknown> | null)?.fiftyUsed));
  const [clueUsed, setClueUsed] = useState(() => Boolean((verified?.attempt.run as Record<string, unknown> | null)?.clueUsed));
  const [changeQuestionUsed, setChangeQuestionUsed] = useState(() => Boolean((verified?.attempt.run as Record<string, unknown> | null)?.changeUsed));
  // The lifelines already used on a resumed question still show.
  const [hiddenAnswers, setHiddenAnswers] = useState<number[]>(() => verified?.item<MoneyDropView>(verified.startIndex)?.hiddenAnswers ?? []);
  const [showClue, setShowClue] = useState(() => Boolean(verified?.item<MoneyDropView>(verified.startIndex)?.clue));
  const timeoutHandledRef = useRef(false);
  const deadlineRef = useRef<number | null>(null);
  const totalAllocatedRef = useRef(0);
  const handleConfirmBetsRef = useRef<(() => void) | null>(null);
  const handleNextQuestionRef = useRef<(() => void) | null>(null);
  const confirmButtonRef = useRef<HTMLButtonElement | null>(null);
  // True when the round was confirmed by the timer running out (not a manual
  // "Confirm Bets" press) — drives auto-advance to the next question.
  const autoAdvanceRef = useRef(false);
  // True once the player has manually confirmed at least one bet this run —
  // separates a player who engaged from a fully idle one when a timeout ends
  // the run (idle runs must score 0, or doing nothing would bank the maximum).
  const anyManualConfirmRef = useRef(hasEngaged);
  // Holds the pending auto-advance timer so a manual "Next" press can cancel it;
  // otherwise the stale callback fires on the next screen and skips a question.
  const autoAdvanceTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  /** Verified, after a step without a verdict: the run goes on from here, whatever this screen had placed. */
  const movedOnRef = useRef<{ bank: number; next: number } | null>(null);
  /** The next question is on its way: a second press must not judge this one again. */
  const advancingRef = useRef(false);
  /** The question a refused hand-in was already repeated for. */
  const resubmittedRef = useRef(-1);
  /** This question was over before the bet got there, and the run goes on after it. */
  const [goesOn, setGoesOn] = useState(false);
  const onScreenRef = useRef(currentQuestionIndex);
  useEffect(() => { onScreenRef.current = currentQuestionIndex; }, [currentQuestionIndex]);

  const currentQuestion = questions[currentQuestionIndex];
  const isLastQuestion = currentQuestionIndex >= questions.length - 1;
  const currentView = verified ? verified.item<MoneyDropView>(currentQuestionIndex) : null;
  /** The question is on the screen: the clock starts with it, not while it is on its way. */
  const here = !verified || currentView !== null;
  /** The run is over: played to its end, or its time ran out before the next question got here. */
  const ended = finalMoney !== null || (verified?.attempt.state === "finished" && (!here || !(hasConfirmed || isAnimating || showResult)));
  const hasClue = verified
    ? Boolean(currentView?.hasClue)
    : typeof currentQuestion.clue === "string" && currentQuestion.clue.trim().length > 0;
  const totalAllocated = bets.reduce((sum, bet) => sum + bet, 0);
  const remaining = currentMoney - totalAllocated;
  const isFullyAllocated = totalAllocated === currentMoney && currentMoney > 0;

  const handleBetChange = (index: number, value: number[]) => {
    if (showResult || hasConfirmed) return;
    const newBets = [...bets];
    const oldBet = newBets[index];
    const newBet = value[0];
    const difference = newBet - oldBet;
    if (difference > remaining) {
      newBets[index] = oldBet + remaining;
    } else {
      newBets[index] = newBet;
    }
    setBets(newBets);
  };

  // The drop animation and the result, once the right option is known.
  const revealBets = useCallback((placed: number[], correctIndex: number) => {
    const wrongAnswers = currentQuestion.options
      .map((_, index) => index)
      .filter((index) => index !== correctIndex && placed[index] > 0);
    wrongAnswers.forEach((answerIndex, i) => {
      setTimeout(() => {
        setDroppedAnswers((prev) => [...prev, answerIndex]);
      }, i * 1000);
    });
    setTimeout(() => {
      setIsAnimating(false);
      setShowResult(true);
      // Survived with money on the correct answer = correct chime; lost it all
      // (nothing left on the right option) = wrong-answer buzzer.
      playSfx(placed[correctIndex] > 0 ? "dailyCorrect" : "wrongAnswer");
      // Auto-submitted by the timer → advance to the next question after the
      // result has been on screen ~2.5s, instead of waiting for a manual press.
      if (autoAdvanceRef.current) {
        autoAdvanceRef.current = false;
        autoAdvanceTimeoutRef.current = setTimeout(() => {
          autoAdvanceTimeoutRef.current = null;
          handleNextQuestionRef.current?.();
        }, 2500);
      }
    }, wrongAnswers.length * 1000 + 2000);
  }, [currentQuestion]);

  /** Where the server has the run, after a step it gave no verdict on (another tab may have played on). */
  const standing = useCallback(({ state, index: at, resolved, run: raw }: DailyAttemptView) => {
    const run = (raw ?? {}) as { bank?: number; manual?: boolean; fiftyUsed?: boolean; clueUsed?: boolean; changeUsed?: boolean };
    if (run.manual) {
      anyManualConfirmRef.current = true;
      setHasEngaged(true);
    }
    if (run.fiftyUsed) setFiftyFiftyUsed(true);
    if (run.clueUsed) setClueUsed(true);
    if (run.changeUsed) setChangeQuestionUsed(true);
    return { bank: run.bank ?? 0, next: state === "finished" ? Infinity : resolved[at] ? at + 1 : at };
  }, []);

  const handleConfirmBets = useCallback(() => {
    // Guard against a double manual press, but NOT against the timer-initiated
    // call: the timeout sets timeoutHandledRef before invoking this, and that
    // path must still run (auto-submit). hasConfirmed covers the double-press.
    if (hasConfirmed) return;
    if (!autoAdvanceRef.current) {
      anyManualConfirmRef.current = true;
      setHasEngaged(true);
    }
    setHasConfirmed(true);
    setIsAnimating(true);
    setShowClue(false);
    if (verified) {
      const index = currentQuestionIndex;
      const placed = [...bets];
      void verified.act<{ kept: number; correctAnswerIndex: number; rejected?: boolean }, { correctAnswerIndex: number }>(index, {
        type: "bet", allocations: placed, auto: autoAdvanceRef.current,
      }).then((step) => {
        const correctIndex = step.feedback?.correctAnswerIndex ?? step.reveal?.correctAnswerIndex;
        if (correctIndex === undefined || step.feedback?.rejected) {
          // Not accepted (another tab took a step first) or lost: let the player bet again, and the clock hand in once
          // more right away, then every few seconds until the server has the question over.
          const now = step.attempt.items[index] as MoneyDropView | null;
          if (autoAdvanceRef.current) {
            const again = resubmittedRef.current === index;
            resubmittedRef.current = index;
            autoAdvanceRef.current = false;
            setTimeout(() => { if (onScreenRef.current === index) timeoutHandledRef.current = false; }, again ? 4_000 : 0);
          }
          const hidden = now?.hiddenAnswers ?? [];
          setHiddenAnswers(hidden);
          setBets((prev) => prev.map((bet, i) => (hidden.includes(i) ? 0 : bet)));
          setHasConfirmed(false);
          setIsAnimating(false);
          return;
        }
        // No verdict on this very step: the question was over before it (the server's own time-out, another tab), or its
        // answer got lost on the way. The bank the server has says which; only its word ends the run.
        let effective = placed;
        if (step.stale) {
          const { bank, next } = standing(step.attempt);
          // (All of it on the right one leaves the same bank as a bet that came too late: with the run over, taken for that.)
          const own = placed.some((bet) => bet > 0) && (placed[correctIndex] ?? 0) === bank && (next !== Infinity || placed.reduce((sum, bet) => sum + bet, 0) !== bank);
          if (!own) {
            effective = [0, 0, 0, 0];
            if (bank > 0) setCurrentMoney(bank);
          }
          setBets(effective);
          setGoesOn(bank > 0 && next < questions.length);
          // A tab nobody plays in does not open the next question: that would start its clock for the one who plays.
          autoAdvanceRef.current = next === Infinity || placed.some((bet) => bet > 0);
          movedOnRef.current = { bank, next };
        }
        setRevealedCorrect((prev) => ({ ...prev, [index]: correctIndex }));
        revealBets(effective, correctIndex);
      }).catch(() => {
        // Nothing got through. The clock hands in again, at first while the server still takes it; a player's own press
        // is theirs to repeat.
        if (autoAdvanceRef.current) {
          const again = resubmittedRef.current === index;
          resubmittedRef.current = index;
          autoAdvanceRef.current = false;
          setTimeout(() => { if (onScreenRef.current === index) timeoutHandledRef.current = false; }, again ? 4_000 : 500);
        }
        setHasConfirmed(false);
        setIsAnimating(false);
      });
      return;
    }
    revealBets(bets, currentQuestion.correctAnswerIndex);
  }, [bets, currentQuestion, hasConfirmed, verified, currentQuestionIndex, revealBets, standing, questions.length]);

  useEffect(() => {
    totalAllocatedRef.current = totalAllocated;
  }, [totalAllocated]);

  // Once all the money is placed, bring the Confirm button fully into view —
  // several users couldn't find it below the fold and didn't realise they could
  // submit. `block: "end"` guarantees the whole button reaches the bottom of the
  // viewport (nearest scrolled too little). Only while still betting.
  useEffect(() => {
    if (!isFullyAllocated || hasConfirmed || showResult) return;
    const id = window.setTimeout(() => {
      confirmButtonRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
    }, 200);
    return () => window.clearTimeout(id);
  }, [isFullyAllocated, hasConfirmed, showResult]);

  useEffect(() => {
    handleConfirmBetsRef.current = handleConfirmBets;
  }, [handleConfirmBets]);

  const msLeft = verified?.msLeft;
  useEffect(() => {
    timeoutHandledRef.current = false;
    // One whose answer was slow, or got lost and was asked for again, has less than the full time left.
    const seconds = Math.min(secondsFor(currentQuestionIndex), (msLeft?.(currentQuestionIndex) ?? Infinity) / 1000);
    deadlineRef.current = Date.now() + seconds * 1000;
    queueMicrotask(() => {
      setTimeLeft(Math.ceil(seconds));
    });
  }, [secondsFor, currentQuestionIndex, here, msLeft]);

  useEffect(() => {
    if (showResult || isAnimating || hasConfirmed || !here || ended) return;
    if (deadlineRef.current === null) {
      deadlineRef.current = Date.now() + secondsFor(currentQuestionIndex) * 1000;
    }
    const timer = setInterval(() => {
      const remainingSeconds = Math.max(0, Math.ceil((deadlineRef.current! - Date.now()) / 1000));
      setTimeLeft(remainingSeconds);

      if (remainingSeconds > 0 || timeoutHandledRef.current) {
        return;
      }

      timeoutHandledRef.current = true;

      // Time's up: auto-submit whatever's allocated (even nothing) and advance
      // to the next question automatically — never strand the player on a result
      // screen waiting for a press, and never end the game just because no bet
      // was placed (that question simply carries $0).
      autoAdvanceRef.current = true;
      handleConfirmBetsRef.current?.();
    }, 250);

    return () => clearInterval(timer);
  }, [
    secondsFor,
    currentQuestionIndex,
    hasConfirmed,
    isAnimating,
    onComplete,
    showResult,
    here,
    ended,
  ]);

  const handleNextQuestion = () => {
    if (advancingRef.current) return;
    // Cancel any pending auto-advance so it can't fire on the next screen after
    // a manual press (which would skip a question or end the run early).
    if (autoAdvanceTimeoutRef.current) {
      clearTimeout(autoAdvanceTimeoutRef.current);
      autoAdvanceTimeoutRef.current = null;
    }
    // Every terminal path goes through this gate: a run where the player never
    // manually confirmed a single bet scores 0, whatever the bank shows —
    // otherwise idling through timer-confirmed rounds could bank real coins.
    const finishRun = (score: number) =>
      setFinalMoney(anyManualConfirmRef.current ? score : 0);
    // A round revealed with NOTHING allocated can only be a timeout — manual
    // confirm requires full allocation. It is not a bet; it's an absent player.
    // Wiping the bank here (old behavior) ended most runs at 0 through
    // unplayable zombie rounds. Rule: the run ends and the player keeps the
    // bank they earned. Deliberately path-independent: pressing "View Results"
    // during the auto-advance window must not change the outcome.
    const nothingAllocated = bets.every((b) => b === 0);
    const movedOn = movedOnRef.current;
    const row = { prompt: currentQuestion.prompt, answer: currentQuestion.options[currentQuestion.correctAnswerIndex] ?? "", before: currentMoney };
    const record = () => setRecap((prev) => [...prev, { ...row, after: movedOn?.bank ?? (nothingAllocated ? currentMoney : bets[currentQuestion.correctAnswerIndex]), bet: !nothingAllocated }]);
    if (nothingAllocated && !movedOn) {
      record();
      finishRun(currentMoney);
      return;
    }
    const newMoney = movedOn?.bank ?? bets[currentQuestion.correctAnswerIndex];
    // Busting on a placed bet ends the run immediately, auto or manual —
    // MoneyDrop's core rule. There are no playable rounds with 0 coins.
    const next = movedOn?.next ?? currentQuestionIndex + 1;
    if (next >= questions.length || newMoney === 0) {
      record();
      // The bank on screen stays as it was bet: this question's result is still showing behind the summary.
      finishRun(newMoney);
      return;
    }
    const go = (served?: DailyAttemptView) => {
      // Opened in another tab already: with the lifelines used on it there.
      const view = (served?.items[next] ?? null) as MoneyDropView | null;
      record();
      movedOnRef.current = null;
      setGoesOn(false);
      advancingRef.current = false;
      setCurrentMoney(newMoney);
      setCurrentQuestionIndex(next);
      setBets([0, 0, 0, 0]);
      setShowResult(false);
      setHasConfirmed(false);
      setIsAnimating(false);
      setDroppedAnswers([]);
      setHiddenAnswers(view?.hiddenAnswers ?? []);
      setShowClue(Boolean(view?.clue));
      setTimeLeft(QUESTION_TIME);
      timeoutHandledRef.current = false;
    };
    // Verified: the next question is served (and its clock started) only now.
    if (!verified) { go(); return; }
    advancingRef.current = true;
    // Not served: this result stays, and its button asks again.
    void verified.open(next).then((served) => {
      // Its time ran out before it got here.
      if (served.state === "finished") { record(); finishRun(newMoney); } else go(served);
    }, () => { advancingRef.current = false; });
  };
  // Keep the ref pointing at the latest handler so the timer's auto-advance
  // (fired from a stale closure) always calls the current logic.
  useEffect(() => {
    handleNextQuestionRef.current = handleNextQuestion;
  });

  // Clear any pending auto-advance timer on unmount so it can't fire after the
  // component is gone.
  useEffect(() => {
    return () => {
      if (autoAdvanceTimeoutRef.current) {
        clearTimeout(autoAdvanceTimeoutRef.current);
      }
    };
  }, []);

  const handleFiftyFifty = () => {
    if (fiftyFiftyUsed || showResult || hasConfirmed) return;
    setFiftyFiftyUsed(true);
    trackLifelineUsed(undefined, '5050');
    if (verified) {
      // The server picks the two wrong options (the browser does not know the right one).
      const index = currentQuestionIndex;
      void verified.act<{ hidden: number[] }>(index, { type: "fiftyFifty" }).then((step) => {
        // Skipped meanwhile: these are not the options on the screen any more.
        if (onScreenRef.current !== index) return;
        const toHide = step.feedback?.hidden ?? (step.attempt.items[index] as MoneyDropView | null)?.hiddenAnswers ?? [];
        setHiddenAnswers(toHide);
        setBets((prev) => prev.map((bet, idx) => (toHide.includes(idx) ? 0 : bet)));
      }).catch(() => undefined);
      return;
    }
    const wrongAnswers = currentQuestion.options
      .map((_, idx) => idx)
      .filter((idx) => idx !== currentQuestion.correctAnswerIndex);
    const shuffled = wrongAnswers.sort(() => Math.random() - 0.5);
    const toHide = shuffled.slice(0, 2);
    setHiddenAnswers(toHide);
    const newBets = [...bets];
    toHide.forEach((idx) => { newBets[idx] = 0; });
    setBets(newBets);
  };

  const handleClue = () => {
    if (clueUsed || showResult || hasConfirmed) return;
    // Only consume the lifeline when this question actually has clue content.
    if (hasClue) {
      setClueUsed(true);
      trackLifelineUsed(undefined, 'clue');
    }
    if (verified && hasClue) {
      const index = currentQuestionIndex;
      void verified.act<{ clue: string | null }>(index, { type: "clue" }).then((step) => {
        const text = step.feedback?.clue;
        if (text) setClueText((prev) => ({ ...prev, [index]: text }));
      }).catch(() => undefined);
    }
    setShowClue(true);
  };

  const handleChangeQuestion = () => {
    if (changeQuestionUsed || showResult || hasConfirmed || isLastQuestion) return;
    timeoutHandledRef.current = true;
    deadlineRef.current = null;
    setChangeQuestionUsed(true);
    trackLifelineUsed(undefined, 'skip');
    if (verified) {
      // The server closes this question unscored and serves the next one.
      const index = currentQuestionIndex;
      const placed = bets;
      void verified.act(index, { type: "change" }).then((step) => (step.stale ? step.attempt : null), () => verified.recover()).then((now) => {
        // No verdict on it: on from where the server has the run, with the bank it has (another tab may have played on).
        const { bank, next } = now ? standing(now) : { bank: currentMoney, next: index + 1 };
        if (next === Infinity) return;
        setCurrentMoney(bank);
        setCurrentQuestionIndex(next);
        if (now && next === index) {
          // It never got there: the same question again, as it was.
          setChangeQuestionUsed(Boolean((now.run as { changeUsed?: boolean } | null)?.changeUsed));
          const same = now.items[index] as MoneyDropView | null;
          const hidden = same?.hiddenAnswers ?? [];
          setHiddenAnswers(hidden);
          setShowClue(Boolean(same?.clue));
          setBets(placed.map((bet, i) => (hidden.includes(i) ? 0 : bet)));
          return;
        }
        return verified.bring(next);
      }).catch(() => undefined);
    }
    setCurrentQuestionIndex((prev) => prev + 1);
    setBets([0, 0, 0, 0]);
    setHiddenAnswers([]);
    setShowClue(false);
    setDroppedAnswers([]);
    setShowResult(false);
    setHasConfirmed(false);
    setIsAnimating(false);
    setTimeLeft(QUESTION_TIME);
  };

  const formatMoney = (amount: number) => `${amount.toLocaleString()} ${t('dailyGames.coinsSuffix')}`;
  const difficultyLabel = (difficulty: string) => {
    switch (difficulty) {
      case "easy": return t('dailyGames.difficultyEasy');
      case "medium": return t('dailyGames.difficultyMedium');
      case "hard": return t('dailyGames.difficultyHard');
      default: return difficulty;
    }
  };

  const getDifficultyStyle = (difficulty: string) => {
    switch (difficulty) {
      case "easy": return "bg-brand-green-light/15 text-brand-green-light";
      case "medium": return "bg-brand-orange/15 text-brand-orange";
      case "hard": return "bg-brand-red-soft/15 text-brand-red-soft";
      default: return "";
    }
  };

  const bankGone = (verified?.attempt.run as { bank?: number } | null | undefined)?.bank === 0;
  // The server's result counts when there is one.
  const finalScore = verified?.attempt.result?.score ?? finalMoney ?? 0;

  // Verified: the question is on its way from the server (served only when it opens).
  if (!here && !ended) {
    return (
      <div className="fixed inset-0 z-40 flex flex-col items-center justify-center gap-5 bg-surface-page-alt p-6 text-center font-poppins text-white">
        <p role="status">{t("dailyGames.loadingQuestions")}</p>
        <button type="button" onClick={onBack} className="min-h-12 rounded-full bg-line/50 px-6 py-2 text-sm font-bold">
          {t("dailyGames.unavailableBack")}
        </button>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-40 flex flex-col font-poppins bg-surface-page-alt">

      {/* Header + gameplay as one centred composition (shared daily stage). */}
      <DailyGameStage
        header={
          <DailyChallengeHeader
            onQuit={() => setShowQuitDialog(true)}
            currentIndex={currentQuestionIndex}
            total={questions.length}
            timeLeft={timeLeft}
            hideTimer={showResult || isAnimating}
            className="px-0 pt-0"
          />
        }
        contentClassName="max-w-[900px]"
      >
        <div className="w-full space-y-3 md:space-y-4 lg:space-y-5">

          {/* The bank to beat: Money Drop's real goal is a better final bank than last time. */}
          {personalBest !== undefined && personalBest !== 0 && (
            <div className="flex justify-center" data-testid="money-drop-personal-best">
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs lg:text-sm font-bold",
                  personalBest === null || currentMoney > personalBest
                    ? "bg-brand-yellow/15 text-brand-yellow"
                    : "bg-line/50 text-brand-slate"
                )}
              >
                <Target className="size-3.5 lg:size-4" aria-hidden />
                {personalBest === null
                  ? t("dailyGames.personalBestFirstPill")
                  : currentMoney > personalBest
                    ? t("dailyGames.personalBestBeat", { value: formatMoney(personalBest) })
                    : t("dailyGames.personalBestPill", { value: formatMoney(personalBest) })}
              </span>
            </div>
          )}

          {/* Question + help row */}
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-xl bg-surface-card/40 backdrop-blur-sm p-4 md:p-6 lg:p-8"
          >
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-3">
              <div className="flex items-center justify-center gap-2">
                <span className={cn("px-2.5 py-1 lg:px-3 lg:py-1.5 rounded-full text-xs lg:text-sm font-bold", getDifficultyStyle(currentQuestion.difficulty))}>
                  {upperText(difficultyLabel(currentQuestion.difficulty))}
                </span>
                <span className="px-2.5 py-1 lg:px-3 lg:py-1.5 rounded-full text-xs lg:text-sm font-bold bg-raised text-white/70">
                  {currentQuestion.category}
                </span>
              </div>
              <HelpButtons
                fiftyFiftyUsed={fiftyFiftyUsed}
                clueUsed={clueUsed}
                clueDisabled={!hasClue}
                changeQuestionUsed={changeQuestionUsed}
                changeQuestionDisabled={isLastQuestion}
                onFiftyFifty={handleFiftyFifty}
                onClue={handleClue}
                onChangeQuestion={handleChangeQuestion}
                disabled={showResult || isAnimating || hasConfirmed}
              />
            </div>
            <p className="[overflow-wrap:anywhere] text-center text-white text-lg md:text-xl lg:text-2xl font-bold leading-snug">
              {footballText(currentQuestion.prompt)}
            </p>
          </motion.div>

          {/* Clue card */}
          <AnimatePresence>
            {showClue && !showResult && !isAnimating && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="bg-raised rounded-xl px-4 py-3 lg:px-5 lg:py-4 flex items-start gap-2 lg:gap-3"
              >
                <Lightbulb className="size-4 shrink-0 text-brand-orange" />
                <p className="text-sm lg:text-base text-brand-slate">
                  <span className="text-white/70 font-bold">{t('dailyGames.clue')}{labelColon(locale)} </span>
                  {hasClue
                    ? footballText(currentQuestion.clue ?? '')
                    : t('dailyGames.noClueRound')}
                </p>
              </motion.div>
            )}
          </AnimatePresence>

          {/* ── Betting Interface ── */}
          {!showResult && !isAnimating ? (
            <div className="space-y-3">
              {/* Remaining counter */}
              <div className="flex items-center justify-between">
                <span className="text-xs md:text-sm lg:text-base font-bold text-brand-slate">
                  {t("dailyGames.placeYourBets")}
                </span>
                <span className={cn("text-xs md:text-sm lg:text-base font-black tabular-nums", remaining === 0 ? "text-brand-green-light" : "text-brand-orange")}>
                  {remaining === 0 ? t('dailyGames.allIn') : t('dailyGames.remaining', { amount: remaining.toLocaleString() })}
                </span>
              </div>

              <button
                type="button"
                onClick={() => setBets(splitBank(currentMoney, currentQuestion.options.length, hiddenAnswers))}
                disabled={hasConfirmed}
                className="w-full rounded-xl bg-line/50 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-line/50 disabled:opacity-40"
              >
                {t("dailyGames.moneyDropSplit")}
              </button>

              {/* 2×2 grid on wider screens */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 lg:gap-4">
                {currentQuestion.options.map((option, index) => {
                  const isHidden = hiddenAnswers.includes(index);
                  const betAmount = bets[index];
                  const color = OPTION_COLORS[index % OPTION_COLORS.length];

                  if (isHidden) {
                    return (
                      <div key={index} className="bg-surface-card/40 backdrop-blur-sm rounded-xl px-3 py-3 md:px-4 md:py-4 lg:px-5 lg:py-5 opacity-30">
                        <div className="flex items-center gap-3">
                          <div className={cn("flex size-8 md:size-9 lg:size-11 shrink-0 items-center justify-center rounded-xl text-sm lg:text-base font-black", color.light, color.text)}>
                            {String.fromCharCode(65 + index)}
                          </div>
                          <span className="text-sm lg:text-base text-white/50 line-through">{footballText(option)}</span>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div
                      key={index}
                      className={cn(
                        "relative bg-surface-card/40 backdrop-blur-sm rounded-xl px-3 py-3 md:px-4 md:py-4 lg:px-5 lg:py-5 overflow-visible",
                        hasConfirmed && "opacity-60"
                      )}
                    >
                      {/* Top row: badge + option text + bet amount */}
                      <div className="flex items-center justify-between mb-2 md:mb-3 lg:mb-4">
                        <OptionRow index={index} option={option} color={color} />
                        {betAmount > 0 && (
                          <span className="text-sm lg:text-base font-black text-white/70 tabular-nums shrink-0 ml-2">
                            {betAmount.toLocaleString()}
                          </span>
                        )}
                      </div>

                      {/* Slider */}
                      <Slider
                        value={[betAmount]}
                        onValueChange={(value) => handleBetChange(index, value)}
                        max={currentMoney}
                        step={10}
                        disabled={hasConfirmed}
                        className={cn(
                          "w-full",
                          "[&_[data-slot=slider-track]]:h-2 md:[&_[data-slot=slider-track]]:h-2.5 lg:[&_[data-slot=slider-track]]:h-3 [&_[data-slot=slider-track]]:bg-line/50 [&_[data-slot=slider-track]]:rounded-full",
                          color.sliderRange,
                          "[&_[data-slot=slider-thumb]]:size-5 lg:[&_[data-slot=slider-thumb]]:size-6 [&_[data-slot=slider-thumb]]:bg-white [&_[data-slot=slider-thumb]]:border-2",
                          color.sliderThumb
                        )}
                      />

                      {/* Bill stack — below slider */}
                      <div className="mt-2 flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => setBets(currentQuestion.options.map((_, i) => (i === index ? currentMoney : 0)))}
                          disabled={hasConfirmed || betAmount === currentMoney}
                          aria-label={`${t("dailyGames.moneyDropAllHere")}: ${option}`}
                          className="min-h-8 rounded-lg bg-line/50 px-3 text-xs font-semibold text-white transition-colors hover:bg-line/50 disabled:opacity-40"
                        >
                          {t("dailyGames.moneyDropAllHere")}
                        </button>
                        {betAmount > 0 && <BillStack amount={betAmount} />}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Confirm button */}
              {!hasConfirmed && (
                <button
                  ref={confirmButtonRef}
                  onClick={handleConfirmBets}
                  disabled={!isFullyAllocated}
                  style={
                    isFullyAllocated
                      ? { }
                      : undefined
                  }
                  className={cn(
                    "w-full py-3.5 md:py-4 lg:py-5 rounded-xl font-poppins font-bold text-sm md:text-base lg:text-lg transition-colors",
                    isFullyAllocated
                      ? "bg-brand-yellow text-play-ink hover:bg-brand-yellow-deep"
                      : "bg-raised text-white/70 cursor-not-allowed"
                  )}
                >
                  {isFullyAllocated ? t('dailyGames.confirmBets') : t('dailyGames.allocateAllCoins', { amount: currentMoney.toLocaleString() })}
                </button>
              )}
            </div>

          ) : isAnimating ? (
            /* ── Animation Phase ── */
            <div className="space-y-3 lg:space-y-4">
              <div className="text-center text-sm lg:text-base text-brand-slate font-bold mb-2">
                {t('dailyGames.revealingAnswer')}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 lg:gap-4">
                {currentQuestion.options.map((option, index) => {
                  const isCorrect = index === currentQuestion.correctAnswerIndex;
                  const betAmount = bets[index];
                  const hasDropped = droppedAnswers.includes(index);
                  const color = OPTION_COLORS[index % OPTION_COLORS.length];

                  if (isCorrect) {
                    return (
                      <motion.div
                        key={index}
                        className="bg-raised rounded-xl px-3 py-3 md:px-4 md:py-4 lg:px-5 lg:py-5"
                        animate={{
                          boxShadow: ["0 0 0px rgba(88,204,2,0)", "0 0 20px rgba(88,204,2,0.35)", "0 0 0px rgba(88,204,2,0)"],
                        }}
                        transition={{ duration: 2, repeat: Infinity }}
                      >
                        <div className="flex items-center justify-between">
                          <OptionRow index={index} option={option} color={{ ...color, light: "bg-brand-green-light", text: "text-play-ink" }} textClass="text-brand-green-light" />
                          {betAmount > 0 && (
                            <span className="text-sm lg:text-base font-black text-brand-green-light shrink-0 ml-2">+{formatMoney(betAmount)}</span>
                          )}
                        </div>
                      </motion.div>
                    );
                  }

                  if (hasDropped && betAmount > 0) {
                    return (
                      <motion.div
                        key={index}
                        className="relative overflow-visible bg-brand-red-soft/10 rounded-xl border-2 border-brand-red-soft/30 px-3 py-3 md:px-4 md:py-4 lg:px-5 lg:py-5"
                        animate={{ y: [0, 20, 300], opacity: [1, 0.8, 0], rotateX: [0, 5, 15], scale: [1, 0.95, 0.8] }}
                        transition={{ duration: 0.8, ease: "easeIn" }}
                      >
                        <FallingBills amount={betAmount} />
                        <div className="flex items-center justify-between">
                          <OptionRow index={index} option={option} color={{ ...color, light: "bg-tictactoe", text: "text-white" }} />
                          <span className="text-sm lg:text-base font-black text-brand-red-soft shrink-0 ml-2">-{formatMoney(betAmount)}</span>
                        </div>
                      </motion.div>
                    );
                  }

                  return (
                    <div
                      key={index}
                      className={cn(
                        "bg-surface-card/40 backdrop-blur-sm rounded-xl px-3 py-3 md:px-4 md:py-4 lg:px-5 lg:py-5",
                        (hasDropped || betAmount === 0) && "opacity-30"
                      )}
                    >
                      <div className="flex items-center justify-between">
                        <OptionRow index={index} option={option} color={color} />
                        {betAmount > 0 && (
                          <span className="text-sm lg:text-base font-black text-brand-slate shrink-0 ml-2">{formatMoney(betAmount)}</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

          ) : (
            /* ── Result Phase ── */
            <div className="space-y-4 lg:space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 lg:gap-4">
                {currentQuestion.options.map((option, index) => {
                  const isCorrect = index === currentQuestion.correctAnswerIndex;
                  const betAmount = bets[index];
                  const color = OPTION_COLORS[index % OPTION_COLORS.length];

                  return (
                    <div
                      key={index}
                      className={cn(
                        "rounded-xl border-2 px-3 py-3 md:px-4 md:py-4 lg:px-5 lg:py-5",
                        isCorrect
                          ? "bg-brand-green/15 border-brand-green/40"
                          : betAmount > 0
                            ? "bg-brand-red-soft/10 border-brand-red-soft/30"
                            : "bg-surface-card/40 backdrop-blur-sm border-transparent opacity-40"
                      )}
                    >
                      <div className="flex items-center justify-between">
                        <OptionRow
                          index={index}
                          option={option}
                          color={isCorrect ? { ...color, light: "bg-brand-green-light", text: "text-play-ink" } : betAmount > 0 ? { ...color, light: "bg-tictactoe", text: "text-white" } : color}
                          textClass={isCorrect ? "text-brand-green-light" : betAmount > 0 ? "text-brand-red-soft" : "text-brand-slate"}
                        />
                        {betAmount > 0 && (
                          <span className={cn("text-sm lg:text-base font-black shrink-0 ml-2", isCorrect ? "text-brand-green-light" : "text-brand-red-soft")}>
                            {isCorrect ? "+" : "-"}{formatMoney(betAmount)}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Result summary */}
              {bets.every((b) => b === 0) && hasEngaged && !bankGone ? (
                <motion.div
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ type: "spring", stiffness: 400, damping: 15 }}
                  className="bg-line/30 border-2 border-line rounded-xl p-5 md:p-6 lg:p-8 text-center"
                >
                  <div className="mb-2"><Hourglass className="size-10 lg:size-12 text-brand-slate mx-auto" /></div>
                  <div className="text-white font-black text-base md:text-lg lg:text-xl">
                    {t('dailyGames.timeUpBankKept', { amount: formatMoney(currentMoney) })}
                  </div>
                </motion.div>
              ) : bets[currentQuestion.correctAnswerIndex] > 0 ? (
                <motion.div
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ type: "spring", stiffness: 400, damping: 15 }}
                  className="bg-raised rounded-xl p-5 md:p-6 lg:p-8 text-center"
                >
                  <div className="mb-2"><Trophy className="size-10 lg:size-12 text-brand-green-light mx-auto" /></div>
                  <div className="text-brand-green-light font-black text-base md:text-lg lg:text-xl">
                    {t('dailyGames.youSavedAmount', { amount: formatMoney(bets[currentQuestion.correctAnswerIndex]) })}
                  </div>
                  {currentMoney > bets[currentQuestion.correctAnswerIndex] && (
                    <div className="text-brand-slate text-sm lg:text-base font-bold mt-1">
                      {t('dailyGames.lostAmount', { amount: formatMoney(currentMoney - bets[currentQuestion.correctAnswerIndex]) })}
                    </div>
                  )}
                </motion.div>
              ) : (
                <motion.div
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ type: "spring", stiffness: 400, damping: 15 }}
                  className="bg-brand-red-soft/10 border-2 border-brand-red-soft/30 rounded-xl p-5 md:p-6 lg:p-8 text-center"
                >
                  <div className="mb-2"><XOctagon className="size-10 lg:size-12 text-brand-red-soft mx-auto" /></div>
                  <div className="text-brand-red-soft font-black text-base md:text-lg lg:text-xl">
                    {t('dailyGames.lostAllAmount', { amount: formatMoney(currentMoney) })}
                  </div>
                  <div className="text-brand-slate text-sm lg:text-base font-bold mt-1">
                    {t("dailyGames.betterLuckNextTime")}
                  </div>
                </motion.div>
              )}

              <button
                onClick={() => handleNextQuestion()}
                className="w-full py-4 lg:py-5 rounded-xl bg-brand-yellow hover:bg-brand-yellow-deep font-poppins font-bold text-play-ink text-base lg:text-lg transition-colors flex items-center justify-center gap-2"
              >
                {(bets[currentQuestion.correctAnswerIndex] === 0 && !goesOn) || currentQuestionIndex >= questions.length - 1
                  ? t('dailyGames.viewResults')
                  : t('dailyGames.nextQuestion')}
                <ArrowRight className="size-4 lg:size-5" />
              </button>
            </div>
          )}
        </div>
      </DailyGameStage>

      <QuitGameDialog
        open={showQuitDialog}
        onOpenChange={setShowQuitDialog}
        onQuit={onBack}
        title={t("dailyQuit.quitMoneyDrop")}
      />

      <DailyChallengeCompleteModal
        attempt={verified?.attempt}
        practice={practice}
        open={ended}
        title={session.title}
        correct={0}
        total={0}
        scoreLabel={t("dailyGames.hubCoinsEarned")}
        challengeType={session.challengeType}
        scoreValue={formatMoney(finalScore)}
        details={finalMoney !== null && (personalBest !== undefined || hasEngaged)
          ? (
            <div className="space-y-3">
              <PersonalBestNote score={finalScore} previous={personalBest} format={formatMoney} />
              {hasEngaged && recap.length > 0 && <MoneyDropRecap rows={recap} />}
            </div>
          )
          : undefined}
        onDone={(nextPath) => onComplete(finalScore, nextPath)}
      />
    </div>
  );
}
