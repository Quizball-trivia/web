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
  /** A menu tap let through on a saved sign-in, before the account was read: what to ask if that sign-in is over. */
  askIfSignedOut: AuthIntent | null;
  open: (intent?: AuthIntent) => void;
  close: () => void;
  setAskIfSignedOut: (intent: AuthIntent | null) => void;
}

export const useAuthPromptStore = create<AuthPromptState>((set) => ({
  isOpen: false,
  intent: "signin",
  askIfSignedOut: null,
  open: (intent = "signin") => set({ isOpen: true, intent }),
  close: () => set({ isOpen: false }),
  setAskIfSignedOut: (askIfSignedOut) => set({ askIfSignedOut }),
}));
