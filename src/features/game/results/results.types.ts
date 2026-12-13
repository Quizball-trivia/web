/**
 * Shared type defs for the RealtimeResultsScreen split.
 *
 * The top-level `RealtimeResultsScreenProps` is the single public-facing
 * prop interface — it stays the source of truth for the wrapper
 * component and is consumed by sub-components (hero, ranked panel,
 * stats panel, actions) via narrower picks below.
 */

import type { AchievementUnlockPayload, RankedMatchOutcomePayload } from '@/lib/realtime/socket.types';
import type { RankedProfileResponse } from '@/lib/repositories/ranked.repo';
import type { UserProgression } from '@/lib/domain';
import type { AvatarCustomization } from '@/types/game';

export interface RealtimeResultsScreenProps {
  matchType: 'ranked' | 'friendly';
  playerUsername: string;
  playerAvatar: string;
  playerAvatarCustomization?: AvatarCustomization | null;
  opponentUsername: string;
  opponentAvatar: string;
  opponentAvatarCustomization?: AvatarCustomization | null;
  playerScore: number;
  opponentScore: number;
  playerCorrect: number;
  opponentCorrect: number;
  totalQuestions: number;
  /** Per-question outcome arrays (length === totalQuestions). `null` = unanswered. */
  playerQuestionResults?: Array<'correct' | 'wrong' | null>;
  opponentQuestionResults?: Array<'correct' | 'wrong' | null>;
  selfUserId: string;
  finalWinnerId?: string | null;
  winnerDecisionMethod?: 'goals' | 'penalty_goals' | 'total_points' | 'total_points_fallback' | 'forfeit' | 'draw' | null;
  /** Explicit draw flag from the completion payload (penalty shootout ended level). */
  isDraw?: boolean;
  cancelledNoContest?: boolean;
  preMatchRp?: number;
  opponentId: string;
  opponentRankPoints?: number | null;
  rankedOutcome?: RankedMatchOutcomePayload | null;
  preMatchRankedProfile?: RankedProfileResponse | null;
  preMatchProgression?: UserProgression | null;
  /** WL acquisition Test A: the QP-earned toast, injected by the experiment
   *  layer; control arm passes nothing and the layout is unchanged. */
  qpToastSlot?: React.ReactNode;
  afterActionsSlot?: React.ReactNode;
  unlockedAchievements?: AchievementUnlockPayload[];
  /** Grays out the Play Again CTA (e.g. ranked replay with 0 tickets). */
  playAgainDisabled?: boolean;
  /** Optional helper text under the Play Again CTA (e.g. "not enough tickets"). */
  playAgainHint?: string | null;
  /** Season 3 without tickets: no "ticket refunded" chip on a cancelled ranked match. */
  ticketsOff?: boolean;
  /** Optional post-win streak cue shown above the Play Again CTA. */
  winStreakCount?: number | null;
  onPlayAgain: () => void | Promise<void>;
  onMainMenu: () => void;
}

/** The finished match itself (players, score, answers, winner) without any Quizball progression. */
export type MatchResultSummary = Pick<
  RealtimeResultsScreenProps,
  | 'selfUserId'
  | 'playerUsername'
  | 'playerAvatar'
  | 'playerAvatarCustomization'
  | 'opponentUsername'
  | 'opponentAvatar'
  | 'opponentAvatarCustomization'
  | 'playerScore'
  | 'opponentScore'
  | 'playerCorrect'
  | 'opponentCorrect'
  | 'totalQuestions'
  | 'playerQuestionResults'
  | 'opponentQuestionResults'
  | 'finalWinnerId'
  | 'isDraw'
  | 'winnerDecisionMethod'
>;
