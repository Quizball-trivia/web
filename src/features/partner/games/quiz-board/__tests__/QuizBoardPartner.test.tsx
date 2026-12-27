import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QuizBoardPartner } from "../QuizBoardPartner";
import type { QuizBoardEvent, QuizBoardView } from "../quizBoardApi";

vi.mock("@/contexts/LocaleContext", () => ({ useLocale: () => ({ locale: "en", t: (key: string) => key }) }));

afterEach(() => {
  cleanup();
});

const tiles = (owners: Record<number, "player" | "none"> = {}) =>
  Array.from({ length: 9 }, (_, tile) => ({
    tile, category: Math.floor(tile / 3), row: tile % 3, value: (tile % 3 + 1) * 50, owner: owners[tile] ?? null,
  }));

const board = (over: Partial<QuizBoardView> = {}): QuizBoardView => ({
  playId: "play-1", phase: "pick", turn: 0, serverNow: new Date().toISOString(),
  deadlineAt: new Date(Date.now() + 90_000).toISOString(), playerScore: 0,
  categories: ["Legends", "Clubs", "Cups"], tiles: tiles(), activeTile: null, question: null, events: [], result: null,
  ...over,
});

const question = { tile: 2, value: 150, prompt: "Who won the 2005 final?", image: null, options: ["A", "B", "C", "D"] };
const ev = (seq: number, e: Partial<QuizBoardEvent>): QuizBoardEvent => ({
  seq, actor: "player", kind: "pick", tile: null, correct: null, choice: null, points: 0, ...e,
});

function renderWith(current: QuizBoardView | null, posts: Record<string, QuizBoardView> = {}) {
  const onFinished = vi.fn();
  const onExit = vi.fn();
  const api = {
    get: vi.fn().mockResolvedValue({ board: current }),
    post: vi.fn().mockImplementation((path: string) => Promise.resolve({ board: posts[path] ?? null })),
  };
  const utils = render(<QuizBoardPartner gameId="quiz-board" api={api} onFinished={onFinished} onExit={onExit} />);
  return { ...utils, api, onFinished, onExit };
}

describe("Quiz Board partner screen (solo)", () => {
  it("pick → question → right answer: the tile turns +value and the points go up after the reveal", async () => {
    const picked = board({
      phase: "answer", turn: 1, activeTile: 2, question, events: [ev(1, { tile: 2 })],
      deadlineAt: new Date(Date.now() + 20_000).toISOString(),
    });
    const answered = board({
      turn: 2, playerScore: 150, tiles: tiles({ 2: "player" }),
      events: [ev(1, { tile: 2 }), ev(2, { kind: "answer", tile: 2, correct: true, choice: 1, correctIndex: 1, points: 150 })],
    });
    const { api } = renderWith(board(), { pick: picked, answer: answered });
    fireEvent.click(await screen.findByTestId("quiz-board-tile-2"));
    expect(api.post).toHaveBeenCalledWith("pick", { playId: "play-1", turn: 0, tile: 2 });
    await screen.findByText("Who won the 2005 final?");
    expect(screen.getByTestId("play-clock")).toBeTruthy();
    // act flushes the answer response, so the 1.4 s reveal is checked before its timer can end it.
    await act(async () => {
      fireEvent.click(screen.getByTestId("quiz-board-option-1"));
    });
    expect(api.post).toHaveBeenCalledWith("answer", { playId: "play-1", turn: 1, choice: 1 });
    expect(screen.getByTestId("quiz-board-option-1").dataset.state).toBe("correct");
    // The tile stays disabled while the answer is shown.
    expect((screen.getByTestId("quiz-board-tile-0") as HTMLButtonElement).disabled).toBe(true);
    await waitFor(() => expect(screen.getByTestId("quiz-board-tile-2").dataset.owner).toBe("player"), { timeout: 3_000 });
    expect(screen.getByTestId("quiz-board-tile-2").textContent).toBe("+150");
    expect(screen.getByTestId("quiz-board-score").textContent).toBe("150");
    expect((screen.getByTestId("quiz-board-tile-0") as HTMLButtonElement).disabled).toBe(false);
  });

  it("takes one answer only, also in the moment before its reveal starts", async () => {
    const open = board({ phase: "answer", turn: 1, activeTile: 2, question, events: [ev(1, { tile: 2 })] });
    const answered = board({
      turn: 2, playerScore: 150, tiles: tiles({ 2: "player" }),
      events: [ev(1, { tile: 2 }), ev(2, { kind: "answer", tile: 2, correct: true, choice: 1, correctIndex: 1, points: 150 })],
    });
    const { api } = renderWith(open, { answer: answered });
    const option = (await screen.findByTestId("quiz-board-option-1")) as HTMLButtonElement;
    // Closed once by the tap and never opened again on the way to the reveal.
    let switched = 0;
    const watch = new MutationObserver((changes) => { switched += changes.length; });
    watch.observe(option, { attributeFilter: ["disabled"] });
    await act(async () => { fireEvent.click(option); });
    watch.disconnect();
    expect(option.dataset.state).toBe("correct");
    expect(switched).toBe(1);
    fireEvent.click(screen.getByTestId("quiz-board-option-0"));
    expect(api.post).toHaveBeenCalledTimes(1);
  });

  it("a finished board shows the points and reports them to the host", async () => {
    const { onFinished } = renderWith(
      board({ phase: "finished", turn: 18, deadlineAt: null, playerScore: 600, result: { score: 600, endReason: "completed" } }),
    );
    expect((await screen.findByTestId("quiz-board-over")).textContent).toContain("Board complete");
    expect(screen.getByTestId("quiz-board-final-score").textContent).toBe(`You earned ${(600).toLocaleString()} of 900 points.`);
    fireEvent.click(screen.getByTestId("quiz-board-see-points"));
    expect(onFinished).toHaveBeenCalledWith({ playId: "play-1", score: 600 });
  });

  it("leaving from the dialog ends the play with the points earned so far", async () => {
    const left = board({ phase: "finished", turn: 5, deadlineAt: null, playerScore: 300, result: { score: 300, endReason: "left" } });
    const { api, onFinished } = renderWith(board({ playerScore: 300, tiles: tiles({ 2: "player" }) }), { leave: left });
    fireEvent.click(await screen.findByRole("button", { name: "Back" }));
    fireEvent.click(await screen.findByRole("button", { name: "dailyQuit.quitGame" }));
    await waitFor(() => expect(onFinished).toHaveBeenCalledWith({ playId: "play-1", score: 300 }));
    expect(api.post).toHaveBeenCalledWith("leave", { playId: "play-1" });
  });

  it("a cancelled play (block) reports nothing", async () => {
    const { onFinished } = renderWith(
      board({ phase: "finished", deadlineAt: null, result: { score: 0, endReason: "cancelled" } }),
    );
    expect(await screen.findByTestId("quiz-board-cancelled")).toBeTruthy();
    expect(screen.queryByTestId("quiz-board-over")).toBeNull();
    expect(onFinished).not.toHaveBeenCalled();
  });
});
