import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useEffect } from "react";
import type { AttemptTransport, DailyAttemptView } from "../verified/attemptApi";

/** Fixes from the December playtest of the solo dailies. Invented names only. */

vi.mock("@/lib/sounds/gameSounds", () => ({ playSfx: vi.fn() }));
vi.mock("@/lib/analytics/game-events", () => ({ trackLifelineUsed: vi.fn() }));
vi.mock("@/features/rewards/finishEvents", () => ({ notifyFinish: vi.fn() }));
vi.mock("@/components/ui/slider", () => ({ Slider: () => null }));
vi.mock("../StatSniperLeaderboard", () => ({ StatSniperLeaderboard: () => null }));
vi.mock("../components/DailyChallengeCompleteModal", () => ({
  DailyChallengeCompleteModal: function Modal({ open, details, onDone }: { open: boolean; details?: React.ReactNode; onDone: () => void }) {
    useEffect(() => { if (open) onDone(); }, [open, onDone]);
    return open ? <div data-testid="complete">{details}</div> : null;
  },
}));
const transport: { [K in keyof AttemptTransport]: ReturnType<typeof vi.fn> } = { get: vi.fn(), open: vi.fn(), act: vi.fn() };
vi.mock("../verified/attemptApi", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../verified/attemptApi")>()), memberAttemptTransport: transport,
}));

const { MoneyDropGame, splitBank } = await import("../MoneyDropGame");
const { CountdownGame } = await import("../CountdownGame");
const { StatSniperGame } = await import("../StatSniperGame");
const { MissingXiSoloGame } = await import("@/features/missing-xi/MissingXiSoloGame");
const { personalBestOutcome } = await import("../components/PersonalBestNote");
const { DailyStartCard, hasStartCard } = await import("../components/DailyStartCard");
const { dailyStartCopy } = await import("../components/dailyStart.copy");

const attempt = (over: Partial<DailyAttemptView> = {}): DailyAttemptView => ({
  id: "att-1", challengeType: "countdown", version: 0, state: "playing", itemCount: 2, index: -1,
  items: [null, null], resolved: [false, false], reveals: [null, null], points: [null, null], remainingMs: null, timed: true, score: 0, run: null,
  result: null, rewardRef: { source: "daily_challenge", ref: "att-1" }, ...over,
});
const tick = (ms: number) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });
/** A clock of `seconds`, one rendered second at a time. */
const run = async (seconds: number) => { for (let i = 0; i < seconds; i += 1) await tick(1_000); };

beforeEach(() => {
  vi.useFakeTimers();
  Element.prototype.scrollIntoView = vi.fn();
  for (const fn of Object.values(transport)) fn.mockReset();
});
afterEach(() => { vi.useRealTimers(); });

describe("Money Drop", () => {
  const question = (id: string) => ({ id, category: "Invented", difficulty: "easy", prompt: `Question ${id}`, options: ["Zor", "Vath", "Quil", "Brem"], correctAnswerIndex: 0 });
  const session = { challengeType: "moneyDrop", title: "Money Drop", description: "", questionCount: 2, secondsPerQuestion: 30, startingMoney: 1000, personalBest: 0, questions: [question("q1"), question("q2")] };

  it("splits a bank evenly in steps of ten, over the answers still on the board", () => {
    expect(splitBank(1000, 4, [])).toEqual([250, 250, 250, 250]);
    expect(splitBank(250, 4, [])).toEqual([70, 60, 60, 60]);
    expect(splitBank(1000, 4, [0, 2])).toEqual([0, 500, 0, 500]);
    expect(splitBank(10, 4, [])).toEqual([10, 0, 0, 0]);
  });

  it("puts the bank down in one tap, never says zero was lost, and recaps the run", async () => {
    const onComplete = vi.fn();
    render(<MoneyDropGame session={session as never} onBack={vi.fn()} onComplete={onComplete} />);
    expect(screen.queryByTestId("money-drop-personal-best")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Split evenly" }));
    fireEvent.click(screen.getByRole("button", { name: "All here: Zor" }));
    fireEvent.click(screen.getByRole("button", { name: /confirm/i }));
    await tick(2_100);
    expect(screen.getByText(/You saved 1,000 coins/i)).toBeInTheDocument();
    expect(screen.queryByText(/lost 0/i)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /next question/i }));

    fireEvent.click(screen.getByRole("button", { name: "All here: Vath" }));
    fireEvent.click(screen.getByRole("button", { name: /confirm/i }));
    await tick(3_100);
    fireEvent.click(screen.getByRole("button", { name: /view results/i }));
    expect(onComplete).toHaveBeenCalledWith(0, undefined);
    // The last question still says what was really lost behind the summary.
    expect(screen.getByText(/Lost all 1,000 coins/)).toBeInTheDocument();
    expect(screen.getByTestId("money-drop-recap")).toHaveTextContent("1,000 → 1,000");
    expect(screen.getByTestId("money-drop-recap")).toHaveTextContent("1,000 → 0");
    expect(screen.getByTestId("complete")).not.toHaveTextContent(/personal best/i);
  });

  it("a zero is no personal best", () => {
    expect(personalBestOutcome(0, 0)).toBe("unknown");
    expect(personalBestOutcome(0, null)).toBe("unknown");
    expect(personalBestOutcome(10, 0)).toBe("new");
    expect(personalBestOutcome(10, 10)).toBe("matched");
    expect(personalBestOutcome(0, 10)).toBe("short");
  });
});

