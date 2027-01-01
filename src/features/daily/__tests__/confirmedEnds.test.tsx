import { act, cleanup, fireEvent, render, renderHook, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { AttemptTransport, DailyAttemptView } from "../verified/attemptApi";

/** A verified daily is over only when the server says so. Invented-universe content only. */
const transport: { [K in keyof AttemptTransport]: ReturnType<typeof vi.fn> } = { get: vi.fn(), open: vi.fn(), act: vi.fn() };
vi.mock("../verified/attemptApi", async (real) => ({ ...(await real<object>()), memberAttemptTransport: transport }));
vi.mock("@/features/rewards/finishEvents", () => ({ notifyFinish: vi.fn() }));
vi.mock("../components/DailyChallengeCompleteModal", () => ({
  DailyChallengeCompleteModal: ({ open, onDone, correct }: { open: boolean; correct?: number; onDone: () => void }) => (open ? <button type="button" onClick={onDone}>over {correct ?? ""}</button> : null),
}));
vi.mock("@/components/ui/slider", () => ({ Slider: () => null }));
const { CountdownGame } = await import("../CountdownGame");
const { MoneyDropGame } = await import("../MoneyDropGame");
const { useDailyAttempt } = await import("../verified/useDailyAttempt");
const { MissingXiSoloGame } = await import("@/features/missing-xi/MissingXiSoloGame");

const view = (over: Partial<DailyAttemptView>): DailyAttemptView => ({
  id: "a", challengeType: "x", version: 1, state: "playing", itemCount: 2, index: 0, items: [null, null], resolved: [false, false], reveals: [null, null], points: [null, null],
  remainingMs: 60_000, timed: true, score: 0, run: null, result: null, rewardRef: { source: "daily_challenge", ref: "a" }, ...over,
});
const result = (score: number) => ({ score, perfect: false, played: true, completion: null, rewards: null });
const wait = (ms: number) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });

beforeEach(() => { vi.useFakeTimers(); for (const fn of Object.values(transport)) fn.mockReset(); transport.get.mockRejectedValue(new Error("lost")); Element.prototype.scrollIntoView = vi.fn(); });
afterEach(() => { cleanup(); vi.useRealTimers(); });

const question = (i: number) => ({ id: `q${i}`, category: "Invented", difficulty: "easy", prompt: `Robot question ${i}?`, options: ["Bolt FC", "Gear United", "Nut City", "Cog Rovers"], hasClue: false, clue: null });
const money = (attempt: DailyAttemptView, onComplete = vi.fn()) => {
  render(<MoneyDropGame session={{ challengeType: "moneyDrop", title: "Money Drop", description: "", startingMoney: 1000, secondsPerQuestion: 60, questionCount: 3, questions: [], attempt } as never} onBack={vi.fn()} onComplete={onComplete} practice />);
  return onComplete;
};
const betAllOn = async (option: number) => {
  fireEvent.click(screen.getAllByText(/allHere|All here/i)[option]!);
  fireEvent.click(screen.getByText(/confirm/i));
  await wait(20);
};

it("Money Drop: a bet another tab placed first goes on with the bank the server has", async () => {
  const open = view({ challengeType: "moneyDrop", itemCount: 3, items: [question(0), null, null], resolved: [false, false, false], reveals: [null, null, null], points: [null, null, null], run: { bank: 1000 } });
  const placed = { ...open, version: 3, resolved: [true, false, false], reveals: [{ correctAnswerIndex: 1 }, null, null], run: { bank: 250, manual: true } };
  transport.act.mockResolvedValue({ attempt: placed, feedback: null, stale: true });
  transport.open.mockResolvedValue({ attempt: { ...placed, version: 4, index: 1, items: [question(0), question(1), null] } });
  const onComplete = money(open);
  await betAllOn(0);
  await wait(6_000);
  expect(transport.open).toHaveBeenLastCalledWith("a", 1, expect.any(Function));
  expect(screen.getByText("Robot question 1?")).toBeInTheDocument();
  expect(document.body).toHaveTextContent("250");
  expect(screen.queryByText(/^over/)).toBeNull();
  expect(onComplete).not.toHaveBeenCalled();
});

it("Money Drop: the server's own time-out still ends the run with its score", async () => {
  const open = view({ challengeType: "moneyDrop", itemCount: 2, items: [question(0), null], run: { bank: 1000 } });
  transport.act.mockResolvedValue({ attempt: { ...open, version: 2, state: "finished", resolved: [true, false], reveals: [{ correctAnswerIndex: 1 }, null], run: { bank: 1000 }, result: result(0) }, feedback: null, stale: true });
  const onComplete = money(open);
  await betAllOn(0);
  await wait(6_000);
  fireEvent.click(screen.getByText(/^over/));
  expect(onComplete.mock.calls[0]![0]).toBe(0);
});

