import { lazy } from "react";
import { d501Copy } from "./d501.copy";
import { D501SetPins, dartPoint } from "./D501SetPins";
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
  let land = 0;
  for (const dart of prev && prev.leg === next.leg ? next.darts.slice(prev.darts.length) : []) {
    const at = cue.set ? dartPoint(dart) : null;
    if (cue.set && at) {
      const big = dart.verdict === "checkout" || (dart.verdict === "score" && (dart.stat ?? 0) >= BIG_DART);
      const off = dart.verdict !== "checkout" && dart.verdict !== "score";
      const ms = cue.set.shoot(dart.by, at, dart.verdict === "checkout" && next.phase === "over" ? "win" : big ? "big" : off ? "off" : "in");
      land = Math.max(land, ms);
      if (off) cue.set.after(ms, () => cue.onMiss(dart.by));
      else if (ms === 0) cue.onCorrect(dart.by);
      if (dart.verdict === "checkout") cue.set.say(dart.by === cue.me ? d501Copy(cue.set.locale).legWonYou : String(dart.stat ?? 0), dart.by === cue.me ? "gold" : "rival", ms);
      else if (big) cue.set.say(String(dart.stat), dart.by === cue.me ? "you" : "rival", ms);
      continue;
    }
    if (dart.verdict === "checkout") cue.onScore(dart.by);
    else if (dart.verdict === "score") (dart.stat !== null && dart.stat >= BIG_DART ? cue.onScore : cue.onCorrect)(dart.by);
    else if (dart.verdict === "bust" || dart.verdict === "over180" || dart.verdict === "bogey" || dart.verdict === "miss" || dart.verdict === "time") cue.onMiss(dart.by);
  }

  if (next.phase === "over") {
    const win = () => cue.onWin(soleWinner(next.standings));
    if (prev?.phase !== "over") {
      if (cue.set && land > 0) cue.set.after(land + 500, win);
      else win();
    }
    cue.setBoard(null);
    return;
  }
  if (next.phase === "legEnd" && prev && prev.phase !== "legEnd" && next.legEnd?.winner != null && !next.final) {
    const winner = next.legEnd.winner;
    if (cue.set && land > 0) cue.set.after(land + 500, () => cue.onCelebrate(winner));
    else cue.onCelebrate(winner);
  }
  cue.onTurn(next.phase === "turn" ? next.turn : null);
  cue.setBoard(next.phase === "intro" ? null : boardLine(next));
}

export const d501Stage: RoomStageSpec<D501View> = {
  cues: d501Cues,
  set: {
    Scene: lazy(() => import("./D501SetScene")),
    Pins: D501SetPins,
    plate: (view, seat) => {
      const s = view.seats[seat];
      return { value: String(Math.max(0, s?.remaining ?? 0)), share: s ? 1 - Math.max(0, s.remaining) / 501 : 0, dots: view.legs > 1 ? { filled: s?.legsWon ?? 0, total: Math.floor(view.legs / 2) + 1 } : undefined };
    },
    deadline: (view) => (view.phase === "turn" ? view.deadline : null),
  },
};
