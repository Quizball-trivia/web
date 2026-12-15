import { lazy } from "react";
import { DraftSetPins, DRAFT_LAYOUT } from "./DraftSetPins";
import { FORMATIONS, lines } from "./draft.rules";
import type { RoomCue, RoomStageSpec } from "@/features/wordgames/RoomStage";
import type { DraftRoomView } from "./draft.room";

const signed = (view: DraftRoomView, seat: number) => (view.picks[seat] ?? []).filter((pick) => pick !== null).length;

/**
 * Football Draft rooms on the match stage: the seat picking steps forward and every signing is a hop. The result has
 * its own reveal (the seasons, or a two-seat room's match played out), so the stage does not name the winner ahead of it.
 */
export function draftCues(prev: DraftRoomView | null, next: DraftRoomView, cue: RoomCue): void {
  if (!prev && next.phase === "picking" && next.picks.every((_, seat) => signed(next, seat) === 0)) cue.onIntro();
  // Signings are read from each seat's squad: the round's own list is emptied when the round moves on.
  if (prev) next.picks.forEach((_, seat) => { 
    if (signed(next, seat) <= signed(prev, seat)) return;
    cue.onCorrect(seat);
    // A star signing gets its number over the picture (never in the version that hides the ratings).
    const at = next.picks[seat].findIndex((pick, i) => pick !== null && prev.picks[seat]?.[i] == null);
    const pick = next.picks[seat][at];
    if (cue.set && pick && !pick.academy && next.variant !== "knowledge" && pick.player.rating >= 85) cue.set.say(`★ ${pick.player.rating}`, "gold", 450);
  });
  cue.onTurn(next.phase === "picking" ? next.activeSeat : null);
}

export const draftStage: RoomStageSpec<DraftRoomView> = {
  cues: draftCues,
  set: {
    Scene: lazy(() => import("./DraftSetScene")),
    Pins: DraftSetPins,
    layout: DRAFT_LAYOUT,
    word: "low",
    // The team's rating so far: its signed players' average (how many are signed where ratings are hidden).
    plate: (view, seat) => {
      const picks = view.picks[seat] ?? [];
      const n = signed(view, seat);
      const rated = n > 0 && view.variant !== "knowledge";
      const value = rated ? String(Math.round(picks.reduce((sum, p) => sum + (p ? p.player.rating - (p.penalty ?? 0) : 0), 0) / n)) : `${n}/11`;
      return { value: n === FORMATIONS[view.formation].length && rated ? String(Math.round(lines(FORMATIONS[view.formation], picks).overall)) : value, share: n / 11 };
    },
    deadline: () => null,
    winner: (view) => view.winner,
  },
};
