import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, render } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useAuthStore } from "@/stores/auth.store";
import { useGameSessionStore } from "@/stores/gameSession.store";
import { useMomentStore } from "@/stores/moment.store";
import { useRankedMatchmakingStore } from "@/stores/rankedMatchmaking.store";

const nav = vi.hoisted(() => ({ path: "/minuto" }));
const api = vi.hoisted(() => ({ ACCOUNT_MISMATCH: "account_mismatch", fetchRewards: vi.fn(), reportTimeZone: vi.fn() }));
vi.mock("next/navigation", () => ({ usePathname: () => nav.path }));
vi.mock("@/lib/config", async (orig) => ({ ...(await orig<typeof import("@/lib/config")>()), SEASON_3_ENABLED: true }));
vi.mock("../rewards.api", () => api);
vi.mock("@/lib/realtime/socket-client", () => ({ getSocket: () => ({ on: vi.fn(), off: vi.fn() }) }));
const streak = vi.hoisted(() => ({ earned: true, seen: new Set<string>() }));
vi.mock("@/features/streaks/streakMoments", () => ({ momentForFinish: (state: unknown) => (streak.earned ? state : null), seen: (key: string) => streak.seen.has(key), markSeen: vi.fn() }));
vi.mock("@/features/streaks/StreakMoment", () => ({ StreakMoment: ({ data, onClose }: { data: { finish: { ref: string }; pay?: unknown }; onClose: () => void }) => <button data-sheet={data.finish.ref} data-pay={data.pay ? "yes" : "no"} onClick={onClose} /> }));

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
  streak.earned = true;
  streak.seen.clear();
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

  it("a finish that did not extend the streak opens nothing at all and is not asked for again (no reward window)", async () => {
    streak.earned = false;
    nav.path = "/play";
    const layers: number[] = [];
    const off = useMomentStore.subscribe((s) => layers.push(s.layers.length));
    const view = render(tree());
    finish("r1");
    await pass(4_000);
    off();
    expect(view.container.innerHTML).toBe("");
    expect(document.body.querySelector("[data-sheet]")).toBeNull();
    expect(layers.every((n) => n === 0)).toBe(true);
    expect(JSON.parse(window.sessionStorage.getItem("quizball:rewards:waiting")!)).toEqual([]);
  });

  it("one another tab played while this one waited is retired without playing", async () => {
    const view = render(tree());
    finish("r1");
    await pass(3_000);
    expect(shown()).toBeNull();
    streak.seen.add("finish:minuto:r1");
    nav.path = "/play";
    view.rerender(tree());
    await pass(2_000);
    expect(shown()).toBeNull();
    expect(JSON.parse(window.sessionStorage.getItem("quizball:rewards:waiting")!)).toEqual([]);
  });

  it("signing out drops the member's waiting finishes; signing back in does not replay them", async () => {
    render(tree());
    finish("r1");
    await pass(3_000);
    expect(JSON.parse(window.sessionStorage.getItem("quizball:rewards:waiting")!)).toHaveLength(1);
    act(() => useAuthStore.setState({ status: "anonymous", user: null }));
    await pass(200);
    expect(JSON.parse(window.sessionStorage.getItem("quizball:rewards:waiting")!)).toEqual([]);
  });

  it("a finish heard just before signing out and back in is not looked up again", async () => {
    nav.path = "/play";
    render(tree());
    finish("r2");
    await pass(300);
    act(() => useAuthStore.setState({ status: "anonymous", user: null }));
    await pass(100);
    act(() => useAuthStore.setState({ status: "authenticated", user: { id: "member-1" } as never }));
    await pass(8_000);
    expect(api.fetchRewards).not.toHaveBeenCalledWith(expect.objectContaining({ ref: "r2" }), "member-1");
    expect(shown()).toBeNull();
  });

  it("signing out and back in within one tick also drops a look-up in flight", async () => {
    nav.path = "/play";
    let answer: (v: unknown) => void = () => undefined;
    api.fetchRewards.mockImplementationOnce(() => new Promise((r) => { answer = r; }));
    render(tree());
    finish("r3");
    await pass(1_000);
    expect(api.fetchRewards).toHaveBeenCalledTimes(1);
    act(() => {
      useAuthStore.setState({ status: "anonymous", user: null });
      useAuthStore.setState({ status: "authenticated", user: { id: "member-1" } as never });
    });
    await act(async () => { answer({ enabled: true, finish: { source: "minuto", ref: "r3" } }); });
    await pass(3_000);
    expect(shown()).toBeNull();
  });

  it("a Longshot streak missed in the game plays here as the plain animation: its coins stay with Longshot", async () => {
    nav.path = "/play";
    api.fetchRewards.mockImplementation(async (key?: { ref: string }) => (key ? { enabled: true, finish: { source: "sky_shot", ref: key.ref }, pay: { coins: 300 } } : null));
    render(tree());
    finish("run-1");
    await pass(3_000);
    expect(shown()).toBe("run-1");
    expect(sheet()!.dataset.pay).toBe("no");
  });

  it("a guest's finish shows nothing (no sign-up tray) and asks the server nothing", async () => {
    useAuthStore.setState({ status: "anonymous", user: null });
    nav.path = "/play";
    render(tree());
    finish("g1");
    await pass(5_000);
    expect(shown()).toBeNull();
    expect(api.fetchRewards).not.toHaveBeenCalled();
  });
});

describe("the player's time zone", () => {
  it("is still reported when a finish lands while it is being looked up", async () => {
    window.sessionStorage.removeItem("quizball:rewards:zone-sync");
    client.clear();
    api.reportTimeZone.mockResolvedValue(undefined);
    let reads = 0;
    api.fetchRewards.mockImplementation((key?: { ref: string }) => {
      if (key) return Promise.resolve({ enabled: true, finish: { source: "minuto", ref: key.ref } });
      reads += 1;
      return reads === 1 ? new Promise(() => {}) : Promise.resolve(null);
    });
    render(tree());
    finish("first");
    let kept: unknown;
    api.reportTimeZone.mockImplementation(async () => { kept = client.getQueryData(["rewards", "me", "member-1"]); });
    await pass(8_000);
    expect(api.reportTimeZone).toHaveBeenCalledTimes(1);
    expect(kept).toMatchObject({ enabled: true });
  });
});
