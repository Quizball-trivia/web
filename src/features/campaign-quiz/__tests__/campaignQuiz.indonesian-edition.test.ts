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
import { CAMPAIGN_QUIZ_SLUGS, getCampaignQuizContent } from "../campaignQuiz.content";
import { CAMPAIGN_SLUG_MAX_LENGTH, CAMPAIGN_SLUG_PATTERN, campaignPublicSlug, campaignQuizPath, campaignSourceSlug, swapCampaignLocalePath } from "../campaignQuiz.routes";

const page: import("../campaignQuiz.types").CampaignQuizPage = {
  category: "team", h1: "Kuis Northwick Rovers, uji pengetahuanmu", lede: "Sepuluh pertanyaan.", about_heading: "Tentang kuis",
  about_blocks: [], score_cta: "{score}/{total} jawaban benar.", footer_banner_text: "Main.", footer_button_label: "Main mode peringkat",
  hero_image_url: "/categories/northwick.webp", hero_image_alt: "Northwick Rovers", seo_title: "Kuis Northwick Rovers, 10 pertanyaan | QuizBall",
  meta_description: "Kuis sepak bola gratis tentang Northwick Rovers.", og_image_url: null, og_image_alt: null, breadcrumb_label: "Kuis Northwick Rovers",
  locale_mode: "en_only", ka_seo_title: null, ka_meta_description: null, ka_h1: null, ka_lede: null, related_pages: [],
  updated_at: "2026-11-06T00:00:00.000Z",
};
const quiz = (id: boolean | undefined) => ({
  slug: "arsenal", title: "Kuis Northwick Rovers", total_questions: 0, questions: [], rating: { average: null, count: 0 }, page,
  editions: { ka: false, es: true, ru: false, pt: false, de: false, tr: false, ...(id === undefined ? {} : { id }) },
});

describe("Indonesian quiz editions", () => {
  it("does not repeat Kuis before the localized quiz title", () => {
    expect(getCampaignQuizContent("arsenal", page, "id")?.playHeading).toBe("Mulai Kuis Northwick Rovers");
  });

  beforeEach(() => {
    api.getCampaignQuiz.mockReset();
    api.listCampaignQuizPages.mockReset().mockRejectedValue(new Error("the catalog is not asked when the quiz says"));
  });

  it("normalizes mixed-case quiz links inside the Indonesian folder and keeps preview tokens", async () => {
    const { default: page } = await import("@/app/[locale]/kuis-sepak-bola/[slug]/page");
    await expect(page({
      params: Promise.resolve({ locale: "id", slug: "Kuis-Serie-A" }),
      searchParams: Promise.resolve({ preview: "a+b" }),
    })).rejects.toThrow("NEXT_PERMANENT_REDIRECT /id/kuis-sepak-bola/kuis-serie-a?preview=a%2Bb");
  });

  it("gives every campaign quiz a valid Indonesian slug and a way back", () => {
    for (const source of CAMPAIGN_QUIZ_SLUGS) {
      const slug = campaignPublicSlug(source, "id");
      expect(slug, source).toMatch(CAMPAIGN_SLUG_PATTERN);
      expect(slug.length).toBeLessThanOrEqual(CAMPAIGN_SLUG_MAX_LENGTH);
      expect(campaignSourceSlug(slug, "id")).toBe(source);
    }
    expect(campaignQuizPath("barcelona", "id")).toBe("/id/kuis-sepak-bola/kuis-barcelona");
    expect(campaignQuizPath("spain", "id")).toBe("/id/kuis-sepak-bola/kuis-timnas-spanyol");
    expect(campaignQuizPath("club-badges", "id")).toBe("/id/kuis-sepak-bola/tebak-logo-klub");
    expect(campaignQuizPath("career-path", "id")).toBe("/id/kuis-sepak-bola/tebak-pemain-dari-karier");
    expect(swapCampaignLocalePath("/id/kuis-sepak-bola/kuis-barcelona", "de")).toBe("/de/fussball-quiz/fc-barcelona-quiz");
    expect(swapCampaignLocalePath("/en/football-quiz", "id")).toBe("/id/kuis-sepak-bola");
  });

  it("a backend that does not know it yet: the catalog decides, and a rejected one closes the edition", async () => {
    api.getCampaignQuiz.mockResolvedValue(quiz(undefined));
    await expect(renderCampaignQuizPage("arsenal", "id")).rejects.toThrow("NEXT_REDIRECT /en/football-quiz/arsenal");
    for (const status of [400, 422]) {
      api.getCampaignQuiz.mockRejectedValue(new api.CampaignQuizApiError(status));
      await expect(renderCampaignQuizPage("arsenal", "id")).rejects.toThrow("NEXT_REDIRECT /en/football-quiz/arsenal");
    }
    expect(await buildCampaignQuizMetadata("arsenal", "id")).toEqual({});
  });
});
