import type { GameQuestion } from "@/lib/domain";
import { inventedQuestions } from "@/features/playground/fixtures/matchQuestions";

/**
 * Invented questions for the match prototypes and tests (the frozen Kick Off imports them from here). A player never sees
 * them: the training match waits for published questions, or says that it could not load them.
 */
const [match, penalty] = ["train", "train-pen"] as const;
export const TRAINING_QUESTIONS: GameQuestion[] = inventedQuestions(match, 12);
export const TRAINING_PENALTY_QUESTIONS: GameQuestion[] = inventedQuestions(penalty, 6, "en", 12);

const IN_GEORGIAN = new Map([...inventedQuestions(match, 12, "ka"), ...inventedQuestions(penalty, 6, "ka", 12)].map((q) => [q.id, q]));
/** An invented question in the player's language; a published one already is. */
export const localizeTrainingQuestion = (question: GameQuestion, locale: string): GameQuestion => (locale === "ka" && IN_GEORGIAN.get(question.id)) || question;
