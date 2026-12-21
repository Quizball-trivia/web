import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { MatchState } from "../zoneMatch.machine";
import { ZoneMatchBoard, type ZoneMatchServerView } from "../ZoneMatchRoom";
import { answerTag } from "../zoneMatch.instant";

vi.mock("@/lib/realtime/connection-health", async (original) => ({ ...(await original<object>()), useRealtimeConnectionHealth: () => ({ phase: "connected" }) }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/features/online-kit/useRankStakes", () => ({ useRankStakes: () => null }));
vi.mock("@/lib/sounds/gameSounds", () => ({ isMuted: () => false, playBgm: vi.fn(), stopBgm: vi.fn(), toggleMute: () => true }));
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
  leave: vi.fn(), nowMs: () => Date.now(), resendRetained: vi.fn(), isSlotBusy: () => !lost.now, isSlotPending: (slot: string) => held.has(slot),
  send: vi.fn((c: { type: string; key: number; index: number }) => { held.add(`answer:${c.key}:${c.index}`); }),
};
const board = (deadline: number) => (
  <ZoneMatchBoard snapshot={{ matchId: "m1", seats: [seat(0), seat(1)] } as never} room={room as never} error={null}
    view={{ phase: "match", you: 0, idleForfeitAt: null, loadoutIn: { you: true, them: true }, answerCheck: { key: 7, salt: "s", tag: answerTag("s", RIGHT) },
      match: { stage: "play", round: 3, battleStep: "mcq", advanceAt: null, numeric: null, deck: { player: [], opponent: [] }, choice: {}, played: { player: [], opponent: [] },
        mcq: { key: 7, deadline, question: { id: "q7", correctIndex: -1 }, answers: { player: null, opponent: null }, firstMiss: { player: null, opponent: null }, hidden: { player: [], opponent: [] } } } } as unknown as ZoneMatchServerView} />
);
const shown = () => screen.getByTestId("shown").textContent;
const tap = (i: number) => fireEvent.click(screen.getByText(`option ${i}`));

describe("an answer in Kick Off, before the server has replied", () => {
  beforeEach(() => { vi.useFakeTimers({ now: NOW }); held.clear(); lost.now = false; room.send.mockClear(); room.resendRetained.mockClear(); });
  afterEach(() => vi.useRealTimers());

  it("shows right or wrong at once", () => {
    render(board(NOW + 10_000));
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

  it("an answer whose reply never came is sent again by itself, about once a second", () => {
    render(board(NOW + 12_000));
    tap(0);
    act(() => { vi.advanceTimersByTime(4_000); });
    expect(room.resendRetained).not.toHaveBeenCalled();
    lost.now = true; // the connection gave up waiting
    for (let i = 0; i < 25; i += 1) act(() => { vi.advanceTimersByTime(100); });
    expect(room.resendRetained.mock.calls.length).toBeGreaterThanOrEqual(2);
    expect(room.resendRetained.mock.calls.length).toBeLessThanOrEqual(4);
    expect(shown()).toBe("0:wrong");
  });

  it("a refused tap lets go of the board", () => {
    render(board(NOW + 12_000));
    tap(0);
    held.clear();
    act(() => { vi.advanceTimersByTime(1_500); });
    expect(shown()).toBe("-:-");
  });

  it("in the last second it waits for the server's word: the answer may be too late", () => {
    render(board(NOW + 500));
    tap(RIGHT);
    expect(shown()).toBe("1:-");
  });
});
