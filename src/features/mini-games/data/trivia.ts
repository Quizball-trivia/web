import { inventedQuestions } from '@/features/playground/fixtures/matchQuestions';
import type { MiniLocale } from '../lib/i18n';

export interface TriviaQuestion {
  id: string;
  q: string;
  options: string[];
  answer: number;
  difficulty: 'easy' | 'medium' | 'hard';
  image?: { url: string; width: number; height: number };
}

/**
 * Invented questions for the mini-game prototypes. The live Free Kicks and Road to Goal screens import this file too, so every
 * player of them downloads it: never put a real question here. Their practice rounds get theirs from coin-samples/practiceSets.
 */
export const getTrivia = (locale: MiniLocale): TriviaQuestion[] => inventedQuestions('q', 18, locale).map((q) => ({ id: q.id, q: q.prompt, options: q.options, answer: q.correctIndex, difficulty: q.difficulty }));

export const getHardQuestions = (locale: MiniLocale): TriviaQuestion[] => getTrivia(locale).filter((q) => q.difficulty === 'hard');
