import { SHOW, type RoomSetSpec } from "@/features/stage/set/show";
import { soleWinner, type RoomCue, type RoomStageSpec } from "@/features/wordgames/RoomStage";
import type { DuelRankedView } from "./duelRanked";

/**
 * A ranked duel on the match stage, from what every duel view has: the walk-on at 0–0, a strike for the seat that
 * takes points (a hop each when both do), whose turn it is where the game has turns, and the winner's trophy moment.
 * `moments` adds what only that game knows (a mine, a wrong name) and runs before the points are played.
 */
export function duelRankedStage<V extends DuelRankedView>(moments?: (prev: V, next: V, cue: RoomCue) => void, set?: RoomSetSpec<V>): RoomStageSpec<V> {
  return {
    set,
    cues(prev, next, cue) {
      if (!prev && !next.over && next.scores[0] === 0 && next.scores[1] === 0) cue.onIntro();
      let land = 0;
      if (prev) {
        moments?.(prev, next, cue);
        const gained = [0, 1].filter((seat) => next.scores[seat] > prev.scores[seat]);
        if (gained.length === 2) gained.forEach((seat) => cue.onCorrect(seat));
        else if (gained.length === 1 && cue.set) {
          land = cue.set.shoot(gained[0], SHOW, next.over ? "win" : "big");
          if (land === 0) cue.onCorrect(gained[0]);
          cue.set.say(`+${next.scores[gained[0]] - prev.scores[gained[0]]}`, gained[0] === cue.me ? "you" : "rival", land);
        } else if (gained.length === 1) cue.onScore(gained[0]);
      }
      if (next.over) {
        const win = () => cue.onWin(soleWinner(next.standings));
        if (!prev?.over) {
          if (cue.set && land > 0) cue.set.after(land + 500, win);
          else win();
        }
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