it("Countdown: no result before the server has the last list over; its own count is shown", async () => {
  const list = { id: "r1", category: "Invented", prompt: "Robot clubs", found: ["Bolt FC"] };
  const open = view({ challengeType: "countdown", index: 1, items: [list, list], resolved: [true, false], points: [1, null] });
  transport.act.mockRejectedValue(new Error("offline"));
  transport.get.mockRejectedValue(new Error("offline"));
  render(<CountdownGame session={{ challengeType: "countdown", title: "Countdown", secondsPerRound: 5, roundCount: 2, rounds: [], attempt: open } as never} onBack={vi.fn()} onComplete={vi.fn()} practice />);
  await wait(66_000);
  await wait(8_000);
  expect(screen.queryByText(/^over/)).toBeNull();
  const full = { ...list, found: ["Bolt FC", "Gear United", "Nut City"] };
  transport.act.mockResolvedValue({ attempt: { ...open, version: 9, state: "finished", items: [list, full], resolved: [true, true], result: result(4) }, feedback: null, stale: true });
  fireEvent.click(screen.getByRole("button", { name: /try again/i }));
  await wait(20);
  expect(screen.getByText("over 4")).toBeInTheDocument();
});

it("Missing XI: See results waits for the server to have the last squad", async () => {
  const squad = { id: "s", team: "Bolt FC", formation: "1-1", slots: [{ id: "a", row: 0, col: 0, position: "GK", nationality: null, imageUrl: null, name: "" }, { id: "b", row: 1, col: 0, position: "ST", nationality: null, imageUrl: null, name: "" }], claimed: [], misses: 0 };
  const open = view({ challengeType: "missingXi", itemCount: 1, items: [squad], resolved: [false], reveals: [null], points: [null] });
  let answer: (value: unknown) => void = () => {};
  transport.act.mockReturnValue(new Promise((resolve) => { answer = resolve; }));
  render(<MissingXiSoloGame session={{ challengeType: "missingXi", title: "Missing XI", secondsPerSquad: 90, squads: [], attempt: open } as never} onBack={vi.fn()} onComplete={vi.fn()} practice />);
  fireEvent.click(screen.getByText(/skip/i));
  fireEvent.click(screen.getByText(/results/i));
  await wait(20);
  expect(screen.queryByText(/^over/)).toBeNull();
  answer({ attempt: { ...open, version: 2, state: "finished", resolved: [true], result: result(0) }, feedback: null });
  await wait(20);
  expect(screen.getByText("over 0")).toBeInTheDocument();
});

it("Money Drop: pressing Next again while the question is on its way does not end the run", async () => {
  const open = view({ challengeType: "moneyDrop", itemCount: 3, items: [question(0), null, null], resolved: [false, false, false], reveals: [null, null, null], points: [null, null, null], run: { bank: 1000 } });
  const placed = { ...open, version: 3, resolved: [true, false, false], reveals: [{ correctAnswerIndex: 1 }, null, null], run: { bank: 250, manual: true } };
  transport.act.mockResolvedValue({ attempt: placed, feedback: null, stale: true });
  let serve: (value: unknown) => void = () => {};
  transport.open.mockReturnValue(new Promise((resolve) => { serve = resolve; }));
  money(open);
  await betAllOn(0);
  await wait(2_100);
  const button = screen.getByRole("button", { name: /next|results/i });
  fireEvent.click(button);
  fireEvent.click(button);
  await wait(3_000);
  expect(screen.queryByText(/^over/)).toBeNull();
  serve({ attempt: { ...placed, version: 4, index: 1, items: [question(0), question(1), null] } });
  await wait(20);
  expect(screen.getByText("Robot question 1?")).toBeInTheDocument();
});

it("a game that was left opens nothing more", async () => {
  const open = view({ challengeType: "moneyDrop", itemCount: 2, items: [question(0), null], run: { bank: 1000 } });
  transport.act.mockResolvedValue({ attempt: { ...open, version: 3, resolved: [true, false], reveals: [{ correctAnswerIndex: 0 }, null], run: { bank: 1000, manual: true } }, feedback: null, stale: true });
  money(open);
  transport.open.mockClear();
  await betAllOn(0);
  cleanup();
  await wait(8_000);
  expect(transport.open).not.toHaveBeenCalled();
});

