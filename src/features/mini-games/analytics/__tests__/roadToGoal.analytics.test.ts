import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { trackEvent } = vi.hoisted(() => ({ trackEvent: vi.fn() }));

vi.mock('@/lib/posthog', () => ({
  registerAccessType: vi.fn(), trackEvent }));

import {
  trackRoadToGoalCardViewed,
  trackRoadToGoalQuestionResolved,
} from '../roadToGoal.analytics';

describe('Road to Goal browser analytics', () => {
  beforeEach(() => {
    trackEvent.mockReset();
    vi.stubEnv('NEXT_PUBLIC_ROAD_TO_GOAL_ANALYTICS_ENABLED', 'true');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('tracks a deduplicated demo question outcome without answer text', () => {
    trackRoadToGoalQuestionResolved({
      mode: 'demo',
      roundId: 'demo-round',
      zone: 2,
      questionId: 'question-id',
      difficulty: 'easy',
      outcome: 'wrong',
      survived: false,
      answerDurationMs: 1_234.4,
      stakeCoins: 25,
      terminalStatus: 'lost',
    });

    expect(trackEvent).toHaveBeenCalledWith(
      'road_to_goal_question_resolved',
      expect.objectContaining({
        $insert_id: 'road-to-goal:demo-round:zone:2:resolved',
        question_id: 'question-id',
        answered_correctly: false,
        answer_duration_ms: 1_234,
      }),
    );
  });

  it('does not send browser events unless production analytics are explicitly enabled', () => {
    vi.stubEnv('NEXT_PUBLIC_ROAD_TO_GOAL_ANALYTICS_ENABLED', 'false');
    trackRoadToGoalCardViewed({ destination: 'demo', enabled: false });

    expect(trackEvent).not.toHaveBeenCalled();
  });

  it('defaults to disabled when the analytics flag is absent', () => {
    vi.stubEnv('NEXT_PUBLIC_ROAD_TO_GOAL_ANALYTICS_ENABLED', '');
    trackRoadToGoalCardViewed({ destination: 'demo', enabled: false });

    expect(trackEvent).not.toHaveBeenCalled();
  });
});
