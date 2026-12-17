import { describe, expect, it, vi } from "vitest";
import { INVENTED_CHESS_QUESTIONS } from "@/features/playground/fixtures/football-chess";
import { bankSource, DEV_PACK_URL, devPackSource, parseQuestionPack, staticSource } from "../questions";

const bank = staticSource(INVENTED_CHESS_QUESTIONS);

describe("Football Chess questions", () => {
  it("keeps only invented questions in the repository: 20 questions, each with three wrong answers", () => {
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
    expect(await devPackSource(bank, fetcher).load()).toBe(INVENTED_CHESS_QUESTIONS);
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("in development loads the private pack, and plays the bank when it is missing", async () => {
    vi.stubEnv("NODE_ENV", "development");
    try {
      const pack = { questions: [{ prompt: "p", correct: "a", wrong: ["b", "c", "d"] }] };
      const ok = vi.fn(async () => new Response(JSON.stringify(pack)));
      expect(await devPackSource(bank, ok).load()).toEqual(pack.questions);
      expect(ok).toHaveBeenCalledWith(DEV_PACK_URL, expect.anything());
      const missing = vi.fn(async () => new Response("", { status: 404 }));
      expect(await devPackSource(bank, missing).load()).toBe(INVENTED_CHESS_QUESTIONS);
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it("maps a bank question to its right and wrong answers, and passes a failed load on", async () => {
    const load = vi.fn(async () => ({ questions: [{ id: "q1", difficulty: "easy" as const, prompt: "Invented?", options: ["b", "a", "c", "d"], answer: 1 }], scouting: [] }));
    expect(await bankSource("ka", load).load()).toEqual([{ id: "q1", prompt: "Invented?", correct: "a", wrong: ["b", "c", "d"] }]);
    expect(load).toHaveBeenCalledWith("chess", "ka");
    await expect(devPackSource(bankSource("en", async () => { throw new Error("down"); }), vi.fn()).load()).rejects.toThrow("down");
  });
});
