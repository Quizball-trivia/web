import { scoreLine, type RoomCue, type RoomStageSpec } from "@/features/wordgames/RoomStage";
import type { ConexionesServerView } from "./conexiones.server";

/**
 * Connections on the match stage: the seat to move steps forward, a group found is a hop, a wrong four or a clock run
 * out a groan, naming the link right a strike, and the winner gets the trophy moment.
 */
export function conexionesCues(prev: ConexionesServerView | null, next: ConexionesServerView, cue: RoomCue): void {
  if (!prev && next.phase === "intro") cue.onIntro();
  if (prev && next.board !== prev.board) cue.onReset();

  // Every new try plays: two can arrive in one step when the stage was not ready for the first.
  for (const attempt of prev && prev.board === next.board ? next.tries.slice(prev.tries.length) : []) {
    if (attempt.verdict === "right") cue.onCorrect(attempt.seat);
    else cue.onMiss(attempt.seat);
  }
  if (prev && next.named && !prev.named) (next.named.right ? cue.onScore : cue.onMiss)(next.named.seat);

  if (next.phase === "over") {
    if (prev?.phase !== "over") cue.onWin(next.result?.winner ?? null);
    cue.setBoard(null);
    return;
  }
  cue.onTurn(next.phase === "turn" || next.phase === "name" ? next.turn : null);
  cue.setBoard(next.phase === "intro" ? null : scoreLine(next.scores.map((value, seat) => ({ seat, value })), next.mySeat));
}

export const conexionesStage: RoomStageSpec<ConexionesServerView> = { cues: conexionesCues };
