import { lazy } from "react";
import type { BuscaminasDuelView } from "@/features/duel/duel.views";
import type { DuelRankedView } from "@/features/online-kit/duelRanked";
import { duelRankedStage } from "@/features/online-kit/duelRanked.cues";
import type { RoomSetSpec } from "@/features/stage/set/show";
import type { RoomCue } from "@/features/wordgames/RoomStage";
import { MineSetPins, tilePoint } from "./MineSetPins";

/** Football Minesweeper on the show set: the match against an opponent and the daily played alone. */
type View = BuscaminasDuelView & DuelRankedView;

/** Every pick is a ball at its tile: a fit is a hop, a mine goes off. When the mine's own moment stands for the points too, returns how long it takes. */
export function buscaminasMoments(prev: View, next: View, cue: RoomCue): boolean | number {
  if (prev.round === next.round) {
    next.cards.forEach((card, i) => {
      if (!card.pick || card.fits !== true || prev.cards.find((c) => c.id === card.id)?.pick) return;
      if (!cue.set?.shoot(card.pick.seat, tilePoint(i, next.cards.length), "in")) cue.onCorrect(card.pick.seat);
    });
  }
  const hit = next.results.length > prev.results.length ? next.results[next.results.length - 1] : null;
  if (hit?.outcome !== "mine" || hit.by === null) return false;
  const by = hit.by;
  const at = next.cards.findIndex((c) => c.pick && c.fits === false);
  const land = at < 0 ? 0 : cue.set?.shoot(by, tilePoint(at, next.cards.length), "off") ?? 0;
  if (!cue.set || land === 0) { cue.onMiss(by); return false; }
  // The blast is the moment: the rival's points arrive with it, without a second ball in the air.
  cue.set.after(land, () => cue.onMiss(by));
  const gained = [0, 1].find((seat) => next.scores[seat] > prev.scores[seat]);
  if (gained !== undefined && next.seatStatus.length > 1) {
    cue.set.say(`+${next.scores[gained] - prev.scores[gained]}`, gained === cue.me ? "you" : "rival", land + 350);
    cue.set.after(land + 350, () => cue.onCorrect(gained));
  }
  return land + 350;
}

export const buscaminasSet: RoomSetSpec<View> = {
  Scene: lazy(() => import("./MineSetScene")),
  Pins: MineSetPins,
  plate: (view, seat) => ({ value: String(view.scores[seat]), share: view.scores[seat] / Math.max(1, view.seatStatus.length > 1 ? Math.max(12, view.scores[0] + view.scores[1]) : view.needed * view.totalRounds) }),
  deadline: (view) => (view.phase === "turn" ? view.deadline : null),
};

export const buscaminasStage = duelRankedStage<View>(buscaminasMoments, buscaminasSet);
