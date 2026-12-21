import { renderHook } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { useSaveNickname } from "../useSaveNickname";
import { ApiError } from "@/lib/api/api";

type User = { id: string; nickname?: string; avatar_customization?: unknown; nickname_changes_remaining?: number };
const state = vi.hoisted(() => ({ user: null as User | null, setAuthenticated: vi.fn(), listeners: new Set<(s: { user: User | null }) => void>() }));
const api = vi.hoisted(() => ({ updateMe: vi.fn(), getMe: vi.fn() }));
const player = vi.hoisted(() => ({ updateStats: vi.fn() }));
const toasts = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));

vi.mock("@/stores/auth.store", () => {
  const useAuthStore = (select: (s: typeof state) => unknown) => select(state);
  useAuthStore.getState = () => state;
  useAuthStore.subscribe = (listener: (s: { user: User | null }) => void) => {
    state.listeners.add(listener);
    return () => state.listeners.delete(listener);
  };
  return { useAuthStore };
});
vi.mock("@/lib/api/endpoints", () => ({ updateMe: api.updateMe, getMe: api.getMe }));
vi.mock("@/contexts/PlayerContext", () => ({ usePlayer: () => ({ updateStats: player.updateStats }) }));
vi.mock("@/contexts/LocaleContext", () => ({ useLocale: () => ({ t: (key: string) => key, locale: "en" }) }));
vi.mock("@tanstack/react-query", () => ({ useQueryClient: () => ({ invalidateQueries: vi.fn() }) }));
vi.mock("@/lib/analytics/game-events", () => ({ trackNicknameChanged: vi.fn() }));
vi.mock("sonner", () => ({ toast: toasts }));

function switchTo(user: User | null) {
  state.user = user;
  state.listeners.forEach((listener) => listener(state));
}

beforeEach(() => {
  state.user = { id: "a", nickname: "old", nickname_changes_remaining: 2 };
  state.listeners.clear();
  state.setAuthenticated.mockReset();
  api.updateMe.mockReset();
  api.getMe.mockReset();
  player.updateStats.mockReset();
  toasts.success.mockReset();
  toasts.error.mockReset();
});

it("takes only the name and its quota from the response, keeping a look saved meanwhile", async () => {
  let finish!: (value: unknown) => void;
  api.updateMe.mockReturnValue(new Promise((resolve) => { finish = resolve; }));
  const { result } = renderHook(() => useSaveNickname());
  const saving = result.current("new");
  state.user = { ...state.user!, avatar_customization: { base: "fresh" } };
  finish({ id: "a", nickname: "new", avatar_customization: { base: "stale" }, nickname_changes_remaining: 1, nickname_changes_total: 3, nickname_next_change_at: null });
  await saving;
  expect(api.updateMe).toHaveBeenCalledWith({ nickname: "new" }, expect.any(AbortSignal), "a");
  expect(player.updateStats).toHaveBeenCalledWith({ username: "new" });
  expect(state.setAuthenticated).toHaveBeenCalledWith({
    id: "a", nickname: "new", avatar_customization: { base: "fresh" }, nickname_changes_remaining: 1, nickname_changes_total: 3, nickname_next_change_at: null,
  });
  expect(toasts.success).toHaveBeenCalledWith("profile.nicknameUpdated");
});

it("aborts the request when another account signs in mid-flight, and applies nothing", async () => {
  let signal!: AbortSignal;
  api.updateMe.mockImplementation((_body, s: AbortSignal) => {
    signal = s;
    return new Promise((_resolve, reject) => s.addEventListener("abort", () => reject(new DOMException("aborted", "AbortError"))));
  });
  const { result } = renderHook(() => useSaveNickname());
  const saving = result.current("new");
  await vi.waitFor(() => expect(api.updateMe).toHaveBeenCalled());
  switchTo({ id: "b" });
  await expect(saving).rejects.toThrow("aborted");
  expect(signal.aborted).toBe(true);
  expect(player.updateStats).not.toHaveBeenCalled();
  expect(state.setAuthenticated).not.toHaveBeenCalled();
  expect(toasts.error).not.toHaveBeenCalled();
  expect(state.listeners.size).toBe(0);
});

it("explains a refusal and rejects so an open editor keeps the text", async () => {
  api.updateMe.mockRejectedValue(new Error("nope"));
  const { result } = renderHook(() => useSaveNickname());
  await expect(result.current("new")).rejects.toThrow("nope");
  expect(toasts.error).toHaveBeenCalledWith("profile.nicknameUpdateFailed", { description: "profile.pleaseTryAgain" });
  expect(state.setAuthenticated).not.toHaveBeenCalled();
});

it("stays quiet when the server says another account signed the request", async () => {
  api.updateMe.mockRejectedValue(new ApiError("Signed in as another account", 409, { code: "ACCOUNT_MISMATCH" }));
  const { result } = renderHook(() => useSaveNickname());
  await expect(result.current("new")).rejects.toThrow();
  expect(toasts.error).not.toHaveBeenCalled();
  expect(state.setAuthenticated).not.toHaveBeenCalled();
});

it("on a cooldown refusal, refreshes only the name and quota, keeping a look saved meanwhile", async () => {
  api.updateMe.mockRejectedValue(new ApiError("cooldown", 429, { code: "NICKNAME_CHANGE_COOLDOWN" }));
  api.getMe.mockResolvedValue({ id: "a", nickname: "old", avatar_customization: { base: "stale" }, nickname_changes_remaining: 0, nickname_changes_total: 3, nickname_next_change_at: "2027-01-20T00:00:00Z" });
  state.user = { ...state.user!, avatar_customization: { base: "fresh" } };
  const { result } = renderHook(() => useSaveNickname());
  await expect(result.current("new")).rejects.toThrow();
  await vi.waitFor(() => expect(state.setAuthenticated).toHaveBeenCalled());
  expect(state.setAuthenticated).toHaveBeenCalledWith(expect.objectContaining({ avatar_customization: { base: "fresh" }, nickname_changes_remaining: 0 }));
});

it("runs a second rename only after the first has landed", async () => {
  const finishes: ((value: unknown) => void)[] = [];
  api.updateMe.mockImplementation(() => new Promise((resolve) => finishes.push(resolve)));
  const { result } = renderHook(() => useSaveNickname());
  const first = result.current("one");
  const second = result.current("two");
  await vi.waitFor(() => expect(api.updateMe).toHaveBeenCalledTimes(1));
  finishes[0]({ id: "a", nickname: "one", nickname_changes_remaining: 1 });
  await first;
  await vi.waitFor(() => expect(api.updateMe).toHaveBeenCalledTimes(2));
  finishes[1]({ id: "a", nickname: "two", nickname_changes_remaining: 0 });
  await second;
  expect(state.setAuthenticated).toHaveBeenLastCalledWith(expect.objectContaining({ nickname: "two", nickname_changes_remaining: 0 }));
});

it("drops a queued rename whose account signed out before its turn", async () => {
  const { result } = renderHook(() => useSaveNickname());
  const saving = result.current("new");
  switchTo({ id: "b" });
  await expect(saving).rejects.toThrow("account changed");
  expect(api.updateMe).not.toHaveBeenCalled();
});
