import { act, render } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const auth = vi.hoisted(() => ({ dialog: vi.fn(), handleAuthModeChange: vi.fn() }));
vi.mock("@/features/welcome/useWelcomeAuthController", () => ({
  useWelcomeAuthController: () => new Proxy({ handleAuthModeChange: auth.handleAuthModeChange, authMode: "signin" }, {
    get: (target, prop) => (prop in target ? target[prop as keyof typeof target] : vi.fn()),
  }),
}));
vi.mock("@/features/welcome/WelcomeLoginDialog", () => ({ WelcomeLoginDialog: (props: unknown) => { auth.dialog(props); return null; } }));
vi.mock("@/lib/auth/useGeorgianPhoneAuthAvailability", () => ({ useGeorgianPhoneAuthAvailability: () => ({ available: false }) }));

const { GuestAuthDialog } = await import("../GuestAuthDialog");
const { useAuthPromptStore } = await import("@/stores/authPrompt.store");

describe("GuestAuthDialog", () => {
  beforeEach(() => { auth.handleAuthModeChange.mockClear(); act(() => useAuthPromptStore.getState().close()); });

  it("opens Social on registration with explicit guest progress confirmation and restores normal sign-in on the next visit", () => {
    render(<GuestAuthDialog />);
    act(() => useAuthPromptStore.getState().open("social"));
    expect(auth.handleAuthModeChange).toHaveBeenLastCalledWith("signup");
    expect(auth.dialog).toHaveBeenLastCalledWith(expect.objectContaining({ requireGuestConfirmation: true }));
    act(() => useAuthPromptStore.getState().close());
    act(() => useAuthPromptStore.getState().open());
    expect(auth.dialog).toHaveBeenLastCalledWith(expect.objectContaining({ requireGuestConfirmation: false }));
  });

  it("review 2026-10-06 W1: opens on whatever the button asked for, every time (create account, then a plain sign-in)", () => {
    render(<GuestAuthDialog />);
    act(() => useAuthPromptStore.getState().open("signup"));
    expect(auth.handleAuthModeChange).toHaveBeenLastCalledWith("signup");
    act(() => useAuthPromptStore.getState().close());
    act(() => useAuthPromptStore.getState().open());
    expect(auth.handleAuthModeChange).toHaveBeenLastCalledWith("signin");
  });
});
