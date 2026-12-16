import { lazy } from "react";
import { ChainSetPins, CUBE } from "./ChainSetPins";
import { scoreLine, soleWinner, type RoomCue, type RoomStageSpec } from "@/features/wordgames/RoomStage";
import type { NameChainView } from "./nameChain.view";

/**
 * Name Chain on the match stage: the seat on the clock steps forward, every name that keeps the chain going is a hop,
 * the seat that breaks it groans, and a round's winner celebrates.
 */
export function nameChainCues(prev: NameChainView | null, next: NameChainView, cue: RoomCue): void {
  if (!prev && next.phase === "intro") cue.onIntro();
  if (prev && next.round !== prev.round) cue.onReset();

  const last = next.last;
  if (prev && last && last.kind === "ok" && (last.epoch !== prev.last?.epoch || last.attempt !== prev.last?.attempt)) {
    // The name strikes the letter, and the next one turns up.
    if (!cue.set?.shoot(last.seat, CUBE, "in")) cue.onCorrect(last.seat);
  }
  // In a party each seat that drops out replaces the last one here, without a gap in between.
  if (prev && next.ended && (prev.round !== next.round || prev.ended?.seat !== next.ended.seat)) cue.onMiss(next.ended.seat);

  let land = 0;
  const took = next.phase === "roundEnd" || next.phase === "over" ? next.seats.find((s) => s.score > (prev?.seats.find((p) => p.seat === s.seat)?.score ?? s.score)) : undefined;
  if (cue.set && prev && took && next.seats.length > 1) {
    land = cue.set.shoot(took.seat, CUBE, next.phase === "over" || next.final ? "win" : "big", true);
    cue.set.say("+1", took.seat === next.mySeat ? "you" : "rival", land);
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
  if (next.phase === "roundEnd" && prev && prev.phase !== "roundEnd" && next.roundWinner !== null && !next.final && land === 0) cue.onCelebrate(next.roundWinner);
  cue.onTurn(next.phase === "turn" ? next.turn : null);
  cue.setBoard(next.phase === "intro" ? null : scoreLine(next.seats.map((s) => ({ seat: s.seat, value: s.score })), next.mySeat));
}

export const nameChainStage: RoomStageSpec<NameChainView> = {
  cues: nameChainCues,
  set: {
    Scene: lazy(() => import("./ChainSetScene")),
    Pins: ChainSetPins,
    plate: (view, seat) => {
      const s = view.seats.find((x) => x.seat === seat);
      const score = s?.score ?? 0;
      return { value: String(score), share: score / Math.max(1, view.pointsToWin), dots: view.pointsToWin <= 6 ? { filled: Math.min(view.pointsToWin, score), total: view.pointsToWin } : undefined };
    },
    deadline: (view) => (view.phase === "turn" ? view.deadline : null),
  },
};
