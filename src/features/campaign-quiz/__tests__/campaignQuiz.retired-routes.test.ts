import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { middleware } from "@/middleware";

function routeLookup(route: { kind: string; slug?: string; target_slug?: string; public_slug?: string }) {
  const fetchMock = vi.fn(async () => new Response(JSON.stringify(route), { status: 200, headers: { "Content-Type": "application/json" } }));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

describe("retired and renamed quiz pages", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("answers a retired Russian quiz with 410, looked up by its English source slug", async () => {
    const fetchMock = routeLookup({ kind: "gone" });
    const response = await middleware(new NextRequest("https://quizball.io/ru/futbolnaya-viktorina/ugaday-klub-po-embleme"));
    expect(response.status).toBe(410);
    expect(String((fetchMock.mock.calls[0] as unknown[])[0])).toMatch(/\/campaign-quizzes\/routes\/club-badges(\?|$)/);
    const body = await response.text();
    expect(body).toContain('lang="ru"');
    expect(body).toContain("Эта викторина больше недоступна.");
  });

  it("moves a renamed Russian quiz to the Russian page of its new slug", async () => {
    routeLookup({ kind: "redirect", target_slug: "career-path" });
    const response = await middleware(new NextRequest("https://quizball.io/ru/futbolnaya-viktorina/ugaday-klub-po-embleme"));
    expect(response.status).toBe(301);
    expect(new URL(response.headers.get("location")!).pathname).toBe("/ru/futbolnaya-viktorina/ugaday-futbolista-po-karere");
  });

  it("does not look a route up for a quiz path under another language's folder", async () => {
    const fetchMock = routeLookup({ kind: "gone" });
    await middleware(new NextRequest("https://quizball.io/tr/fussball-quiz/arsenal-quiz"));
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("asks with the URL's language and slug, and follows the registry's URL for a renamed page (no loop)", async () => {
    const fetchMock = routeLookup({ kind: "page", slug: "liverpool-fc", public_slug: "quiz-liverpool" });
    const response = await middleware(new NextRequest("https://quizball.io/fr/quiz-foot/quiz-liverpool"));
    expect(response.status).not.toBe(301);
    expect(String((fetchMock.mock.calls[0] as unknown[])[0])).toMatch(/\/routes\/liverpool\?locale=fr&public=quiz-liverpool$/);

    routeLookup({ kind: "page", slug: "liverpool-fc", public_slug: "quiz-liverpool" });
    const moved = await middleware(new NextRequest("https://quizball.io/fr/quiz-foot/liverpool-fc"));
    expect(moved.status).toBe(301);
    expect(new URL(moved.headers.get("location")!).pathname).toBe("/fr/quiz-foot/quiz-liverpool");
  });

  it("vouches for a URL the backend confirmed, and never forwards a visitor's own claim", async () => {
    routeLookup({ kind: "page", slug: "liverpool-fc", public_slug: "quiz-liverpool" });
    const confirmed = await middleware(new NextRequest("https://quizball.io/fr/quiz-foot/quiz-liverpool"));
    expect(confirmed.headers.get("x-middleware-request-x-quiz-confirmed-source")).toBe("liverpool-fc");

    routeLookup({ kind: "missing", slug: "nowhere" });
    const forged = await middleware(new NextRequest("https://quizball.io/fr/quiz-foot/nowhere", { headers: { "x-quiz-confirmed-source": "liverpool-fc" } }));
    expect(forged.headers.get("x-middleware-request-x-quiz-confirmed-source")).toBeNull();
  });
});
