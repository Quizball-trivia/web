import { scoreLine, soleWinner, type RoomCue, type RoomStageSpec } from "@/features/wordgames/RoomStage";
import type { SharedPlayerView } from "./sharedPlayer.view";

/**
 * Played for Both on the match stage: everyone races at once, so nobody steps forward; a seat that gets its answer in
 * hops, the round's winner strikes (winners sharing a round hop), and a round nobody solved gets a groan from all.
 */
export function sharedPlayerCues(prev: SharedPlayerView | null, next: SharedPlayerView, cue: RoomCue): void {
  if (!prev && next.phase === "countdown" && next.results.length === 0) cue.onIntro();
  if (prev && next.round !== prev.round) cue.onReset();

  if (prev && prev.round === next.round && (next.phase === "race" || next.phase === "settle")) {
    for (const seat of next.seats) if (seat.answered && !prev.seats.find((s) => s.seat === seat.seat)?.answered) cue.onCorrect(seat.seat);
  }
  if (prev && next.reveal && next.reveal !== prev.reveal && next.reveal.round !== prev.reveal?.round) {
    const { winners } = next.reveal;
    if (winners.length === 1) cue.onScore(winners[0]);
    // Winners sharing a round: one whose answer went straight to the reveal has not had its hop yet.
    else if (winners.length > 1) { for (const seat of winners) if (prev.round !== next.round || !prev.seats.find((s) => s.seat === seat)?.answered) cue.onCorrect(seat); }
    else if (winners.length === 0) for (const seat of next.seats) if (seat.status === "in") cue.onMiss(seat.seat);
  }

  if (next.phase === "over") {
    if (prev?.phase !== "over") cue.onWin(soleWinner(next.standings));
    cue.setBoard(null);
    return;
  }
  cue.onTurn(null);
  cue.setBoard(next.phase === "countdown" && next.results.length === 0 ? null : scoreLine(next.seats.map((s) => ({ seat: s.seat, value: s.score })), next.mySeat));
}

export const sharedPlayerStage: RoomStageSpec<SharedPlayerView> = { cues: sharedPlayerCues };
