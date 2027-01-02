import { renderHook } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { peekPostAuthRedirect, rememberPostAuthRedirect } from "@/lib/auth/postAuthRedirect";
import { useAuthPromptStore } from "@/stores/authPrompt.store";
import { useAuthStore } from "@/stores/auth.store";
import { STORAGE_KEYS } from "@/utils/storage";
import { useSignInFromAddress } from "../useSignInFromAddress";

const router = vi.hoisted(() => ({ replace: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router, useSearchParams: () => new URLSearchParams(window.location.search) }));

const DAY = "/horserace?dia=2027-01-08&c=tr";
const as = (status: string, user: object | null = null) => useAuthStore.setState({ status, user } as never);
const MEMBER = { id: "u1", onboarding_complete: true };
/** Another browser: it has the address and nothing else. */
const otherBrowser = () => { localStorage.removeItem(STORAGE_KEYS.POST_AUTH_REDIRECT); useAuthPromptStore.setState({ isOpen: false }); };
beforeEach(() => { otherBrowser(); router.replace.mockReset(); });
afterEach(() => { window.history.replaceState(null, "", "/"); as("loading"); });

it("the address carries where sign-in leads, so the same page opened in another browser leads there too", () => {
  as("anonymous");
  rememberPostAuthRedirect(DAY);
  window.history.replaceState(null, "", "/play?signin=1");
  renderHook(() => useSignInFromAddress()).unmount();
  expect(useAuthPromptStore.getState().isOpen).toBe(true);
  expect(new URLSearchParams(window.location.search).get("next")).toBe(DAY);

  // A guest there signs in and is led on; who is signed in there already goes straight on.
  otherBrowser();
  const guest = renderHook(() => useSignInFromAddress());
  expect([useAuthPromptStore.getState().isOpen, peekPostAuthRedirect()]).toEqual([true, DAY]);
  as("authenticated", MEMBER); guest.rerender();
  // (The gate leads them on, to what they asked for last.)
  expect(router.replace).not.toHaveBeenCalled();
  guest.unmount(); otherBrowser();
  renderHook(() => useSignInFromAddress()).unmount();
  expect(router.replace).toHaveBeenCalledWith(DAY);
  router.replace.mockReset();
  as("authenticated", { id: "u2", onboarding_complete: false });
  renderHook(() => useSignInFromAddress());
  expect([router.replace.mock.calls.length, peekPostAuthRedirect()]).toEqual([0, DAY]);
});

it("leads nowhere a sign-in may not return to, and does nothing without being asked", () => {
  as("authenticated", MEMBER);
  for (const next of ["https://evil.example/play", "//evil.example", "/settings", "javascript:alert(1)"]) {
    window.history.replaceState(null, "", `/play?signin=1&next=${encodeURIComponent(next)}`);
    renderHook(() => useSignInFromAddress()).unmount();
  }
  window.history.replaceState(null, "", `/play?next=${encodeURIComponent(DAY)}`);
  renderHook(() => useSignInFromAddress()).unmount();
  as("anonymous");
  renderHook(() => useSignInFromAddress()).unmount();
  expect([router.replace.mock.calls.length, useAuthPromptStore.getState().isOpen, peekPostAuthRedirect()]).toEqual([0, false, null]);
});

it("a game that says where it leads is not led to what an earlier one left behind", () => {
  as("anonymous");
  rememberPostAuthRedirect(DAY);
  window.history.replaceState(null, "", "/play?signin=1&next=%2Fguess-the-goal");
  renderHook(() => useSignInFromAddress());
  expect([peekPostAuthRedirect(), window.location.search]).toEqual(["/guess-the-goal", "?signin=1&next=%2Fguess-the-goal"]);
});
