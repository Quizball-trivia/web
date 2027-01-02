import { expect, it } from "vitest";
import { getDemoGameQuestions } from "@/features/demos/data/demoQuestions";
import { TRAINING_PENALTY_QUESTIONS, TRAINING_QUESTIONS, localizeTrainingQuestion } from "@/features/training/data/trainingQuestions";

it("a prototype match never asks the same invented question twice, and each has one answer among four", () => {
  const all = [...TRAINING_QUESTIONS, ...TRAINING_PENALTY_QUESTIONS, ...getDemoGameQuestions("en")];
  expect(all).toHaveLength(33);
  expect(new Set(all.map((q) => q.prompt)).size).toBe(33);
  for (const q of all) { expect(new Set(q.options).size, q.id).toBe(4); expect(q.correctIndex).toBeLessThan(4); }
  expect(localizeTrainingQuestion(TRAINING_QUESTIONS[0]!, "ka").prompt).toMatch(/[ა-ჿ]/);
  expect(localizeTrainingQuestion(TRAINING_QUESTIONS[0]!, "tr")).toBe(TRAINING_QUESTIONS[0]);
});