it("Money Drop: a hand-in that keeps getting lost is repeated calmly until the server has the question over", async () => {
  const open = view({ challengeType: "moneyDrop", itemCount: 2, items: [question(0), null], remainingMs: 2_000, run: { bank: 1000 } });
  const lost = async () => { await new Promise((resolve) => setTimeout(resolve, 100)); return { attempt: { ...open, version: 2 }, feedback: null, stale: true }; };
  transport.act.mockImplementation(lost);
  money(open);
  // In small steps: the screen has to draw between the hand-in and its refusal, as in a browser.
  for (let i = 0; i < 200; i += 1) await wait(40);
  expect(transport.act).toHaveBeenCalledTimes(3);
  transport.act.mockResolvedValue({ attempt: { ...open, version: 3, state: "finished", resolved: [true, false], reveals: [{ correctAnswerIndex: 1 }, null], result: result(0) }, feedback: null, stale: true });
  for (let i = 0; i < 250; i += 1) await wait(40);
  expect(screen.getByText(/^over/)).toBeInTheDocument();
});

const squadOf = (id: string, team: string, claimed: string[] = []) => ({ id, team, formation: "1-1", slots: [{ id: `${id}a`, row: 0, col: 0, position: "GK", nationality: null, imageUrl: null, name: "" }, { id: `${id}b`, row: 1, col: 0, position: "ST", nationality: null, imageUrl: null, name: "" }], claimed, misses: 0 });
const xi = (attempt: DailyAttemptView) => render(<MissingXiSoloGame session={{ challengeType: "missingXi", title: "Missing XI", secondsPerSquad: 90, squads: [], attempt } as never} onBack={vi.fn()} onComplete={vi.fn()} practice />);
const nameLast = () => {
  fireEvent.click(screen.getAllByRole("button").find((button) => /ST/.test(button.textContent ?? ""))!);
  const input = screen.getByRole("textbox");
  fireEvent.change(input, { target: { value: "Bolt" } });
  fireEvent.keyDown(input, { key: "Enter" });
  const send = screen.queryByRole("button", { name: /submit/i });
  if (send && transport.act.mock.calls.length === 0) fireEvent.click(send);
};

it("the clock starts with the first item, and the item is asked for until it is here", async () => {
  const list = { id: "r1", category: "Invented", prompt: "Robot clubs", found: [] };
  const open = view({ challengeType: "countdown", index: -1, remainingMs: null });
  transport.open.mockRejectedValue(new Error("offline"));
  render(<CountdownGame session={{ challengeType: "countdown", title: "Countdown", secondsPerRound: 5, roundCount: 2, rounds: [], attempt: open } as never} onBack={vi.fn()} onComplete={vi.fn()} practice />);
  for (let i = 0; i < 30; i += 1) await wait(1_000);
  transport.open.mockResolvedValue({ attempt: { ...open, version: 2, index: 0, items: [list, null] } });
  for (let i = 0; i < 8 && !screen.queryByText("Robot clubs"); i += 1) await wait(1_000);
  expect(screen.getByText("Robot clubs")).toBeInTheDocument();
  await wait(2_000);
  expect(transport.act).not.toHaveBeenCalled();
});

it("Missing XI: a perfect squad whose next one did not come gets its button", async () => {
  const first = squadOf("s", "Bolt FC", ["sa"]);
  const open = view({ challengeType: "missingXi", items: [first, null] });
  const complete = { ...open, version: 2, items: [{ ...first, claimed: ["sa", "sb"] }, null], resolved: [true, false] };
  transport.act.mockResolvedValue({ attempt: complete, feedback: { ok: true, slotId: "sb", name: "Bolt" } });
  transport.open.mockRejectedValue(new Error("offline"));
  xi(open);
  nameLast();
  await wait(1_000);
  expect(screen.queryByRole("button", { name: /next/i })).toBeNull();
  await wait(8_000);
  transport.open.mockResolvedValue({ attempt: { ...complete, version: 3, index: 1, items: [complete.items[0], squadOf("t", "Gear United")] } });
  fireEvent.click(screen.getByRole("button", { name: /next/i }));
  await wait(20);
  expect(screen.getByText("Gear United")).toBeInTheDocument();
});

