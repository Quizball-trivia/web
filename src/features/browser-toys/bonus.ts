import { answerCampaignQuizQuestion, getCampaignQuiz } from "@/features/campaign-quiz/campaignQuiz.api";
import type { CampaignQuiz, CampaignQuizAnswer } from "@/features/campaign-quiz/campaignQuiz.types";
import type { Locale } from "@/lib/i18n/locale";

/** A question without its answer. */
export interface BonusAsk { id: string; /** What the quiz is about: "the league" in a question means this one. */ topic: string; prompt: string; options: ReadonlyArray<{ id: string; text: string }>; set?: number }
export interface BonusSource {
  load: () => Promise<BonusAsk | null>;
  check: (ask: BonusAsk, option: string) => Promise<{ right: boolean; id: string }>;
}

const SEEN_KEY = "qb-toy-bonus-seen";
function seen(): string[] {
  try { const value: unknown = JSON.parse(localStorage.getItem(SEEN_KEY) ?? "[]"); return Array.isArray(value) ? value.filter((id): id is string => typeof id === "string") : []; } catch { return []; }
}
function remember(id: string): void {
  try { localStorage.setItem(SEEN_KEY, JSON.stringify([...seen().filter((one) => one !== id), id].slice(-40))); } catch { /* Then it may come again. */ }
}

/** Not asked here yet, easy ones first; once all were, the one asked longest ago. */
export function nextAsk<T extends { id: string; difficulty: string }>(questions: readonly T[], before: readonly string[], random: () => number): T | null {
  const fresh = questions.filter((one) => !before.includes(one.id));
  const easy = fresh.filter((one) => one.difficulty === "easy"), pool = easy.length > 0 ? easy : fresh;
  if (pool.length > 0) return pool[Math.floor(random() * pool.length)]!;
  return [...questions].sort((a, b) => before.indexOf(a.id) - before.indexOf(b.id))[0] ?? null;
}

type Api = { quiz: (slug: string) => Promise<CampaignQuiz>; answer: (slug: string, ask: BonusAsk, option: string) => Promise<CampaignQuizAnswer> };
const publicApi = (locale: Locale): Api => ({
  quiz: (slug) => getCampaignQuiz(slug, undefined, locale),
  answer: (slug, ask, option) => answerCampaignQuizQuestion({ slug, questionId: ask.id, selectedOptionId: option, locale, setVersion: ask.set }),
});
/**
 * A question from one of the public club and league quizzes (no account needed): the server deals it and judges the answer.
 * `spare`: asked from only when none of `topics` is open on this server.
 */
export function quizBonus(topics: Readonly<Record<string, string>>, spare: Readonly<Record<string, string>>, locale: Locale, api: Api = publicApi(locale)): BonusSource {
  const names = { ...spare, ...topics };
  const from = new Map<string, string>();
  return {
    async load() {
      const slugs = Object.keys(topics);
      const first = Math.floor(Math.random() * slugs.length);
      for (const slug of [...slugs.slice(first), ...slugs.slice(0, first), ...Object.keys(spare)]) {
        const quiz = await api.quiz(slug).catch(() => null);
        // Without an edition in this language the server answers in English.
        const one = quiz && (quiz.editions as Partial<Record<Locale, boolean>> | undefined)?.[locale] !== false && nextAsk(quiz.questions.filter((q) => q.type === "mcq_single" && !q.image_url && q.options.length > 1), seen(), Math.random);
        if (!one) continue;
        remember(one.id);
        from.set(one.id, slug);
        return { id: one.id, topic: names[slug]!, prompt: one.prompt, options: one.options.map(({ id, text }) => ({ id, text })), set: quiz.set_version };
      }
      return null;
    },
    async check(ask, option) {
      const answer = await api.answer(from.get(ask.id)!, ask, option);
      return { right: answer.correct, id: answer.correct_option_id };
    },
  };
}
