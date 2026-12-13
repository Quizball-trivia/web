import { type RoomCue, type RoomStageSpec } from "@/features/wordgames/RoomStage";
import type { FootballRaceServerView } from "./race.server";

/**
 * Horserace on the match stage: the walk-on as the race is called, a hop for every seat whose nation moves up at a
 * reveal (a strike for reaching the line), and the winner's trophy moment. Picks are made at once: nobody steps forward.
 */
export function raceCues(prev: FootballRaceServerView | null, next: FootballRaceServerView, cue: RoomCue): void {
  if (next.phase === "intro" && prev?.phase !== "intro") cue.onIntro();

  if (prev && next.phase !== "draft") {
    for (const seat of next.seats) {
      const before = prev.seats.find((s) => s.seat === seat.seat)?.position ?? seat.position;
      if (seat.position > before) (seat.position >= next.target ? cue.onScore : cue.onCorrect)(seat.seat);
    }
  }

  if (next.phase === "over") {
    if (prev?.phase !== "over" && !next.cancelled) cue.onWin(next.winners?.length === 1 ? next.winners[0] : null);
    cue.setBoard(null);
    return;
  }
  // The draft's turn counts along its shuffled order: the seat choosing is the one at that place in it.
  cue.onTurn(next.phase === "draft" && next.draft.turn !== null ? next.draft.order[next.draft.turn] ?? null : null);
  cue.setBoard(next.phase === "pick" || next.phase === "reveal" ? next.tournament.label : null);
}

export const raceStage: RoomStageSpec<FootballRaceServerView> = { cues: raceCues };
