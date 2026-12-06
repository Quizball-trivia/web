import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type {
  MatchRoundResultPayload,
  ResolvedMatchQuestionPayload,
} from '@/lib/realtime/socket.types';
import type { MatchStatus } from '@/stores/realtimeMatch.store';
import {
  FIELD_POSSESSION_CUE_MS,
  FIELD_RESULT_COMPARE_MS,
  GOAL_FIELD_CENTER_RESET_MS,
  GOAL_SHOT_TO_CELEBRATION_MS,
  PENALTY_ICON_SWAP_DELAY_MS,
} from '../../realtimePossession.helpers';
import {
  resolvePenaltyOutcomeByPoints,
  usePossessionFieldState,
} from '../usePossessionFieldState';

const MATCH_ID = 'match-1';

function makeQuestion(
  qIndex: number,
  phaseKind: 'normal' | 'penalty' | 'shot' | 'last_attack' = 'normal',
  attackerSeat: 1 | 2 | null = 1
): ResolvedMatchQuestionPayload {
  return {
    matchId: MATCH_ID,
    qIndex,
    total: 12,
    phaseKind,
    phaseRound: 6,
    attackerSeat,
    deadlineAt: new Date(Date.now() + 10000).toISOString(),
    question: {
      kind: 'multipleChoice',
      id: `q-${qIndex}`,
      prompt: `Question ${qIndex}`,
      options: ['A', 'B', 'C', 'D'],
      categoryName: 'Football',
    },
  };
}

function makeRoundResult(
  qIndex: number,
  goalScoredBySeat: 1 | 2 | null,
  attackerSeat: 1 | 2 | null = 1
): MatchRoundResultPayload {
  return {
    matchId: MATCH_ID,
    qIndex,
    questionKind: 'multipleChoice',
    reveal: { kind: 'multipleChoice', correctIndex: 0 },
    players: {},
    phaseKind: 'normal',
    phaseRound: 6,
    attackerSeat,
    deltas: {
      possessionDelta: 20,
      penaltyOutcome: null,
      goalScoredBySeat,
    },
  };
}

function makePenaltyRoundResult(
  qIndex: number,
  shooterSeat: 1 | 2,
  outcome: 'goal' | 'saved'
): MatchRoundResultPayload {
  return {
    matchId: MATCH_ID,
    qIndex,
    questionKind: 'multipleChoice',
    reveal: { kind: 'multipleChoice', correctIndex: 0 },
    players: {},
    phaseKind: 'penalty',
    phaseRound: 1,
    shooterSeat,
    attackerSeat: null,
    deltas: {
      possessionDelta: 0,
      penaltyOutcome: outcome,
      goalScoredBySeat: outcome === 'goal' ? shooterSeat : null,
    },
  };
}

function matchFieldParams(match: MatchStatus) {
  return {
    possessionState: match.possessionState,
    mySeat: match.mySeat,
    matchId: match.matchId,
    variant: match.variant,
  };
}

function makeMatch(possessionDiff: number, overrides: Partial<MatchStatus['possessionState']> = {}): MatchStatus {
  return {
    matchId: MATCH_ID,
    mode: 'ranked',
    variant: 'ranked_sim',
    mySeat: 1,
    opponent: { id: 'opp', username: 'opponent', avatarUrl: null },
    participants: [],
    countdownEndsAt: null,
    countdownReason: null,
    waitingForReady: null,
    currentQuestion: null,
    pendingQuestion: null,
    questions: {},
    answerAck: null,
    countdownGuessAck: null,
    opponentCountdownFoundCount: 0,
    cluesGuessAck: null,
    opponentAnswered: false,
    opponentSelectedIndex: null,
    myTotalPoints: 0,
    oppTotalPoints: 0,
    opponentRecentPoints: 0,
    lastRoundResult: null,
    finalResults: null,
    currentQuestionPhase: 'playing',
    opponentAnsweredCorrectly: null,
    partyState: null,
    stateVersion: 1,
    possessionState: {
      matchId: MATCH_ID,
      phase: 'NORMAL_PLAY',
      half: 1,
      possessionDiff,
      normalQuestionsAnsweredInHalf: 4,
      attackerSeat: 1,
      kickOffSeat: 1,
      goals: { seat1: 0, seat2: 0 },
      penaltyGoals: { seat1: 0, seat2: 0 },
      phaseKind: 'normal',
      phaseRound: 4,
      shooterSeat: null,
      halftime: {
        deadlineAt: null,
        categoryOptions: [],
        firstBanSeat: null,
        bans: { seat1: null, seat2: null },
      },
      ...overrides,
    },
  };
}