it("Missing XI: a name that turns out right after a skip does not roll on twice", async () => {
  const first = squadOf("s", "Bolt FC", ["sa"]);
  const second = squadOf("t", "Gear United");
  const open = view({ challengeType: "missingXi", items: [first, null] });
  const complete = { ...open, version: 2, items: [{ ...first, claimed: ["sa", "sb"] }, null], resolved: [true, false] };
  let verdict: (value: unknown) => void = () => {};
  transport.act.mockReturnValue(new Promise((resolve) => { verdict = resolve; }));
  transport.open.mockResolvedValue({ attempt: { ...complete, version: 3, index: 1, items: [complete.items[0], second] } });
  xi(open);
  nameLast();
  fireEvent.click(screen.getByText(/skip/i));
  fireEvent.click(screen.getByRole("button", { name: /next/i }));
  verdict({ attempt: complete, feedback: { ok: true, slotId: "sb", name: "Bolt" } });
  await wait(20);
  expect(screen.getByText("Gear United")).toBeInTheDocument();
  await wait(5_000);
  expect(transport.open).toHaveBeenCalledTimes(1);
});

it("Money Drop: a question whose time ran out before it got here ends the run with the server's score", async () => {
  const open = view({ challengeType: "moneyDrop", items: [question(0), null], run: { bank: 1000 } });
  const won = { ...open, version: 2, resolved: [true, false], reveals: [{ correctAnswerIndex: 0 }, null], run: { bank: 1000, manual: true } };
  transport.act.mockResolvedValue({ attempt: won, feedback: { kept: 1000, correctAnswerIndex: 0 } });
  transport.open.mockResolvedValue({ attempt: { ...won, version: 3, state: "finished", index: 1, items: [question(0), question(1)], resolved: [true, true], result: result(1000) } });
  const onComplete = money(open);
  await betAllOn(0);
  await wait(3_000);
  fireEvent.click(screen.getByRole("button", { name: /next|results/i }));
  await wait(20);
  fireEvent.click(screen.getByText(/^over/));
  expect(onComplete.mock.calls[0]![0]).toBe(1000);
});

it("Money Drop: Change on a question another tab has played goes on with the bank the server has", async () => {
  const open = view({ challengeType: "moneyDrop", itemCount: 3, items: [question(0), null, null], resolved: [false, false, false], reveals: [null, null, null], points: [null, null, null], run: { bank: 1000 } });
  const placed = { ...open, version: 3, resolved: [true, false, false], run: { bank: 250, manual: true } };
  transport.act.mockResolvedValue({ attempt: placed, feedback: null, stale: true });
  transport.open.mockResolvedValue({ attempt: { ...placed, version: 4, index: 1, items: [question(0), question(1), null] } });
  money(open);
  fireEvent.click(screen.getByRole("button", { name: /change|skip|new question/i }));
  await wait(20);
  expect(screen.getByText("Robot question 1?")).toBeInTheDocument();
  expect(document.body).toHaveTextContent("250");
});

it("Money Drop: a hand-in that did not get through is sent again once there is a connection", async () => {
  const open = view({ challengeType: "moneyDrop", items: [question(0), null], remainingMs: 2_000, run: { bank: 1000 } });
  transport.act.mockRejectedValue(new Error("offline"));
  transport.get.mockRejectedValue(new Error("offline"));
  money(open);
  for (let i = 0; i < 34; i += 1) await wait(100);
  // Once more while the server still takes it, then every few seconds.
  expect(transport.act).toHaveBeenCalledTimes(2);
  transport.act.mockResolvedValue({ attempt: { ...open, version: 2, state: "finished", resolved: [true, false], reveals: [{ correctAnswerIndex: 1 }, null], result: result(0) }, feedback: null, stale: true });
  for (let i = 0; i < 120; i += 1) await wait(100);
  expect(screen.getByText(/^over/)).toBeInTheDocument();
});

it("an item whose answer got lost starts with the time the server still gives it", async () => {
  const open = view({ challengeType: "moneyDrop", index: -1, remainingMs: null, run: { bank: 1000 } });
  transport.open.mockRejectedValueOnce(new Error("lost")).mockResolvedValue({ attempt: { ...open, version: 2, index: 0, items: [question(0), null], remainingMs: 5_000 } });
  transport.act.mockReturnValue(new Promise(() => {}));
  money(open);
  await wait(700);
  expect(screen.getByText("Robot question 0?")).toBeInTheDocument();
  for (let i = 0; i < 45; i += 1) await wait(100);
  expect(transport.act).not.toHaveBeenCalled();
  for (let i = 0; i < 10; i += 1) await wait(100);
  expect(transport.act).toHaveBeenCalledTimes(1);
});

it("Money Drop: the right answer handed in too late is not shown as a win", async () => {
  const open = view({ challengeType: "moneyDrop", items: [question(0), null], run: { bank: 1000 } });
  transport.act.mockResolvedValue({ attempt: { ...open, version: 2, state: "finished", resolved: [true, false], reveals: [{ correctAnswerIndex: 0 }, null], result: result(1000), run: { bank: 1000 } }, feedback: null, stale: true });
  money(open);
  await betAllOn(0);
  await wait(2_100);
  expect(document.body.textContent).not.toMatch(/saved/i);
  await wait(4_000);
  expect(screen.getByText(/^over/)).toBeInTheDocument();
});

