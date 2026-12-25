import { render, screen } from "@testing-library/react";
import { beforeAll, describe, expect, it, vi } from "vitest";

import { PistasDuelBoard } from "../PistasDuelBoard";
import { duelCopy } from "../duel.copy";
import type { PistasDuelView } from "../duel.views";

const seat = (patch: Partial<PistasDuelView["seats"][number]> = {}) => ({ locked: false, passed: false, wrong: null, ...patch });
const board = (patch: Partial<PistasDuelView>, mySeat: 0 | 1 = 0) => {
  const view = { phase: "clue", round: 0, totalRounds: 5, clue: 2, ceiling: 10, pointsInPlay: 9, clues: [], seats: [seat(), seat()], settled: null, scores: [0, 0], ...patch } as unknown as PistasDuelView;
  return render(<PistasDuelBoard view={view} mySeat={mySeat} names={mySeat === 0 ? ["Me", "Zorvath"] : ["Zorvath", "Me"]} copy={duelCopy("en")} locale="en" finished={false} onGuess={vi.fn()} onPass={vi.fn()} />);
};

describe("PistasDuelBoard: asking for the next clue", () => {
  beforeAll(() => { Element.prototype.scrollIntoView = vi.fn(); });

  it("offers the next clue until it is asked for", () => {
    board({});
    expect(screen.getByRole("button", { name: "Next clue" })).toBeEnabled();
  });

  it("then says who it is waiting for", () => {
    board({ seats: [seat({ passed: true }), seat()] });
    expect(screen.getByRole("button", { name: "Waiting for Zorvath…" })).toBeDisabled();
    expect(screen.queryByRole("button", { name: "Next clue" })).toBeNull();
  });

  it("names the rival from the second seat too", () => {
    board({ seats: [seat(), seat({ passed: true })] }, 1);
    expect(screen.getByRole("button", { name: "Waiting for Zorvath…" })).toBeDisabled();
  });

  it("does the same at the last clue, where the button skips the player", () => {
    board({ clue: 10, seats: [seat({ passed: true }), seat()] });
    expect(screen.getByRole("button", { name: "Waiting for Zorvath…" })).toBeDisabled();
  });

  it("stays usable when only the rival has asked", () => {
    board({ seats: [seat(), seat({ passed: true })] });
    expect(screen.getByRole("button", { name: "Next clue" })).toBeEnabled();
  });
});
