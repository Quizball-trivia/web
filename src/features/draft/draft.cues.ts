import type { RoomCue, RoomStageSpec } from "@/features/wordgames/RoomStage";
import type { DraftRoomView } from "./draft.room";

const signed = (view: DraftRoomView, seat: number) => (view.picks[seat] ?? []).filter((pick) => pick !== null).length;

/**
 * Football Draft rooms on the match stage: the seat picking steps forward and every signing is a hop. The result has
 * its own reveal (the seasons, or a two-seat room's match played out), so the stage does not name the winner ahead of it.
 */
export function draftCues(prev: DraftRoomView | null, next: DraftRoomView, cue: RoomCue): void {
  if (!prev && next.phase === "picking" && next.picks.every((_, seat) => signed(next, seat) === 0)) cue.onIntro();
  // Signings are read from each seat's squad: the round's own list is emptied when the round moves on.
  if (prev) next.picks.forEach((_, seat) => { if (signed(next, seat) > signed(prev, seat)) cue.onCorrect(seat); });
  cue.onTurn(next.phase === "picking" ? next.activeSeat : null);
}

export const draftStage: RoomStageSpec<DraftRoomView> = { cues: draftCues };