describe("Countdown", () => {
  it("rests between lists and asks the server for the next one (its clock) only after the beat", async () => {
    const list = (n: number) => ({ id: `r${n}`, category: "Invented", prompt: `List ${n}`, answerCount: 3, found: [] });
    const first = attempt({ version: 1, index: 0, items: [list(1), null] });
    const closed = { ...first, version: 2, resolved: [true, false], reveals: [{ answerGroups: [] }, null] };
    transport.open.mockImplementation(async (_id: string, index: number) => ({ attempt: index === 0 ? first : { ...closed, version: 3, index: 1, items: [list(1), list(2)] } }));
    transport.act.mockResolvedValue({ attempt: closed, feedback: null });
    render(<CountdownGame session={{ challengeType: "countdown", title: "Countdown", secondsPerRound: 30, attempt: attempt() } as never} onBack={vi.fn()} onComplete={vi.fn()} />);
    await tick(0);
    expect(screen.getByText("List 1")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("daily-countdown-skip"));
    await tick(0);
    expect(screen.getByTestId("countdown-next-list")).toHaveTextContent("Next list: 2 of 2");
    await tick(2_000);
    expect(transport.open).toHaveBeenCalledTimes(1);
    await tick(600);
    expect(transport.open).toHaveBeenLastCalledWith("att-1", 1);
    expect(screen.queryByTestId("countdown-next-list")).toBeNull();
    expect(screen.getByText("List 2")).toBeInTheDocument();
    expect(screen.getByTestId("daily-countdown-skip")).toHaveTextContent("Finish and see all answers");
  });
});

describe("Closest Wins", () => {
  const number = { id: "n1", prompt: "Goals by Zorvath", unit: "goals", min: 0, max: 100, step: 1 };
  const session = { challengeType: "statSniper", title: "Closest Wins", secondsPerQuestion: 10, questions: [{ ...number, value: 50 }] };

  it("an untouched slider at zero is no guess, even when the answer is where it started", async () => {
    render(<StatSniperGame session={session as never} onBack={vi.fn()} onComplete={vi.fn()} practice />);
    fireEvent.click(screen.getByRole("button", { name: "Start" }));
    await run(11);
    expect(screen.getByText("No answer")).toBeInTheDocument();
    expect(screen.queryByText("Bullseye!")).toBeNull();
  });

  it("a slider that was moved still counts at zero", async () => {
    render(<StatSniperGame session={session as never} onBack={vi.fn()} onComplete={vi.fn()} practice />);
    fireEvent.click(screen.getByRole("button", { name: "Start" }));
    fireEvent.change(screen.getByRole("slider"), { target: { value: "60" } });
    await run(11);
    expect(screen.getByText("You: 60")).toBeInTheDocument();
  });

  it("tells the server there was no guess", async () => {
    const opened = attempt({ version: 1, itemCount: 1, index: 0, items: [number], resolved: [false], reveals: [null], points: [null] });
    transport.open.mockResolvedValue({ attempt: opened });
    transport.act.mockResolvedValue({ attempt: { ...opened, version: 2, resolved: [true], reveals: [{ value: 50, guess: null, points: 0 }], points: [0] }, stale: true });
    render(<StatSniperGame session={{ ...session, questions: [], attempt: attempt({ itemCount: 1, items: [null], resolved: [false], reveals: [null], points: [null] }) } as never} onBack={vi.fn()} onComplete={vi.fn()} practice />);
    fireEvent.click(screen.getByRole("button", { name: "Start" }));
    await tick(0);
    await run(11);
    expect(transport.act).toHaveBeenCalledWith("att-1", { index: 0, version: 1, action: { type: "timeout" } });
    expect(screen.getByText("No answer")).toBeInTheDocument();
  });
});

