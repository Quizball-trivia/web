import { lazy } from "react";
import type { RoomCue, RoomStageSpec } from "@/features/wordgames/RoomStage";
import { CountdownSetPins, tileOf, tilePoint, type CountdownSetView } from "./CountdownSetPins";

/** Every answer found is a ball at its tile. The tile turns at once: answers can come faster than balls fly. */
export function countdownCues(prev: CountdownSetView | null, next: CountdownSetView, cue: RoomCue) {
  if (!prev) return;
  if (prev.round !== next.round) { cue.onReset(); return; }
  if (next.found.length <= prev.found.length) return;
  const land = cue.set?.shoot(0, tilePoint(tileOf(next.found.length - 1)), "in", true) ?? 0;
  if (land === 0) cue.onCorrect(0);
}

export const countdownStage: RoomStageSpec<CountdownSetView> = {
  cues: countdownCues,
  set: {
    Scene: lazy(() => import("./CountdownSetScene")),
    Pins: CountdownSetPins,
    plate: (view) => ({ value: String(view.score), share: Math.min(1, view.found.length / 8) }),
    deadline: (view) => view.deadline,
  },
};
