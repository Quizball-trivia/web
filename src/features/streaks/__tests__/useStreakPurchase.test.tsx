import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { StreakState } from "@/features/rewards/rewards.api";

const api = vi.hoisted(() => ({ buyStreakFreeze: vi.fn(), repairStreak: vi.fn() }));
const auth = vi.hoisted(() => ({ state: { status: "authenticated", user: { id: "user-a" } } }));
vi.mock("@/features/rewards/rewards.api", async (orig) => ({ ...(await orig<typeof import("@/features/rewards/rewards.api")>()), ...api }));
vi.mock("@/stores/auth.store", () => ({
  useAuthStore: Object.assign((selector: (s: typeof auth.state) => unknown) => selector(auth.state), { getState: () => auth.state }),
}));

const ok = { state: { freezes: 3 } as unknown as StreakState, coins: 0 };

async function load() {
  const { StreakPurchaseError } = await import("@/features/rewards/rewards.api");
  const { rewardsQueryKey } = await import("@/features/rewards/useRewards");
  const hook = await import("../useStreakPurchase");
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const mount = () => {
    const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
    return renderHook(() => hook.useStreakPurchase(), { wrapper });
  };
  return { StreakPurchaseError, mount, client, rewardsQueryKey, hook };
}
function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((r) => { resolve = r; });
  return { promise, resolve };
}
const ids = (fn: typeof api.buyStreakFreeze, arg = 0) => fn.mock.calls.map((c) => c[arg] as string);
const tap = async (run: () => Promise<boolean>) => { let done: boolean | undefined; await act(async () => { done = await run(); }); return done; };

beforeEach(() => {
  vi.clearAllMocks();
  vi.resetModules();
  window.sessionStorage.clear();
  auth.state = { status: "authenticated", user: { id: "user-a" } };
});

