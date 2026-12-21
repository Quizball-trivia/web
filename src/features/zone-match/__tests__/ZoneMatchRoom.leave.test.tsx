import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { wordSharedCopy } from "@/features/wordgames/copy";
import en from "@/messages/en.json";
import { zoneMatchCopy } from "../zoneMatch.copy";
import { ZoneMatchBoard, type ZoneMatchServerView } from "../ZoneMatchRoom";

const health = vi.hoisted(() => ({ phase: "connected" }));
vi.mock("@/lib/realtime/connection-health", async (original) => ({ ...(await original<object>()), useRealtimeConnectionHealth: () => health }));
vi.mock("@/features/online-kit/useRankStakes", () => ({ useRankStakes: () => null }));
vi.mock("@/lib/sounds/gameSounds", () => ({ isMuted: () => false, playBgm: vi.fn(), stopBgm: vi.fn(), toggleMute: () => true }));
vi.mock("../ZoneMatchStage", () => ({ ZoneMatchStage: ({ onQuit }: { onQuit: () => void }) => <button type="button" onClick={onQuit}>x</button> }));
vi.mock("../ZoneMatchShootout", () => ({ ZoneMatchShootout: ({ onQuit }: { onQuit: () => void }) => <button type="button" onClick={onQuit}>x</button> }));
vi.mock("../zoneMatch.replay", () => ({ noteGoal: vi.fn(), goalsOf: () => [] }));

const copy = { ...wordSharedCopy("en"), leaveConfirm: zoneMatchCopy("en").room.leaveConfirm };
const seat = (n: number) => ({ userId: `u${n}`, seat: n, slot: n, username: `P${n}`, avatarUrl: null, avatarCustomization: null, isGuest: false, connected: true, active: true, ready: true });
const board = (stage: string, leave: () => void, shootout?: object) => (
  <ZoneMatchBoard
    view={{ phase: "match", you: 0, idleForfeitAt: null, loadoutIn: { you: true, them: true }, match: { stage, round: 3, battleStep: "mcq", shootout, advanceAt: null, mcq: null, numeric: null, deck: { player: [], opponent: [] }, choice: {}, played: { player: [], opponent: [] } } } as unknown as ZoneMatchServerView}
    snapshot={{ matchId: "m1", seats: [seat(0), seat(1)] } as never}
    room={{ leave, nowMs: () => Date.now(), send: vi.fn(), isSlotBusy: () => false, isSlotPending: () => false, resendRetained: vi.fn() } as never}
    error={null}
  />
);

describe("leaving a Kick Off match", () => {
  beforeEach(() => { health.phase = "connected"; });

  it.each(["play", "shootout"])("the X asks first in %s; only the confirmation leaves", (stage) => {
    const leave = vi.fn();
    render(board(stage, leave));
    fireEvent.click(screen.getByText("x"));
    expect(leave).not.toHaveBeenCalled();
    expect(screen.getByText(copy.leaveConfirm)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: en.quitMatch.keepPlaying }));
    expect(leave).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText("x"));
    fireEvent.click(screen.getByRole("button", { name: copy.leaveYes }));
    expect(leave).toHaveBeenCalledTimes(1);
  });

  it("a question left open never carries over to penalties, nor past the deciding kick", () => {
    const leave = vi.fn();
    const { rerender } = render(board("play", leave));
    fireEvent.click(screen.getByText("x"));
    rerender(board("shootout", leave, { winner: null }));
    expect(screen.queryByText(copy.leaveConfirm)).toBeNull();
    fireEvent.click(screen.getByText("x"));
    expect(screen.getByText(copy.leaveConfirm)).toBeInTheDocument();
    rerender(board("shootout", leave, { winner: "player" }));
    expect(screen.queryByText(copy.leaveConfirm)).toBeNull();
    fireEvent.click(screen.getByText("x"));
    expect(screen.queryByText(copy.leaveConfirm)).toBeNull();
    expect(leave).not.toHaveBeenCalled();
  });

  it("says so when the connection is lost", async () => {
    const { rerender } = render(board("play", vi.fn()));
    expect(screen.queryByText(en.common.offlineReconnecting)).toBeNull();
    health.phase = "reconnecting";
    rerender(board("play", vi.fn()));
    expect(await screen.findByText(en.common.offlineReconnecting, undefined, { timeout: 3_000 })).toBeInTheDocument();
  });
});
