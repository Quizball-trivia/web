import type { GameQuestion } from "@/lib/domain";
import { inventedQuestions } from "@/features/playground/fixtures/matchQuestions";

/** Invented questions for the match prototypes, whose file every room downloads (the frozen Kick Off imports them from here). */
export const getDemoGameQuestions = (locale: string): GameQuestion[] => inventedQuestions("demo", 15, locale, 18);
