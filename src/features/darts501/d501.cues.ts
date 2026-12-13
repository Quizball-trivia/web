import { scoreLine, soleWinner, type RoomCue, type RoomStageSpec } from "@/features/wordgames/RoomStage";
import type { D501View } from "./d501.view";

/** A dart worth this much or more gets the big moment (a strike and the stands up) instead of a hop. */
const BIG_DART = 100;

/** What is left for each seat, as the stadium scoreboard's line. */
const boardLine = (view: D501View) => scoreLine(view.seats.map((s) => ({ seat: s.seat, value: Math.max(0, s.remaining) })), view.mySeat);

/**
 * Football Darts 501 on the match stage: the walk-on at the count-in, the thrower steps forward, a scoring dart is a
 * hop (a big one or a checkout a strike), a bust or a miss a groan, a leg won a celebration, the match the trophy moment.
 */
export function d501Cues(prev: D501View | null, next: D501View, cue: RoomCue): void {
  if (!prev && next.phase === "intro") cue.onIntro();
  if (prev && next.leg !== prev.leg) cue.onReset();

  // A dart is new when the leg's log has grown: `last` alone will not do, since a free answer (nothing thrown) shares
  // its id with the dart that follows it.
  // Every one of them plays: two can arrive in one step when the stage was not ready for the first.
  for (const dart of prev && prev.leg === next.leg ? next.darts.slice(prev.darts.length) : []) {
    if (dart.verdict === "checkout") cue.onScore(dart.by);
    else if (dart.verdict === "score") (dart.stat !== null && dart.stat >= BIG_DART ? cue.onScore : cue.onCorrect)(dart.by);
    else if (dart.verdict === "bust" || dart.verdict === "over180" || dart.verdict === "bogey" || dart.verdict === "miss" || dart.verdict === "time") cue.onMiss(dart.by);
  }

  if (next.phase === "over") {
    if (prev?.phase !== "over") cue.onWin(soleWinner(next.standings));
    cue.setBoard(null);
    return;
  }
  if (next.phase === "legEnd" && prev && prev.phase !== "legEnd" && next.legEnd?.winner != null && !next.final) cue.onCelebrate(next.legEnd.winner);
  cue.onTurn(next.phase === "turn" ? next.turn : null);
  cue.setBoard(next.phase === "intro" ? null : boardLine(next));
}

export const d501Stage: RoomStageSpec<D501View> = { cues: d501Cues };
