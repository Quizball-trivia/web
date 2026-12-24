import { act, fireEvent, render, renderHook, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { QuitMatchModal } from "@/components/match/QuitMatchModal";
import en from "@/messages/en.json";
import type { KarmaStatePayload } from "@/lib/realtime/socket.types";
import { KarmaBadge, KarmaVoteNotice } from "../KarmaParts";
import { useMatchKarma, type MatchKarma } from "../useMatchKarma";

const socket = vi.hoisted(() => {
  const on = new Map<string, Set<(p?: unknown) => void>>();
  return {
    connected: true, emit: vi.fn(), handlers: on,
    on: (e: string, f: (p?: unknown) => void) => { on.set(e, (on.get(e) ?? new Set()).add(f)); },
    off: (e: string, f: (p?: unknown) => void) => { on.get(e)?.delete(f); },
    fire: (e: string, p?: unknown) => { on.get(e)?.forEach((f) => f(p)); },
  };
});
vi.mock("@/lib/realtime/socket-client", () => ({ getSocket: () => socket }));
vi.mock("@/lib/config", async (original) => ({ ...(await original<object>()), SEASON_3_ENABLED: true }));

const state = (over: Partial<KarmaStatePayload> = {}): KarmaStatePayload => ({
  source: "room", matchId: "m1", me: { score: 84, band: "good", blockedUntil: null }, leave: { score: 74, band: "yellow", waitMinutes: 5 },
  rivals: [{ userId: "u2", band: "good" }], off: false, vote: null, canStartVote: true, ...over,
});
const vote = (over: object = {}) => ({ id: 1, state: "open" as const, yes: 1, seats: 2, mine: null, startedByMe: false, endsInMs: 20_000, ...over });
const karma = (over: Partial<KarmaStatePayload> = {}): MatchKarma => ({ state: state(over) as MatchKarma["state"], voteEndsAt: Date.now() + 20_000, refresh: vi.fn(), startVote: vi.fn(), vote: vi.fn() });
const modal = (k: MatchKarma | null, onConfirm = vi.fn()) => <QuitMatchModal open onOpenChange={vi.fn()} onConfirm={onConfirm} onSecondaryConfirm={vi.fn()} karma={k} />;

describe("karma in a ranked match", () => {
  beforeEach(() => { socket.emit.mockClear(); socket.handlers.clear(); });

  it("the leave pop-up says what leaving costs before it leaves", () => {
    const leave = vi.fn();
    render(modal(karma(), leave));
    expect(screen.getByText("84")).toBeInTheDocument();
    expect(screen.getByText("74")).toBeInTheDocument();
    expect(screen.getByText("Next ranked match: wait 5 min")).toBeInTheDocument();
    expect(leave).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Leave and lose 10 karma" }));
    expect(leave).toHaveBeenCalledTimes(1);
  });

  it("a match without karma keeps the pop-up it had", () => {
    render(modal(null));
    expect(screen.getByText(en.quitMatch.description)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: en.quitMatch.forfeitMatch })).toBeInTheDocument();
  });

  it("once the table voted karma off, leaving names no loss of karma", () => {
    render(modal(karma({ off: true, leave: null, canStartVote: false })));
    expect(screen.getByText(en.karma.leaveOff)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: en.quitMatch.forfeitMatch })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: en.karma.voteAsk })).toBeNull();
  });

  it("asks the others, once, and tells how the vote ended", async () => {
    const k = karma({ vote: vote(), canStartVote: false });
    const { rerender } = render(<KarmaVoteNotice karma={k} />);
    fireEvent.click(screen.getByRole("button", { name: en.karma.voteYes }));
    expect(k.vote).toHaveBeenCalledWith(true);
    expect(screen.queryByRole("button", { name: en.karma.voteYes })).toBeNull();
    rerender(<KarmaVoteNotice karma={karma({ off: true, vote: vote({ state: "passed", yes: 2, mine: true }) })} />);
    expect(await screen.findByText(en.karma.votePassed)).toBeInTheDocument();
  });

  it("a second vote asks again, even when the end of the first was missed", () => {
    const { rerender } = render(<KarmaVoteNotice karma={karma({ vote: vote() })} />);
    fireEvent.click(screen.getByRole("button", { name: en.karma.voteNo }));
    rerender(<KarmaVoteNotice karma={karma({ vote: vote({ id: 2 }) })} />);
    expect(screen.getByRole("button", { name: en.karma.voteYes })).toBeInTheDocument();
  });

  it("a vote over before this screen opened is not news", async () => {
    render(<KarmaVoteNotice karma={karma({ vote: vote({ state: "rejected" }) })} />);
    await act(async () => { await new Promise((r) => setTimeout(r, 20)); });
    expect(screen.queryByText(en.karma.voteRejected)).toBeNull();
  });

  it("listens to its own match only, and asks again when a vote moves", () => {
    const { result } = renderHook(() => useMatchKarma("room", "m1"));
    expect(socket.emit).toHaveBeenCalledWith("karma:get", { source: "room", matchId: "m1" });
    act(() => socket.fire("karma:state", state({ matchId: "other" })));
    expect(result.current).toBeNull();
    act(() => socket.fire("karma:state", state({ me: null })));
    expect(result.current).toBeNull();
    act(() => socket.fire("karma:state", state()));
    expect(result.current?.state.me.score).toBe(84);
    socket.emit.mockClear();
    act(() => socket.fire("karma:changed"));
    expect(socket.emit).toHaveBeenCalledWith("karma:get", { source: "room", matchId: "m1" });
    act(() => result.current!.startVote());
    expect(socket.emit).toHaveBeenCalledWith("karma:vote_start", { source: "room", matchId: "m1" });
  });

  it("a badge names the colour, never a number", () => {
    render(<KarmaBadge band="yellow" />);
    expect(screen.getByRole("img", { name: "Karma: Warning" })).toBeInTheDocument();
  });
});
