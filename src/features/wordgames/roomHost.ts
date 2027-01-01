import { createContext, useContext, type ReactNode } from "react";
import type { AvatarCustomization } from "@/types/game";

/**
 * Who shows Kick Off when it is not Quizball itself: a partner's page (Freecroco), with its own player, its own ways out
 * and its own result, and nothing of Quizball's around the match (ranks, karma, emotes, rematch, friends, the Store).
 * Absent everywhere on Quizball.
 */
export interface RoomHost {
  /** The name the player goes by there. */
  selfName: string | null;
  selfLook: AvatarCustomization | null;
  /** The search became this match. */
  onMatched: (matchId: string) => void;
  /** The server would not start a search (its error code). */
  onRefused: (code: string) => void;
  /** Away from the game. */
  onExit: () => void;
  exitLabel: string;
  /** What leaving costs, in the leave window. */
  leaveText: string;
  /** What the match was worth, in the place of Quizball's rank. */
  result: ReactNode;
}

export const RoomHostContext = createContext<RoomHost | null>(null);
export const useRoomHost = (): RoomHost | null => useContext(RoomHostContext);
