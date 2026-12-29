/**
 * The questions of the live match whose answers have been shown here, for the report on the result screen. Kept by
 * match id like the goals (zoneMatch.replay): the board and the results are separate screens, and only the latest match
 * is kept. A question still open is never listed.
 */
import type { MatchState } from './zoneMatch.machine';

export interface SeenQuestion { id: string; prompt: string }

let kept: { matchId: string; seen: SeenQuestion[] } | null = null;
const NONE: SeenQuestion[] = [];

/** The question whose answer is on screen now, if there is one. */
export function shownQuestion(state: MatchState, locale: string): SeenQuestion | null {
  // A number tiebreak keeps the duel's first question in the state, so it is looked at first.
  if (state.numeric?.result) {
    const { id, prompt } = state.numeric.question;
    return { id, prompt: prompt[locale] ?? prompt.en ?? '' };
  }
  if (state.mcq && state.battleStep !== 'mcq') return { id: state.mcq.question.id, prompt: state.mcq.question.prompt };
  return null;
}

export function noteQuestion(matchId: string, state: MatchState, locale: string): void {
  const seen = kept?.matchId === matchId ? kept.seen : NONE;
  const shown = shownQuestion(state, locale);
  kept = { matchId, seen: shown && !seen.some((q) => q.id === shown.id) ? [...seen, shown] : seen };
}
export const questionsSeen = (matchId: string): SeenQuestion[] => (kept?.matchId === matchId ? kept.seen : NONE);
