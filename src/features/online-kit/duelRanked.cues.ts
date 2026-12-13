import { soleWinner, type RoomCue, type RoomStageSpec } from "@/features/wordgames/RoomStage";
import type { DuelRankedView } from "./duelRanked";

/**
 * A ranked duel on the match stage, from what every duel view has: the walk-on at 0–0, a strike for the seat that
 * takes points (a hop each when both do), whose turn it is where the game has turns, and the winner's trophy moment.
 * `moments` adds what only that game knows (a mine, a wrong name) and runs before the points are played.
 */
export function duelRankedStage<V extends DuelRankedView>(moments?: (prev: V, next: V, cue: RoomCue) => void): RoomStageSpec<V> {
  return {
    cues(prev, next, cue) {
      if (!prev && !next.over && next.scores[0] === 0 && next.scores[1] === 0) cue.onIntro();
      if (prev) {
        moments?.(prev, next, cue);
        const gained = [0, 1].filter((seat) => next.scores[seat] > prev.scores[seat]);
        if (gained.length === 2) gained.forEach((seat) => cue.onCorrect(seat));
        else if (gained.length === 1) cue.onScore(gained[0]);
      }
      if (next.over) {
        if (!prev?.over) cue.onWin(soleWinner(next.standings));
        cue.setBoard(null);
        return;
      }
      const turn = (next as { turn?: unknown }).turn;
      cue.onTurn(next.phase === "turn" && (turn === 0 || turn === 1) ? turn : null);
      const mine = cue.me === 1 ? 1 : 0;
      cue.setBoard(`${next.scores[mine]} – ${next.scores[mine === 0 ? 1 : 0]}`);
    },
  };
}
