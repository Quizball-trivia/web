import { create } from "zustand";

/** Lets the bell reopen a letter the player has already closed. */
type LetterPromptState = { reopenId: string | null; reopen: (id: string) => void; clear: () => void };

export const useLetterPromptStore = create<LetterPromptState>((set) => ({
  reopenId: null,
  reopen: (id) => set({ reopenId: id }),
  clear: () => set({ reopenId: null }),
}));
