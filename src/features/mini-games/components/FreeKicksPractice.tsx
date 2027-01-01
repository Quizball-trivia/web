"use client";

import { useCallback, useMemo, useState } from "react";
import { PRACTICE_BANKROLL, usePracticeBankroll } from "@/features/coin-samples/practiceBankroll";
import { sampleTriviaQuestions } from "@/features/coin-samples/questionBank";
import { loadPracticeQuestions } from "@/features/coin-samples/practiceSets";
import type { SampleQuestion } from "@/features/coin-samples/types";
import { PracticeSet } from "@/features/demos/PracticeSet";
import { randomSeed, seededRandom } from "@/features/coin-samples/rng";
import { useMiniLocale } from "../lib/i18n";
import { FinalThird, type CoinSampleMode } from "./FinalThird";

const MIN_STAKE = 5;

/**
 * Untimed introductory run for Free Kicks: the real screen and rules, driven
 * client-side with practice coins and no answer clock. Nothing reaches the
 * backend, so the store wallet, payouts and run boards can never be touched.
 */
export function FreeKicksPractice({ onExit }: { onExit: () => void }) {
  return <PracticeSet id="questions" load={loadPracticeQuestions} onExit={onExit}>{(bank) => <PracticeRun bank={bank} onExit={onExit} />}</PracticeSet>;
}

function PracticeRun({ bank, onExit }: { bank: readonly SampleQuestion[]; onExit: () => void }) {
  const miniLocale = useMiniLocale();
  // peek/debit/credit/reset are stable callbacks over the bankroll's ref (the balance never goes through render).
  const { peek, debit, credit, reset } = usePracticeBankroll(PRACTICE_BANKROLL);
  const [random] = useState(() => seededRandom(randomSeed()));
  const questions = useMemo(() => sampleTriviaQuestions(bank, miniLocale), [bank, miniLocale]);
  // Practice never dead-ends: below the smallest stake the bankroll refills.
  const onSettled = useCallback(() => {
    if (peek() < MIN_STAKE) reset();
  }, [peek, reset]);
  // The engine reads the wallet through a stable port so its state survives re-renders.
  const port = useMemo<CoinSampleMode["wallet"]>(() => ({
    get coins() { return peek(); },
    debit, credit, reset,
  }), [peek, debit, credit, reset]);
  // Stable across balance changes (the screen re-renders with this component and reads the getter).
  const sample = useMemo<CoinSampleMode>(
    () => ({ questions, wallet: port, random, onSettled, onExit, untimed: true }),
    [questions, port, random, onSettled, onExit],
  );
  return <FinalThird sample={sample} />;
}
