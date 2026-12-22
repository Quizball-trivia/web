import type { AvatarCustomization } from "@/types/game";
import type { BoardCopy } from "../board.copy";
import type { Action, BoardPack, BoardState, PackIndex } from "../board.rules";
import type { Fx } from "../fx/useBoardFx";

export interface BoardScreenProps {
  state: BoardState;
  /** The whole pack (a local game only); a room screen has the per-seat view and its index. */
  pack?: BoardPack;
  idx: PackIndex;
  mySeat: number;
  locale: string;
  now: number;
  avatars: AvatarCustomization[];
  onAction: (action: Action) => void;
  onPlayAgain?: () => void;
  /** Sounds and music (off for frozen review screens). */
  audio?: boolean;
  /** The rules sheet is open: a local game against bots stops its clock meanwhile (a room's shared clock cannot). */
  onPause?: (paused: boolean) => void;
  /** In a room: no page frame of its own (the room shell has one), and a way to leave the match. */
  bare?: boolean;
  /** Moves the server refused so far: a question card resets (unlocks) on a new refusal. */
  refusals?: number;
  /** Coins this player won (an online table), shown on the result. */
  coins?: number | null;
  /** Why a top-two place paid nothing (an online table), under the result. */
  coinsNote?: string | null;
  /** Finished online game: the account to offer "Add friend" for, by seat (seatFriendId). */
  friendIds?: ReadonlyArray<string | null>;
  /** A way off the result besides playing again (an online table: back to the game's page). */
  exit?: { label: string; onExit: () => void };
  onLeave?: () => void;
  /** A live match on the server: leaving for a moment is possible. */
  online?: boolean;
}

/** What the board and its middle need on top of the screen's props: the copy and the current effects. */
export type RingProps = BoardScreenProps & { copy: BoardCopy; fx: Fx | null; held: boolean; skip: () => void;
  /** Where the tokens stand as the player sees them: before a die lands this is still the old square. */
  shown: BoardState };
