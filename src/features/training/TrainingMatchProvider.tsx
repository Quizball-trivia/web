"use client";

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useTrainingMatch } from "./hooks/useTrainingMatch";
import { useTrainingTooltips } from "./hooks/useTrainingTooltips";
import { useTrainingCompletion } from "./hooks/useTrainingCompletion";
import { useCategoriesList } from "@/lib/queries/categories.queries";
import { useQuestionsList } from "@/lib/queries/questions.queries";
import { usePreloadImages } from "@/lib/usePreloadImages";
import type { CategorySummary, GameQuestion } from "@/lib/domain";
import { BAN_CATEGORY_COUNT, TRAINING_BAN_CATEGORY_SLUGS } from "./constants";
import { QUESTIONS_PER_HALF } from "@/features/possession/types/possession.types";
import { useLocale } from "@/contexts/LocaleContext";
import { TRAINING_PENALTY_QUESTIONS } from "./data/trainingQuestions";
import { TRAINING_FLOW_SCRIPT } from "./data/trainingScript";
import { buildTrainingCategoryQuestionPool } from "./data/trainingQuestionPool";

const CATEGORY_QUESTION_FETCH_COUNT = QUESTIONS_PER_HALF + 4;

type TrainingResultsCopy = {
  message: string;
  cta: string;
};

type TrainingContextValue = {
  match: ReturnType<typeof useTrainingMatch>;
  tooltips: ReturnType<typeof useTrainingTooltips>;
  completion: ReturnType<typeof useTrainingCompletion>;
  /** Real categories fetched from the API in a stable order for the scripted ban phase. */
  banCategories: CategorySummary[];
  /** True once both surviving categories have enough real questions to play. */
  questionsReady: boolean;
  loadingFailed: boolean;
  retryLoading: () => void;
  onExit: () => void;
  /** Category-backed penalty questions (local only for explicit offline overrides). */
  penaltyQuestions: GameQuestion[];
  /** Disables canned special rounds when the real category pool is active. */
  usingCategoryQuestions: boolean;
  onSkip: () => void;
  /** Overrides the results-screen message + CTA (offline/demo). */
  resultsCopy?: TrainingResultsCopy;
};

const TrainingContext = createContext<TrainingContextValue | null>(null);

export function useTraining() {
  const ctx = useContext(TrainingContext);
  if (!ctx) throw new Error("useTraining must be used inside TrainingMatchProvider");
  return ctx;
}

interface TrainingMatchProviderProps {
  children: ReactNode;
  onComplete: () => void;
  /** Skip the categories fetch and use these for the ban phase (offline/demo). */
  banCategoriesOverride?: CategorySummary[];
  /** Used when the real catalog cannot be read (request failed or too few with artwork). */
  banCategoriesFallback?: CategorySummary[];
  /** Replace the built-in training questions (offline/demo). Must match the 6-per-half structure. */
  questionsOverride?: GameQuestion[];
  /** With `questionsOverride`: the six of the penalties. */
  penaltyQuestionsOverride?: GameQuestion[];
  /** Overrides the results-screen message + CTA (offline/demo). */
  resultsCopy?: TrainingResultsCopy;
}

