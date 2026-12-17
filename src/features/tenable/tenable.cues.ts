import { lazy } from "react";
import { TowerSetPins, floorPoint } from "./TowerSetPins";
import { scoreLine, soleWinner, type RoomCue, type RoomStageSpec } from "@/features/wordgames/RoomStage";
import { liveScore, type TenableView } from "./tenable.view";

/**
 * Tenable on the match stage: the walk-on at the count-in, the seat on the clock steps forward, a right answer is a
 * hop (the top of the list a strike), a wrong one or a clock run out a groan, and the match's winner gets the trophy moment.
 */
export function tenableCues(prev: TenableView | null, next: TenableView, cue: RoomCue): void {
  if (!prev && next.phase === "intro") cue.onIntro();
  if (prev && next.list !== prev.list) cue.onReset();

  let land = 0;
  const last = next.last;
  if (prev && last && (last.epoch !== prev.last?.epoch || last.attempt !== prev.last?.attempt)) {
    if (last.kind === "right") {
      // The ball goes to the floor the name belongs on; the top three are worth the camera.
      const top = last.rank !== null && last.rank <= 3;
      if (cue.set && last.rank !== null) land = cue.set.shoot(last.seat, floorPoint(last.rank), top ? "big" : "in");
      if (land === 0) (last.rank === 1 ? cue.onScore : cue.onCorrect)(last.seat);
      const gain = liveScore(next, last.seat) - liveScore(prev, last.seat);
      if (cue.set && next.seats.length > 1 && gain > 0) cue.set.say(`+${gain}`, last.seat === next.mySeat ? "you" : "rival", land);
      else if (cue.set && last.rank !== null) cue.set.say(`#${last.rank}`, last.rank === 1 ? "gold" : "you", land);
    } else if (last.kind === "wrong") {
      const off = cue.set?.shoot(last.seat, { x: 1.6, y: 4.2 }, "off") ?? 0;
      land = off;
      if (cue.set && off > 0) cue.set.after(off, () => cue.onMiss(last.seat));
      else cue.onMiss(last.seat);
    } else if (last.kind === "time") cue.onMiss(last.seat);
  }

  if (next.phase === "over") {
    if (prev?.phase !== "over") {
      const win = () => cue.onWin(soleWinner(next.standings));
      if (cue.set && land > 0) cue.set.after(land + 500, win);
      else win();
    }
    cue.setBoard(null);
    return;
  }
  cue.onTurn(next.phase === "turn" ? next.turn : null);
  cue.setBoard(next.phase === "intro" ? null : scoreLine(next.seats.map((s) => ({ seat: s.seat, value: next.seats.length === 1 ? s.score : liveScore(next, s.seat) })), next.mySeat));
}

/** The most one list is worth: every floor counts its number. */
const LIST_MAX = 55;

export const tenableStage: RoomStageSpec<TenableView> = {
  cues: tenableCues,
  set: {
    Scene: lazy(() => import("./TowerSetScene")),
    Pins: TowerSetPins,
    plate: (view, seat) => {
      const s = view.seats.find((x) => x.seat === seat);
      // Alone there are no turns to settle: the score is already the slots found.
      const score = view.seats.length === 1 ? s?.score ?? 0 : liveScore(view, seat);
      return { value: String(score), share: view.seats.length === 1 ? score / 10 : score / Math.max(1, (view.lists * LIST_MAX) / 2), dots: { filled: s?.lives ?? 0, total: view.maxLives } };
    },
    deadline: (view) => (view.phase === "turn" ? view.deadline : null),
  },
};