it("Countdown: a guess that comes back after its list is over leaves the next one empty", async () => {
  const list = (id: string, prompt: string, found: string[] = []) => ({ id, category: "Invented", prompt, found });
  const open = view({ challengeType: "countdown", items: [list("r1", "Robot clubs", ["Bolt FC"]), null], remainingMs: 5_000 });
  const over = { ...open, version: 2, resolved: [true, false], reveals: [{ answerGroups: [] }, null] };
  let late: (value: unknown) => void = () => {};
  transport.act.mockResolvedValueOnce({ attempt: over, feedback: null }).mockReturnValue(new Promise((resolve) => { late = resolve; }));
  transport.open.mockResolvedValue({ attempt: { ...over, version: 3, index: 1, items: [over.items[0], list("r2", "Robot cities")], remainingMs: 60_000 } });
  render(<CountdownGame session={{ challengeType: "countdown", title: "Countdown", secondsPerRound: 60, roundCount: 2, rounds: [], attempt: open } as never} onBack={vi.fn()} onComplete={vi.fn()} practice />);
  fireEvent.click(screen.getByRole("button", { name: /skip|next/i }));
  fireEvent.change(screen.getByRole("textbox"), { target: { value: "Gear United" } });
  await wait(400);
  late({ attempt: over, feedback: null, stale: true });
  for (let i = 0; i < 30; i += 1) await wait(100);
  expect(screen.getByText("Robot cities")).toBeInTheDocument();
  expect(screen.queryByText("Bolt FC")).toBeNull();
});

it("the clock counts from when the item was asked for, not from when a slow answer came", async () => {
  const open = view({ challengeType: "moneyDrop", index: -1, remainingMs: null, run: { bank: 1000 } });
  transport.open.mockImplementation(async (_id: string, _index: number, onSent: () => void) => { onSent(); await new Promise((resolve) => setTimeout(resolve, 5_000)); return { attempt: { ...open, version: 2, index: 0, items: [question(0), null], remainingMs: 10_000 } }; });
  transport.act.mockReturnValue(new Promise(() => {}));
  money(open);
  for (let i = 0; i < 97; i += 1) await wait(100);
  expect(transport.act).not.toHaveBeenCalled();
  for (let i = 0; i < 6; i += 1) await wait(100);
  expect(transport.act).toHaveBeenCalledTimes(1);
});

it("Countdown: a list that was over before it got here goes on at once", async () => {
  const list = (id: string, prompt: string) => ({ id, category: "Invented", prompt, found: [] });
  const open = view({ challengeType: "countdown", index: -1, remainingMs: null });
  const late = { ...open, version: 2, index: 0, items: [list("r1", "Robot clubs"), null], resolved: [true, false], reveals: [{ answerGroups: [] }, null] };
  transport.open.mockResolvedValueOnce({ attempt: late }).mockResolvedValue({ attempt: { ...late, version: 3, index: 1, items: [late.items[0], list("r2", "Robot cities")], remainingMs: 30_000 } });
  render(<CountdownGame session={{ challengeType: "countdown", title: "Countdown", secondsPerRound: 30, roundCount: 2, rounds: [], attempt: open } as never} onBack={vi.fn()} onComplete={vi.fn()} practice />);
  for (let i = 0; i < 40; i += 1) await wait(100);
  expect(screen.getByText("Robot cities")).toBeInTheDocument();
});

it("the time a session takes to be looked up is not taken off the question", async () => {
  const open = view({ challengeType: "moneyDrop", index: -1, remainingMs: null, run: { bank: 1000 } });
  transport.open.mockImplementation(async (_id: string, _index: number, onSent: () => void) => { await new Promise((resolve) => setTimeout(resolve, 5_000)); onSent(); return { attempt: { ...open, version: 2, index: 0, items: [question(0), null], remainingMs: 10_000 } }; });
  transport.act.mockReturnValue(new Promise(() => {}));
  money(open);
  for (let i = 0; i < 145; i += 1) await wait(100);
  expect(transport.act).not.toHaveBeenCalled();
});

