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
  if (prev && last && last.kind === "ok" && (last.epoch !== prev.last?.epoch || last.attempt !== prev.last?.attempt)) cue.onCorrect(last.seat);
  // In a party each seat that drops out replaces the last one here, without a gap in between.
  if (prev && next.ended && (prev.round !== next.round || prev.ended?.seat !== next.ended.seat)) cue.onMiss(next.ended.seat);

  if (next.phase === "over") {
    if (prev?.phase !== "over") cue.onWin(soleWinner(next.standings));
    cue.setBoard(null);
    return;
  }
  if (next.phase === "roundEnd" && prev && prev.phase !== "roundEnd" && next.roundWinner !== null && !next.final) cue.onCelebrate(next.roundWinner);
  cue.onTurn(next.phase === "turn" ? next.turn : null);
  cue.setBoard(next.phase === "intro" ? null : scoreLine(next.seats.map((s) => ({ seat: s.seat, value: s.score })), next.mySeat));
}

export const nameChainStage: RoomStageSpec<NameChainView> = { cues: nameChainCues };