describe("useStreakPurchase: one request id per purchase intent", () => {
  it("keeps the id after a lost response or a 5xx, then a new one after success", async () => {
    const { StreakPurchaseError, mount } = await load();
    api.buyStreakFreeze
      .mockRejectedValueOnce(new TypeError("Failed to fetch"))
      .mockRejectedValueOnce(new StreakPurchaseError("failed", 503))
      .mockResolvedValueOnce(ok)
      .mockResolvedValueOnce(ok);
    const { result } = mount();
    expect(await tap(() => result.current.buyFreeze("user-a"))).toBe(false);
    expect(await tap(() => result.current.buyFreeze("user-a"))).toBe(false);
    expect(await tap(() => result.current.buyFreeze("user-a"))).toBe(true);
    expect(await tap(() => result.current.buyFreeze("user-a"))).toBe(true);
    const [a, b, c, d] = ids(api.buyStreakFreeze);
    expect([b, c]).toEqual([a, a]);
    expect(d).not.toBe(a);
  });

  it("keeps the id through replies that never reached the purchase (401, 408, 429, a switched-off route)", async () => {
    const { StreakPurchaseError, mount } = await load();
    api.buyStreakFreeze
      .mockRejectedValueOnce(new TypeError("Failed to fetch"))
      .mockRejectedValueOnce(new StreakPurchaseError("AUTHENTICATION_ERROR", 401))
      .mockRejectedValueOnce(new StreakPurchaseError("failed", 408))
      .mockRejectedValueOnce(new StreakPurchaseError("RATE_LIMIT_EXCEEDED", 429))
      .mockRejectedValueOnce(new StreakPurchaseError("feature_disabled", 404))
      .mockRejectedValueOnce(new StreakPurchaseError("signed_out", 0));
    const { result } = mount();
    for (let i = 0; i < 6; i += 1) await tap(() => result.current.buyFreeze("user-a"));
    expect(new Set(ids(api.buyStreakFreeze)).size).toBe(1);
  });

  it.each([
    ["not_enough_coins", 400],
    ["freezes_full", 409],
    ["VALIDATION_ERROR", 422],
  ])("a refusal the purchase itself returned (%s) settles the intent: the next tap is a new id", async (code, status) => {
    const { StreakPurchaseError, mount } = await load();
    api.buyStreakFreeze.mockRejectedValueOnce(new StreakPurchaseError(code, status)).mockResolvedValueOnce(ok);
    const { result } = mount();
    await tap(() => result.current.buyFreeze("user-a"));
    expect(result.current.error).toBe(code);
    await tap(() => result.current.buyFreeze("user-a"));
    const [a, b] = ids(api.buyStreakFreeze);
    expect(b).not.toBe(a);
  });

  it("survives a reload: a freshly loaded module reads the pending id back from session storage", async () => {
    api.buyStreakFreeze.mockRejectedValueOnce(new TypeError("Failed to fetch")).mockResolvedValueOnce(ok);
    const first = (await load()).mount();
    await tap(() => first.result.current.buyFreeze("user-a"));
    first.unmount();
    const [a] = ids(api.buyStreakFreeze);

    vi.resetModules();
    const second = (await load()).mount();
    await tap(() => second.result.current.buyFreeze("user-a"));
    expect(ids(api.buyStreakFreeze)[1]).toBe(a);
    expect(Object.keys(window.sessionStorage).filter((k) => k.startsWith("qb.streak.intent."))).toEqual([]);
  });

  it("is scoped to the account that opened it", async () => {
    const { mount } = await load();
    api.buyStreakFreeze.mockRejectedValue(new TypeError("Failed to fetch"));
    const view = mount();
    await tap(() => view.result.current.buyFreeze("user-a"));
    auth.state = { status: "authenticated", user: { id: "user-b" } };
    await tap(() => view.result.current.buyFreeze("user-b"));
    auth.state = { status: "authenticated", user: { id: "user-a" } };
    await tap(() => view.result.current.buyFreeze("user-a"));
    const [a, b, again] = ids(api.buyStreakFreeze);
    expect(b).not.toBe(a);
    expect(again).toBe(a);
    expect(api.buyStreakFreeze.mock.calls.map((c) => c[1])).toEqual(["user-a", "user-b", "user-a"]);
  });

  it("opened as A, confirmed after B signed in: nothing is sent", async () => {
    const { mount } = await load();
    api.buyStreakFreeze.mockResolvedValue(ok);
    api.repairStreak.mockResolvedValue(ok);
    const { result } = mount();
    auth.state = { status: "authenticated", user: { id: "user-b" } };
    expect(await tap(() => result.current.buyFreeze("user-a"))).toBe(false);
    expect(result.current.error).toBe("session_changed");
    expect(await tap(() => result.current.repair("2026-12-01", "user-a"))).toBe(false);
    expect(api.buyStreakFreeze).not.toHaveBeenCalled();
    expect(api.repairStreak).not.toHaveBeenCalled();
    expect(Object.keys(window.sessionStorage).filter((k) => k.startsWith("qb.streak.intent."))).toEqual([]);
  });

  it("signed out, or opened while signed out: nothing is sent", async () => {
    const { mount } = await load();
    const { result } = mount();
    expect(await tap(() => result.current.buyFreeze(undefined))).toBe(false);
    expect(result.current.error).toBe("signed_out");
    auth.state = { status: "unauthenticated", user: null } as never;
    expect(await tap(() => result.current.buyFreeze("user-a"))).toBe(false);
    expect(api.buyStreakFreeze).not.toHaveBeenCalled();
  });

  it("one purchase per action at a time: a second tap while the first is on the wire sends nothing", async () => {
    const { mount } = await load();
    const reply = deferred<typeof ok>();
    api.buyStreakFreeze.mockReturnValueOnce(reply.promise);
    const { result } = mount();
    let first!: Promise<boolean>;
    act(() => { first = result.current.buyFreeze("user-a"); });
    expect(await tap(() => result.current.buyFreeze("user-a"))).toBe(false);
    expect(api.buyStreakFreeze).toHaveBeenCalledTimes(1);
    await act(async () => { reply.resolve(ok); await first; });
  });

  it("a late reply for an older id never erases a newer intent", async () => {
    const { hook } = await load();
    const a = hook.streakIntent("user-a", "freeze");
    hook.clearStreakIntent("user-a", "freeze", a);
    const b = hook.streakIntent("user-a", "freeze");
    expect(b).not.toBe(a);
    hook.clearStreakIntent("user-a", "freeze", a);
    expect(window.sessionStorage.getItem("qb.streak.intent.user-a.freeze")).toBe(b);
    vi.resetModules();
    expect((await import("../useStreakPurchase")).streakIntent("user-a", "freeze")).toBe(b);
  });

  it("an account change mid-request: the reply lands in the owner's cache only, never the new account's", async () => {
    const { mount, client, rewardsQueryKey } = await load();
    const mine = { streak: { days: 9, freezes: 0 } };
    const theirs = { streak: { days: 2, freezes: 1 } };
    client.setQueryData(rewardsQueryKey("user-a"), mine);
    client.setQueryData(rewardsQueryKey("user-b"), theirs);
    const reply = deferred<typeof ok>();
    api.buyStreakFreeze.mockReturnValueOnce(reply.promise);
    const { result } = mount();
    let done!: Promise<boolean>;
    act(() => { done = result.current.buyFreeze("user-a"); });
    auth.state = { status: "authenticated", user: { id: "user-b" } };
    await act(async () => { reply.resolve(ok); await done; });
    expect(client.getQueryData(rewardsQueryKey("user-b"))).toBe(theirs);
    expect(client.getQueryData(rewardsQueryKey("user-a"))).toEqual({ streak: { days: 9, freezes: 3 } });
    expect(window.sessionStorage.getItem("qb.streak.intent.user-a.freeze")).toBeNull();
  });

  it("the server says the session is another account (account_mismatch): intent kept, nothing updated", async () => {
    const { StreakPurchaseError, mount, client, rewardsQueryKey } = await load();
    const before = { streak: { days: 9, freezes: 0 } };
    client.setQueryData(rewardsQueryKey("user-a"), before);
    api.buyStreakFreeze
      .mockRejectedValueOnce(new TypeError("Failed to fetch"))
      .mockRejectedValueOnce(new StreakPurchaseError("account_mismatch", 409))
      .mockResolvedValueOnce(ok);
    const { result } = mount();
    await tap(() => result.current.buyFreeze("user-a"));
    const [a] = ids(api.buyStreakFreeze);

    expect(await tap(() => result.current.buyFreeze("user-a"))).toBe(false);
    expect(result.current.error).toBe("session_changed");
    expect(window.sessionStorage.getItem("qb.streak.intent.user-a.freeze")).toBe(a);
    expect(client.getQueryData(rewardsQueryKey("user-a"))).toBe(before);

    expect(await tap(() => result.current.buyFreeze("user-a"))).toBe(true);
    expect(api.buyStreakFreeze.mock.calls.map((c) => c[0])).toEqual([a, a, a]);
  });

  it("every purchase names the account that owns the intent", async () => {
    const { mount } = await load();
    api.buyStreakFreeze.mockResolvedValue(ok);
    api.repairStreak.mockResolvedValue(ok);
    const { result } = mount();
    await tap(() => result.current.buyFreeze("user-a"));
    await tap(() => result.current.repair("2026-12-01", "user-a"));
    expect(api.buyStreakFreeze.mock.calls[0]![1]).toBe("user-a");
    expect(api.repairStreak.mock.calls[0]!.slice(1)).toEqual(["2026-12-01", "user-a"]);
  });

  it("a repair intent is per lost day", async () => {
    const { mount } = await load();
    api.repairStreak.mockRejectedValue(new TypeError("Failed to fetch"));
    const { result } = mount();
    await tap(() => result.current.repair("2026-12-01", "user-a"));
    await tap(() => result.current.repair("2026-12-01", "user-a"));
    await tap(() => result.current.repair("2026-12-02", "user-a"));
    const [a, b, c] = ids(api.repairStreak);
    expect(b).toBe(a);
    expect(c).not.toBe(a);
    expect(api.repairStreak.mock.calls.map((call) => call[1])).toEqual(["2026-12-01", "2026-12-01", "2026-12-02"]);
  });
});
