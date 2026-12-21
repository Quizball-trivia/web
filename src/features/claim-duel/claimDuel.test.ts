import { describe, expect, it } from "vitest";
import { careerDuelRules, careerSetView, type CareerDuelView } from "./careerDuel.view";
import { claimCopy } from "./claimDuel.copy";
import { countdownDuelRules, countdownSetView, type CountdownDuelView } from "./countdownDuel.view";

const list = (over: Partial<CountdownDuelView> = {}): CountdownDuelView => ({
  phase: "list", list: 1, totalLists: 3, listMs: 45_000, current: { id: "q", prompt: "P", answers: 9 }, claims: [{ seat: 1, name: "A" }, { seat: 0, name: "B" }], missed: null,
  seats: [{ seat: 0, status: "in", score: 4, here: 1 }, { seat: 1, status: "in", score: 3, here: 1 }], mySeat: 1, results: [[3, 2]], standings: null, deadline: "2026-12-16T12:00:00Z", ...over,
});
const career = (over: Partial<CareerDuelView> = {}): CareerDuelView => ({
  phase: "career", career: 2, totalCareers: 10, careerMs: 25_000, maxTries: 3, current: { id: "q", clubs: [{ label: "A", matchName: "A" }] },
  seats: [{ seat: 0, status: "in", score: 1, tries: 0, passed: false, out: false }, { seat: 1, status: "in", score: 0, tries: 1, passed: false, out: false }], mySeat: 1, reveal: null, results: [], standings: null, deadline: "2026-12-16T12:00:00Z", ...over,
});

describe("Countdown duel", () => {
  it("two names can be on their way; an answer landing settles neither (the server's own yes does), the list closing both", () => {
    const a = { type: "name", list: 1, n: 1, text: "Zidane" } as const;
    expect(countdownDuelRules.slot(a)).not.toBe(countdownDuelRules.slot({ ...a, text: "Figo" }));
    expect(countdownDuelRules.slot(a)).toBe(countdownDuelRules.slot({ ...a, text: "ZIDANE" }));
    expect(countdownDuelRules.settled(list(), a)).toBe(false);
    expect(countdownDuelRules.settled(list({ seats: [list().seats[0], { ...list().seats[1], here: 2 }] }), a)).toBe(false);
    expect(countdownDuelRules.acceptSettles).toBe(true);
    expect(countdownDuelRules.settled(list({ phase: "reveal" }), a)).toBe(true);
    expect(countdownDuelRules.settled(list({ list: 2 }), a)).toBe(true);
  });
  it("the board knows whose tile is whose, me first", () => {
    const v = countdownSetView(list(), 30, [1, 0]);
    expect([v.found, v.by, v.score, v.total]).toEqual([["A", "B"], [0, 1], 3, 45]);
  });
});

describe("Career Path duel", () => {
  it("a guess settles once its try is spent, a pass once it counts", () => {
    expect(careerDuelRules.settled(career(), { type: "guess", career: 2, n: 1, text: "X" })).toBe(false);
    expect(careerDuelRules.settled(career(), { type: "guess", career: 2, n: 0, text: "X" })).toBe(true);
    expect(careerDuelRules.settled(career(), { type: "pass", career: 2 })).toBe(false);
    expect(careerDuelRules.settled(career({ phase: "reveal" }), { type: "pass", career: 2 })).toBe(true);
  });
  it("the card turns only once the career closed, in its finder's colour", () => {
    expect(careerSetView(career())).toMatchObject({ answer: null, correct: false, rival: false });
    const told = { career: 2, name: "Zidane", winner: 0 };
    expect(careerSetView(career({ phase: "reveal", reveal: told, results: [told] }))).toMatchObject({ answer: "Zidane", correct: false, rival: true });
    expect(careerSetView(career({ phase: "over", results: [{ ...told, winner: null }] }))).toMatchObject({ answer: "Zidane", correct: false, rival: false });
    // A match that ended in the middle of a career never had it told.
    expect(careerSetView(career({ phase: "over" })).answer).toBeNull();
  });
});

describe("copy", () => {
  it.each(["en", "es", "ka", "tr", "ru", "pt", "de", "fr", "el", "it", "id", "ar"])("%s has every line of both games", (locale) => {
    for (const game of Object.values(claimCopy(locale))) for (const value of Object.values(game)) expect(value).toBeTruthy();
  });
});
