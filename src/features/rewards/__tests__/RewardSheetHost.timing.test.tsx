import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, render } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useAuthStore } from "@/stores/auth.store";
import { useGameSessionStore } from "@/stores/gameSession.store";
import { useRankedMatchmakingStore } from "@/stores/rankedMatchmaking.store";

const nav = vi.hoisted(() => ({ path: "/minuto" }));
const api = vi.hoisted(() => ({ ACCOUNT_MISMATCH: "account_mismatch", fetchRewards: vi.fn(), fetchGuestTray: vi.fn(), reportTimeZone: vi.fn() }));
vi.mock("next/navigation", () => ({ usePathname: () => nav.path }));
vi.mock("@/lib/config", async (orig) => ({ ...(await orig<typeof import("@/lib/config")>()), SEASON_3_ENABLED: true }));
vi.mock("../rewards.api", () => api);
vi.mock("@/lib/realtime/socket-client", () => ({ getSocket: () => ({ on: vi.fn(), off: vi.fn() }) }));
vi.mock("@/lib/guest/guestSession", () => ({ peekGuestToken: () => "guest-token" }));
vi.mock("../GuestTraySheet", () => ({ GuestTraySheet: ({ onClose }: { onClose: () => void }) => <button data-sheet="tray" onClick={onClose} /> }));
vi.mock("@/features/stickers/PaniniMoment", () => ({ PaniniMoment: ({ onClose }: { onClose: () => void }) => { queueMicrotask(onClose); return null; } }));
vi.mock("@/features/streaks/StreakMoment", () => ({ StreakMoment: () => null }));
vi.mock("@/features/streaks/streakMoments", () => ({ momentForFinish: () => null, seen: () => true, markSeen: vi.fn() }));
vi.mock("../RewardSheet", () => ({
  RewardSheet: ({ state, onClose }: { state: { finish: { ref: string } }; onClose: () => void }) => <button data-sheet={state.finish.ref} onClick={onClose} />,
  // The real rule (a row or a note to show) is the sheet's own; here a finish says it with `empty`.
  sheetHasContent: (state: { finish: { empty?: boolean } }) => !state.finish.empty,
}));

const { RewardSheetHost } = await import("../RewardSheetHost");
const { FINISH_EVENT } = await import("../finishEvents");

const client = new QueryClient();
const tree = () => <QueryClientProvider client={client}><RewardSheetHost /></QueryClientProvider>;
const sheet = () => document.querySelector<HTMLButtonElement>("[data-sheet]");
const shown = () => sheet()?.dataset.sheet ?? null;
// In steps, so a render between two timers lands as it does in a browser.
const pass = async (ms: number) => {
  for (let at = 0; at < ms; at += 100) await act(async () => { await vi.advanceTimersByTimeAsync(100); });
};
const finish = (ref: string) => act(() => { window.dispatchEvent(new CustomEvent(FINISH_EVENT, { detail: { source: "minuto", ref } })); });

beforeEach(() => {
  vi.useFakeTimers();
  vi.clearAllMocks();
  nav.path = "/minuto";
  window.sessionStorage.clear();
  window.sessionStorage.setItem("quizball:rewards:zone-sync", "1");
  api.fetchRewards.mockImplementation(async (key?: { ref: string }) => (key ? { enabled: true, finish: { source: "minuto", ref: key.ref } } : null));
  useAuthStore.setState({ status: "authenticated", user: { id: "member-1" } as never });
  useGameSessionStore.setState({ stage: "idle" });
  useRankedMatchmakingStore.setState({ rankedSearching: false });
});
afterEach(() => { cleanup(); vi.useRealTimers(); document.body.innerHTML = ""; });

describe("when a reward opens", () => {
  it("waits on the game's own screen, also through the next game, then shows every one on Play", async () => {
    const view = render(tree());
    finish("first");
    await pass(8_000);
    expect(shown()).toBeNull();
    nav.path = "/daily/challenges/countdown";
    view.rerender(tree());
    finish("second");
    await pass(8_000);
    expect(shown()).toBeNull();

    nav.path = "/play";
    view.rerender(tree());
    await pass(600);
    expect(shown()).toBe("first");
    act(() => sheet()!.click());
    await pass(3_000);
    expect(shown()).toBe("second");
    act(() => sheet()!.click());
    await pass(3_000);
    expect(shown()).toBeNull();
    expect(JSON.parse(window.sessionStorage.getItem("quizball:rewards:waiting")!)).toEqual([]);
  });

  it("a finish with nothing to tell (a ranked result, paid on its own result screen) opens no sheet and is not kept waiting", async () => {
    nav.path = "/play";
    api.fetchRewards.mockImplementation(async (key?: { ref: string }) => (key ? { enabled: true, finish: { source: "rank:zone", ref: key.ref, empty: true } } : null));
    render(tree());
    finish("ranked-1");
    await pass(8_000);
    expect(shown()).toBeNull();
    expect(JSON.parse(window.sessionStorage.getItem("quizball:rewards:waiting")!)).toEqual([]);
  });

  it("never opens over a search, a match or another dialog on Play; it opens once they are over", async () => {
    nav.path = "/play";
    useRankedMatchmakingStore.setState({ rankedSearching: true });
    render(tree());
    finish("r1");
    await pass(5_000);
    expect(shown()).toBeNull();
    act(() => { useRankedMatchmakingStore.setState({ rankedSearching: false }); useGameSessionStore.setState({ stage: "playing" }); });
    await pass(5_000);
    expect(shown()).toBeNull();
    const dialog = document.createElement("div");
    dialog.setAttribute("aria-modal", "true");
    document.body.append(dialog);
    act(() => useGameSessionStore.setState({ stage: "idle" }));
    await pass(5_000);
    expect(shown()).toBeNull();
    dialog.remove();
    await pass(1_500);
    expect(shown()).toBe("r1");
  });

  it("one open when a game starts steps aside and comes back", async () => {
    nav.path = "/play";
    const view = render(tree());
    finish("r1");
    await pass(2_000);
    expect(shown()).toBe("r1");
    nav.path = "/minuto";
    view.rerender(tree());
    await pass(1_000);
    expect(shown()).toBeNull();
    nav.path = "/play";
    view.rerender(tree());
    await pass(2_000);
    expect(shown()).toBe("r1");
  });

  it("a reload on the result loses nothing", async () => {
    const first = render(tree());
    finish("r1");
    await pass(2_000);
    first.unmount();
    nav.path = "/play";
    render(tree());
    await pass(2_000);
    expect(shown()).toBe("r1");
  });

  it("a guest's tray waits the same way", async () => {
    api.fetchGuestTray.mockResolvedValue({ matchday: 1, claimed: false });
    useAuthStore.setState({ status: "anonymous", user: null });
    const view = render(tree());
    finish("g1");
    await pass(5_000);
    expect(shown()).toBeNull();
    nav.path = "/play";
    view.rerender(tree());
    await pass(1_000);
    expect(shown()).toBe("tray");
  });
});
