import { lazy } from "react";
import type { DuelRankedView } from "@/features/online-kit/duelRanked";
import { duelRankedStage } from "@/features/online-kit/duelRanked.cues";
import type { PistasDuelView } from "@/features/duel/duel.views";
import { SHOW, type RoomSetSpec } from "@/features/stage/set/show";
import type { RoomCue } from "@/features/wordgames/RoomStage";
import { PistasSetPins } from "./PistasSetPins";

/** Football Clues on the show set: shared by the match against an opponent and the daily played alone. */
type View = PistasDuelView & DuelRankedView;

/** A wrong guess flies wide, then a groan. */
export function pistasMoments(prev: View, next: View, cue: RoomCue): void {
  if (prev.round !== next.round) return;
  next.seats.forEach((seat, index) => {
    if (seat.wrong === null || seat.wrong === prev.seats[index]?.wrong) return;
    const land = cue.set?.shoot(index, { x: SHOW.x + (index === (cue.me ?? 0) ? -0.5 : 0.5), y: SHOW.y + 0.4 }, "off") ?? 0;
    if (cue.set && land > 0) cue.set.after(land, () => cue.onMiss(index));
    else cue.onMiss(index);
  });
}

export const pistasSet: RoomSetSpec<View> = {
  Scene: lazy(() => import("./PistasSetScene")),
  Pins: PistasSetPins,
  plate: (view, seat) => ({ value: String(view.scores[seat]), share: view.scores[seat] / Math.max(20, view.scores[0] + view.scores[1]) }),
  deadline: (view) => (view.phase === "clue" ? view.deadline : null),
};

export const pistasStage = duelRankedStage<View>(pistasMoments, pistasSet);
