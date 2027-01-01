import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { AttemptTransport, DailyAttemptView } from "../verified/attemptApi";

/** A reload in the middle of a server-kept run goes on where the player was. Invented-universe content only. */

vi.mock("@/lib/sounds/gameSounds", async (importOriginal) => ({ ...(await importOriginal<object>()), playSfx: vi.fn() }));
vi.mock("@/lib/analytics/game-events", () => ({ trackLifelineUsed: vi.fn() }));
vi.mock("@/features/rewards/finishEvents", () => ({ notifyFinish: vi.fn() }));
vi.mock("../components/DailyChallengeCompleteModal", () => ({
  DailyChallengeCompleteModal: ({ open, scoreValue, details }: { open: boolean; scoreValue?: string; details?: React.ReactNode }) => (open ? <div data-testid="done">{scoreValue}{details}</div> : null),
}));
vi.mock("../StatSniperLeaderboard", () => ({ StatSniperLeaderboard: () => null }));
vi.mock("@/components/ui/slider", () => ({ Slider: () => <input type="range" readOnly value={0} /> }));
const transport: { [K in keyof AttemptTransport]: ReturnType<typeof vi.fn> } = { get: vi.fn(), open: vi.fn(), act: vi.fn() };
vi.mock("../verified/attemptApi", async (importOriginal) => ({ ...(await importOriginal<typeof import("../verified/attemptApi")>()), memberAttemptTransport: transport }));

const { noteAttemptArrival, openItemMsLeft } = await import("../verified/attemptApi");
const { MoneyDropGame } = await import("../MoneyDropGame");
const { PassChainGame } = await import("../PassChainGame");
const { ClueGame } = await import("../ClueGame");
const { StatSniperGame } = await import("../StatSniperGame");
const { CareerPathGame } = await import("../CareerPathGame");

const view = (over: Partial<DailyAttemptView>): DailyAttemptView => ({
  id: "att-1", challengeType: "moneyDrop", version: 3, state: "playing", itemCount: 2, index: 0,
  items: [null, null], resolved: [false, false], reveals: [null, null], points: [null, null], remainingMs: 9_000, timed: true, score: 0, run: null,
  result: null, rewardRef: { source: "daily_challenge", ref: "att-1" }, ...over,
});

beforeEach(() => {
  vi.useFakeTimers();
  for (const fn of Object.values(transport)) fn.mockReset();
  transport.open.mockImplementation(() => new Promise(() => undefined));
  transport.act.mockImplementation(() => new Promise(() => undefined));
});
afterEach(() => { vi.useRealTimers(); });

const question = { id: "m-0", category: "Invented", difficulty: "easy", prompt: "Which club won the Zorvatheq Cup?", options: ["Aldermoor", "Brinefield", "Castrel", "Dunmarsh"], hasClue: true, clue: "They play by the sea.", hiddenAnswers: [0, 3] };
const moneySession = (attempt: DailyAttemptView) => ({ challengeType: "moneyDrop", title: "Money Drop", description: "", questionCount: 2, secondsPerQuestion: 30, startingMoney: 1000, attempt }) as never;

