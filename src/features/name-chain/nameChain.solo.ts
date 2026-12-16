import type { NameChainDailyState } from "./NameChainDaily";
import { namedIn, type PracticeState } from "./nameChainPractice.logic";
import type { NameChainView } from "./nameChain.view";

type Run = Pick<NameChainDailyState, "chain" | "totalChains" | "links" | "letter" | "turnMs" | "attempt" | "last" | "open" | "settled" | "score" | "done" | "deadline" | "chainCap">;

/** The daily's chains as the one-seat view its stage plays (SoloStage): every name is yours, and only the clock can beat you. */
export function soloChainView(state: Run): NameChainView {
  const named = state.links.filter((l) => !l.given).length;
  const score = state.score + (state.open ? named : 0);
  const broken = state.settled !== null && state.settled.reason !== "cap";
  return {
    phase: state.done ? "over" : state.settled ? "roundEnd" : state.open ? "turn" : "intro", round: state.chain, maxRounds: state.totalChains, pointsToWin: Math.max(7, state.totalChains * 10), format: "duel", turnMs: state.turnMs,
    letter: state.letter, turn: state.open ? 0 : null, epoch: state.links.length, attempt: 0,
    chain: state.links.map((l) => ({ name: l.name, game: l.game, by: l.given ? null : 0 })), seats: [{ seat: 0, status: "in", alive: true, score, answers: score }], mySeat: 0,
    // Keyed by the chain's length: an answer taken is a new link, whatever its attempt number was.
    last: named > 0 ? { epoch: state.links.length, attempt: 0, seat: 0, kind: "ok", text: "", name: null, starts: [] } : null,
    ended: broken ? { seat: 0, reason: state.settled!.reason === "pass" ? "pass" : "time" } : null, roundWinner: null, could: [], final: state.chain + 1 >= state.totalChains,
    standings: state.done ? [{ seat: 0, points: state.score, roundWins: 0, place: state.score >= state.totalChains * 4 ? 1 : 2 }] : null, deadline: state.open ? state.deadline : null,
  };
}

/** Practice on the same set: no clock, and the score is the chain on screen. */
export function soloPracticeView(state: PracticeState): NameChainView {
  const open = state.links.length > 0 && state.ended === null;
  return soloChainView({
    chain: state.results.length - (state.ended ? 1 : 0), totalChains: 1, chainCap: 0, links: state.links, letter: state.letter, turnMs: 0, attempt: state.attempt, last: null, open,
    settled: state.ended && { reason: "pass", named: state.ended.named, could: [] }, score: state.ended ? namedIn(state) : 0, done: false, deadline: null,
  });
}