it("Money Drop: a Skip that never got there leaves the same question, with 50/50 as it was", async () => {
  const open = view({ challengeType: "moneyDrop", itemCount: 3, items: [{ ...question(0), hiddenAnswers: [2, 3] }, null, null], resolved: [false, false, false], reveals: [null, null, null], points: [null, null, null], run: { bank: 1000, fiftyUsed: true } });
  transport.act.mockRejectedValue(new Error("offline"));
  transport.get.mockRejectedValue(new Error("offline"));
  money(open);
  const options = () => screen.getAllByText(/allHere|All here/i).length;
  expect(options()).toBe(2);
  fireEvent.click(screen.getByRole("button", { name: /skip/i }));
  await wait(7_000);
  expect(screen.queryByText("Robot question 0?")).toBeNull();
  transport.get.mockResolvedValue({ attempt: { ...open, version: 2 } });
  await wait(3_100);
  expect(screen.getByText("Robot question 0?")).toBeInTheDocument();
  expect(options()).toBe(2);
  expect(screen.getByRole("button", { name: /skip/i })).toBeInTheDocument();
});

it("Money Drop: a Skip whose answer got lost goes on to the next question", async () => {
  const open = view({ challengeType: "moneyDrop", itemCount: 3, items: [question(0), null, null], resolved: [false, false, false], reveals: [null, null, null], points: [null, null, null], run: { bank: 1000 } });
  const skipped = { ...open, version: 2, resolved: [true, false, false], run: { bank: 1000, changeUsed: true } };
  transport.act.mockRejectedValue(new Error("lost"));
  transport.get.mockRejectedValueOnce(new Error("lost")).mockResolvedValue({ attempt: skipped });
  transport.open.mockResolvedValue({ attempt: { ...skipped, version: 3, index: 1, items: [question(0), question(1), null] } });
  money(open);
  fireEvent.click(screen.getByRole("button", { name: /skip/i }));
  for (let i = 0; i < 35; i += 1) await wait(100);
  expect(screen.getByText("Robot question 1?")).toBeInTheDocument();
  expect(document.body).toHaveTextContent("1,000");
});

/** The first asking is lost after it reached the server; the second one's answer takes `slow` ms to come back. */
const slowSecondAnswer = (open: DailyAttemptView, limit: number, slow: number) => {
  let started = 0;
  const served = () => ({ attempt: { ...open, version: 2, index: 0, items: [question(0), null], remainingMs: Math.max(0, limit - (Date.now() - started)) } });
  transport.open
    .mockImplementationOnce(async (_id: string, _index: number, onSent: () => void) => { onSent(); started = Date.now(); throw new Error("lost"); })
    .mockImplementation(async (_id: string, _index: number, onSent: () => void) => { onSent(); const answer = served(); await new Promise((resolve) => setTimeout(resolve, slow)); return answer; });
  return { served, left: () => limit - (Date.now() - started) };
};

it("asked again over a slow line, a second look gives the question the time it really has", async () => {
  const open = view({ challengeType: "moneyDrop", index: -1, remainingMs: null, run: { bank: 1000 } });
  // The way there is the slow one: counted from the asking alone, two seconds would be all that is left.
  transport.open.mockImplementation(async (_id: string, _index: number, onSent: () => void) => { onSent(); await new Promise((resolve) => setTimeout(resolve, 5_000)); return { attempt: { ...open, version: 2, index: 0, items: [question(0), null], remainingMs: 7_000 } }; });
  transport.get.mockImplementation(async (_id: string, onSent: () => void) => { onSent(); return { attempt: { ...open, version: 2, index: 0, items: [question(0), null], remainingMs: 7_000 } }; });
  transport.act.mockReturnValue(new Promise(() => {}));
  money(open);
  for (let i = 0; i < 115; i += 1) await wait(100);
  expect(screen.getByText("Robot question 0?")).toBeInTheDocument();
  expect(transport.act).not.toHaveBeenCalled();
  for (let i = 0; i < 10; i += 1) await wait(100);
  expect(transport.act).toHaveBeenCalledTimes(1);
});

it("an ordinary answer takes nothing off the clock", async () => {
  const open = view({ challengeType: "moneyDrop", index: -1, remainingMs: null, run: { bank: 1000 } });
  transport.open.mockImplementation(async (_id: string, _index: number, onSent: () => void) => { onSent(); await new Promise((resolve) => setTimeout(resolve, 900)); return { attempt: { ...open, version: 2, index: 0, items: [question(0), null], remainingMs: 5_000 } }; });
  transport.act.mockReturnValue(new Promise(() => {}));
  money(open);
  for (let i = 0; i < 57; i += 1) await wait(100);
  expect(transport.act).not.toHaveBeenCalled();
  for (let i = 0; i < 6; i += 1) await wait(100);
  expect(transport.act).toHaveBeenCalledTimes(1);
  expect(transport.get).not.toHaveBeenCalled();
});

