import { beforeEach, describe, expect, it, vi } from "vitest";

const api = vi.hoisted(() => {
  class CampaignQuizApiError extends Error {
    constructor(public status: number) { super(`status ${status}`); }
  }
  return { loadCampaignSlugRegistry: vi.fn(), getCampaignQuiz: vi.fn(), listCampaignQuizPages: vi.fn(), CampaignQuizApiError };
});
vi.mock("../campaignQuiz.api", () => api);
vi.mock("next/navigation", () => ({
  permanentRedirect: (path: string) => { throw new Error(`NEXT_PERMANENT_REDIRECT ${path}`); },
  notFound: () => { throw new Error("NEXT_NOT_FOUND"); },
  redirect: (path: string) => { throw new Error(`NEXT_REDIRECT ${path}`); },
}));
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));

import { buildCampaignQuizMetadata, renderCampaignQuizPage } from "../CampaignQuizServerPage";
import { CAMPAIGN_QUIZ_SLUGS } from "../campaignQuiz.content";
import { CAMPAIGN_SLUG_MAX_LENGTH, CAMPAIGN_SLUG_PATTERN, campaignPublicSlug, campaignQuizPath, campaignSourceSlug, swapCampaignLocalePath } from "../campaignQuiz.routes";

const page = {
  category: "team", h1: "Quiz Northwick Rovers, mettiti alla prova", lede: "Dieci domande.", about_heading: "Informazioni sul quiz",
  about_blocks: [], score_cta: "{score}/{total} risposte corrette.", footer_banner_text: "Gioca.", footer_button_label: "Gioca in classificata",
  hero_image_url: "/categories/northwick.webp", hero_image_alt: "Northwick Rovers", seo_title: "Quiz Northwick Rovers, 10 domande | QuizBall",
  meta_description: "Quiz di calcio gratuito sul Northwick Rovers.", og_image_url: null, og_image_alt: null, breadcrumb_label: "Quiz Northwick Rovers",
  locale_mode: "en_only", ka_seo_title: null, ka_meta_description: null, ka_h1: null, ka_lede: null, related_pages: [],
  updated_at: "2026-11-06T00:00:00.000Z",
};
const quiz = (it: boolean | undefined) => ({
  slug: "arsenal", title: "Quiz Northwick Rovers", total_questions: 0, questions: [], rating: { average: null, count: 0 }, page,
  editions: { ka: false, es: true, ru: false, pt: false, de: false, tr: false, ...(it === undefined ? {} : { it }) },
});

describe("Italian quiz editions", () => {
  beforeEach(() => {
    api.getCampaignQuiz.mockReset();
    api.listCampaignQuizPages.mockReset().mockRejectedValue(new Error("the catalog is not asked when the quiz says"));
  });

  it("normalizes mixed-case quiz links inside the Italian folder and keeps preview tokens", async () => {
    const { default: page } = await import("@/app/[locale]/quiz-calcio/[slug]/page");
    await expect(page({
      params: Promise.resolve({ locale: "it", slug: "Quiz-Serie-A" }),
      searchParams: Promise.resolve({ preview: "a+b" }),
    })).rejects.toThrow("NEXT_PERMANENT_REDIRECT /it/quiz-calcio/quiz-serie-a?preview=a%2Bb");
  });

  it("gives every campaign quiz a valid Italian slug and a way back", () => {
    for (const source of CAMPAIGN_QUIZ_SLUGS) {
      const slug = campaignPublicSlug(source, "it");
      expect(slug, source).toMatch(CAMPAIGN_SLUG_PATTERN);
      expect(slug.length).toBeLessThanOrEqual(CAMPAIGN_SLUG_MAX_LENGTH);
      expect(campaignSourceSlug(slug, "it")).toBe(source);
    }
    expect(campaignQuizPath("barcelona", "it")).toBe("/it/quiz-calcio/quiz-barcellona");
    expect(campaignQuizPath("spain", "it")).toBe("/it/quiz-calcio/quiz-spagna");
    expect(campaignQuizPath("club-badges", "it")).toBe("/it/quiz-calcio/indovina-lo-stemma");
    expect(campaignQuizPath("career-path", "it")).toBe("/it/quiz-calcio/indovina-il-calciatore-dalla-carriera");
    expect(swapCampaignLocalePath("/it/quiz-calcio/quiz-barcellona", "de")).toBe("/de/fussball-quiz/fc-barcelona-quiz");
    expect(swapCampaignLocalePath("/en/football-quiz", "it")).toBe("/it/quiz-calcio");
  });

  it("a backend that does not know it yet: the catalog decides, and a rejected one closes the edition", async () => {
    api.getCampaignQuiz.mockResolvedValue(quiz(undefined));
    await expect(renderCampaignQuizPage("arsenal", "it")).rejects.toThrow("NEXT_REDIRECT /en/football-quiz/arsenal");
    for (const status of [400, 422]) {
      api.getCampaignQuiz.mockRejectedValue(new api.CampaignQuizApiError(status));
      await expect(renderCampaignQuizPage("arsenal", "it")).rejects.toThrow("NEXT_REDIRECT /en/football-quiz/arsenal");
    }
    expect(await buildCampaignQuizMetadata("arsenal", "it")).toEqual({});
  });
});
