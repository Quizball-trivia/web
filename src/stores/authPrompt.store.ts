import { create } from "zustand";

/**
 * Opens the guest sign-in dialog from anywhere on a guest-visible screen (the
 * Play page in its non-authenticated state). Any tap that needs an account —
 * ranked, find-opponent, friend rooms, real-coin games — calls `open()` and the
 * mounted GuestAuthDialog takes it from there.
 */
type AuthIntent = "signin" | "signup" | "social";

interface AuthPromptState {
  isOpen: boolean;
  /** Which panel the dialog opens on: a "create account" button opens registration. */
  intent: AuthIntent;
  /** A menu tap let through on a saved sign-in before the account was read: where it goes, and what to ask there if that sign-in is over. */
  earlyTap: { path: string; intent: AuthIntent } | null;
  /** The member chose Log out: leaving a member-only page now is no request to sign in. */
  loggingOut: boolean;
  open: (intent?: AuthIntent) => void;
  close: () => void;
  setEarlyTap: (tap: AuthPromptState["earlyTap"]) => void;
  setLoggingOut: (loggingOut: boolean) => void;
}

export const useAuthPromptStore = create<AuthPromptState>((set) => ({
  isOpen: false,
  intent: "signin",
  earlyTap: null,
  loggingOut: false,
  open: (intent = "signin") => set({ isOpen: true, intent }),
  close: () => set({ isOpen: false }),
  setEarlyTap: (earlyTap) => set({ earlyTap }),
  setLoggingOut: (loggingOut) => set({ loggingOut }),
}));
