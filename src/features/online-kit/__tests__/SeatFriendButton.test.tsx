import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useAuthStore } from "@/stores/auth.store";
import { ResultSeats } from "../ResultSeats";
import { SeatFriendButton, seatFriendId } from "../SeatFriendButton";
import { PartyResults } from "@/features/wordgames/party";
import { wordSeats } from "@/features/wordgames/RoomGameShell";
import { RoomTable } from "@/features/draft/DraftViews";
import { FORMATIONS } from "@/features/draft/draft.rules";
import { DuelMatchView } from "@/features/duel/DuelMatchView";
import { duelCopy } from "@/features/duel/duel.copy";
import { FullTimeCards } from "@/features/zone-match/ZoneMatchFullTimeHero";
import { CodenamesResult } from "@/features/codenames/CodenamesRoom";
import type { CodenamesRoomView } from "@/features/codenames/codenames.view";
import * as codenames from "@/features/playground/codenamesScenarios";
import { ultimoBase } from "@/features/playground/fixtures/duel";

vi.mock("@/features/game/results/AddOpponentFriendButton", () => ({
  AddOpponentFriendButton: ({ opponentId, opponentUsername }: { opponentId: string; opponentUsername: string }) => <button type="button">{`add ${opponentId} ${opponentUsername}`}</button>,
}));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/features/card-animations/CardFigure", () => ({ CardRig: () => <div /> }));
vi.mock("@/features/duel/DuelStage", () => ({ DuelStage: ({ children }: { children: ReactNode }) => <>{children}</> }));
vi.mock("@/components/AvatarDisplay", () => ({ AvatarDisplay: () => <div /> }));
vi.mock("@/components/layout/app-shell/AppShellPageChrome", () => ({ AppShellPageChrome: () => null }));

const adds = () => screen.queryAllByRole("button").map((b) => b.textContent).filter((text) => text?.startsWith("add "));
const signIn = (status: "authenticated" | "anonymous") => useAuthStore.setState({ status } as Partial<ReturnType<typeof useAuthStore.getState>>);

