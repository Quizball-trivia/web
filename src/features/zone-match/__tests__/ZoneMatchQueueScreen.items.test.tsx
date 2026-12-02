import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

/** Season 3 on: helpline picks go with the search only to a server whose queue deals the items match (5). */
type Handler = (payload?: unknown) => void;
const socket = vi.hoisted(() => {
  const handlers = new Map<string, Handler[]>();
  return {
    id: "sock-1" as string | undefined,
    connected: true,
    emitted: [] as Array<[string, Record<string, unknown> | undefined]>,
    on(event: string, fn: Handler) { handlers.set(event, [...(handlers.get(event) ?? []), fn]); },
    off(event: string, fn: Handler) { handlers.set(event, (handlers.get(event) ?? []).filter((h) => h !== fn)); },
    emit(event: string, payload?: Record<string, unknown>) { this.emitted.push([event, payload]); },
    fire(event: string, payload?: unknown) { for (const fn of handlers.get(event) ?? []) fn(payload); },
    reset() { handlers.clear(); this.emitted = []; },
  };
});
const account = vi.hoisted(() => ({ signedIn: true, lockerFailed: false }));
vi.mock("@/lib/config", async (original) => ({ ...(await original<object>()), SEASON_3_ENABLED: true }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/lib/realtime/socket-client", () => ({ getSocket: () => socket }));
vi.mock("@/lib/realtime/useRealtimeConnection", () => ({ useRealtimeConnection: () => socket }));
vi.mock("@/lib/realtime/realtime-principal", () => ({ useRealtimePrincipal: () => ({ kind: "member", userId: "u1" }), useEnsureGuestPrincipal: () => "idle" }));
vi.mock("@/contexts/LocaleContext", () => ({ useLocale: () => ({ locale: "en", t: (k: string) => k }) }));
vi.mock("../search/SearchStadium3D", () => ({ SearchStadium3D: ({ helplines, reveal }: { helplines?: string[]; reveal?: boolean }) => <div data-searching={(helplines ?? []).join(",")} data-found={reveal ? "yes" : "no"} /> }));
vi.mock("../ZoneMatchPrototype", () => ({ ScreenFrame: ({ children }: { children: React.ReactNode }) => <div>{children}</div> }));
vi.mock("../ZoneMatchCardFace", () => ({ PlaystyleBadge: () => null }));
vi.mock("@/features/play-redesign/helplines/CosmeticsShop", () => ({ LoadoutChips: () => null }));
vi.mock("@/features/play-redesign/helplines/GameShops", () => ({ QuizMatchShopSheet: () => null }));
vi.mock("@/features/play-redesign/helplines/quizMatchItems", () => ({
  LOCKER_ERROR: "Couldn't load your items",
  useQuizMatchItems: () => ({
    server: true, signedIn: account.signedIn, ready: !account.lockerFailed, failed: account.lockerFailed, coins: 500,
    owned: account.signedIn && !account.lockerFailed ? { fifty: 1, fans: 2, freeze: 0, second: 0, swap: 1, noise: 0, shuffle: 0, fog: 0 } : { fifty: 0, fans: 0, freeze: 0, second: 0, swap: 0, noise: 0, shuffle: 0, fog: 0 },
    helplinePrice: () => 250,
  }),
}));

import { ZoneMatchQueueScreen } from "../ZoneMatchQueueScreen";
import { retireStadiumHandoff, stadiumHandoff } from "../search/stadiumHandoff";
import { readPicks, savePicks } from "../zoneMatch.picks";

const starts = () => socket.emitted.filter(([name]) => name === "zone:search_start").map(([, p]) => p!);
const pick = (name: string) => fireEvent.click(screen.getAllByText(name)[0]);
const find = () => fireEvent.click(document.querySelector("[data-helpline-find]")!);

describe("Quiz Match picks (Season 3)", () => {
  beforeEach(() => { socket.reset(); account.signedIn = true; account.lockerFailed = false; sessionStorage.clear(); });

  it("asks the server what its queue deals, and sends the picks only when it lists 5", () => {
    render(<ZoneMatchQueueScreen />);
    expect(socket.emitted.some(([name]) => name === "zone:queue_info")).toBe(true);
    pick("50/50");
    pick("Ask the Fans");
    // Not answered yet: Find waits (the picks are never dropped silently).
    find();
    expect(starts()).toHaveLength(0);
    // An older server's queue: the search goes without picks.
    act(() => socket.fire("zone:queue_info", { versions: [2, 4] }));
    find();
    expect(starts()[0]).not.toHaveProperty("helplines");
    // A new connection asks again; this server deals the items match.
    act(() => socket.fire("disconnect"));
    act(() => socket.fire("connect"));
    act(() => socket.fire("zone:queue_info", { versions: [2, 4, 5] }));
    act(() => socket.fire("zone:search_state", { state: "idle", searchId: null, attemptId: starts()[0].attemptId }));
    find();
    expect(starts()[1].helplines).toEqual(["fifty", "fans"]);
    // The search screen shows what the server kept.
    act(() => socket.fire("zone:search_state", { state: "searching", searchId: "s1", attemptId: starts()[1].attemptId, helplines: ["fans"] }));
    expect(document.querySelector("[data-searching]")?.getAttribute("data-searching")).toBe("fans");
  });

  it("hands its stadium to the room it opens, even when the match comes in the same batch as the first answer", () => {
    render(<ZoneMatchQueueScreen />);
    act(() => socket.fire("zone:queue_info", { versions: [2, 4, 5] }));
    pick("50/50");
    find();
    const attemptId = starts()[0].attemptId;
    act(() => {
      socket.fire("zone:search_state", { state: "searching", searchId: "s1", attemptId, helplines: ["fifty"] });
      socket.fire("zone:search_state", { state: "matched", searchId: "s1", attemptId, matchId: "m1" });
    });
    // Found: the search says so (no clock, no Cancel) while the room loads.
    expect(document.querySelector("[data-found]")?.getAttribute("data-found")).toBe("yes");
    const handoff = stadiumHandoff("m1");
    expect(handoff?.mystery.name).toBe("???");
    expect(stadiumHandoff("m2")).toBeNull();
    retireStadiumHandoff("m1");
    expect(stadiumHandoff("m1")).toBeNull();
  });

  it("a guest is told to sign in and plays without helplines", () => {
    account.signedIn = false;
    render(<ZoneMatchQueueScreen />);
    act(() => socket.fire("zone:queue_info", { versions: [2, 4, 5] }));
    expect(document.querySelector("[data-zm-guest-helplines]")).not.toBeNull();
    find();
    expect(starts()[0]).not.toHaveProperty("helplines");
  });

  it("a locker that could not be read leaves Find open, without helplines", () => {
    account.lockerFailed = true;
    render(<ZoneMatchQueueScreen />);
    act(() => socket.fire("zone:queue_info", { versions: [2, 4, 5] }));
    expect(document.querySelector("[data-zm-locker-error]")).not.toBeNull();
    savePicks(["fifty", "fans"]);
    find();
    expect(starts()).toHaveLength(1);
    expect(starts()[0].helplines ?? []).toEqual([]);
    // The saved picks survive a search made while the bag was unknown.
    expect(readPicks()).toEqual(["fifty", "fans"]);
  });
});
