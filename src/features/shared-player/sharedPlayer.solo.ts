import type { ClubView } from "@/features/wordgames/ClubTile";
import type { SharedPlayerDailyState } from "./SharedPlayerDaily";
import type { SharedPlayerResult, SharedPlayerView } from "./sharedPlayer.view";

/** The daily's pairs as the one-seat view its stage plays (SoloStage): a pair found is a round won, a pair missed a round nobody took. */
export function soloSharedView(state: SharedPlayerDailyState, club: (c: NonNullable<SharedPlayerDailyState["clubs"]>[number]) => ClubView): SharedPlayerView {
  const clubs: [ClubView, ClubView] | null = state.clubs ? [club(state.clubs[0]), club(state.clubs[1])] : null;
  const settled = state.settled;
  const found = settled?.reason === "found";
  const reveal: SharedPlayerResult | null = settled && clubs
    ? { round: state.pair, clubs, winners: found ? [0] : [], answers: [settled.found], gains: [found ? 1 : 0], examples: settled.others ?? settled.examples ?? [], total: settled.total ?? 0 }
    : null;
  return {
    phase: state.done ? "over" : settled ? "reveal" : state.open ? "race" : "countdown", round: state.pair, totalRounds: state.totalPairs, format: "duel", pointsToWin: state.totalPairs, clubs, crests: [],
    seats: [{ seat: 0, status: "in", answered: false, score: state.score }], mySeat: 0, myAttempt: state.attempt, myLockedUntil: state.lockedUntil, myHit: null,
    myLast: state.last && { attempt: state.last.n, kind: state.last.kind, text: state.last.text }, reveal, results: [],
    standings: state.done ? [{ seat: 0, points: state.score, roundWins: state.score, place: state.score * 2 >= state.totalPairs ? 1 : 2 }] : null, deadline: state.open ? state.deadline : null,
  };
}