describe("Missing XI", () => {
  const slot = (i: number) => ({ id: `s${i}`, position: "CM", number: i, x: 10 * i, y: 50, name: `Invented Zor${i}`, acceptedAnswers: [`Zor${i}`], imageUrl: null });
  const squad = { id: "sq", team: "Vathia FC", opponent: "Quilbury", matchLabel: "Final", formation: "4-3-3", slots: [slot(1), slot(2)] };
  const start = () => render(<MissingXiSoloGame session={{ challengeType: "missingXi", title: "Missing XI", secondsPerSquad: 20, squads: [squad, { ...squad, id: "sq2" }] } as never} onBack={vi.fn()} onComplete={vi.fn()} practice />);
  const reason = () => document.querySelector("[data-missing-xi-end]");

  it("says the time ran out", async () => {
    start();
    await run(21);
    expect(reason()).toHaveTextContent("Time's up");
    expect(reason()).toHaveTextContent("0 of 2 named");
  });

  it("says the squad was skipped, and forgets it on the next one", () => {
    start();
    fireEvent.click(screen.getByRole("button", { name: "Skip this squad" }));
    expect(reason()).toHaveTextContent("You skipped this squad");
    fireEvent.click(screen.getByRole("button", { name: "Next squad" }));
    expect(reason()).toBeNull();
  });

  it("says three wrong names ended it", () => {
    start();
    fireEvent.click(screen.getByRole("button", { name: "CM #1" }));
    for (let i = 0; i < 3; i += 1) {
      fireEvent.change(screen.getByRole("textbox"), { target: { value: "Nobody Atall" } });
      fireEvent.keyDown(screen.getByRole("textbox"), { key: "Enter" });
    }
    expect(reason()).toHaveTextContent("Out of guesses: 3 misses");
  });
});

describe("the start card", () => {
  const session = { challengeType: "missingXi", title: "Missing XI", secondsPerSquad: 120, attempt: attempt({ itemCount: 3 }) };

  it("shows the length and the rule, and starts on Start", () => {
    const onStart = vi.fn();
    render(<DailyStartCard session={session as never} onStart={onStart} onBack={vi.fn()} />);
    expect(screen.getByText("3 rounds · 120s each")).toBeInTheDocument();
    expect(document.querySelector("[data-daily-rule]")).toHaveTextContent("three wrong names");
    fireEvent.click(screen.getByRole("button", { name: "Start" }));
    expect(onStart).toHaveBeenCalledOnce();
  });

  it("stays out of the way of a run whose clock is ticking, and of Closest Wins", () => {
    expect(hasStartCard(session as never)).toBe(true);
    expect(hasStartCard({ ...session, attempt: attempt({ index: 0 }) } as never)).toBe(false);
    expect(hasStartCard({ challengeType: "statSniper", questions: [{}] } as never)).toBe(false);
  });

  it("is written in all ten languages", () => {
    const rules = ["en", "es", "ka", "tr", "ru", "pt", "de", "fr", "el", "it"].map((locale) => dailyStartCopy(session as never, 3, locale)!.rule);
    expect(new Set(rules).size).toBe(10);
  });
});
