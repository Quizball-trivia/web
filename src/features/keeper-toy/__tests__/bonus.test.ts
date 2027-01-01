import { expect, it, vi } from "vitest";
import { nextAsk, quizBonus } from "../bonus";

const q = (id: string, difficulty = "easy") => ({ id, difficulty });
it("asks easy questions first, never one twice before all were asked", () => {
  const all = [q("hard", "hard"), q("a"), q("b")];
  expect(nextAsk(all, [], () => 0)!.id).toBe("a");
  expect(nextAsk(all, ["a"], () => 0.99)!.id).toBe("b");
  expect(nextAsk(all, ["a", "b"], () => 0)!.id).toBe("hard");
  expect(nextAsk(all, ["b", "hard", "a"], () => 0)!.id).toBe("b");
  expect(nextAsk([], [], () => 0)).toBeNull();
});
it("takes the question from the server without its answer and lets the server judge", async () => {
  const answer = vi.fn(async () => ({ correct: true, correct_option_id: "b", explanation: null }));
  const quiz = vi.fn(async () => ({ set_version: 4, questions: [{ id: "x", difficulty: "easy", type: "mcq_single", prompt: "Which robot?", image_url: null, options: [{ id: "a", text: "Bolt" }, { id: "b", text: "Gear" }] }] }));
  const source = quizBonus({ robots: "Robot league" }, {}, "tr", { quiz, answer } as never);
  const ask = (await source.load())!;
  expect(ask).toEqual({ id: "x", topic: "Robot league", prompt: "Which robot?", options: [{ id: "a", text: "Bolt" }, { id: "b", text: "Gear" }], set: 4 });
  expect(await source.check(ask, "b")).toEqual({ right: true, id: "b" });
  expect(answer).toHaveBeenCalledWith("robots", ask, "b");
});
it("goes to the spare quiz when none of the others is open, and asks nothing when that is closed too", async () => {
  const open = { set_version: 1, questions: [{ id: "y", difficulty: "hard", type: "mcq_single", prompt: "Who oils?", image_url: null, options: [{ id: "a", text: "Nut" }, { id: "b", text: "Cog" }] }] };
  const quiz = vi.fn(async (slug: string) => { if (slug !== "spare") throw new Error("404"); return open; });
  expect(await quizBonus({ one: "One", two: "Two" }, { spare: "Spare cup" }, "tr", { quiz } as never).load()).toMatchObject({ id: "y", topic: "Spare cup" });
  expect(quiz).toHaveBeenCalledTimes(3);
  expect(await quizBonus({ one: "One" }, {}, "tr", { quiz } as never).load()).toBeNull();
});
