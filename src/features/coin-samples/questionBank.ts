import type { GameQuestion } from "@/lib/domain";
import type { Locale } from "@/lib/i18n/messages";
import type { TriviaQuestion } from "@/features/mini-games/data/trivia";
import type { MiniLocale } from "@/features/mini-games/lib/i18n";
import type { SampleQuestion, SampleText } from "./types";

const inLanguage = (text: SampleText, locale: Locale | MiniLocale) => text[locale] || text.en;
const answerOf = (q: SampleQuestion) => Math.max(0, q.options.findIndex((o) => o.id === q.correctOptionId));

/** The frozen multilingual bank in the mini-game engines' question shape. */
export const sampleTriviaQuestions = (bank: readonly SampleQuestion[], locale: MiniLocale): TriviaQuestion[] => bank.map((q) => toTriviaQuestion(q, locale));

export const toTriviaQuestion = (q: SampleQuestion, locale: MiniLocale): TriviaQuestion => ({
  id: q.id,
  q: inLanguage(q.prompt, locale),
  options: q.options.map((o) => inLanguage(o.text, locale)),
  answer: answerOf(q),
  difficulty: q.difficulty,
});

/** So many of each difficulty, easy ones first, always the same. `skip`: as many were taken for something else. */
export function takeFromBank(bank: readonly SampleQuestion[], want: Record<SampleQuestion["difficulty"], number>, skip: Partial<Record<SampleQuestion["difficulty"], number>> = {}): SampleQuestion[] {
  return (["easy", "medium", "hard"] as const).flatMap((difficulty) => bank.filter((q) => q.difficulty === difficulty).slice(skip[difficulty] ?? 0, (skip[difficulty] ?? 0) + want[difficulty]));
}

/** In the shape of the matches and dailies. */
export const sampleGameQuestions = (questions: readonly SampleQuestion[], locale: Locale): Array<GameQuestion & Pick<SampleQuestion, "difficulty"> & { categoryName: string }> => questions.map((q) => ({
  id: q.id,
  prompt: inLanguage(q.prompt, locale),
  options: q.options.map((o) => inLanguage(o.text, locale)),
  correctIndex: answerOf(q),
  categoryName: inLanguage(q.category, locale),
  difficulty: q.difficulty,
}));
