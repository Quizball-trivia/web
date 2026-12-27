import { describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { middleware } from "@/middleware";
import { DAILY_CHALLENGE_SLUGS } from "@/lib/domain/dailyChallengeSlugs";

vi.mock("@/features/campaign-quiz/campaignQuiz.api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/campaign-quiz/campaignQuiz.api")>()),
  listCampaignQuizPages: async () => [],
}));

const visit = async (path: string) => {
  const response = await middleware(new NextRequest(`https://quizball.io${path}`));
  const location = response.headers.get("location");
  return { status: response.status, to: location ? new URL(location) : null };
};

describe("closed daily games", () => {
  it.each(["/daily/challenges/who-am-i", "/daily/challenges/clues"])("%s opens the new Who Am I? in one step", async (path) => {
    const { status, to } = await visit(`${path}?utm_source=x`);
    expect(status).toBe(308);
    expect(to?.pathname).toBe("/pistas");
    expect(to?.searchParams.get("utm_source")).toBe("x");
  });

  it("does not send the new Who Am I? anywhere else", async () => {
    expect((await visit("/pistas")).to).toBeNull();
  });

  it("leaves every open daily game on its own address", async () => {
    const open = Object.entries(DAILY_CHALLENGE_SLUGS).filter(([type]) => type !== "clues" && type !== "fifaCards");
    for (const [, slug] of open) expect((await visit(`/daily/challenges/${slug}`)).to, slug).toBeNull();
  });
});
