import type { Locale } from "@/lib/i18n/locale";
import type { PistasRunState } from "@/lib/repositories/pistas.repo";
import { textFor } from "./pistas.copy";
import type { PistasRankedView } from "./PistasRanked";

/** The daily run as the one-seat view its stage plays (SoloStage). `hidden` stands on the card when the answer is not told yet. */
export function soloCluesView(state: PistasRunState, locale: Locale, hidden: string): PistasRankedView {
  const s = state.settled;
  const solved = s?.outcome === "solved";
  return {
    phase: state.done ? "over" : s ? "reveal" : "clue", round: state.round, totalRounds: state.totalRounds, difficulty: "easy", clue: state.revealed, ceiling: state.ceiling ?? 10,
    pointsInPlay: state.pointsInPlay, clues: state.clues.map((c) => ({ kind: c.kind, icon: c.icon ?? null, text: textFor(c.text, locale) })),
    seats: [{ locked: false, passed: false, wrong: state.wrongGuesses > 0 ? String(state.wrongGuesses) : null }],
    settled: s ? { winner: solved ? 0 : null, clue: state.revealed, points: s.points, answer: s.answer ? textFor(s.answer.display, locale) : hidden } : null,
    results: [], scores: [state.score, 0], idle: [0, 0], seatStatus: ["in"], over: state.done, deadline: null,
    standings: state.done ? [{ seat: 0, points: state.score, place: state.solved * 2 >= state.totalRounds ? 1 : 2 }] : null,
  } as PistasRankedView;
}
