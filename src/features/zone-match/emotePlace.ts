import type { EmotePlace } from '@/features/emotes/places';
import type { MatchState, ShootoutState } from './zoneMatch.machine';
import type { ZoneSide as DuelSide } from './zoneMatch.rules';

/** Where a Kickoff match is, for this player's emotes: his goal stays a goal until the next question opens. */
export function emotePlaceOf(s: Pick<MatchState, 'stage' | 'battleStep' | 'outcome' | 'lastOutcome' | 'score'>): EmotePlace {
  if (s.stage === 'fulltime') return s.score.player > s.score.opponent ? 'won' : 'lost';
  if (s.stage !== 'play' && s.stage !== 'shootout') return 'kickoffStart';
  const settled = s.battleStep === 'outcome' ? s.outcome : s.stage === 'play' && (s.battleStep === 'category' || s.battleStep === 'categoryShown') ? s.lastOutcome : null;
  if (settled?.kind === 'goal' && settled.scorer === 'player') return 'kickoffGoal';
  return s.stage === 'shootout' ? 'kickoffPenalties' : 'kickoffQuestion';
}

/** The scene's side that attacks the shootout's goal: whoever shoots stands there. */
const slotFor = (goal: 'left' | 'right'): DuelSide => (goal === 'right' ? 'player' : 'opponent');
/** So the two of you change sides with every kick: true while you are on the right. */
export function shootoutMirrored({ shootout, possession }: { shootout: Pick<ShootoutState, 'step' | 'opener' | 'goal'> | null; possession: { attacker: DuelSide } }): boolean {
  return !!shootout && (shootout.step === 'intro' ? shootout.opener : possession.attacker) !== slotFor(shootout.goal);
}
