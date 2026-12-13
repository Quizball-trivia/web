import type { RoomCue, RoomStageSpec } from "@/features/wordgames/RoomStage";
import type { DraftRoomView } from "./draft.room";

/**
 * Football Draft rooms on the match stage: the seat picking steps forward, every signing is a hop, and the seat whose
 * season wins the room gets the trophy moment.
 */
export function draftCues(prev: DraftRoomView | null, next: DraftRoomView, cue: RoomCue): void {
  if (!prev && next.phase === "picking" && next.taken.length === 0) cue.onIntro();
  for (const signing of prev ? next.taken.slice(prev.taken.length) : []) cue.onCorrect(signing.seat);
  if (next.phase !== "picking") {
    if (next.phase === "over" && prev?.phase !== "over") cue.onWin(next.winner);
    return;
  }
  cue.onTurn(next.activeSeat);
}

export const draftStage: RoomStageSpec<DraftRoomView> = { cues: draftCues };
