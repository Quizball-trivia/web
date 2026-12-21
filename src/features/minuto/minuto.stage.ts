import { SHOW_LAYOUT } from "@/features/stage/set/show";
import { lazy } from "react";
import type { MinutoDuelView } from "@/features/duel/duel.views";
import type { DuelRankedView } from "@/features/online-kit/duelRanked";
import { duelRankedStage } from "@/features/online-kit/duelRanked.cues";
import type { RoomSetSpec } from "@/features/stage/set/show";
import type { RoomCue } from "@/features/wordgames/RoomStage";
import { MinutoSetPins, minutePoint } from "./MinutoSetPins";

/** What Minute on the show set: the match against an opponent and the daily played alone. */
type View = MinutoDuelView & DuelRankedView;

/** At the reveal whoever took points strikes at the goal's minute; a goal nobody came near is a groan. */
export function minutoMoments(prev: View, next: View, cue: RoomCue): boolean | number {
  if (!next.settled || next.results.length <= prev.results.length || !cue.set) return false;
  const answer = next.settled.answer.base + next.settled.answer.added;
  const seats = next.seatStatus.map((_, i) => i);
  const scored = seats.filter((s) => next.settled!.points[s] > 0);
  if (scored.length === 0) { seats.forEach((s) => cue.onMiss(s)); return true; }
  // One strike, at the minute itself; a shared round is everyone's hop.
  const best = scored.reduce((a, b) => (next.settled!.points[b] > next.settled!.points[a] ? b : a));
  if (scored.length > 1 && next.settled.points[0] === next.settled.points[1]) { scored.forEach((s) => cue.onCorrect(s)); cue.set.say(`+${next.settled.points[0]}`, "gold"); return true; }
  const land = cue.set.shoot(best, minutePoint(answer, 1.9), next.over ? "win" : "big", true);
  if (land === 0) cue.onCorrect(best);
  cue.set.say(`+${next.settled.points[best]}`, best === cue.me ? "you" : "rival", land);
  return land;
}

export const minutoSet: RoomSetSpec<View> = {
  Scene: lazy(() => import("./MinutoSetScene")),
  layout: { ...SHOW_LAYOUT, share: 0.32 },
  Pins: MinutoSetPins,
  plate: (view, seat) => ({ value: String(view.scores[seat]), share: view.scores[seat] / (view.totalRounds * 3), done: view.phase === "guess" && view.answered[seat] === true }),
  deadline: (view) => (view.phase === "guess" ? view.deadline : null),
};

export const minutoStage = duelRankedStage<View>(minutoMoments, minutoSet);
