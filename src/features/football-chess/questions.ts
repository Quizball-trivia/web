import { loadPracticeSet } from "@/features/practice-questions/practiceQuestions";

/** One multiple-choice question: the right answer and three wrong ones (the game shuffles them). */
export interface ChessQuestion {
  id?: string;
  prompt: string;
  correct: string;
  wrong: string[];
}

/** Where a match draws its questions from: the published bank, or the local private pack in development. Rejects when it has none. */
export interface QuestionSource {
  load(): Promise<ChessQuestion[]>;
}

/** The local private pack (gitignored, never committed): only served by the dev server. */
export const DEV_PACK_URL = "/dev-data/football-chess.json";

const isQuestion = (x: unknown): x is ChessQuestion => {
  const o = x as ChessQuestion;
  return !!o && typeof o.prompt === "string" && typeof o.correct === "string" && Array.isArray(o.wrong) && o.wrong.length >= 1 && o.wrong.every((w) => typeof w === "string");
};

export function parseQuestionPack(data: unknown): ChessQuestion[] {
  const list = (data as { questions?: unknown[] } | null)?.questions;
  return Array.isArray(list) ? list.filter(isQuestion) : [];
}

export const staticSource = (questions: ChessQuestion[]): QuestionSource => ({ load: async () => questions });

/** One match's questions from the published bank, in the player's language. */
export const bankSource = (locale: string, load: typeof loadPracticeSet = loadPracticeSet): QuestionSource => ({
  async load() {
    const { questions } = await load("chess", locale);
    return questions.map((q) => ({ id: q.id, prompt: q.prompt, correct: q.options[q.answer], wrong: q.options.filter((_, i) => i !== q.answer) }));
  },
});

/** Development reads the private pack when it is there; everything else plays `bank`. */
export function devPackSource(bank: QuestionSource, fetcher: typeof fetch = (...a) => fetch(...a)): QuestionSource {
  return {
    async load() {
      if (process.env.NODE_ENV !== "development") return bank.load();
      const pack = await fetcher(DEV_PACK_URL, { cache: "no-store" })
        .then(async (res) => (res.ok ? parseQuestionPack(await res.json()) : []))
        .catch(() => []);
      return pack.length ? pack : bank.load();
    },
  };
}
