import { scoreLine, soleWinner, type RoomCue, type RoomStageSpec } from "@/features/wordgames/RoomStage";
import type { TenableView } from "./tenable.view";

/**
 * Tenable on the match stage: the walk-on at the count-in, the seat on the clock steps forward, a right answer is a
 * hop (the top of the list a strike), a wrong one or a clock run out a groan, and the match's winner gets the trophy moment.
 */
export function tenableCues(prev: TenableView | null, next: TenableView, cue: RoomCue): void {
  if (!prev && next.phase === "intro") cue.onIntro();
  if (prev && next.list !== prev.list) cue.onReset();

  const last = next.last;
  if (prev && last && (last.epoch !== prev.last?.epoch || last.attempt !== prev.last?.attempt)) {
    if (last.kind === "right") (last.rank === 1 ? cue.onScore : cue.onCorrect)(last.seat);
    else if (last.kind === "wrong" || last.kind === "time") cue.onMiss(last.seat);
  }

  if (next.phase === "over") {
    if (prev?.phase !== "over") cue.onWin(soleWinner(next.standings));
    cue.setBoard(null);
    return;
  }
  cue.onTurn(next.phase === "turn" ? next.turn : null);
  cue.setBoard(next.phase === "intro" ? null : scoreLine(next.seats.map((s) => ({ seat: s.seat, value: s.score })), next.mySeat));
}

export const tenableStage: RoomStageSpec<TenableView> = { cues: tenableCues };
