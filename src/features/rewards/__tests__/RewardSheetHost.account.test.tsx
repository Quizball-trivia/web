import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useAuthStore } from "@/stores/auth.store";
import type { RewardsState } from "../rewards.api";

const api = vi.hoisted(() => ({ ACCOUNT_MISMATCH: "account_mismatch", fetchRewards: vi.fn(), fetchGuestTray: vi.fn(), reportTimeZone: vi.fn() }));
vi.mock("@/lib/config", async (orig) => ({ ...(await orig<typeof import("@/lib/config")>()), SEASON_3_ENABLED: true }));
const nav = vi.hoisted(() => ({ path: "/play" }));
vi.mock("next/navigation", () => ({ usePathname: () => nav.path }));
vi.mock("../rewards.api", () => api);
vi.mock("@/lib/realtime/socket-client", () => ({ getSocket: () => ({ on: vi.fn(), off: vi.fn() }) }));
vi.mock("@/lib/guest/guestSession", () => ({ peekGuestToken: () => null }));
vi.mock("../GuestTraySheet", () => ({ GuestTraySheet: () => null }));
vi.mock("@/features/stickers/PaniniMoment", () => ({ PaniniMoment: ({ onClose }: { onClose: () => void }) => { queueMicrotask(onClose); return null; } }));
vi.mock("@/features/streaks/StreakMoment", () => ({ StreakMoment: () => null }));
vi.mock("@/features/streaks/streakMoments", () => ({ momentForFinish: () => null, seen: () => true, markSeen: vi.fn() }));
// A long exit, as the real sheet animates out: an account change must not wait for it.
vi.mock("../RewardSheet", async () => {
  const { motion } = await import("motion/react");
  return {
    RewardSheet: ({ state }: { state: RewardsState & { who: string } }) => (
      <motion.div data-sheet={state.who} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 10 } }} />
    ),
    sheetHasContent: () => true,
  };
});

const { RewardSheetHost } = await import("../RewardSheetHost");
const { rewardsQueryKey } = await import("../useRewards");
const { FINISH_EVENT } = await import("../finishEvents");

const stateOf = (who: string, ref: string) => ({ enabled: true, who, finish: { source: "pistas", ref } }) as unknown as RewardsState;
const as = (id: string | null) => act(() => {
  useAuthStore.setState(id ? { status: "authenticated", user: { id } as never } : { status: "anonymous", user: null });
});
const finish = (ref: string) => act(() => { window.dispatchEvent(new CustomEvent(FINISH_EVENT, { detail: { source: "pistas", ref } })); });
const sheet = () => document.querySelector("[data-sheet]")?.getAttribute("data-sheet") ?? null;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
let client: QueryClient;
const mount = () => {
  client = new QueryClient();
  return render(<QueryClientProvider client={client}><RewardSheetHost /></QueryClientProvider>);
};

beforeEach(() => {
  vi.clearAllMocks();
  api.fetchRewards.mockImplementation(async (key: { ref: string } | undefined) => (key ? stateOf("a", key.ref) : null));
  api.reportTimeZone.mockResolvedValue(undefined);
  window.sessionStorage.clear();
  window.sessionStorage.setItem("quizball:rewards:zone-sync", "1");
  as("user-a");
});
afterEach(() => as(null));

describe("reward sheets stay with the account that finished", () => {
  it("one account: its result shows, asked for as that account", async () => {
    mount();
    finish("r1");
    await waitFor(() => expect(sheet()).toBe("a"), { timeout: 2500 });
    expect(api.fetchRewards).toHaveBeenCalledWith({ source: "pistas", ref: "r1" }, "user-a");
  });

  it("the server answers for another account (shared match ref): never cached, queued or shown, and not asked again", async () => {
    api.fetchRewards.mockImplementation(async () => "account_mismatch");
    mount();
    finish("r7");
    await waitFor(() => expect(api.fetchRewards).toHaveBeenCalledWith({ source: "pistas", ref: "r7" }, "user-a"), { timeout: 2500 });
    await sleep(2500);
    expect(api.fetchRewards).toHaveBeenCalledTimes(1);
    expect(client.getQueryData(rewardsQueryKey("user-a"))).toBeUndefined();
    expect(sheet()).toBeNull();
  });

  it("another account signs in before the result is asked for: never fetched, never shown", async () => {
    mount();
    finish("r2");
    as("user-b");
    await sleep(1300);
    expect(api.fetchRewards).not.toHaveBeenCalledWith(expect.objectContaining({ ref: "r2" }));
    expect(sheet()).toBeNull();
  });

  it("another account signs in while A's result is being fetched: dropped", async () => {
    let resolve: (v: RewardsState) => void = () => undefined;
    api.fetchRewards.mockImplementationOnce(() => new Promise<RewardsState>((r) => { resolve = r; }));
    mount();
    finish("r3");
    await waitFor(() => expect(api.fetchRewards).toHaveBeenCalled(), { timeout: 2500 });
    as("user-b");
    await act(async () => resolve(stateOf("a", "r3")));
    await sleep(200);
    expect(sheet()).toBeNull();
  });

  it("A's sheet on screen or queued is cleared when B signs in or A signs out, and not shown again later", async () => {
    mount();
    finish("r4");
    finish("r5");
    await waitFor(() => expect(sheet()).toBe("a"), { timeout: 2500 });
    // Gone at once, not after the sheet's exit animation.
    as("user-b");
    expect(sheet()).toBeNull();
    as("user-a");
    await sleep(200);
    expect(sheet()).toBeNull();

    finish("r6");
    await waitFor(() => expect(sheet()).toBe("a"), { timeout: 2500 });
    as(null);
    expect(sheet()).toBeNull();
  });
});
