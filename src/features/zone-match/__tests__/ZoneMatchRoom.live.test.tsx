import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ZoneMatchBoard, zoneMatchRoomRules, type ZoneMatchServerView } from "../ZoneMatchRoom";

vi.mock("@/lib/realtime/connection-health", async (original) => ({ ...(await original<object>()), useRealtimeConnectionHealth: () => ({ phase: "connected" }) }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/features/online-kit/useRankStakes", () => ({ useRankStakes: () => null }));
const playSfx = vi.hoisted(() => vi.fn());
vi.mock("@/lib/sounds/gameSounds", async (original) => ({ ...(await original<object>()), playSfx, isMuted: () => false, playBgm: vi.fn(), stopBgm: vi.fn() }));
type StageProps = { opponentAnswered: boolean; opponentResult: { right: boolean; ms: number } | null; opponentGuessed: boolean; opponentTyping: boolean; opponentTouch: string | null; onSkip?: () => void; onTyping: () => void; onTouchCategory: (id: string | null) => void; state: { skips?: { by: { player: boolean } } } };
const stage = vi.hoisted(() => ({ props: null as unknown }));
vi.mock("../ZoneMatchStage", () => ({ ZoneMatchStage: (props: StageProps) => { stage.props = props; return <button type="button" onClick={props.onSkip}>skip</button>; } }));
const props = () => stage.props as StageProps;

const NOW = 1_000_000;
const seat = (n: number) => ({ userId: `u${n}`, seat: n, slot: n, username: `P${n}`, avatarUrl: null, avatarCustomization: null, isGuest: false, connected: true, active: true, ready: true });
const nothing = { touch: null, typing: null, answered: null, result: null, guessed: null };
const send = vi.fn();
const signal = vi.fn();
const mcq = { key: 7, startedAt: NOW - 1_000, deadline: NOW + 9_000, squeeze: { player: 0, opponent: 0 }, question: { id: "q7", correctIndex: -1 }, answers: { player: null, opponent: null }, firstMiss: { player: null, opponent: null }, hidden: { player: [], opponent: [] } };
const board = (match: object, rival: object = {}, view: object = {}) => (
  <ZoneMatchBoard snapshot={{ matchId: "m1", me: { userId: "u0" }, seats: [seat(0), seat(1)] } as never} error={null}
    room={{ rival: { ...nothing, ...rival }, signal, send, leave: vi.fn(), nowMs: () => NOW, resendRetained: vi.fn(), isSlotBusy: () => true, isSlotPending: () => false } as never}
    view={{ phase: "match", you: 0, idleForfeitAt: null, loadoutIn: { you: true, them: true }, canSkip: true, opponentAnswered: false, opponentGuessed: false, ...view,
      match: { stage: "play", round: 3, seq: 40, battleStep: "mcq", advanceAt: NOW + 9_000, possession: { attacker: "opponent", zone: "centre" }, score: { player: 0, opponent: 0 }, numeric: null, deck: { player: [], opponent: [] }, choice: {}, played: { player: [], opponent: [] }, mcq, ...match } } as unknown as ZoneMatchServerView} />
);

beforeEach(() => { send.mockClear(); signal.mockClear(); playSfx.mockClear(); });

describe("the other player's moves, ahead of the state", () => {
  it("their answer shows from the signal, for the open question only", () => {
    const { rerender } = render(board({}, { answered: 6 }));
    expect(props().opponentAnswered).toBe(false);
    rerender(board({}, { answered: 7 }));
    expect(props().opponentAnswered).toBe(true);
  });

  it("whether it was right, from the signal or the state, for the open question only", () => {
    const { rerender } = render(board({}, { answered: 6, result: { key: 6, right: true, ms: 900 } }));
    expect(props().opponentResult).toBeNull();
    rerender(board({}, { answered: 7, result: { key: 7, right: false, ms: 2300 } }));
    expect(props().opponentResult).toMatchObject({ right: false, ms: 2300 });
    rerender(board({}, {}, { opponentAnswered: true, opponentResult: { right: true, ms: 1800 } }));
    expect(props().opponentResult).toEqual({ right: true, ms: 1800 });
    // An older server says only that they answered.
    rerender(board({}, { answered: 7 }));
    expect(props()).toMatchObject({ opponentAnswered: true, opponentResult: null });
    // The reveal speaks for itself.
    rerender(board({ battleStep: "mcqReveal" }, { answered: 7, result: { key: 7, right: false, ms: 2300 } }));
    expect(props().opponentResult).toBeNull();
  });

  it("typing and locking the number they are asked now", () => {
    const numeric = { key: 9, startedAt: NOW, deadline: NOW + 9_000, result: null, guesses: { player: { value: null }, opponent: { value: null } } };
    const { rerender } = render(board({ battleStep: "numeric", numeric }, { typing: 9 }));
    expect(props()).toMatchObject({ opponentTyping: true, opponentGuessed: false });
    rerender(board({ battleStep: "numeric", numeric }, { typing: 9, guessed: 9 }));
    expect(props().opponentGuessed).toBe(true);
    props().onTyping();
    expect(signal).toHaveBeenCalledWith({ kind: "typing", key: 9 });
  });

  it("the category under their finger: on their attack, in this round", () => {
    const touch = { key: 3, categoryId: "derbies" };
    const { rerender } = render(board({ battleStep: "category" }, { touch }));
    expect(props().opponentTouch).toBe("derbies");
    rerender(board({ battleStep: "category", round: 4 }, { touch }));
    expect(props().opponentTouch).toBeNull();
    rerender(board({ battleStep: "category", possession: { attacker: "player", zone: "own" } }, { touch }));
    expect(props().opponentTouch).toBeNull();
    props().onTouchCategory("kits");
    expect(signal).toHaveBeenCalledWith({ kind: "touch", key: 3, categoryId: "kits" });
  });
});

describe("moving on early", () => {
  it("shows at once, and is sent once for the moment on screen", () => {
    render(board({ battleStep: "outcome", mcq: null }));
    act(() => { fireEvent.click(screen.getByText("skip")); });
    expect(send).toHaveBeenCalledWith({ type: "skip", seq: 40 });
    expect(props().state.skips?.by.player).toBe(true);
    act(() => { fireEvent.click(screen.getByText("skip")); });
    expect(send).toHaveBeenCalledTimes(1);
  });

  it("is not offered by a server that takes none", () => {
    render(board({ battleStep: "outcome", mcq: null }, {}, { canSkip: undefined }));
    expect(props().onSkip).toBeUndefined();
  });

  it("is settled once the match has moved on, or shows it", () => {
    const settled = (match: object) => zoneMatchRoomRules.settled({ phase: "match", match: { stage: "play", battleStep: "outcome", advanceAt: 1, seq: 40, ...match } }, { type: "skip", seq: 40 });
    expect(settled({})).toBe(false);
    expect(settled({ seq: 41 })).toBe(true);
    expect(settled({ skips: { seq: 40, by: { player: true, opponent: false } } })).toBe(true);
  });
});
