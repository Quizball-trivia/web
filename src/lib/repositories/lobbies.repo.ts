import { api } from "@/lib/api/api";
import { CLIENT_ROOM_GAMES } from "@/lib/realtime/clientGames";
import { API_BASE_URL } from "@/lib/config";
import type { LobbyJoinRoomInfo } from "@/lib/realtime/socket.types";
import { timeoutSignal } from "@/lib/timeoutSignal";
import type { paths } from "@/types/api.generated";

export type ListPublicLobbiesQuery =
  paths["/api/v1/lobbies/public"]["get"]["parameters"]["query"];

export const lobbiesRepo = {
  /** Declares the room games this page can draw: rooms of a newer game are listed only to pages that can open them. */
  listPublicLobbies: async (query?: ListPublicLobbiesQuery) => {
    return api.GET("/api/v1/lobbies/public", { query: { ...query, games: CLIENT_ROOM_GAMES.join(",") } as ListPublicLobbiesQuery });
  },

  /** Who made the room behind an invite link and which game it plays; null when the server cannot say. */
  inviteRoom: async (code: string): Promise<LobbyJoinRoomInfo | null> => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/v1/lobbies/invite/${encodeURIComponent(code)}`, { signal: timeoutSignal(5_000) });
      return response.ok ? ((await response.json()) as LobbyJoinRoomInfo) : null;
    } catch {
      return null;
    }
  },
};