it("a slow answer never lets the clock hand in too late, second look or not", async () => {
  const open = view({ challengeType: "moneyDrop", index: -1, remainingMs: null, run: { bank: 1000 } });
  const { left } = slowSecondAnswer(open, 30_000, 10_000);
  let leftAtHandIn = NaN;
  transport.act.mockImplementation(() => { leftAtHandIn = left(); return new Promise(() => {}); });
  money(open);
  for (let i = 0; i < 400; i += 1) await wait(100);
  expect(transport.act).toHaveBeenCalledTimes(1);
  expect(leftAtHandIn).toBeGreaterThanOrEqual(-300);
});

it("Money Drop: a 50/50 that answers after Skip hides nothing on the next question", async () => {
  const open = view({ challengeType: "moneyDrop", itemCount: 3, items: [question(0), null, null], resolved: [false, false, false], reveals: [null, null, null], points: [null, null, null], run: { bank: 1000 } });
  const halved = { ...open, version: 2, items: [{ ...question(0), hiddenAnswers: [0, 1] }, null, null], run: { bank: 1000, fiftyUsed: true } };
  let answer: (value: unknown) => void = () => {};
  transport.act
    .mockReturnValueOnce(new Promise((resolve) => { answer = resolve; }))
    .mockResolvedValue({ attempt: { ...halved, version: 3, resolved: [true, false, false], run: { bank: 1000, fiftyUsed: true, changeUsed: true } }, feedback: null, stale: true });
  transport.open.mockResolvedValue({ attempt: { ...halved, version: 4, index: 1, items: [halved.items[0], question(1), null], resolved: [true, false, false] } });
  money(open);
  fireEvent.click(screen.getByRole("button", { name: /50/ }));
  fireEvent.click(screen.getByRole("button", { name: /skip/i }));
  await wait(50);
  answer({ attempt: halved, feedback: { hidden: [0, 1] } });
  await wait(200);
  expect(screen.getByText("Robot question 1?")).toBeInTheDocument();
  // (A used lifeline is struck through too.)
  expect([...document.querySelectorAll(".line-through")].filter((el) => question(1).options.includes(el.textContent ?? ""))).toHaveLength(0);
});

it("the other dailies stop asking for the first item after a few tries, as they always did", async () => {
  const open = view({ challengeType: "trueFalse", index: -1, remainingMs: null });
  transport.open.mockRejectedValue(new Error("offline"));
  renderHook(() => useDailyAttempt({ attempt: open }));
  for (let i = 0; i < 60; i += 1) await wait(1_000);
  expect(transport.open).toHaveBeenCalledTimes(4);
});

it("Money Drop: the next question keeps the 50/50 another tab used on it", async () => {
  const open = view({ challengeType: "moneyDrop", itemCount: 3, items: [question(0), null, null], resolved: [false, false, false], reveals: [null, null, null], points: [null, null, null], run: { bank: 1000 } });
  const placed = { ...open, version: 3, resolved: [true, false, false], reveals: [{ correctAnswerIndex: 0 }, null, null], run: { bank: 1000, manual: true } };
  transport.act.mockResolvedValue({ attempt: placed, feedback: { kept: 1000, correctAnswerIndex: 0 } });
  transport.open.mockResolvedValue({ attempt: { ...placed, version: 5, index: 1, items: [question(0), { ...question(1), hiddenAnswers: [1, 2] }, null], run: { bank: 1000, manual: true, fiftyUsed: true } } });
  money(open);
  await betAllOn(0);
  await wait(6_000);
  fireEvent.click(screen.getByRole("button", { name: /next question/i }));
  await wait(50);
  expect([...document.querySelectorAll(".line-through")].map((el) => el.textContent)).toEqual(expect.arrayContaining(["Gear United", "Nut City"]));
});

it("Money Drop: an idle second tab does not open the next question for the one who plays", async () => {
  const open = view({ challengeType: "moneyDrop", itemCount: 3, items: [question(0), null, null], resolved: [false, false, false], reveals: [null, null, null], points: [null, null, null], remainingMs: 2_000, run: { bank: 1000 } });
  transport.act.mockResolvedValue({ attempt: { ...open, version: 3, resolved: [true, false, false], reveals: [{ correctAnswerIndex: 0 }, null, null], run: { bank: 1000, manual: true } }, feedback: null, stale: true });
  money(open);
  for (let i = 0; i < 200; i += 1) await wait(100);
  expect(transport.open).not.toHaveBeenCalled();
  expect(screen.getByRole("button", { name: /next question/i })).toBeInTheDocument();
});

