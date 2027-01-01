import { describe, expect, it } from "vitest";
import { loadDemoDailySession } from "../demoDailySessions";
import { toSneakPeekSession } from "../sneakPeek";
import { getPoolSessions } from "../demoPoolSessions";

describe("Indonesian playable previews", () => {
  it("accepts the displayed Indonesian answers alongside the original spellings", () => {
    const source = getPoolSessions("en").countdown;
    const indonesian = getPoolSessions("id").countdown;
    for (const [roundIndex, round] of indonesian.rounds.entries()) {
      expect(round.prompt).not.toBe(source.rounds[roundIndex].prompt);
      for (const [index, group] of round.answerGroups.entries()) {
        const original = source.rounds[roundIndex].answerGroups[index];
        expect(group.id).toBe(original.id);
        expect(group.acceptedAnswers).toContain(group.display);
        expect(group.acceptedAnswers).toEqual(expect.arrayContaining(original.acceptedAnswers));
      }
    }
  });

  it("shows the translated match without repeating the opponent", async () => {
    const preview = toSneakPeekSession(await loadDemoDailySession("missingXi", "id"));
    if (preview.challengeType !== "missingXi") throw new Error("Missing 11 preview expected");
    expect(preview.squads[0]).toMatchObject({
      team: "Barcelona",
      opponent: "Manchester United",
      matchLabel: "Final Liga Champions 2011",
    });
  });
});