describe("add friend on finished room games", () => {
  beforeEach(() => signIn("authenticated"));

  it("never offers yourself, a guest or an empty seat", () => {
    expect(seatFriendId({ userId: "b", isGuest: false }, "a")).toBe("b");
    expect(seatFriendId({ userId: "a", isGuest: false }, "a")).toBeNull();
    expect(seatFriendId({ userId: "b", isGuest: true }, "a")).toBeNull();
    expect(seatFriendId(undefined, "a")).toBeNull();
  });

  it("shows nothing to a player who is not signed in", () => {
    signIn("anonymous");
    render(<SeatFriendButton friendId="b" name="Bo" />);
    expect(adds()).toEqual([]);
  });

  it("1v1: one button, for the rival, outside the dimmed loser", () => {
    render(<ResultSeats seats={[{ name: "Me", friendId: null }, { name: "Bo", friendId: "b" }]} me={0} rival={1} youLabel="You" outcome="win" />);
    expect(adds()).toEqual(["add b Bo"]);
    expect(screen.getByText("add b Bo").closest(".grayscale-\\[45\\%\\]")).toBeNull();
  });

  it("group: every other account on the podium and in the rows, not me or the guest", () => {
    const seat = (n: number, friendId: string | null) => ({ seat: n, name: `P${n}`, avatar: {}, status: "in" as const, score: 0, friendId });
    render(<PartyResults seats={[seat(0, null), seat(1, "b"), seat(2, null), seat(3, "d"), seat(4, "e")]} mySeat={0} headline="" statLabel="" detail={() => ""} leftLabel="" onRoom={vi.fn()} onExit={vi.fn()}
      standings={[1, 0, 2, 3, 4].map((n, i) => ({ seat: n, points: 9 - i, roundWins: 0, place: i + 1 }))} />);
    expect(adds()).toEqual(["add b P1", "add d P3", "add e P4"]);
  });

  it("links each match seat to its own account when join slots and seats differ", () => {
    const person = (userId: string, slot: number, seat: number | null, isGuest = false) => ({ userId, slot, seat, isGuest, username: userId, avatarUrl: null, avatarCustomization: null });
    const snapshot = { me: { userId: "me" }, seats: [person("late", 0, null), person("ana", 1, 2), person("me", 2, 1), person("guest", 3, 0, true), person("bo", 4, 3)] } as never;
    const seats = wordSeats(snapshot, [0, 1, 2, 3].map((seat) => ({ seat, status: "in" as const, score: 0 })));
    expect(seats.map((s) => s.friendId)).toEqual([null, null, "ana", "bo"]);
  });

  it("duel: offered once it was played, not after a cancelled match", () => {
    const duel = (status: string) => (
      <DuelMatchView copy={duelCopy("en")} locale="en" secondsLeft={null} connected busy={false} error={null} confirmLeave={false} onSend={vi.fn()} onExit={vi.fn()} onConfirmForfeit={vi.fn()} onCancelForfeit={vi.fn()} onRoom={vi.fn()} onLeave={vi.fn()}
        snapshot={{ matchId: "m", lobbyId: null, game: "ultimo", status, mySeat: 1, view: ultimoBase, pausedFrom: null, result: { scores: [1, 2], winnerSeat: status === "cancelled" ? null : 1, reason: status === "cancelled" ? "cancelled" : "score", leftSeat: null },
          seats: ["bo", "me"].map((userId, seat) => ({ seat, userId, username: userId, avatarUrl: null, avatarCustomization: null, isGuest: false, ready: true, connected: true })) } as never} />
    );
    const { unmount } = render(duel("completed"));
    expect(adds()).toEqual(["add bo bo"]);
    unmount();
    render(duel("cancelled"));
    expect(adds()).toEqual([]);
  });

  it("draft table: on every other account's row, beside (not inside) the button that opens their team", () => {
    const season = { w: 1, d: 0, l: 0, points: 3, gf: 1, ga: 0, finish: "mid" } as never;
    const row = (name: string, friendId: string | null, me = false) => ({ season, team: 70, seat: { name, friendId, me, avatar: null, picks: [], active: false } });
    render(<RoomTable locale="en" rows={[row("Bo", "b"), row("Me", null, true), row("Guest", null)]} slots={FORMATIONS["4-3-3"]} onAgain={vi.fn()} onExit={vi.fn()} />);
    expect(adds()).toEqual(["add b Bo"]);
    expect(screen.getByText("add b Bo").parentElement?.closest("button")).toBeNull();
  });

  it("Codenames: everyone who played for a team, and nobody for a viewer who left before picking one", () => {
    const base = (Object.values(codenames).flat() as unknown as Array<{ id: string; data: { view: CodenamesRoomView } }>).find((s) => s.id === "result-win")!.data.view;
    const result = (players: CodenamesRoomView["players"]) => <CodenamesResult view={{ ...base, players }} locale="en" onRoom={vi.fn()} onExit={vi.fn()} />;
    const players = base.players.map((p) => ({ ...p, name: `P${p.seat}`, friendId: p.seat === base.mySeat ? null : `u${p.seat}` }));
    const others = players.filter((p) => p.friendId);
    const { rerender } = render(result(players));
    expect(adds()).toEqual(others.map((p) => `add u${p.seat} P${p.seat}`));
    rerender(result(players.map((p) => (p.seat === others[0].seat ? { ...p, team: null } : p))));
    expect(adds()).toHaveLength(others.length - 1);
    rerender(result(players.map((p) => (p.seat === base.mySeat ? { ...p, team: null } : p))));
    expect(adds()).toEqual([]);
  });

  it("Kick Off: under the rival's card", () => {
    vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(390);
    window.matchMedia = ((query: string) => ({ matches: false, media: query, addEventListener: vi.fn(), removeEventListener: vi.fn(), addListener: vi.fn(), removeListener: vi.fn() })) as never;
    const seat = (name: string) => ({ name, avatarCustomization: null, rankPoints: null }) as never;
    render(<QueryClientProvider client={new QueryClient()}><FullTimeCards player={seat("Me")} opponent={seat("Bo")} winner="player" heading="" label="" playerScore={1} opponentScore={0} countsForm friendId="b" /></QueryClientProvider>);
    expect(adds()).toEqual(["add b Bo"]);
    expect(screen.getByText("add b Bo").closest("[data-zm-ft-card]")?.getAttribute("data-zm-ft-card")).toBe("opponent");
  });
});
