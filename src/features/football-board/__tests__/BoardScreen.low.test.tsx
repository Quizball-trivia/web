import { act, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { inventedBoardPack } from "@/features/playground/fixtures/football-board";
import { BoardScreen } from "../BoardScreen";
import { boardCopy } from "../board.copy";
import { createGame, indexPack, type BoardState } from "../board.rules";

const pack = inventedBoardPack();
const idx = indexPack(pack);
const card = [...idx.cards.values()].find((c) => c.kind === "choice")!;
const copy = boardCopy("en");
const now = 1_000_000;

function board(low: boolean) {
  let change = () => {};
  const media = { low };
  vi.stubGlobal("matchMedia", (query: string) => ({
    get matches() { return query.includes("max-height") ? media.low : true; },
    addEventListener: (_: string, f: () => void) => { if (query.includes("max-height")) change = f; }, removeEventListener: () => {},
  }));
  const game = createGame(pack, ["You", "Rival"], 7, now);
  const asked: BoardState = { ...game, turn: 0, opensAt: now, deadline: now + 20_000, phase: { k: "challenge", card: card.id, reason: "square", rival: null, all: false, answers: [null, null] } };
  render(<BoardScreen state={asked} pack={pack} idx={idx} mySeat={0} locale="en" now={now} avatars={[]} audio={false} onAction={vi.fn()} />);
  return { resize: (to: boolean) => act(() => { media.low = to; change(); }) };
}
const extras = () => [screen.queryByRole("button", { name: copy.table }), screen.queryByText(/\+€|€\d+M ·|wrong/i)];

afterEach(() => vi.unstubAllGlobals());

it("keeps only what helps to answer while a question is open on a low phone", () => {
  board(true);
  expect(extras()).toEqual([null, null]);
  expect(screen.getByText("20")).toBeInTheDocument();
  expect(document.querySelectorAll("[data-answer-option]").length).toBeGreaterThan(1);
});

it("shows money, trophies and the stakes when there is room, and follows the screen's height", () => {
  const { resize } = board(false);
  for (const e of extras()) expect(e).not.toBeNull();
  resize(true);
  expect(extras()).toEqual([null, null]);
});
