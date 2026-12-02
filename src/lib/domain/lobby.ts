import type { Flair } from "@/features/flair/api";
import type { AvatarCustomization } from "@/types/game";
import type { DuelGameId, LobbyGameMode } from "@/lib/realtime/socket.types";

export interface PublicLobby {
  lobbyId: string;
  inviteCode: string;
  displayName: string;
  host: {
    id: string;
    username: string;
    avatarUrl?: string;
    avatarCustomization?: AvatarCustomization | null;
    /** Season 3: the host's frame + stamp, earned title, pin 1 (absent when switched off). */
    flair?: Flair | null;
  };
  memberCount: number;
  maxMembers: number;
  createdAt: string;
  gameMode: LobbyGameMode;
  /** The game of a duel room; null for every other mode. */
  duelGame: DuelGameId | null;
  isPublic: boolean;
}
