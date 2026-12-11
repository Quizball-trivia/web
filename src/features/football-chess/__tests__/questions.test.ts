import { describe, expect, it, vi } from "vitest";
import { INVENTED_CHESS_QUESTIONS } from "@/features/playground/fixtures/football-chess";
import { DEV_PACK_URL, devPackSource, parseQuestionPack } from "../questions";

describe("Football Chess questions", () => {
  it("ships only the invented set: 20 questions, each with three wrong answers", () => {
    expect(INVENTED_CHESS_QUESTIONS).toHaveLength(20);
    for (const q of INVENTED_CHESS_QUESTIONS) {
      expect(q.prompt.startsWith("Invented")).toBe(true);
      expect(q.wrong).toHaveLength(3);
      expect(new Set([q.correct, ...q.wrong]).size).toBe(4);
    }
  });

  it("reads a pack and drops malformed entries", () => {
    const qs = parseQuestionPack({ questions: [{ prompt: "p", correct: "a", wrong: ["b", "c", "d"] }, { prompt: "bad" }, null] });
    expect(qs).toEqual([{ prompt: "p", correct: "a", wrong: ["b", "c", "d"] }]);
    expect(parseQuestionPack(null)).toEqual([]);
  });

  it("outside development never fetches the private pack", async () => {
    const fetcher = vi.fn();
    expect(await devPackSource(INVENTED_CHESS_QUESTIONS, fetcher).load()).toBe(INVENTED_CHESS_QUESTIONS);
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("in development loads the private pack, and falls back when it is missing", async () => {
    vi.stubEnv("NODE_ENV", "development");
    try {
      const pack = { questions: [{ prompt: "p", correct: "a", wrong: ["b", "c", "d"] }] };
      const ok = vi.fn(async () => new Response(JSON.stringify(pack)));
      expect(await devPackSource(INVENTED_CHESS_QUESTIONS, ok).load()).toEqual(pack.questions);
      expect(ok).toHaveBeenCalledWith(DEV_PACK_URL, expect.anything());
      const missing = vi.fn(async () => new Response("", { status: 404 }));
      expect(await devPackSource(INVENTED_CHESS_QUESTIONS, missing).load()).toBe(INVENTED_CHESS_QUESTIONS);
    } finally {
      vi.unstubAllEnvs();
    }
  });
});