it("Money Drop: a failed press of the player's leaves the clock its own quick second try", async () => {
  const open = view({ challengeType: "moneyDrop", itemCount: 2, items: [question(0), null], remainingMs: 3_000, run: { bank: 1000 } });
  transport.act.mockRejectedValue(new Error("lost"));
  transport.get.mockResolvedValueOnce({ attempt: { ...open, version: 2 } }).mockRejectedValue(new Error("lost"));
  money(open);
  await betAllOn(0);
  expect(transport.act).toHaveBeenCalledTimes(1);
  for (let i = 0; i < 42; i += 1) await wait(100);
  expect(transport.act).toHaveBeenCalledTimes(3);
});

it("the other dailies get a slow item at once, without a second look", async () => {
  const open = view({ challengeType: "statSniper", index: -1, remainingMs: null });
  transport.open.mockImplementation(async (_id: string, _index: number, onSent: () => void) => { onSent(); await new Promise((resolve) => setTimeout(resolve, 1_100)); return { attempt: { ...open, version: 2, index: 0, items: [question(0), null], remainingMs: 8_900 } }; });
  const { result: hook } = renderHook(() => useDailyAttempt({ attempt: open }));
  await wait(1_150);
  expect(hook.current!.item(0)).not.toBeNull();
  expect(transport.get).not.toHaveBeenCalled();
});

it("Money Drop: a Skip that got lost brings the question back with no more time than it has", async () => {
  const open = view({ challengeType: "moneyDrop", itemCount: 3, items: [question(0), null, null], resolved: [false, false, false], reveals: [null, null, null], points: [null, null, null], remainingMs: 8_000, run: { bank: 1000 } });
  const started = Date.now();
  transport.act.mockRejectedValueOnce(new Error("lost")).mockReturnValue(new Promise(() => {}));
  // It looks at once, and the answer takes three seconds to come back.
  transport.get.mockImplementation(async (_id: string, onSent: () => void) => { onSent(); const remainingMs = 8_000 - (Date.now() - started); await new Promise((resolve) => setTimeout(resolve, 3_000)); return { attempt: { ...open, version: 2, remainingMs } }; });
  money(open);
  fireEvent.click(screen.getByRole("button", { name: /skip/i }));
  for (let i = 0; i < 32; i += 1) await wait(100);
  expect(screen.getByText("Robot question 0?")).toBeInTheDocument();
  for (let i = 0; i < 51; i += 1) await wait(100);
  expect(transport.act).toHaveBeenCalledTimes(2);
  expect(transport.act).toHaveBeenLastCalledWith("a", expect.objectContaining({ action: expect.objectContaining({ type: "bet", auto: true }) }));
});

it("Countdown: lists finished in another tab all count in the review", async () => {
  const list = (id: string, prompt: string, found: string[] = []) => ({ id, category: "Invented", prompt, found });
  const open = view({ challengeType: "countdown", items: [list("r1", "Robot clubs"), null] });
  const over = { ...open, version: 5, state: "finished" as const, index: 1, items: [list("r1", "Robot clubs", ["Bolt FC"]), list("r2", "Robot cities", ["Cogville"])], resolved: [true, true], reveals: [{ answerGroups: [{ display: "Bolt FC" }] }, { answerGroups: [{ display: "Cogville" }] }], result: null };
  transport.act.mockResolvedValue({ attempt: over, feedback: null, stale: true });
  render(<CountdownGame session={{ challengeType: "countdown", title: "Countdown", secondsPerRound: 60, roundCount: 2, rounds: [], attempt: open } as never} onBack={vi.fn()} onComplete={vi.fn()} practice />);
  fireEvent.click(screen.getByTestId("daily-countdown-skip"));
  await wait(50);
  expect(screen.getByText("over 2")).toBeInTheDocument();
});

it("Missing XI: after a right name whose verdict got lost, the cursor goes on to the next empty shirt", async () => {
  const first = squadOf("s", "Bolt FC");
  const open = view({ challengeType: "missingXi", items: [first, null] });
  transport.act.mockResolvedValueOnce({ attempt: { ...open, version: 2, items: [{ ...first, claimed: ["sb"] }, null] }, feedback: null, stale: true }).mockReturnValue(new Promise(() => {}));
  xi(open);
  nameLast();
  await wait(50);
  const input = screen.getByRole("textbox");
  fireEvent.change(input, { target: { value: "Gear" } });
  fireEvent.keyDown(input, { key: "Enter" });
  if (transport.act.mock.calls.length === 1) fireEvent.click(screen.getByRole("button", { name: /submit/i }));
  await wait(20);
  expect(transport.act).toHaveBeenLastCalledWith("a", expect.objectContaining({ action: { type: "name", slotId: "sa", text: "Gear" } }));
});
