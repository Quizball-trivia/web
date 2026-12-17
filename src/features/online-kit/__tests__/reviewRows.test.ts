import { describe, expect, it } from "vitest";
import { careerReview, countdownReview, nameChainReview, pistasReview } from "../reviewRows";
import { gameBrief } from "../brief.copy";

// Invented names only.
describe("match review rows", () => {
  it("clues: the footballer, who found him, and the wrong names", () => {
    const [row] = pistasReview([{ answer: "Tavo Merrin", winner: 1, clue: 2, points: 9, wrong: ["Ulo Pask", null], clues: ["c1", "c2"] }], { me: 0, locale: "en" });
    expect(row).toMatchObject({ title: "Tavo Merrin", won: "rival", me: "✗ Ulo Pask", rival: "✓ · +9", lists: [{ names: ["c1", "c2"] }] });
  });

  it("career path: the clubs, wrong tries before the right one, and a pass", () => {
    const [row] = careerReview([{ name: "Dren Oval", clubs: ["A", "B"], winner: 0, guesses: [["X", "Dren Oval"], ["Y"]], passed: [false, true] }], { me: 0, locale: "en" });
    expect(row).toMatchObject({ won: "me", answer: "A → B", me: "✗ X, ✓", rival: "✗ Y, Passed" });
  });

  it("countdown: who named more, and the answers nobody named", () => {
    const [row] = countdownReview([{ prompt: "List", claims: [{ seat: 1, name: "P" }], missed: ["Q"] }], { me: 0, locale: "en" });
    expect(row).toMatchObject({ won: "rival", me: "No answer", rival: "1 · P", lists: [{ names: ["Q"] }] });
  });

  it("name chain: the chain, and how the loser went out", () => {
    const [row] = nameChainReview([{ chain: [{ name: "Ana Kol", by: null }, { name: "Lio Rand", by: 1 }], letter: "d", winner: 1, ended: { seat: 0, reason: "time" }, could: ["Dimo Fen"] }], { me: 0, locale: "en" });
    expect(row).toMatchObject({ title: "1. Ana Kol → Lio Rand", won: "rival", me: "✗ ran out of time (D)", rival: "Lio Rand" });
  });

  it("gives every room duel its length in every language", () => {
    for (const locale of ["en", "es", "ka", "tr", "ru", "pt", "de", "fr", "el", "it"]) {
      for (const game of ["pistas", "buscaminas", "minuto", "countdown", "career_path", "name_chain", "darts501", "draft"]) expect(gameBrief(game, locale).length).toBeGreaterThan(0);
    }
  });
});
