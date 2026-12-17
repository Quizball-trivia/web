import { describe, expect, it } from "vitest";
import { buildDemoDailySession, toSneakPeekSession } from "../demoDailySessions";
import { getPoolSessions } from "../demoPoolSessions";
import { getDemoGameQuestions } from "../demoQuestions";

describe("Indonesian playable previews", () => {
  it("keeps the question IDs and correct options of the original quizzes", () => {
    const source = getDemoGameQuestions("en");
    const indonesian = getDemoGameQuestions("id");
    expect(indonesian).toHaveLength(source.length);
    for (const [index, question] of indonesian.entries()) {
      expect(question.id).toBe(source[index].id);
      expect(question.prompt).not.toBe(source[index].prompt);
      expect(question.correctIndex).toBe(source[index].correctIndex);
      expect(new Set(question.options).size).toBe(source[index].options.length);
    }
  });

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

  it("shows the translated match without repeating the opponent", () => {
    const preview = toSneakPeekSession(buildDemoDailySession("missingXi", "id"));
    if (preview.challengeType !== "missingXi") throw new Error("Missing 11 preview expected");
    expect(preview.squads[0]).toMatchObject({
      team: "Barcelona",
      opponent: "Manchester United",
      matchLabel: "Final Liga Champions 2011",
    });
  });
});
