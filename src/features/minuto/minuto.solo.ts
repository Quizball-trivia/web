import type { MinutoDuelView } from "@/features/duel/duel.views";
import type { DuelRankedView } from "@/features/online-kit/duelRanked";
import type { MinutoRunState } from "@/lib/repositories/minuto.repo";

/** The daily run as the one-seat view its stage plays (SoloStage). */
export function soloMinuteView(state: MinutoRunState): MinutoDuelView & DuelRankedView {
  const settled = state.settled ?? (state.done ? state.results[state.results.length - 1] ?? null : null);
  const row = (r: NonNullable<typeof settled>) => ({ guesses: [r.guess, null] as [number | null, number | null], answer: r.answer, points: [r.points, 0] as [number, number] });
  // The rounds played so far; a round the server has no result for is left out, never filled with another's answer.
  const results = state.results.slice(0, state.round + (settled ? 1 : 0));
  if (settled && results.length < state.round + 1 && !results.includes(settled)) results.push(settled);
  return {
    phase: state.done ? "over" : settled ? "reveal" : "guess", round: state.round, totalRounds: state.totalRounds, goal: state.goal!, me: { answered: settled !== null, guess: settled?.guess ?? null }, rival: null,
    answered: [false, false], settled: settled && row(settled), results: results.map(row), scores: [state.score, 0], idle: [0, 0],
    seatStatus: ["in"], over: state.done, deadline: null,
    standings: state.done ? [{ seat: 0, points: state.score, place: state.score * 2 >= state.totalRounds * 3 ? 1 : 2 }] : null,
  };
}
