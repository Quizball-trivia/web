import { createDailyGameCall } from "@/lib/repositories/dailyGameApi";
import { LOCALES } from "@/lib/i18n/locale";

/**
 * Real questions for the two games played against the computer, Football Chess and Football Treble. The device judges
 * the answers (nothing is paid or ranked), so each question arrives with its answer; the backend only deals them from a
 * fixed part of the public bank.
 */
export interface PracticeQuestion { id: string; difficulty: "easy" | "medium" | "hard"; prompt: string; options: string[]; answer: number }
export interface PracticeSet { questions: PracticeQuestion[]; scouting: PracticeQuestion[] }
export type PracticeGame = "chess" | "treble";

/** The fewest questions a match can start with: Chess asks one in each of its 20 rounds. */
const NEEDED: Record<PracticeGame, { questions: number; scouting: number }> = { chess: { questions: 20, scouting: 0 }, treble: { questions: 24, scouting: 12 } };

const isQuestion = (x: unknown): x is PracticeQuestion => {
  const q = x as PracticeQuestion | null;
  return !!q && typeof q.id === "string" && typeof q.prompt === "string" && q.prompt.length > 0 && Array.isArray(q.options) && q.options.length === 4
    && q.options.every((o) => typeof o === "string" && o.length > 0) && Number.isInteger(q.answer) && q.answer >= 0 && q.answer < 4;
};

/** Only well-formed questions, each once; throws when too few are left for a match. */
export function parsePracticeSet(data: unknown, game: PracticeGame): PracticeSet {
  const seen = new Set<string>();
  const clean = (list: unknown): PracticeQuestion[] => (Array.isArray(list) ? list : []).filter((q): q is PracticeQuestion => {
    if (!isQuestion(q) || seen.has(q.id)) return false;
    seen.add(q.id);
    return true;
  });
  const raw = data as { questions?: unknown; scouting?: unknown } | null;
  const set = { questions: clean(raw?.questions), scouting: clean(raw?.scouting) };
  if (set.questions.length < NEEDED[game].questions || set.scouting.length < NEEDED[game].scouting) throw new Error("practice_questions_short");
  return set;
}

const call = createDailyGameCall("/api/v1/practice-questions");

/** One match's questions in the player's language. Rejects when they cannot be loaded: there is no stand-in set. */
export async function loadPracticeSet(game: PracticeGame, locale: string): Promise<PracticeSet> {
  const lang = (LOCALES as readonly string[]).includes(locale) ? locale : "en";
  return parsePracticeSet(await call<unknown>(`?game=${game}&lang=${lang}`, "GET", undefined, locale, { identity: "none" }), game);
}
