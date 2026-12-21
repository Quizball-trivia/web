import { createStageSetLink, StageSetContext } from "@/features/stage/set/stageSet";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
vi.mock("@/components/AvatarDisplay", () => ({ AvatarDisplay: () => <span data-testid="avatar" /> }));

import { MinutoDuelBoard } from "../MinutoDuelBoard";
import { duelCopy } from "../duel.copy";
import type { MinutoDuelView } from "../duel.views";

const name = (s: string) => ({ es: s, en: s, ka: s, tr: s });
const goal = {
  id: "g20220101-0000000000", tier: "easy", comp: "FIWC", year: 2022, date: "2022-12-18", stage: "final", group: null, leg: null,
  home: { kind: "nation", flag: "ar", name: name("Team A") }, away: { kind: "nation", flag: "fr", name: name("Team B") },
  score: [3, 3], aet: true, pens: [4, 2], side: "home", scorer: { name: name("Scorer"), photo: null }, penalty: false, scoreAfter: [3, 2], image: null,
} as MinutoDuelView["goal"];

const view = (patch: Partial<MinutoDuelView>): MinutoDuelView => ({
  phase: "guess", round: 0, totalRounds: 10, goal, me: { answered: false, guess: null }, rival: { answered: false },
  answered: [false, false], settled: null, results: [], scores: [0, 0], idle: [0, 0], ...patch,
});

const board = (v: MinutoDuelView, mySeat: 0 | 1 = 0) =>
  render(<MinutoDuelBoard view={v} mySeat={mySeat} names={mySeat === 0 ? ["Me", "Rival"] : ["Rival", "Me"]} avatars={[{}, {}]} copy={duelCopy("en")} locale="en" finished={false} busy={false} onGuess={vi.fn()} />);

describe("MinutoDuelBoard", () => {

  it("keeps the goal readable above the input on the 3D stage", () => {
    render(<StageSetContext.Provider value={createStageSetLink()}>
      <MinutoDuelBoard view={view({})} mySeat={0} names={["Me", "Rival"]} avatars={[{}, {}]} copy={duelCopy("en")} locale="en" finished={false} busy={false} onGuess={vi.fn()} />
    </StageSetContext.Provider>);
    expect(screen.getByRole("textbox").closest(".sticky")).toBeNull();
  });

  it("keeps the minute form in the mobile answer dock", () => {
    board(view({}));
    expect(screen.getByRole("textbox").closest(".sticky")?.classList.contains("bottom-[env(safe-area-inset-bottom,0px)]")).toBe(true);
  });

  it("before the reveal the rival is only 'answered', in words for screen readers, never a minute", () => {
    board(view({ me: { answered: true, guess: 61 }, rival: { answered: true }, answered: [true, true] }));
    expect(screen.getByLabelText("Rival: Answered")).toBeTruthy();
    expect(screen.getByLabelText("You: 61'")).toBeTruthy();
    expect(screen.getByText("61'")).toBeTruthy();
    expect(document.body.textContent).not.toMatch(/\b7[0-9]'/);
    expect(screen.queryByRole("textbox")).toBeNull();
  });

  it("seat 2 mid-round: the rival's earlier minutes (last reveal, past results) never show as this round's answer", () => {
    const last = { guesses: [77, 64] as [number, number], answer: { base: 77, added: 0 }, points: [3, 0] as [number, number] };
    board(view({ round: 1, me: { answered: false, guess: null }, rival: { answered: true }, answered: [true, false], settled: last, results: [last], scores: [3, 0] }), 1);
    expect(screen.getByLabelText("Rival: Answered")).toBeTruthy();
    expect(screen.getByLabelText("You: Thinking…")).toBeTruthy();
    expect(document.body.textContent).not.toMatch(/77'|64'/);
    expect(screen.getByRole("textbox")).toBeTruthy();
  });
});
