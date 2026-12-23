import { describe, expect, it } from "vitest";
import { meaningsOf, toSoloState, type CodenamesDailyState } from "../codenames.daily";

/** An invented run: two flips on the first clue, the second one the Own Goal when it is over. */
const run = (done: boolean): CodenamesDailyState => ({
  day: "2031-01-02", lang: "en", open: false, deadline: null, serverNow: "", done, score: done ? 199 : 100, ranked: true,
  cards: Array.from({ length: 25 }, (_, i) => ({
    id: `c${i}`, word: `Zor${i}`, kind: i === 0 ? "mine" as const : done ? (i === 24 ? "owngoal" as const : "neutral" as const) : null,
    ...(done ? { football: `pitch ${i}`, other: `home ${i}` } : {}),
  })),
  clues: done ? [0, 1, 2, 3].map((i) => ({ word: `Clue ${i}`, count: 2, cards: [{ id: "c0", why: "Why" }] })) : [{ word: "Clue 0", count: 2 }],
  totalClues: 4, clue: 0, guessesLeft: done ? 0 : 2, flips: [{ card: 0, kind: "mine", clue: 0 }, ...(done ? [{ card: 24, kind: "owngoal" as const, clue: 0 }] : [])],
  end: done ? "owngoal" : null, found: 1, total: 9, misses: done ? 1 : 0,
});

describe("Codenames daily run in the screens' shape", () => {
  it("while it is played, unflipped cards show their word and nothing else", () => {
    const s = toSoloState(run(false));
    expect(s.cards).toHaveLength(25);
    expect(s.cards[3]).toEqual({ id: "c3", word: "Zor3", kind: null });
    expect(s.clues).toEqual([{ word: "Clue 0", count: 2 }]);
    expect(meaningsOf(run(false))).toEqual([]);
  });

  it("once it is over: the whole key, every clue with its reasons and both meanings of every word", () => {
    const s = toSoloState(run(true));
    expect(s).toMatchObject({ status: "done", endReason: "owngoal", total: 9 });
    expect(s.cards.every((c) => c.kind !== null)).toBe(true);
    expect(s.clues.map((c) => c.cards?.[0]?.why)).toEqual(["Why", "Why", "Why", "Why"]);
    expect(meaningsOf(run(true))).toHaveLength(25);
    expect(meaningsOf(run(true))[1]).toEqual({ id: "c1", word: "Zor1", kind: "neutral", football: "pitch 1", other: "home 1" });
  });

  it("a kept run whose board was corrected has no cards and no meanings", () => {
    expect(meaningsOf({ ...run(true), cards: [] })).toEqual([]);
  });
});
