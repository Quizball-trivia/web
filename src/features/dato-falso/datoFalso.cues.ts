import { scoreLine, soleWinner, type RoomCue, type RoomStageSpec } from "@/features/wordgames/RoomStage";
import type { DatoFalsoServerView } from "./datoFalso.server";

/**
 * Odd One Out on the match stage: everyone answers a card at once, so nobody steps forward; at the reveal a seat that
 * found the fake hops (a doubled one strikes) and a seat that did not groans.
 */
export function datoFalsoCues(prev: DatoFalsoServerView | null, next: DatoFalsoServerView, cue: RoomCue): void {
  if (!prev && next.phase === "intro") cue.onIntro();

  if (prev && next.reveal && next.reveal.card !== prev.reveal?.card) {
    for (const entry of next.reveal.entries) {
      if (entry.right) (entry.doubled ? cue.onScore : cue.onCorrect)(entry.seat);
      else cue.onMiss(entry.seat);
    }
  }

  if (next.phase === "over") {
    if (prev?.phase !== "over") cue.onWin(soleWinner(next.standings));
    cue.setBoard(null);
    return;
  }
  cue.onTurn(null);
  cue.setBoard(next.phase === "intro" ? null : scoreLine(next.seats.map((s) => ({ seat: s.seat, value: s.score })), next.mySeat));
}

export const datoFalsoStage: RoomStageSpec<DatoFalsoServerView> = { cues: datoFalsoCues };
