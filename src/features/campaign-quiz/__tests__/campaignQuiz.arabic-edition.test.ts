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

import { campaignQuizPath } from "../campaignQuiz.routes";
import { SITE_URL } from "@/lib/seo/site";

const quiz = {
  slug: "arsenal",
  page: {
    h1: "اختبار أرسنال",
    breadcrumb_label: "اختبار أرسنال",
    hero_image_url: "/categories/example.webp",
    meta_description: "اختبر معلوماتك عن نادي أرسنال",
    seo_title: "اختبار أرسنال | Quizball",
    about_blocks: [],
    related_pages: [],
  },
};

describe("Arabic campaign editions", () => {
  beforeEach(() => {
    api.getCampaignQuiz.mockReset();
    api.listCampaignQuizPages.mockReset().mockResolvedValue([]);
  });

  it("publishes reciprocal metadata only for available Arabic editions", async () => {
    const url = SITE_URL + campaignQuizPath(quiz.slug, "ar");
    api.getCampaignQuiz.mockResolvedValue({ ...quiz, editions: { ar: true } });
    const metadata = await buildCampaignQuizMetadata(quiz.slug, "ar");
    expect(metadata.alternates?.canonical).toBe(url);
    expect(metadata.alternates?.languages?.ar).toBe(url);
    expect(metadata.alternates?.languages?.["x-default"]).toBe(SITE_URL + campaignQuizPath(quiz.slug, "en"));
    expect(metadata.openGraph?.locale).toBe("ar_SA");
    expect(metadata.description).toBe(quiz.page.meta_description);
    const preview = await buildCampaignQuizMetadata(quiz.slug, "ar", "draft");
    expect(preview.robots).toEqual({ index: false, follow: false });
  });

  it("never exposes English fallback content for indexing under an Arabic URL", async () => {
    for (const editions of [{ ar: false }, undefined]) {
      api.getCampaignQuiz.mockResolvedValue({ ...quiz, editions });
      expect(await buildCampaignQuizMetadata(quiz.slug, "ar")).toEqual({});
      await expect(renderCampaignQuizPage(quiz.slug, "ar")).rejects.toThrow("NEXT_REDIRECT /en/football-quiz/arsenal");
    }
  });

  it("redirects the source slug to Arabic and retains the preview token", async () => {
    const { default: page } = await import("@/app/[locale]/اختبار-كرة-القدم/[slug]/page");
    await expect(page({
      params: Promise.resolve({ locale: "ar", slug: "arsenal" }),
      searchParams: Promise.resolve({ preview: "a+b" }),
    })).rejects.toThrow("NEXT_PERMANENT_REDIRECT " + campaignQuizPath("arsenal", "ar") + "?preview=a%2Bb");
  });
});