describe("Money Drop after a reload", () => {
  it("shows the server's time, the answers 50:50 removed and the opened clue", async () => {
    render(<MoneyDropGame session={moneySession(view({ items: [question, null], run: { bank: 600, manual: true, fiftyUsed: true, clueUsed: true, changeUsed: false } }))} onBack={vi.fn()} onComplete={vi.fn()} />);
    await act(async () => { await vi.advanceTimersByTimeAsync(300); });
    expect(screen.getByText("They play by the sea.")).toBeInTheDocument();
    expect(screen.getAllByRole("slider")).toHaveLength(2);
    // Nothing was bet: the clock sends the empty bet when the 9 seconds that were left are over, not after 30.
    await act(async () => { await vi.advanceTimersByTimeAsync(8_000); });
    expect(transport.act).not.toHaveBeenCalled();
    await act(async () => { await vi.advanceTimersByTimeAsync(1_500); });
    expect(transport.act).toHaveBeenCalledWith("att-1", expect.objectContaining({ index: 0, action: { type: "bet", allocations: [0, 0, 0, 0], auto: true } }));
  });

  it("counts the time since the session arrived, to the fraction of a second", async () => {
    const session = noteAttemptArrival(moneySession(view({ items: [question, null], remainingMs: 9_200, run: { bank: 600, manual: true, fiftyUsed: true, clueUsed: true, changeUsed: false } })));
    await vi.advanceTimersByTimeAsync(3_000);
    render(<MoneyDropGame session={session} onBack={vi.fn()} onComplete={vi.fn()} />);
    await act(async () => { await vi.advanceTimersByTimeAsync(5_500); });
    expect(transport.act).not.toHaveBeenCalled();
    await act(async () => { await vi.advanceTimersByTimeAsync(1_000); });
    expect(transport.act).toHaveBeenCalledTimes(1);
  });

  it("knows an open question from a fresh start", () => {
    expect(openItemMsLeft(view({ items: [question, null] }))).toBe(9_000);
    expect(openItemMsLeft(view({ index: -1, remainingMs: null }))).toBeNull();
    expect(openItemMsLeft(view({ resolved: [true, false] }))).toBeNull();
    expect(openItemMsLeft(null)).toBeNull();
  });

  it("keeps the bank of a player who had bet before the reload", async () => {
    transport.act.mockResolvedValue({
      attempt: view({ version: 4, items: [question, null], resolved: [true, false], reveals: [{ correctAnswerIndex: 1 }, null], state: "finished", run: { bank: 600, manual: true, fiftyUsed: true, clueUsed: true, changeUsed: false } }),
      feedback: { kept: 600, correctAnswerIndex: 1 },
    });
    render(<MoneyDropGame session={moneySession(view({ items: [question, null], run: { bank: 600, manual: true, fiftyUsed: true, clueUsed: true, changeUsed: false } }))} onBack={vi.fn()} onComplete={vi.fn()} />);
    await act(async () => { await vi.advanceTimersByTimeAsync(9_500); });
    await act(async () => { await vi.advanceTimersByTimeAsync(6_000); });
    expect(screen.getByTestId("done")).toHaveTextContent("600");
  });

  it("gives the next question its full time", async () => {
    const next = { ...question, id: "m-1", prompt: "Who captains Castrel?", hasClue: false, clue: null, hiddenAnswers: [] };
    transport.act.mockResolvedValue({ attempt: view({ version: 4, items: [question, null], resolved: [true, false], reveals: [{}, null] }), feedback: { changed: true } });
    transport.open.mockResolvedValue({ attempt: view({ version: 5, index: 1, items: [question, next], resolved: [true, false], reveals: [{}, null], remainingMs: 30_000 }) });
    render(<MoneyDropGame session={moneySession(view({ items: [question, null], run: { bank: 1000, manual: false, fiftyUsed: true, clueUsed: true, changeUsed: false } }))} onBack={vi.fn()} onComplete={vi.fn()} />);
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: /skip/i })); await vi.advanceTimersByTimeAsync(300); });
    expect(screen.getByText("Who captains Castrel?")).toBeInTheDocument();
    transport.act.mockClear();
    transport.act.mockReturnValue(new Promise(() => {}));
    await act(async () => { await vi.advanceTimersByTimeAsync(28_000); });
    expect(transport.act).not.toHaveBeenCalled();
    await act(async () => { await vi.advanceTimersByTimeAsync(3_000); });
    expect(transport.act).toHaveBeenCalledTimes(1);
  });
});

const player = (id: string, name: string) => ({ id, name, clubs: ["Aldermoor"], imageUrl: null });
const puzzle = (n: number, chain: unknown[]) => ({ id: `p-${n}`, start: player(`s${n}`, `Ostin Vrell${n}`), target: player(`t${n}`, `Pavo Quill${n}`), par: 2, solution: [], chain });
const link = (id: string, name: string) => ({ player: player(id, name), viaClub: "Aldermoor", kind: "club" });
const chainSession = (attempt: DailyAttemptView) => ({ challengeType: "passChain", title: "Pass Chain", description: "", puzzleCount: 2, secondsPerPuzzle: 120, attempt }) as never;

