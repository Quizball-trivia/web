/** One multiple-choice question: the right answer and three wrong ones (the game shuffles them). */
export interface ChessQuestion {
  id?: string;
  prompt: string;
  correct: string;
  wrong: string[];
}

/** Where a match draws its questions from: the local private pack in development, the invented set elsewhere, the API later. */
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

/** Development reads the private pack and falls back to `fallback` when it is missing; production always uses `fallback`. */
export function devPackSource(fallback: ChessQuestion[], fetcher: typeof fetch = (...a) => fetch(...a)): QuestionSource {
  return {
    async load() {
      if (process.env.NODE_ENV !== "development") return fallback;
      try {
        const res = await fetcher(DEV_PACK_URL, { cache: "no-store" });
        if (!res.ok) return fallback;
        const qs = parseQuestionPack(await res.json());
        return qs.length ? qs : fallback;
      } catch {
        return fallback;
      }
    },
  };
}
