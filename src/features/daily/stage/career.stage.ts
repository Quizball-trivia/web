import { lazy } from "react";
import type { RoomCue, RoomStageSpec } from "@/features/wordgames/RoomStage";
import { CARD, CareerSetPins, type CareerSetView } from "./CareerSetPins";

/** The guess is a shot at the mystery card: in, and it turns over; wide, and it turns over anyway. */
export function careerCues(prev: CareerSetView | null, next: CareerSetView, cue: RoomCue) {
  if (!prev) return;
  if (prev.index !== next.index) { cue.onReset(); return; }
  if (next.answer === null || prev.answer !== null) return;
  if (next.correct) {
    const land = cue.set?.shoot(0, CARD, "big") ?? 0;
    if (land === 0) cue.onScore(0);
    cue.set?.say("+1", "you", land);
    return;
  }
  const off = cue.set?.shoot(0, { x: CARD.x + CARD.w / 2, y: CARD.y }, "off") ?? 0;
  if (cue.set && off > 0) cue.set.after(off, () => cue.onMiss(0)); else cue.onMiss(0);
}

export const careerStage: RoomStageSpec<CareerSetView> = {
  cues: careerCues,
  set: {
    Scene: lazy(() => import("./CareerSetScene")),
    Pins: CareerSetPins,
    plate: (view) => ({ value: String(view.score), share: view.score / Math.max(1, view.total) }),
    deadline: (view) => view.deadline,
  },
};
