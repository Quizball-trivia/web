"use client";

import { useCallback, useMemo, type ComponentProps } from "react";
import { useRouter } from "next/navigation";
import { TrainingMatchScreen } from "@/features/training/TrainingMatchScreen";
import { useLocale } from "@/contexts/LocaleContext";
import type { CategorySummary } from "@/lib/domain";
import { loadPracticeQuestions } from "@/features/coin-samples/practiceSets";
import { sampleGameQuestions, takeFromBank } from "@/features/coin-samples/questionBank";
import type { SampleQuestion } from "@/features/coin-samples/types";
import { PracticeSet } from "./PracticeSet";
import type { Locale } from "@/lib/i18n/messages";

/** Twelve questions of the match, then six penalties, none of them asked twice. */
const MATCH = { easy: 6, medium: 4, hard: 2 };
const PENALTIES = { easy: 4, medium: 2, hard: 0 };

function demoBanCategories(locale: Locale): CategorySummary[] {
  const name = (en: string, ka: string) => (locale === "ka" ? ka : en);
  return [
    { id: "demo-cat-1", name: name("World Cup", "მსოფლიო ჩემპიონატი"), slug: "world-cup", icon: "🏆" },
    { id: "demo-cat-2", name: name("Premier League", "პრემიერ ლიგა"), slug: "premier-league", icon: "🦁" },
    { id: "demo-cat-3", name: name("Champions League", "ჩემპიონთა ლიგა"), slug: "champions-league", icon: "⭐" },
    { id: "demo-cat-4", name: name("Legends", "ლეგენდები"), slug: "legends", icon: "🐐" },
  ];
}

export function DemoTraining({ backHref = "/demos", onExit }: { backHref?: string; onExit?: () => void } = {}) {
  const router = useRouter();
  const { locale, t } = useLocale();
  const embedded = Boolean(onExit);

  const banCategories = useMemo(() => demoBanCategories(locale), [locale]);

  const handleComplete = useCallback(() => {
    if (onExit) onExit();
    else router.push(backHref);
  }, [onExit, backHref, router]);

  const resultsCopy = useMemo(
    () => ({
      message: t("training.demoEndMessage"),
      cta: embedded ? t("training.demoEndDone") : t("training.demoBack"),
    }),
    [t, embedded],
  );

  return (
    <PracticeSet id="questions" load={loadPracticeQuestions} onExit={handleComplete}>
      {(bank) => <PracticeMatch bank={bank} onComplete={handleComplete} banCategoriesFallback={banCategories} resultsCopy={resultsCopy} />}
    </PracticeSet>
  );
}

function PracticeMatch({ bank, ...props }: { bank: readonly SampleQuestion[] } & Pick<ComponentProps<typeof TrainingMatchScreen>, "onComplete" | "banCategoriesFallback" | "resultsCopy">) {
  const { locale } = useLocale();
  const match = useMemo(() => sampleGameQuestions(takeFromBank(bank, MATCH), locale), [bank, locale]);
  const penalties = useMemo(() => sampleGameQuestions(takeFromBank(bank, PENALTIES, MATCH), locale), [bank, locale]);
  return <TrainingMatchScreen {...props} questionsOverride={match} penaltyQuestionsOverride={penalties} />;
}