describe("Pass Chain after a reload", () => {
  it("shows the links already made and asks about the last of them", () => {
    render(<PassChainGame session={chainSession(view({ challengeType: "passChain", items: [puzzle(0, [link("m1", "Teodor Hask")]), null] }))} onBack={vi.fn()} onComplete={vi.fn()} />);
    expect(screen.getByText("Teodor Hask")).toBeInTheDocument();
    expect(screen.getByText(/A team-mate of Hask/)).toBeInTheDocument();
  });

  it("still counts the route of a chain solved before it", async () => {
    transport.act.mockResolvedValue({ attempt: view({ challengeType: "passChain", version: 4, index: 1, state: "finished", items: [puzzle(0, [link("m1", "Teodor Hask")]), puzzle(1, [])], resolved: [true, true], reveals: [{ solution: [], solved: true }, { solution: [], solved: false }], points: [1, 0] }) });
    render(<PassChainGame session={chainSession(view({ challengeType: "passChain", index: 1, items: [puzzle(0, [link("m1", "Teodor Hask")]), puzzle(1, [])], resolved: [true, false], reveals: [{ solution: [], solved: true }, null], points: [1, null] }))} onBack={vi.fn()} onComplete={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Skip this chain" }));
    await act(async () => { await vi.advanceTimersByTimeAsync(100); });
    fireEvent.click(screen.getByRole("button", { name: "See results" }));
    expect(screen.getByTestId("pass-chain-route-summary")).toHaveTextContent("You: 2 links");
    expect(screen.getByTestId("pass-chain-route-summary")).toHaveTextContent("1/2 chains linked");
  });
});

describe("Career Path with an empty box", () => {
  const career = { id: "c-0", clubs: ["Aldermoor", "Castrel"], difficulty: "easy", prompt: "" };
  const session = { challengeType: "careerPath", title: "Career Path", description: "", questionCount: 1, secondsPerQuestion: 30, attempt: view({ challengeType: "careerPath", itemCount: 1, items: [career], resolved: [false], reveals: [null], points: [null] }) } as never;

  it("Enter does nothing; time up still ends the career", async () => {
    render(<CareerPathGame session={session} onBack={vi.fn()} onComplete={vi.fn()} />);
    const box = screen.getByRole("textbox");
    fireEvent.keyDown(box, { key: "Enter" });
    fireEvent.change(box, { target: { value: "   " } });
    fireEvent.keyDown(box, { key: "Enter" });
    await act(async () => { await vi.advanceTimersByTimeAsync(50); });
    expect(transport.act).not.toHaveBeenCalled();
    for (let s = 0; s < 10; s += 1) await act(async () => { await vi.advanceTimersByTimeAsync(1_000); });
    expect(transport.act).toHaveBeenCalledWith("att-1", expect.objectContaining({ action: { type: "guess", text: null } }));
  });

  it("a typed name is sent", async () => {
    render(<CareerPathGame session={session} onBack={vi.fn()} onComplete={vi.fn()} />);
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "Teodor Hask" } });
    fireEvent.keyDown(screen.getByRole("textbox"), { key: "Enter" });
    await act(async () => { await vi.advanceTimersByTimeAsync(50); });
    expect(transport.act).toHaveBeenCalledWith("att-1", expect.objectContaining({ action: { type: "guess", text: "Teodor Hask" } }));
  });
});

describe("Who Am I after a reload", () => {
  const clue = (n: number) => ({ type: "text", content: n < 2 ? `Invented clue ${n}` : "" });
  const item = { id: "c-0", clueCount: 4, revealedClues: 2, clues: [0, 1, 2, 3].map(clue) };
  const session = (remainingMs: number) => noteAttemptArrival({ challengeType: "clues", title: "Who Am I", description: "", questionCount: 1, secondsPerClueStep: 15, attempt: view({ challengeType: "clues", itemCount: 1, items: [item], resolved: [false], reveals: [null], points: [null], remainingMs }) } as never);
  const timeouts = () => transport.act.mock.calls.filter(([, body]) => body.action.type === "timeout").length;

  it("gives the clue the time that is left of it, and the ones after it their full time", async () => {
    // 5 s of the second clue and two whole clues.
    render(<ClueGame session={session(35_000)} onBack={vi.fn()} onComplete={vi.fn()} />);
    await act(async () => { await vi.advanceTimersByTimeAsync(33_000); });
    expect(timeouts()).toBe(0);
    await act(async () => { await vi.advanceTimersByTimeAsync(2_500); });
    expect(timeouts()).toBe(1);
  });
  it("is on the last clue when the server's clock is", async () => {
    render(<ClueGame session={session(8_000)} onBack={vi.fn()} onComplete={vi.fn()} />);
    await act(async () => { await vi.advanceTimersByTimeAsync(6_500); });
    expect(timeouts()).toBe(0);
    await act(async () => { await vi.advanceTimersByTimeAsync(2_000); });
    expect(timeouts()).toBe(1);
  });
});

describe("Stat Sniper after a reload", () => {
  it("goes on with the time the server still gives the number", async () => {
    const number = { id: "n-0", difficulty: "easy", kind: "count", prompt: "Goals of Teodor Hask", unit: "goals", min: 0, max: 100, step: 1 };
    const attempt = view({ challengeType: "statSniper", itemCount: 2, items: [number, null], remainingMs: 7_000 });
    transport.open.mockResolvedValue({ attempt });
    render(<StatSniperGame session={{ challengeType: "statSniper", title: "Stat Sniper", description: "", questionCount: 2, secondsPerQuestion: 30, questions: [], attempt } as never} onBack={vi.fn()} onComplete={vi.fn()} />);
    // Its clock starts once the number is on screen.
    for (const ms of [10, 5_000]) await act(async () => { await vi.advanceTimersByTimeAsync(ms); });
    expect(transport.act).not.toHaveBeenCalled();
    for (const ms of [3_000, 100]) await act(async () => { await vi.advanceTimersByTimeAsync(ms); });
    expect(transport.act).toHaveBeenCalledWith("att-1", expect.objectContaining({ action: { type: "timeout" } }));
  });
});
