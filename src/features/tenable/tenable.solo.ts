import { foundCount, type TenableSoloState, type TenableView } from "./tenable.view";

/** The daily tower as the one-seat view its stage plays (SoloStage): the score is the floors found. */
export function soloTowerView(state: TenableSoloState): TenableView {
  const done = state.status === "done";
  const score = state.score ?? foundCount(state.slots);
  return {
    phase: done ? "over" : "turn", list: 0, lists: 1, format: "duel", turnMs: 0, current: state.list, slots: state.slots, turn: done ? null : 0, epoch: 0, attempt: 0, maxLives: state.maxLives,
    seats: [{ seat: 0, status: "in", lives: state.lives, score, found: score }], mySeat: 0, last: state.last && { epoch: state.last.id, attempt: 0, seat: 0, kind: state.last.kind, text: state.last.text, rank: state.last.rank },
    listEnd: null, listPoints: null, final: true, standings: done ? [{ seat: 0, points: score, roundWins: 0, place: score >= 5 ? 1 : 2 }] : null, deadline: null,
  };
}
