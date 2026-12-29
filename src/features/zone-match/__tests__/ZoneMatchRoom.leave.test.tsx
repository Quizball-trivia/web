import { fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import en from "@/messages/en.json";
import { ZoneMatchBoard, type ZoneMatchServerView } from "../ZoneMatchRoom";

const push = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => ({ push }) }));
const health = vi.hoisted(() => ({ phase: "connected" }));
vi.mock("@/lib/realtime/connection-health", async (original) => ({ ...(await original<object>()), useRealtimeConnectionHealth: () => health }));
vi.mock("@/features/online-kit/useRankStakes", () => ({ useRankStakes: () => null }));
vi.mock("@/lib/sounds/gameSounds", async (importOriginal) => ({ ...(await importOriginal<object>()), isMuted: () => false, playBgm: vi.fn(), stopBgm: vi.fn(), toggleMute: () => true }));
vi.mock("../ZoneMatchStage", () => ({ ZoneMatchStage: ({ onQuit, notice }: { onQuit: () => void; notice?: ReactNode }) => <><button type="button" onClick={onQuit}>x</button>{notice}</> }));
vi.mock("../ZoneMatchShootout", () => ({ ZoneMatchShootout: ({ onQuit }: { onQuit: () => void }) => <button type="button" onClick={onQuit}>x</button> }));
vi.mock("../zoneMatch.replay", () => ({ noteGoal: vi.fn(), goalsOf: () => [] }));

const copy = { leaveConfirm: en.quitMatch.onlineDescription, leaveYes: en.quitMatch.forfeitMatch };
const seat = (n: number) => ({ userId: `u${n}`, seat: n, slot: n, username: `P${n}`, avatarUrl: null, avatarCustomization: null, isGuest: false, connected: true, active: true, ready: true });
const board = (stage: string, leave: () => void, shootout?: object, now?: object) => (
  <ZoneMatchBoard
    view={{ phase: "match", you: 0, idleForfeitAt: null, loadoutIn: { you: true, them: true }, match: { stage, round: 3, battleStep: "mcq", shootout, possession: { attacker: "player", zone: "midfield" }, advanceAt: null, mcq: null, numeric: null, deck: { player: [], opponent: [] }, choice: {}, played: { player: [], opponent: [] }, ...now } } as unknown as ZoneMatchServerView}
    snapshot={{ matchId: "m1", me: { userId: "u0" }, seats: [seat(0), seat(1)] } as never}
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

  it("a yes tapped while the question fades out after the deciding kick does not leave", () => {
    const leave = vi.fn();
    const { rerender } = render(board("shootout", leave, { winner: null }));
    fireEvent.click(screen.getByText("x"));
    const yes = screen.getByRole("button", { name: copy.leaveYes });
    // Radix keeps the closing dialog mounted while its animation runs.
    const styles = vi.spyOn(window, "getComputedStyle").mockImplementation(() => ({ animationName: yes.closest("[data-state=closed]") ? "exit" : "enter", display: "block", getPropertyValue: () => "" }) as never);
    rerender(board("shootout", leave, { winner: "player" }));
    expect(yes.isConnected).toBe(true);
    fireEvent.click(yes);
    styles.mockRestore();
    expect(leave).not.toHaveBeenCalled();
  });

  it.each([
    ["the deciding last goal", 9, { player: 2, opponent: 1 }, false],
    ["a last goal that levels the score", 9, { player: 2, opponent: 2 }, true],
    ["a goal with rounds left", 8, { player: 2, opponent: 1 }, true],
  ])("while %s is celebrated, the X asks: %#", (_name, round, score, asks) => {
    const leave = vi.fn();
    render(board("play", leave, undefined, { round, score, battleStep: "outcome", outcome: { roundOver: true, log: [] } }));
    fireEvent.click(screen.getByText("x"));
    expect(screen.queryByText(copy.leaveConfirm) !== null).toBe(asks);
    expect(leave).not.toHaveBeenCalled();
  });

  it("leaving for a moment goes to Play and forfeits nothing", () => {
    const leave = vi.fn();
    render(board("play", leave));
    fireEvent.click(screen.getByText("x"));
    fireEvent.click(screen.getByRole("button", { name: en.quitMatch.leaveTemporary }));
    expect(push).toHaveBeenCalledWith("/play");
    expect(leave).not.toHaveBeenCalled();
  });

  it.each([["play", undefined], ["shootout", { winner: null }]])("says so when the connection is lost in %s", async (stage, shootout) => {
    const { rerender } = render(board(stage, vi.fn(), shootout));
    expect(screen.queryByText(en.common.offlineReconnecting)).toBeNull();
    health.phase = "reconnecting";
    rerender(board(stage, vi.fn(), shootout));
    expect(await screen.findByText(en.common.offlineReconnecting, undefined, { timeout: 3_000 })).toBeInTheDocument();
  });
});
