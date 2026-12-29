import { renderHook } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { useSaveAvatar } from "../useSaveAvatar";

const state = vi.hoisted(() => ({ user: { id: "a" } as { id: string } | null, setAuthenticated: vi.fn() }));
const api = vi.hoisted(() => ({ updateMe: vi.fn() }));
const player = vi.hoisted(() => ({ updateStats: vi.fn() }));
const toasts = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));

vi.mock("@/stores/auth.store", () => {
  const useAuthStore = (select: (s: typeof state) => unknown) => select(state);
  useAuthStore.getState = () => state;
  return { useAuthStore };
});
vi.mock("@/lib/api/endpoints", () => ({ updateMe: api.updateMe }));
vi.mock("@/contexts/PlayerContext", () => ({ usePlayer: () => ({ updateStats: player.updateStats }) }));
vi.mock("@/contexts/LocaleContext", () => ({ useLocale: () => ({ t: (key: string) => key }) }));
vi.mock("@/lib/avatars", () => ({ decodeAvatarCustomization: (url: string) => ({ base: url }) }));
vi.mock("sonner", () => ({ toast: toasts }));

beforeEach(() => {
  state.user = { id: "a" };
  state.setAuthenticated.mockReset();
  api.updateMe.mockReset();
  player.updateStats.mockReset();
  toasts.success.mockReset();
  toasts.error.mockReset();
});

it("saves the look to the account and the live player", async () => {
  api.updateMe.mockResolvedValue({ id: "a", avatar_url: null, avatar_customization: { base: "look" } });
  const { result } = renderHook(() => useSaveAvatar());
  await expect(result.current("look")).resolves.toBe(true);
  expect(api.updateMe).toHaveBeenCalledWith({ avatar_url: null, avatar_customization: { base: "look" } }, undefined, "a");
  expect(player.updateStats).toHaveBeenCalledWith({ avatarCustomization: { base: "look" } });
  expect(state.setAuthenticated).toHaveBeenCalledWith({ id: "a", avatar_url: null, avatar_customization: { base: "look" } });
  expect(toasts.success).toHaveBeenCalledWith("profile.avatarUpdated");
});

it("applies nothing when another account signed in while the save was on its way", async () => {
  let finish!: (value: unknown) => void;
  api.updateMe.mockReturnValue(new Promise((resolve) => { finish = resolve; }));
  const { result } = renderHook(() => useSaveAvatar());
  const saving = result.current("look");
  state.user = { id: "b" };
  finish({ id: "a", avatar_url: null, avatar_customization: { base: "look" } });
  await expect(saving).resolves.toBe(false);
  expect(player.updateStats).not.toHaveBeenCalled();
  expect(state.setAuthenticated).not.toHaveBeenCalled();
  expect(toasts.success).not.toHaveBeenCalled();
});

it("reports a failed save and keeps the old look", async () => {
  api.updateMe.mockRejectedValue(new Error("nope"));
  const { result } = renderHook(() => useSaveAvatar());
  await expect(result.current("look")).resolves.toBe(false);
  expect(player.updateStats).not.toHaveBeenCalled();
  expect(toasts.error).toHaveBeenCalledWith("profile.avatarUpdateFailed", { description: "nope" });
});
