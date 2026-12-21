import { closestPartyLayout } from "./closestPartyLayout";
import { lazy } from "react";
import { scoreLine, type RoomCue, type RoomStageSpec } from "@/features/wordgames/RoomStage";
import { ClosestSetPins, scalePoint } from "./ClosestSetPins";
import type { ClosestSetView } from "./closest.view";

/** What the stage plays between two views of a Closest Wins match or daily. */
export function closestCues(prev: ClosestSetView | null, next: ClosestSetView, cue: RoomCue) {
  const alone = next.scores.length === 1;
  if (!prev && next.phase === "wait") cue.onIntro();
  if (!alone) cue.setBoard(scoreLine(next.scores.map((s) => ({ seat: s.seat, value: s.score })), next.mySeat));

  let land = 0;
  const revealed = prev !== null && next.answer !== null && next.scale !== null && (prev.answer === null || prev.round !== next.round);
  if (revealed) {
    const best = next.winners.length === 1 ? next.winners[0] : null;
    const got = next.points.find((p) => p.seat === (best ?? next.mySeat));
    if (best !== null && cue.set) {
      // The needle runs while the ball is in the air: they meet at the answer.
      const top = !alone || got?.exact;
      land = cue.set.shoot(best, scalePoint(next.answer!, next.scale!), next.champion === best ? "win" : top ? "big" : "in", true);
    }
    if (land === 0) next.winners.forEach((s) => cue.onCorrect(s));
    const lost = next.points.filter((p) => !next.winners.includes(p.seat));
    const miss = () => lost.forEach((p) => cue.onMiss(p.seat));
    if (cue.set) cue.set.after(Math.max(land, 1_300), miss); else miss();
    if (cue.set && got && (got.points > 0 || alone)) cue.set.say(`+${got.points}`, got.exact ? "gold" : best !== null && best !== next.mySeat ? "rival" : got.points > 0 ? "you" : "bad", Math.max(land, 1_300));
  }
  if (next.phase === "over" && prev?.phase !== "over") {
    const win = () => cue.onWin(next.champion);
    if (cue.set && land > 0) cue.set.after(land + 500, win);
    else win();
  } else if (prev && prev.round !== next.round && next.phase === "guess") cue.onReset();
}

export const closestStage: RoomStageSpec<ClosestSetView> = {
  cues: closestCues,
  set: {
    partyLayout: closestPartyLayout,
    Scene: lazy(() => import("./ClosestSetScene")),
    Pins: ClosestSetPins,
    plate: (view, seat) => {
      const s = view.scores.find((x) => x.seat === seat);
      return { value: String(s?.score ?? 0), share: Math.min(1, (s?.score ?? 0) / Math.max(1, view.maxScore)), done: view.phase === "guess" && view.scores.length > 1 && !!s?.answered };
    },
    deadline: (view) => view.deadline,
  },
};
