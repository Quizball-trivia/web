import { describe, expect, it } from "vitest";
import { SAMPLE_QUESTIONS } from "../data/sampleQuestions";
import { SAMPLE_SQUAD_SPIN_COMBOS } from "../data/sampleSquadSpin";
import { sampleTriviaQuestions } from "../questionBank";

describe("Indonesian sneak peeks", () => {
  it("keeps a distinct set of choices and the original correct option for every question", () => {
    const questions = sampleTriviaQuestions(SAMPLE_QUESTIONS, "id");
    expect(questions.length).toBeGreaterThan(0);
    questions.forEach(({ q, options, answer }, i) => {
      const source = SAMPLE_QUESTIONS[i];
      expect(source.category.id?.trim()).toBeTruthy();
      expect(q).toBe(source.prompt.id);
      expect(q.trim()).toBeTruthy();
      expect(options).toEqual(source.options.map((o) => o.text.id));
      expect(options.every((text) => text.trim())).toBe(true);
      expect(new Set(options.map((text) => text.trim().toLocaleLowerCase("id"))).size).toBe(options.length);
      expect(source.options[answer].id).toBe(source.correctOptionId);
    });
  });

  it("has Indonesian labels for every Squad Spin reel", () => {
    expect(SAMPLE_SQUAD_SPIN_COMBOS.length).toBeGreaterThan(0);
    for (const combo of SAMPLE_SQUAD_SPIN_COMBOS) {
      for (const reel of combo.reels) expect(reel.label_id?.trim()).toBeTruthy();
    }
  });
});