export function TrainingMatchProvider({
  children,
  onComplete,
  banCategoriesOverride,
  banCategoriesFallback,
  questionsOverride,
  penaltyQuestionsOverride,
  resultsCopy,
}: TrainingMatchProviderProps) {
  const tooltips = useTrainingTooltips();
  const completion = useTrainingCompletion();
  const { locale } = useLocale();

  // The pinned tutorial categories, from the playable catalog (active, never campaign-only).
  const categoriesQuery = useCategoriesList(
    {
      limit: 10,
      page: 1,
      is_active: "true",
      min_questions: 5,
      slugs: TRAINING_BAN_CATEGORY_SLUGS.join(","),
    },
    { enabled: !banCategoriesOverride },
    locale,
  );

  const { data: categoriesData, isError: categoriesError } = categoriesQuery;

  // Use the real category catalog and artwork. The pool is no longer shuffled:
  // the tutorial scripts the displayed positions, not fake category content.
  const freshCategories = useMemo(() => {
    if (banCategoriesOverride) {
      return banCategoriesOverride.slice(0, BAN_CATEGORY_COUNT);
    }
    const items = categoriesData?.items ?? [];
    // Keep the scripted order: the ban script addresses positions, not names.
    const pinned = TRAINING_BAN_CATEGORY_SLUGS
      .map((slug) => items.find((category) => category.slug === slug))
      .filter((category): category is CategorySummary => Boolean(category?.imageUrl));
    if (pinned.length >= BAN_CATEGORY_COUNT) return pinned.slice(0, BAN_CATEGORY_COUNT);
    const withArt = items.filter((category) => Boolean(category.imageUrl));
    if (withArt.length >= BAN_CATEGORY_COUNT) return withArt.slice(0, BAN_CATEGORY_COUNT);
    // Real catalog unusable (no artwork, or the request failed): the canned set keeps the tutorial playable.
    if (banCategoriesFallback && (categoriesError || categoriesData)) return banCategoriesFallback.slice(0, BAN_CATEGORY_COUNT);
    if (items.length === 0) return [];
    return items.slice(0, BAN_CATEGORY_COUNT);
  }, [banCategoriesOverride, banCategoriesFallback, categoriesData, categoriesError]);
  // While they load again (another language), or when that fails, the match goes on with the categories and questions it has.
  const [lastCategories, setLastCategories] = useState(freshCategories);
  if (freshCategories.length >= BAN_CATEGORY_COUNT && freshCategories !== lastCategories) setLastCategories(freshCategories);
  const banCategories = freshCategories.length >= BAN_CATEGORY_COUNT || lastCategories.length < BAN_CATEGORY_COUNT ? freshCategories : lastCategories;

  // In ranked, both bans leave one category. Preload the two scripted
  // survivors and use their real published MCQs for the corresponding halves.
  const firstHalfCategory = banCategories[TRAINING_FLOW_SCRIPT.banning.questionCategoryIndex];
  const secondHalfCategory = banCategories[TRAINING_FLOW_SCRIPT.halftime.questionCategoryIndex];
  const shouldFetchCategoryQuestions = !questionsOverride;
  const firstHalfQuery = useQuestionsList(
    {
      category_id: firstHalfCategory?.id,
      status: "published",
      type: "mcq_single",
      page: 1,
      limit: CATEGORY_QUESTION_FETCH_COUNT,
    },
    { enabled: shouldFetchCategoryQuestions && Boolean(firstHalfCategory?.id) },
    locale,
  );
  const secondHalfQuery = useQuestionsList(
    {
      category_id: secondHalfCategory?.id,
      status: "published",
      type: "mcq_single",
      page: 1,
      limit: CATEGORY_QUESTION_FETCH_COUNT,
    },
    { enabled: shouldFetchCategoryQuestions && Boolean(secondHalfCategory?.id) },
    locale,
  );

  const freshPool = useMemo(() => buildTrainingCategoryQuestionPool({
    firstHalfCategory,
    secondHalfCategory,
    firstHalfQuestions: firstHalfQuery.data?.items ?? [],
    secondHalfQuestions: secondHalfQuery.data?.items ?? [],
  }), [firstHalfCategory, firstHalfQuery.data?.items, secondHalfCategory, secondHalfQuery.data?.items]);
  const [lastPool, setLastPool] = useState(freshPool);
  if (freshPool && freshPool !== lastPool) setLastPool(freshPool);
  const categoryQuestionPool = freshPool ?? lastPool;
  const usingCategoryQuestions = !questionsOverride && categoryQuestionPool !== null;
  const questionsReady = questionsOverride
    ? questionsOverride.length >= QUESTIONS_PER_HALF * 2
    : usingCategoryQuestions;
  const matchQuestions = questionsOverride ?? categoryQuestionPool?.matchQuestions;
  const penaltyQuestions = penaltyQuestionsOverride ?? categoryQuestionPool?.penaltyQuestions ?? TRAINING_PENALTY_QUESTIONS;

  const [loadAttempt, setLoadAttempt] = useState(0);
  const [loadingTimedOut, setLoadingTimedOut] = useState(false);
  useEffect(() => {
    if (questionsReady) return;
    const timer = setTimeout(() => setLoadingTimedOut(true), 30_000);
    return () => clearTimeout(timer);
  }, [questionsReady, loadAttempt]);

  const catalogUnavailable = !banCategoriesOverride && !categoriesQuery.isFetching &&
    (categoriesError || (categoriesQuery.isFetched && banCategories.length < BAN_CATEGORY_COUNT));
  const questionRequestFailed = !questionsOverride && [firstHalfQuery, secondHalfQuery]
    .some(query => query.isError && !query.isFetching);
  const poolTooSmall = !questionsOverride && firstHalfQuery.isSuccess && secondHalfQuery.isSuccess &&
    !firstHalfQuery.isFetching && !secondHalfQuery.isFetching && !usingCategoryQuestions;
  const loadingFailed = !questionsReady &&
    (loadingTimedOut || catalogUnavailable || questionRequestFailed || poolTooSmall);
  const retryLoading = () => {
    setLoadingTimedOut(false);
    setLoadAttempt(attempt => attempt + 1);
    if (!banCategoriesOverride) void categoriesQuery.refetch();
    if (shouldFetchCategoryQuestions && firstHalfCategory?.id) void firstHalfQuery.refetch();
    if (shouldFetchCategoryQuestions && secondHalfCategory?.id) void secondHalfQuery.refetch();
  };
  const match = useTrainingMatch(tooltips.isPaused || loadingFailed, matchQuestions);

  // Warm the ban-category images while the match plays so the ban phase is instant.
  const banImageUrls = useMemo(() => banCategories.map((c) => c.imageUrl ?? null), [banCategories]);
  usePreloadImages(banImageUrls);

  const onSkip = () => {
    completion.markComplete();
    onComplete();
  };

  return (
    <TrainingContext.Provider value={{
      match,
      tooltips,
      completion,
      banCategories,
      questionsReady,
      loadingFailed,
      retryLoading,
      onExit: onComplete,
      penaltyQuestions,
      usingCategoryQuestions,
      onSkip,
      resultsCopy,
    }}>
      {children}
    </TrainingContext.Provider>
  );
}
