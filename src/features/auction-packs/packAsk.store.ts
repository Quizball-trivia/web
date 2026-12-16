import { create } from "zustand";

/** A pack the host chose to look at from a member's ask, in that room: the room's packs row opens its sheet. */
export const usePackAskStore = create<{
  requested: { lobbyId: string; slug: string } | null;
  request: (lobbyId: string, slug: string) => void;
  clear: () => void;
}>((set) => ({
  requested: null,
  request: (lobbyId, slug) => set({ requested: { lobbyId, slug } }),
  clear: () => set({ requested: null }),
}));
