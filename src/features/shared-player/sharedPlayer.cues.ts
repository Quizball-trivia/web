import { lazy } from "react";
import { SHOW } from "@/features/stage/set/show";
import { SharedSetPins } from "./SharedSetPins";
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
  let land = 0;
  if (prev && next.reveal && next.reveal !== prev.reveal && next.reveal.round !== prev.reveal?.round) {
    const { winners } = next.reveal;
    if (winners.length === 1 && cue.set) {
      land = cue.set.shoot(winners[0], { x: SHOW.x, y: SHOW.y + 0.3 }, next.phase === "over" ? "win" : "big");
      if (land === 0) cue.onCorrect(winners[0]);
      cue.set.say(`+${next.reveal.gains[winners[0]] ?? 1}`, winners[0] === next.mySeat ? "you" : "rival", land);
    } else if (winners.length === 1) cue.onScore(winners[0]);
    // Winners sharing a round: one whose answer went straight to the reveal has not had its hop yet.
    else if (winners.length > 1) { for (const seat of winners) if (prev.round !== next.round || !prev.seats.find((s) => s.seat === seat)?.answered) cue.onCorrect(seat); }
    else if (winners.length === 0) for (const seat of next.seats) if (seat.status === "in") cue.onMiss(seat.seat);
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
  cue.onTurn(null);
  cue.setBoard(next.phase === "countdown" && next.results.length === 0 ? null : scoreLine(next.seats.map((s) => ({ seat: s.seat, value: s.score })), next.mySeat));
}

export const sharedPlayerStage: RoomStageSpec<SharedPlayerView> = {
  cues: sharedPlayerCues,
  set: {
    Scene: lazy(() => import("./SharedSetScene")),
    Pins: SharedSetPins,
    plate: (view, seat) => {
      const s = view.seats.find((x) => x.seat === seat);
      const racing = view.phase === "race" || view.phase === "settle";
      return { value: String(s?.score ?? 0), share: (s?.score ?? 0) / Math.max(1, view.pointsToWin), dots: { filled: Math.min(view.pointsToWin, s?.score ?? 0), total: view.pointsToWin }, done: racing && !!s?.answered };
    },
    deadline: (view) => (view.phase === "race" ? view.deadline : null),
  },
};
