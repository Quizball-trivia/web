import type { BuscaminasRunState } from "@/lib/repositories/buscaminas.repo";
import type { BuscaminasDuelView } from "@/features/duel/duel.views";
import type { DuelRankedView } from "@/features/online-kit/duelRanked";
import { TARGETS_PER_ROUND, type BuscaminasRound } from "./buscaminas.logic";

/** The daily round as the one-seat view its stage plays (SoloStage): every pick is yours, and nobody gains from your mine. */
export function soloMinesView(state: BuscaminasRunState, round: BuscaminasRound, totalRounds: number): BuscaminasDuelView & DuelRankedView {
  const reveal = state.settled?.reveal;
  const settled = state.settled;
  const points = state.results.reduce((sum, r) => sum + r.points, 0) + (settled && state.results.length <= state.round ? settled.points : 0);
  return {
    phase: state.done ? "over" : settled ? "reveal" : "turn", round: state.round, totalRounds, difficulty: round.difficulty, points: 0, prompt: "", opener: 0, turn: 0, pickIndex: state.picked.length,
    found: state.found, needed: TARGETS_PER_ROUND,
    cards: round.cards.map((card) => {
      const boom = state.mine === card.id;
      const picked = boom || state.picked.includes(card.id);
      return { id: card.id, name: card.name, img: card.img, pick: picked ? { seat: 0 as const, auto: false } : null, fits: picked ? !boom : reveal?.ok.includes(card.id) ? true : reveal?.mines.includes(card.id) ? false : null };
    }),
    results: [...state.results, ...(settled && state.results.length <= state.round ? [settled] : [])].map((r) => ({ outcome: r.outcome === "mine" ? "mine" as const : "cleared" as const, by: r.outcome === "mine" ? 0 as const : null, points: [r.points, 0] as [number, number] })),
    scores: [points, 0], timeouts: [0, 0], seatStatus: ["in"], over: state.done, deadline: null,
    standings: state.done ? [{ seat: 0, points, place: 1 }] : null,
  };
}
