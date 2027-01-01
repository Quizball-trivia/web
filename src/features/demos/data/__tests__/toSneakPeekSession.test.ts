import { describe, expect, it } from "vitest";
import { loadDemoDailySession } from "../demoDailySessions";
import { toSneakPeekSession } from "../sneakPeek";
import type { DailyChallengeSession, DailyChallengeType } from "@/lib/domain/dailyChallenge";

/** What a visitor gets of each: a whole unit of the game, or a handful of questions. */
const PEEK = { moneyDrop: 5, trueFalse: 5, clues: 2, countdown: 1, putInOrder: 1, imposter: 5, careerPath: 3, highLow: 1, footballLogic: 5, statSniper: 10, cardDetective: 2, missingXi: 1, passChain: 1 } satisfies Partial<Record<DailyChallengeType, number>>;
const TYPES = Object.keys(PEEK) as Array<keyof typeof PEEK>;

/** The unit each engine reports progress on, and the count field it reads. */
function units(session: DailyChallengeSession): { items: number; declared: number } {
  switch (session.challengeType) {
    case "countdown": case "highLow": case "putInOrder": return { items: session.rounds.length, declared: session.roundCount };
    case "missingXi": return { items: session.squads.length, declared: session.squadCount };
    case "passChain": return { items: session.puzzles.length, declared: session.puzzleCount };
    case "cardDetective": case "fifaCards": return { items: session.cards.length, declared: session.cardCount };
    default: return { items: session.questions.length, declared: session.questionCount };
  }
}

describe("toSneakPeekSession", () => {
  it.each(TYPES)("%s: shortens the bundled sample and keeps the declared count consistent", async (type) => {
    const full = await loadDemoDailySession(type, "en");
    const peek = toSneakPeekSession(full);
    const before = units(full);
    const after = units(peek);
    expect(after.items).toBe(PEEK[type]);
    expect(after.items).toBeLessThanOrEqual(before.items);
    expect(after.declared).toBe(after.items);
    expect(peek.challengeType).toBe(type);
  });
});
