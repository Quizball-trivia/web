import { QueryClient, QueryObserver } from "@tanstack/react-query";
import { describe, expect, it, vi } from "vitest";
import { isSessionOwnerChange, resetAccountScope, resetAccountScopeOnce } from "../accountScope";

vi.mock("@/lib/config", async (orig) => ({ ...(await orig<typeof import("@/lib/config")>()), SEASON_3_ENABLED: true }));

const KEY = "sb-localref-auth-token";
const session = (id: string | null, token = "t") =>
  JSON.stringify({ access_token: token, refresh_token: "r", ...(id ? { user: { id } } : {}) });
const jwt = (sub: string) => `h.${btoa(JSON.stringify({ sub })).replace(/=+$/, "")}.s`;

describe("isSessionOwnerChange", () => {
  it("is a change when another account signs in, the session goes, or storage is cleared", () => {
    expect(isSessionOwnerChange({ key: KEY, oldValue: session("a"), newValue: session("b") })).toBe(true);
    expect(isSessionOwnerChange({ key: KEY, oldValue: session("a"), newValue: null })).toBe(true);
    expect(isSessionOwnerChange({ key: KEY, oldValue: null, newValue: session("a") })).toBe(true);
    expect(isSessionOwnerChange({ key: null, oldValue: null, newValue: null })).toBe(true);
  });

  it("is not a change for a same-account token refresh or another key", () => {
    expect(isSessionOwnerChange({ key: KEY, oldValue: session("a", "t1"), newValue: session("a", "t2") })).toBe(false);
    expect(isSessionOwnerChange({ key: `${KEY}-code-verifier`, oldValue: null, newValue: "v" })).toBe(false);
    expect(isSessionOwnerChange({ key: "quizball_store_wallet_v3", oldValue: null, newValue: "{}" })).toBe(false);
  });

  it("falls back to the token's subject when the session carries no user", () => {
    const raw = (sub: string, token: string) => JSON.stringify({ access_token: jwt(sub), refresh_token: token });
    expect(isSessionOwnerChange({ key: KEY, oldValue: raw("a", "1"), newValue: raw("a", "2") })).toBe(false);
    expect(isSessionOwnerChange({ key: KEY, oldValue: raw("a", "1"), newValue: raw("b", "1") })).toBe(true);
  });
});

describe("resetAccountScope", () => {
  it("empties watched queries, forgets unwatched ones and reloads the watched ones", async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    let owner = "a";
    const walletFn = vi.fn(async () => `wallet-${owner}`);
    const observer = new QueryObserver(queryClient, { queryKey: ["store", "wallet"], queryFn: walletFn });
    const unsubscribe = observer.subscribe(() => {});
    await vi.waitFor(() => expect(observer.getCurrentResult().data).toBe("wallet-a"));
    queryClient.setQueryData(["stats", "summary"], "stats-a");

    owner = "b";
    resetAccountScope(queryClient, "b");

    expect(queryClient.getQueryData(["store", "wallet"])).toBeUndefined();
    expect(queryClient.getQueryCache().find({ queryKey: ["stats", "summary"] })).toBeUndefined();
    await vi.waitFor(() => expect(observer.getCurrentResult().data).toBe("wallet-b"));
    unsubscribe();
  });

  it("drops an answer still in flight for the previous account", async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    let release!: (value: string) => void;
    let call = 0;
    const queryFn = vi.fn(() => {
      call += 1;
      return call === 1 ? new Promise<string>((resolve) => { release = resolve; }) : Promise.resolve("rank-b");
    });
    const observer = new QueryObserver(queryClient, { queryKey: ["ranked", "profile"], queryFn });
    const unsubscribe = observer.subscribe(() => {});
    await vi.waitFor(() => expect(queryFn).toHaveBeenCalledTimes(1));

    resetAccountScope(queryClient, "b");
    await vi.waitFor(() => expect(observer.getCurrentResult().data).toBe("rank-b"));
    release("rank-a");
    await new Promise((resolve) => setTimeout(resolve, 10));
    expect(observer.getCurrentResult().data).toBe("rank-b");
    unsubscribe();
  });

  it("is done once when the realtime connection reports the same switch", () => {
    const queryClient = new QueryClient();
    queryClient.setQueryData(["k"], 1);
    resetAccountScope(queryClient, "b");
    queryClient.setQueryData(["k"], 2);
    resetAccountScopeOnce(queryClient, "b");
    expect(queryClient.getQueryData(["k"])).toBe(2);
    resetAccountScopeOnce(queryClient, "c");
    expect(queryClient.getQueryData(["k"])).toBeUndefined();
  });
});
