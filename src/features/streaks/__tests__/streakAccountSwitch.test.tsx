import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { StreakState } from "@/features/rewards/rewards.api";
import { useAuthStore } from "@/stores/auth.store";
import { StreakPanel } from "../StreakPanel";
import { StreakNotices } from "../StreakNotices";
import { StreakSheetHost } from "../StreakSheet";
import { closeStreakSheet, openStreakSheet } from "../streakSheetStore";

const api = vi.hoisted(() => ({ buyStreakFreeze: vi.fn(), repairStreak: vi.fn() }));
vi.mock("@/features/rewards/rewards.api", async (orig) => ({ ...(await orig<typeof import("@/features/rewards/rewards.api")>()), ...api }));
vi.mock("@/lib/queries/store.queries", () => ({ useStoreWallet: () => ({ data: { coins: 5000 } }) }));
vi.mock("sonner", () => ({ toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn(), message: vi.fn() }) }));
vi.mock("motion/react", async (orig) => ({ ...(await orig<typeof import("motion/react")>()), useReducedMotion: () => true }));

const week = Array.from({ length: 7 }, (_, i) => ({ day: `2026-12-0${i + 1}`, state: i === 3 ? "today" : i < 3 ? "win" : "future" })) as StreakState["week"];
const base: StreakState = {
  rule: "win", days: 4, countedToday: false, best: 9, freezes: 1, freezesMax: 3, freezeCoins: 500,
  todayEndsAt: "2026-12-03T20:00:00Z", week, saved: null, lost: null, nextCelebration: 7,
  milestones: [], every: { days: 30, coins: 1500 },
};
const lost = { days: 23, lostDay: "2026-12-01", canRepair: true, pending: false, repairCoins: 1000, repairUntil: new Date(Date.now() + 3_600_000).toISOString() };
const ok = { state: { freezes: 2 } as unknown as StreakState, coins: 0 };

const signIn = (id: string) => act(() => { useAuthStore.setState({ status: "authenticated", user: { id } as never }); });
const signOut = () => act(() => { useAuthStore.setState({ status: "anonymous", user: null }); });
const wrap = (ui: ReactNode) => render(<QueryClientProvider client={new QueryClient()}>{ui}</QueryClientProvider>);
const confirmOf = (root: HTMLElement, kind: "freeze" | "repair") => root.querySelector(`[data-streak-confirm="${kind}"]`);

beforeEach(() => {
  vi.clearAllMocks();
  window.localStorage.clear();
  window.sessionStorage.clear();
  api.buyStreakFreeze.mockResolvedValue(ok);
  api.repairStreak.mockResolvedValue(ok);
  signIn("user-a");
});
afterEach(() => act(() => closeStreakSheet()));

describe("streak purchases stay with the account that opened them", () => {
  it("one account: the freeze and the repair go out for that account", async () => {
    const { baseElement } = wrap(<StreakPanel streak={{ ...base, lost }} coins={5000} />);
    fireEvent.click(baseElement.querySelector("[data-streak-buy-freeze]")!);
    await act(async () => { fireEvent.click(baseElement.querySelector("[data-streak-confirm-buy]")!); });
    await waitFor(() => expect(api.buyStreakFreeze).toHaveBeenCalledTimes(1));
    expect(api.buyStreakFreeze.mock.calls[0]![1]).toBe("user-a");

    fireEvent.click(baseElement.querySelector("[data-streak-panel-repair-buy]")!);
    await act(async () => { fireEvent.click(baseElement.querySelector("[data-streak-confirm-buy]")!); });
    await waitFor(() => expect(api.repairStreak).toHaveBeenCalledTimes(1));
    expect(api.repairStreak.mock.calls[0]!.slice(1)).toEqual(["2026-12-01", "user-a"]);
  });

  it("a confirmation opened as A closes when B signs in, stays closed back on A, and nothing is bought", async () => {
    const { baseElement } = wrap(<StreakPanel streak={base} coins={5000} />);
    fireEvent.click(baseElement.querySelector("[data-streak-buy-freeze]")!);
    const buy = baseElement.querySelector("[data-streak-confirm-buy]")!;
    expect(confirmOf(baseElement, "freeze")).not.toBeNull();
    signIn("user-b");
    await waitFor(() => expect(confirmOf(baseElement, "freeze")).toBeNull());
    fireEvent.click(buy);
    signIn("user-a");
    expect(confirmOf(baseElement, "freeze")).toBeNull();
    expect(api.buyStreakFreeze).not.toHaveBeenCalled();
  });

  it("the repair confirmation closes on sign-out", async () => {
    const { baseElement } = wrap(<StreakPanel streak={{ ...base, lost }} coins={5000} />);
    fireEvent.click(baseElement.querySelector("[data-streak-panel-repair-buy]")!);
    expect(confirmOf(baseElement, "repair")).not.toBeNull();
    signOut();
    await waitFor(() => expect(confirmOf(baseElement, "repair")).toBeNull());
    expect(api.repairStreak).not.toHaveBeenCalled();
  });

  it("the streak sheet opened as A (freeze purchase up) closes when another account signs in", async () => {
    const { baseElement } = wrap(<StreakSheetHost streak={{ ...base, freezes: 0 }} coins={5000} />);
    act(() => openStreakSheet("freeze"));
    await waitFor(() => expect(confirmOf(baseElement, "freeze")).not.toBeNull());
    signIn("user-b");
    await waitFor(() => expect(baseElement.querySelector("[data-streak-sheet]")).toBeNull());
    expect(confirmOf(baseElement, "freeze")).toBeNull();
    signIn("user-a");
    expect(baseElement.querySelector("[data-streak-sheet]")).toBeNull();
  });

  it("the lost-streak repair confirm from the Play notice: sends for its account; closes on account change", async () => {
    const streak = { ...base, days: 0, lost };
    const { baseElement } = wrap(<StreakNotices streak={streak} />);
    await waitFor(() => expect(baseElement.querySelector("[data-streak-repair-buy]")).not.toBeNull());
    await waitFor(() => expect((baseElement.querySelector("[data-streak-repair-buy]") as HTMLButtonElement).disabled).toBe(false));
    fireEvent.click(baseElement.querySelector("[data-streak-repair-buy]")!);
    expect(confirmOf(baseElement, "repair")).not.toBeNull();
    signIn("user-b");
    await waitFor(() => expect(confirmOf(baseElement, "repair")).toBeNull());
    expect(api.repairStreak).not.toHaveBeenCalled();

    signIn("user-a");
    fireEvent.click(baseElement.querySelector("[data-streak-repair-buy]")!);
    await act(async () => { fireEvent.click(baseElement.querySelector('[data-streak-confirm="repair"] [data-streak-confirm-buy]')!); });
    await waitFor(() => expect(api.repairStreak).toHaveBeenCalledTimes(1));
    expect(api.repairStreak.mock.calls[0]!.slice(1)).toEqual(["2026-12-01", "user-a"]);
  });
});
