import type { EmotePlace } from '@/features/emotes/places';
import type { MatchState } from './zoneMatch.machine';

/** Where a Kickoff match is, for this player's emotes: his goal stays a goal until the next question opens. */
export function emotePlaceOf(s: Pick<MatchState, 'stage' | 'battleStep' | 'outcome' | 'lastOutcome' | 'score'>): EmotePlace {
  if (s.stage === 'fulltime') return s.score.player > s.score.opponent ? 'won' : 'lost';
  if (s.stage !== 'play' && s.stage !== 'shootout') return 'kickoffStart';
  const settled = s.battleStep === 'outcome' ? s.outcome : s.stage === 'play' && (s.battleStep === 'category' || s.battleStep === 'categoryShown') ? s.lastOutcome : null;
  if (settled?.kind === 'goal' && settled.scorer === 'player') return 'kickoffGoal';
  return s.stage === 'shootout' ? 'kickoffPenalties' : 'kickoffQuestion';
}
