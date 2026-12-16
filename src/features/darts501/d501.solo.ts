import type { D501SoloState, D501View } from "./d501.view";
import { dartsThrown } from "./d501.view";

/** The daily leg as the one-seat view its stage plays (SoloStage): the same darts, nobody else to throw. */
export function soloDartsView(state: D501SoloState): D501View {
  const done = state.status === "done";
  return {
    phase: done ? "over" : "turn", leg: 0, legs: 1, format: "duel", turnMs: 0, maxDarts: state.maxDarts, current: state.category,
    seats: [{ seat: 0, status: "in", remaining: state.remaining, dartsUsed: dartsThrown(state.darts), legsWon: state.endReason === "checkout" ? 1 : 0, leftTotal: 0 }],
    turn: done ? null : 0, epoch: 0, attempt: 0, mySeat: 0, darts: state.darts, last: state.last, finishing: [],
    // Only a checkout is a win: running out of darts ends the leg without a celebration.
    standings: done ? [{ seat: 0, place: state.endReason === "checkout" ? 1 : 2 }] : null, legEnd: null, final: false, deadline: null,
  } as unknown as D501View;
}
