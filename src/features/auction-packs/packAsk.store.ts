import { create } from "zustand";

/** A pack the host chose to look at from a member's ask: the room's packs row opens its sheet (now, or once shown). */
export const usePackAskStore = create<{ requested: string | null; request: (slug: string) => void; clear: () => void }>((set) => ({
  requested: null,
  request: (slug) => set({ requested: slug }),
  clear: () => set({ requested: null }),
}));
