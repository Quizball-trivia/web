import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { middleware } from "@/middleware";
import { SOCIAL_LINKS } from "@/lib/social-links";

const visit = (path: string) => middleware(new NextRequest(`https://quizball.io${path}`));

describe("quizball.io/discord", () => {
  it.each(["/discord", "/discord/", "/Discord", "/discord?utm_source=tiktok"])("%s opens the invite", async (path) => {
    const response = await visit(path);
    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe(SOCIAL_LINKS.discord);
  });

  it("leaves longer addresses alone", async () => {
    expect((await visit("/discordant")).headers.get("location")).toBeNull();
  });
});
