import { act, fireEvent, render, renderHook, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AttemptTransport, DailyAttemptView } from "../verified/attemptApi";

/** Season 3 server-verified dailies, browser side. Invented-universe content only. */

const notifyFinish = vi.fn();
vi.mock("@/features/rewards/finishEvents", () => ({ notifyFinish: (key: unknown) => notifyFinish(key) }));

const transport: { [K in keyof AttemptTransport]: ReturnType<typeof vi.fn> } = { get: vi.fn(), open: vi.fn(), act: vi.fn() };
vi.mock("../verified/attemptApi", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../verified/attemptApi")>();
  return { ...actual, memberAttemptTransport: transport };
});

const { useDailyAttempt } = await import("../verified/useDailyAttempt");
const { TrueFalseGame } = await import("../TrueFalseGame");

const view = (over: Partial<DailyAttemptView> = {}): DailyAttemptView => ({
  id: "att-1", challengeType: "trueFalse", version: 0, state: "playing", itemCount: 1, index: -1,
  items: [null], resolved: [false], reveals: [null], points: [null], remainingMs: null, timed: true, score: 0, run: null,
  result: null, rewardRef: { source: "daily_challenge", ref: "att-1" }, ...over,
});
const statement = { id: "x-0", category: "Invented", difficulty: "easy", prompt: "The Zorvatheq Cup is played on ice.", trueLabel: "True", falseLabel: "False" };
const session = (attempt: DailyAttemptView) => ({ challengeType: "trueFalse", title: "True or False", description: "Invented", questionCount: 1, secondsPerQuestion: 15, attempt });

beforeEach(() => {
  notifyFinish.mockReset();
  for (const fn of Object.values(transport)) fn.mockReset();
});

describe("useDailyAttempt", () => {
  it("is null for a legacy session (the game keeps its old path)", () => {
    const { result } = renderHook(() => useDailyAttempt({ challengeType: "trueFalse", questions: [] }));
    expect(result.current).toBeNull();
    expect(transport.open).not.toHaveBeenCalled();
  });

  it("opens the first item, sends steps in order with the latest version, never goes back, and notifies a finish once", async () => {
    transport.open.mockResolvedValue({ attempt: view({ version: 1, index: 0, items: [statement] }) });
    const { result } = renderHook(() => useDailyAttempt(session(view())));
    await waitFor(() => expect(result.current?.item(0)).toEqual(statement));
    expect(transport.open).toHaveBeenCalledWith("att-1", 0, expect.any(Function));

    const finished = view({ version: 2, index: 0, state: "finished", items: [statement], resolved: [true], reveals: [{ correctAnswer: false, picked: true, correct: false }], points: [0] });
    transport.act.mockResolvedValueOnce({ attempt: finished, feedback: { correct: false } });
    let step: Awaited<ReturnType<NonNullable<typeof result.current>["act"]>> | undefined;
    await act(async () => { step = await result.current!.act(0, { type: "answer", value: true }); });
    expect(transport.act).toHaveBeenCalledWith("att-1", { index: 0, version: 1, action: { type: "answer", value: true } });
    expect(step).toMatchObject({ feedback: { correct: false }, resolved: true, reveal: { correctAnswer: false } });
    expect(notifyFinish).toHaveBeenCalledTimes(1);
    expect(notifyFinish).toHaveBeenCalledWith({ source: "daily_challenge", ref: "att-1" });

    // A slow older response never replaces the newer view.
    transport.get.mockResolvedValueOnce({ attempt: view({ version: 1, index: 0, items: [statement] }) });
    await act(async () => { await result.current!.refresh(); });
    expect(result.current!.attempt.state).toBe("finished");
  });

  it("a step whose response is lost re-reads the attempt and reports it stale", async () => {
    transport.open.mockResolvedValue({ attempt: view({ version: 1, index: 0, items: [statement] }) });
    const { result } = renderHook(() => useDailyAttempt(session(view())));
    await waitFor(() => expect(result.current?.item(0)).not.toBeNull());
    transport.act.mockRejectedValueOnce(new TypeError("network"));
    transport.get.mockResolvedValueOnce({ attempt: view({ version: 2, index: 0, items: [statement], resolved: [true], reveals: [{ correctAnswer: true, picked: true, correct: true }] }) });
    let step: Awaited<ReturnType<NonNullable<typeof result.current>["act"]>> | undefined;
    await act(async () => { step = await result.current!.act(0, { type: "answer", value: true }); });
    expect(step).toMatchObject({ stale: true, resolved: true, reveal: { correct: true } });
  });
});

describe("True or False on a verified attempt", () => {
  it("shows the statement without its answer, asks the server, then shows the server's verdict", async () => {
    transport.open.mockResolvedValue({ attempt: view({ version: 1, index: 0, items: [statement] }) });
    transport.act.mockResolvedValue({
      attempt: view({ version: 2, index: 0, state: "finished", items: [statement], resolved: [true], reveals: [{ correctAnswer: false, picked: true, correct: false }], points: [0], result: { score: 0, perfect: false, played: true, completion: null, rewards: null } }),
      feedback: { correct: false },
    });
    render(<TrueFalseGame session={session(view()) as never} onBack={vi.fn()} onComplete={vi.fn()} />);
    expect(await screen.findByText("The Zorvatheq Cup is played on ice.")).toBeInTheDocument();
    const first = screen.getAllByTestId("daily-tf-option")[0]!;
    expect(first.parentElement).toHaveAttribute("dir", "ltr");
    fireEvent.click(first);
    await waitFor(() => expect(transport.act).toHaveBeenCalledWith("att-1", { index: 0, version: 1, action: { type: "answer", value: true } }));
    // The verdict comes from the server: the right answer (False) is marked once it is known.
    await waitFor(() => expect(screen.getAllByTestId("daily-tf-option")[0]).toBeDisabled());
  });
});