describe('usePossessionFieldState', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('resets stale possession position when a new match starts on an open question', () => {
    const makeNewMatch = (possessionDiff: number): MatchStatus => {
      const match = makeMatch(possessionDiff);
      return {
        ...match,
        matchId: 'match-2',
        possessionState: match.possessionState
          ? { ...match.possessionState, matchId: 'match-2', normalQuestionsAnsweredInHalf: 0, phaseRound: 1 }
          : null,
      };
    };

    const { result, rerender } = renderHook((props: { match: MatchStatus }) => usePossessionFieldState({
      ...matchFieldParams(props.match),
      localQuestion: makeQuestion(0),
      roundResult: null,
      questionPhase: 'playing',
      roundResolved: false,
      answerAck: null,
      opponentAnsweredCorrectly: null,
      myRound: null,
      opponentRound: null,
      devPossessionAnimation: null,
      clearDevPossessionAnimation: vi.fn(),
      playerAvatar: '/me.png',
      opponentAvatar: '/opp.png',
      playerUsername: 'me',
      opponentUsername: 'opp',
      isHalftime: false,
    }), {
      initialProps: {
        match: makeMatch(-80, { normalQuestionsAnsweredInHalf: 0, phaseRound: 1 }),
      },
    });

    expect(result.current.visualMyPossessionPct).toBe(10);

    rerender({ match: makeNewMatch(0) });

    expect(result.current.visualMyPossessionPct).toBe(50);
  });

  it('carries the TRUE possession value beyond the field clamp (flight 90 vs bar 80 bug)', () => {
    // possessionDiff +90 => true position 95. The old pipeline field-clamped
    // this to 90 at the SOURCE, so the goal progress meter derived
    // (90-50)*2 = 80 while the score flight showed the real +90. The pitch
    // now clamps at render time instead; the data stays truthful.
    const { result } = renderHook(() => usePossessionFieldState({
      ...matchFieldParams(makeMatch(90, { normalQuestionsAnsweredInHalf: 0, phaseRound: 1 })),
      localQuestion: makeQuestion(0),
      roundResult: null,
      questionPhase: 'playing',
      roundResolved: false,
      answerAck: null,
      opponentAnsweredCorrectly: null,
      myRound: null,
      opponentRound: null,
      devPossessionAnimation: null,
      clearDevPossessionAnimation: vi.fn(),
      playerAvatar: '/me.png',
      opponentAvatar: '/opp.png',
      playerUsername: 'me',
      opponentUsername: 'opp',
      isHalftime: false,
    }));

    expect(result.current.visualMyPossessionPct).toBe(95);
  });

  it('holds the field position during the result comparison window before applying the new possession', () => {
    const { result, rerender } = renderHook((props: {
      match: MatchStatus;
      roundResult: MatchRoundResultPayload | null;
    }) => usePossessionFieldState({
      ...matchFieldParams(props.match),
      localQuestion: makeQuestion(5),
      roundResult: props.roundResult,
      questionPhase: 'playing',
      roundResolved: Boolean(props.roundResult),
      answerAck: null,
      opponentAnsweredCorrectly: null,
      myRound: null,
      opponentRound: null,
      devPossessionAnimation: null,
      clearDevPossessionAnimation: vi.fn(),
      playerAvatar: '/me.png',
      opponentAvatar: '/opp.png',
      playerUsername: 'me',
      opponentUsername: 'opp',
      isHalftime: false,
    }), {
      initialProps: {
        match: makeMatch(40),
        roundResult: null as MatchRoundResultPayload | null,
      },
    });

    expect(result.current.visualMyPossessionPct).toBe(70);

    rerender({
      match: makeMatch(0),
      roundResult: makeRoundResult(5, null),
    });

    expect(result.current.visualMyPossessionPct).toBe(70);

    act(() => {
      vi.advanceTimersByTime(FIELD_RESULT_COMPARE_MS + FIELD_POSSESSION_CUE_MS + 10);
    });

    expect(result.current.visualMyPossessionPct).toBe(50);
  });

  // Ranked shots begin after the score-flight handoff; verify the captured
  // position survives a later server possession update once that gate opens.
  it('keeps goal scorers planted through the shot, then resets to center for the goal celebration', async () => {
    const { result, rerender } = renderHook((props: {
      match: MatchStatus;
      roundResult: MatchRoundResultPayload | null;
    }) => usePossessionFieldState({
      ...matchFieldParams(props.match),
      localQuestion: makeQuestion(5, 'normal', 1),
      roundResult: props.roundResult,
      questionPhase: 'playing',
      roundResolved: Boolean(props.roundResult),
      answerAck: null,
      opponentAnsweredCorrectly: null,
      myRound: null,
      opponentRound: null,
      devPossessionAnimation: null,
      clearDevPossessionAnimation: vi.fn(),
      playerAvatar: '/me.png',
      opponentAvatar: '/opp.png',
      playerUsername: 'me',
      opponentUsername: 'opp',
      isHalftime: false,
    }), {
      initialProps: {
        match: makeMatch(40),
        roundResult: null as MatchRoundResultPayload | null,
      },
    });

    expect(result.current.visualMyPossessionPct).toBe(70);

    rerender({
      match: makeMatch(0),
      roundResult: makeRoundResult(5, 1, 1),
    });

    await act(async () => {});
    expect(result.current.visualMyPossessionPct).toBe(70);

    await act(async () => {
      vi.advanceTimersByTime(GOAL_SHOT_TO_CELEBRATION_MS + 50);
    });
    expect(result.current.visualMyPossessionPct).toBe(70);

    await act(async () => {
      vi.advanceTimersByTime(GOAL_FIELD_CENTER_RESET_MS + 100);
    });
    expect(result.current.visualMyPossessionPct).toBe(50);
  });

  it('keeps the resolved penalty shooter/keeper roles while next shooter state arrives', async () => {
    const myRound = {
      selectedIndex: 1,
      isCorrect: false,
      timeMs: 3200,
      pointsEarned: 0,
      totalPoints: 100,
      submittedOrderIds: [],
    };
    const opponentRound = {
      selectedIndex: 0,
      isCorrect: true,
      timeMs: 1800,
      pointsEarned: 90,
      totalPoints: 190,
      submittedOrderIds: [],
    };
    const penaltyQuestion = {
      ...makeQuestion(8, 'penalty', null),
      phaseRound: 1,
      shooterSeat: 2 as const,
    };

    const { result, rerender } = renderHook((props: {
      match: MatchStatus;
      roundResult: MatchRoundResultPayload | null;
    }) => usePossessionFieldState({
      ...matchFieldParams(props.match),
      localQuestion: penaltyQuestion,
      roundResult: props.roundResult,
      questionPhase: 'playing',
      roundResolved: Boolean(props.roundResult),
      answerAck: null,
      opponentAnsweredCorrectly: true,
      myRound,
      opponentRound,
      devPossessionAnimation: null,
      clearDevPossessionAnimation: vi.fn(),
      playerAvatar: '/me.png',
      opponentAvatar: '/opp.png',
      playerUsername: 'me',
      opponentUsername: 'opp',
      isHalftime: false,
    }), {
      initialProps: {
        match: makeMatch(0, {
          phase: 'PENALTY_SHOOTOUT',
          half: 2,
          phaseKind: 'penalty',
          phaseRound: 1,
          shooterSeat: 2,
        }),
        roundResult: null as MatchRoundResultPayload | null,
      },
    });

    expect(result.current.pitchProps.penaltyMode?.isPlayerShooter).toBe(false);

    rerender({
      match: makeMatch(0, {
        phase: 'PENALTY_SHOOTOUT',
        half: 2,
        phaseKind: 'penalty',
        phaseRound: 1,
        shooterSeat: 1,
        penaltyGoals: { seat1: 0, seat2: 1 },
      }),
      roundResult: makePenaltyRoundResult(8, 2, 'goal'),
    });

    await act(async () => {
      vi.advanceTimersByTime(PENALTY_ICON_SWAP_DELAY_MS + 50);
    });

    expect(result.current.resultShooterIsMe).toBe(false);
    expect(result.current.pitchProps.penaltyMode?.isPlayerShooter).toBe(false);
  });
});

describe('resolvePenaltyOutcomeByPoints', () => {
  it('scores only when the shooter has strictly more points', () => {
    expect(resolvePenaltyOutcomeByPoints(80, 70)).toBe('goal');
    expect(resolvePenaltyOutcomeByPoints(70, 80)).toBe('saved');
  });

  it('gives equal points to the keeper', () => {
    expect(resolvePenaltyOutcomeByPoints(100, 100)).toBe('saved');
    expect(resolvePenaltyOutcomeByPoints(0, 0)).toBe('saved');
  });
});
