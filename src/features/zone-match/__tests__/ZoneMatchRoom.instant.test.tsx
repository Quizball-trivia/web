import { cloneElement } from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { MatchState } from "../zoneMatch.machine";
import { ZoneMatchBoard, type ZoneMatchServerView } from "../ZoneMatchRoom";
import { answerTag } from "../zoneMatch.instant";
import { LATE_ANSWER_MS } from "../zoneMatch.machine";
import { __resetRealtimeConnectionHealthForTests, markRealtimeConnected, markRealtimeDisconnected, markRealtimePingMissed, markRealtimePingSent, recordRealtimeRtt } from "@/lib/realtime/connection-health";

vi.mock("@/lib/realtime/connection-health", async (original) => ({ ...(await original<object>()), useRealtimeConnectionHealth: () => ({ phase: "connected" }) }));
const trackEvent = vi.hoisted(() => vi.fn());
vi.mock("@/lib/posthog", async (original) => ({ ...(await original<object>()), trackEvent }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/features/online-kit/useRankStakes", () => ({ useRankStakes: () => null }));
vi.mock("@/lib/sounds/gameSounds", async (importOriginal) => ({ ...(await importOriginal<object>()), isMuted: () => false, playBgm: vi.fn(), stopBgm: vi.fn(), toggleMute: () => true }));
vi.mock("../zoneMatch.replay", () => ({ noteGoal: vi.fn(), goalsOf: () => [] }));
vi.mock("../ZoneMatchStage", () => ({
  ZoneMatchStage: ({ state, onAnswer }: { state: MatchState; onAnswer: (i: number, id: string) => void }) => (
    <><p data-testid="shown">{`${state.mcq!.answers.player ?? "-"}:${state.mcq!.mine ?? "-"}`}</p>
      {[0, 1].map((i) => <button key={i} type="button" onClick={() => onAnswer(i, "q7")}>{`option ${i}`}</button>)}</>
  ),
}));

const NOW = 1_000_000;
const RIGHT = 1;
const seat = (n: number) => ({ userId: `u${n}`, seat: n, slot: n, username: `P${n}`, avatarUrl: null, avatarCustomization: null, isGuest: false, connected: true, active: true, ready: true });
const held = new Set<string>();
const lost = { now: false };
const room = {
  rival: { touch: null, typing: null, answered: null, guessed: null }, signal: vi.fn(),
  leave: vi.fn(), nowMs: () => Date.now(), resendRetained: vi.fn(), isSlotBusy: () => !lost.now, isSlotPending: (slot: string) => held.has(slot),
  send: vi.fn((c: { type: string; key: number; index: number }) => { held.add(`answer:${c.key}:${c.index}`); }),
};
const board = (deadline: number, advanceAt: number | null = null, squeeze = 0, checkField = "tapCheck") => (
  <ZoneMatchBoard snapshot={{ matchId: "m1", me: { userId: "u0" }, seats: [seat(0), seat(1)] } as never} room={room as never} error={null}
    view={{ phase: "match", you: 0, idleForfeitAt: null, loadoutIn: { you: true, them: true }, [checkField]: { key: 7, salt: "s", tag: answerTag("s", RIGHT) },
      match: { stage: "play", round: 3, battleStep: "mcq", advanceAt, numeric: null, deck: { player: [], opponent: [] }, choice: {}, played: { player: [], opponent: [] },
        mcq: { key: 7, startedAt: NOW, deadline, squeeze: { player: squeeze, opponent: 0 }, question: { id: "q7", correctIndex: -1 }, answers: { player: null, opponent: null }, firstMiss: { player: null, opponent: null }, hidden: { player: [], opponent: [] } } } } as unknown as ZoneMatchServerView} />
);
const shown = () => screen.getByTestId("shown").textContent;
const tap = (i: number) => fireEvent.click(screen.getByText(`option ${i}`));

describe("an answer in Kick Off, before the server has replied", () => {
  beforeEach(() => { vi.useFakeTimers({ now: NOW }); held.clear(); lost.now = false; __resetRealtimeConnectionHealthForTests(); markRealtimeConnected(); room.send.mockClear(); room.resendRetained.mockReset(); });
  afterEach(() => vi.useRealTimers());

  it.each([["tapCheck", "now"], ["answerCheck", "before the reading time"]])("shows right or wrong at once (%s, servers %s)", (field) => {
    render(board(NOW + 10_000, null, 0, field));
    tap(RIGHT);
    expect(shown()).toBe("1:correct");
    expect(room.send).toHaveBeenCalledWith({ type: "answer", key: 7, index: 1 });
  });

  it("the first tap stands however long the reply takes; a second changes and sends nothing", () => {
    render(board(NOW + 12_000));
    tap(0);
    act(() => { vi.advanceTimersByTime(6_000); });
    tap(RIGHT);
    expect(shown()).toBe("0:wrong");
    expect(room.send).toHaveBeenCalledTimes(1);
  });

  it("an answer whose reply never came is sent again by itself, with a pause even when every try fails at once", () => {
    render(board(NOW + 60_000));
    tap(0);
    act(() => { vi.advanceTimersByTime(4_000); });
    expect(room.resendRetained).not.toHaveBeenCalled();
    // The connection gave up waiting; from here each try is busy for a moment and comes straight back as an error.
    lost.now = true;
    const tries: number[] = [];
    room.resendRetained.mockImplementation(() => { tries.push(performance.now()); lost.now = false; window.setTimeout(() => { lost.now = true; }, 50); });
    for (let i = 0; i < 200; i += 1) act(() => { vi.advanceTimersByTime(50); });
    expect(tries.length).toBeGreaterThanOrEqual(4);
    expect(tries.length).toBeLessThanOrEqual(7);
    expect(Math.min(...tries.slice(1).map((at, i) => at - tries[i]))).toBeGreaterThanOrEqual(1_500);
    expect(shown()).toBe("0:wrong");
  });

  it("tries more often as the question closes, and not after it has", () => {
    render(board(NOW + 6_000));
    tap(0);
    lost.now = true;
    const tries: number[] = [];
    room.resendRetained.mockImplementation(() => { tries.push(Date.now() - NOW); lost.now = false; window.setTimeout(() => { lost.now = true; }, 50); });
    for (let i = 0; i < 160; i += 1) act(() => { vi.advanceTimersByTime(50); });
    expect(tries.filter((at) => at > 4_900 && at < 6_000).length).toBeGreaterThanOrEqual(1);
    expect(tries.length).toBeLessThanOrEqual(9);
    expect(Math.max(...tries)).toBeLessThanOrEqual(6_100);
  });

  it("a refused tap lets go of the board", () => {
    render(board(NOW + 12_000));
    tap(0);
    held.clear();
    act(() => { vi.advanceTimersByTime(1_500); });
    expect(shown()).toBe("-:-");
  });

  it.each([40, 350, 590])("in the last second too, down to the last moment: the server still takes an answer tapped in time (%i ms there and back)", (rtt) => {
    recordRealtimeRtt(rtt, LATE_ANSWER_MS);
    render(board(NOW + 10, NOW + 10 + LATE_ANSWER_MS));
    tap(RIGHT);
    expect(shown()).toBe("1:correct");
  });

  it.each([
    ["a slow connection", LATE_ANSWER_MS, LATE_ANSWER_MS],
    ["an unmeasured connection", null, LATE_ANSWER_MS],
    ["a server without the late moment", 40, 0],
  ])("waits for the server's word when the answer may be too late: %s", (_, rtt, late) => {
    if (rtt !== null) recordRealtimeRtt(rtt, LATE_ANSWER_MS);
    render(board(NOW + 100, NOW + 100 + late));
    tap(RIGHT);
    expect(shown()).toBe("1:-");
  });

  it.each([
    ["the server on this connection is an older one, which takes no late answer", () => recordRealtimeRtt(40)],
    ["the connection is a new one, not yet measured", () => { recordRealtimeRtt(40, LATE_ANSWER_MS); markRealtimeConnected(); }],
    ["the connection has just become slow", () => { for (const ms of [40, 40, LATE_ANSWER_MS]) recordRealtimeRtt(ms, LATE_ANSWER_MS); }],
  ])("waits for the server's word when %s", (_, connection) => {
    connection();
    render(board(NOW + 100, NOW + 100 + LATE_ANSWER_MS));
    tap(RIGHT);
    expect(shown()).toBe("1:-");
  });

  it.each([
    ["a check just went unanswered", 1_100, () => { recordRealtimeRtt(40, LATE_ANSWER_MS); markRealtimePingMissed(); }],
    ["the connection is lost", 5_000, () => { recordRealtimeRtt(40, LATE_ANSWER_MS); markRealtimeDisconnected("transport close"); }],
    ["an older server is a long way off", 1_100, () => recordRealtimeRtt(2_000)],
    ["a check has been on its way for a while", 100, () => { recordRealtimeRtt(40, LATE_ANSWER_MS); markRealtimePingSent(); vi.advanceTimersByTime(LATE_ANSWER_MS); }],
    ["the last measurement is old", 100, () => { recordRealtimeRtt(40, LATE_ANSWER_MS); vi.advanceTimersByTime(11_000); }],
  ])("shows no colour of its own when %s", (_, left, connection) => {
    connection();
    const deadline = Date.now() + left;
    render(board(deadline, deadline + LATE_ANSWER_MS));
    tap(RIGHT);
    expect(shown()).toBe("1:-");
  });

  it("waits for the server's word when the connection has just gone quiet", () => {
    recordRealtimeRtt(40, LATE_ANSWER_MS);
    markRealtimePingMissed();
    render(board(NOW + 100, NOW + 100 + LATE_ANSWER_MS));
    tap(RIGHT);
    expect(shown()).toBe("1:-");
  });

  it("counts to your own shorter clock under Time Wasting", () => {
    recordRealtimeRtt(350, LATE_ANSWER_MS);
    const { unmount } = render(board(NOW + 5_100, NOW + 5_100 + LATE_ANSWER_MS, 5_000));
    tap(RIGHT);
    expect(shown()).toBe("1:correct");
    unmount();
    held.clear();
    recordRealtimeRtt(2_000, LATE_ANSWER_MS);
    render(board(NOW + 5_100, NOW + 5_100 + LATE_ANSWER_MS, 5_000));
    tap(RIGHT);
    expect(shown()).toBe("1:-");
  });

  it("a lost answer still goes out again after the clock, while the server takes it", () => {
    render(board(NOW + 300, NOW + 300 + LATE_ANSWER_MS));
    tap(RIGHT);
    lost.now = true;
    const tries: number[] = [];
    room.resendRetained.mockImplementation(() => { tries.push(Date.now() - NOW); });
    for (let i = 0; i < 60; i += 1) act(() => { vi.advanceTimersByTime(50); });
    expect(tries.some((at) => at > 300)).toBe(true);
    expect(Math.max(...tries)).toBeLessThanOrEqual(300 + LATE_ANSWER_MS);
  });

  it.each([
    ["counts the answer a returning connection sent again", [{ type: "answer", key: 7, index: RIGHT }], 1],
    ["counts it also when the reveal comes at the same moment", [{ type: "answer", key: 7, index: RIGHT }], 1, true],
    ["counts nothing when it sent nothing again (the server had already taken the answer)", [], 0],
    ["counts nothing for another command, or another question's answer", [{ type: "ban", categoryId: "c" }, { type: "answer", key: 6, index: RIGHT }], 0],
  ])("%s", (_, resentOnConnect, retries, atOnce = false) => {
    trackEvent.mockClear();
    vi.spyOn(Math, "random").mockReturnValue(0);
    const open = board(NOW + 6_000);
    const at = (resent: object[], step = "mcq") => {
      const { view } = open.props as { view: ZoneMatchServerView };
      return cloneElement(open, { room: { ...room, resentOnConnect: resent }, view: { ...view, match: { ...view.match, battleStep: step } } } as never);
    };
    const { rerender } = render(at([]));
    tap(RIGHT);
    if (!atOnce) rerender(at(resentOnConnect));
    rerender(at(resentOnConnect, "mcqReveal"));
    const traces = trackEvent.mock.calls.filter(([name]) => name === "kickoff_answer_trace");
    expect(traces.map(([, props]) => props.retries)).toEqual([retries]);
    vi.restoreAllMocks();
  });
});
