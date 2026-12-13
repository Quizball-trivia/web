import { describe, it, expect, beforeEach } from 'vitest';
import { useRealtimeMatchStore } from '../realtimeMatch.store';
import type {
  LobbyState,
  MatchFinalResultsPayload,
  MatchRoundResultPayload,
  MatchStatePayload,
  ResolvedMatchQuestionPayload,
} from '@/lib/realtime/socket.types';

// ---------------------------------------------------------------------------
// Helpers — minimal valid payloads
// ---------------------------------------------------------------------------

const MATCH_ID = 'match-1';
const OLD_MATCH_ID = 'match-old';
const NEW_LOBBY_ID = 'lobby-new';
const USER_A = 'user-a';
const USER_B = 'user-b';

function seedMatch() {
  const store = useRealtimeMatchStore.getState();
  store.setMatchStart({
    matchId: MATCH_ID,
    mode: 'ranked',
    variant: 'ranked_sim',
    mySeat: 1,
    opponent: { id: USER_B, username: 'opponent', avatarUrl: null },
    participants: [
      { userId: USER_A, username: 'me', avatarUrl: null, seat: 1 },
      { userId: USER_B, username: 'opponent', avatarUrl: null, seat: 2 },
    ],
  });
}

function makeQuestion(qIndex: number, phaseKind: 'normal' | 'last_attack' | 'penalty' = 'normal'): ResolvedMatchQuestionPayload {
  return {
    matchId: MATCH_ID,
    qIndex,
    total: 12,
    question: {
      kind: 'multipleChoice',
      id: `q-${qIndex}`,
      prompt: `Question ${qIndex}`,
      options: ['A', 'B', 'C', 'D'],
      categoryName: 'General',
    } as ResolvedMatchQuestionPayload['question'],
    deadlineAt: new Date(Date.now() + 10_000).toISOString(),
    phaseKind,
  };
}

function makeRoundResult(
  qIndex: number,
  opts: {
    phaseKind?: 'normal' | 'last_attack' | 'penalty';
    goalScoredBySeat?: 1 | 2 | null;
    penaltyOutcome?: 'goal' | 'saved' | null;
  } = {}
): MatchRoundResultPayload {
  return {
    matchId: MATCH_ID,
    qIndex,
    questionKind: 'multipleChoice',
    reveal: {
      kind: 'multipleChoice',
      correctIndex: 0,
    },
    players: {
      [USER_A]: { totalPoints: 100, pointsEarned: 10, isCorrect: true, timeMs: 3000, selectedIndex: 0, submittedOrderIds: [] },
      [USER_B]: { totalPoints: 80, pointsEarned: 0, isCorrect: false, timeMs: 5000, selectedIndex: 1, submittedOrderIds: [] },
    },
    phaseKind: opts.phaseKind ?? 'normal',
    phaseRound: 6,
    deltas: {
      possessionDelta: 10,
      goalScoredBySeat: opts.goalScoredBySeat ?? null,
      penaltyOutcome: opts.penaltyOutcome ?? null,
    },
  };
}

function makeMatchState(
  phase: MatchStatePayload['phase'],
  opts: { stateVersion?: number; half?: 1 | 2 } = {}
): MatchStatePayload {
  return {
    matchId: MATCH_ID,
    phase,
    half: opts.half ?? 1,
    possessionDiff: 55,
    normalQuestionsAnsweredInHalf: 6,
    attackerSeat: 1,
    kickOffSeat: 1,
    goals: { seat1: 1, seat2: 0 },
    penaltyGoals: { seat1: 0, seat2: 0 },
    phaseKind: 'normal',
    phaseRound: 6,
    shooterSeat: null,
    halftime: {
      deadlineAt: null,
      categoryOptions: [],
      firstBanSeat: null,
      bans: { seat1: null, seat2: null },
    },
    stateVersion: opts.stateVersion ?? 1,
  };
}

function makeFinalResults(matchId = MATCH_ID): MatchFinalResultsPayload {
  return {
    matchId,
    winnerId: USER_B,
    players: {
      [USER_A]: { totalPoints: 100, correctAnswers: 2, avgTimeMs: null },
      [USER_B]: { totalPoints: 200, correctAnswers: 4, avgTimeMs: null },
    },
    durationMs: 60_000,
    resultVersion: 123,
    winnerDecisionMethod: 'forfeit',
  };
}

function makeLobby(lobbyId = NEW_LOBBY_ID): LobbyState {
  return {
    lobbyId,
    mode: 'ranked',
    status: 'active',
    inviteCode: null,
    displayName: 'Ranked match',
    isPublic: false,
    hostUserId: USER_A,
    settings: {
      gameMode: 'ranked_sim',
      duelGame: null,
      friendlyRandom: false,
      friendlyCategoryAId: null,
      friendlyCategoryBId: null,
    },
    members: [
      { userId: USER_A, username: 'me', avatarUrl: null, isReady: true, isHost: true },
      { userId: USER_B, username: 'opponent', avatarUrl: null, isReady: true, isHost: false },
    ],
  };
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('realtimeMatch.store — setMatchState shouldClearQuestion', () => {
  beforeEach(() => {
    useRealtimeMatchStore.getState().reset();
  });

  it('reconciles bot penalty points from round_result when no live opponent event was sent', () => {
    seedMatch();
    const store = useRealtimeMatchStore.getState();
    store.setSelfUserId(USER_A);
    store.setMatchQuestion(makeQuestion(12, 'penalty'));

    // Penalty AI answers do not emit match:opponent_answered. The question
    // reset therefore leaves these transient values at their defaults until
    // the authoritative round_result arrives.
    expect(useRealtimeMatchStore.getState().match).toMatchObject({
      opponentAnswered: false,
      opponentRecentPoints: 0,
      opponentAnsweredCorrectly: null,
      opponentSelectedIndex: null,
    });

    const result = makeRoundResult(12, {
      phaseKind: 'penalty',
      goalScoredBySeat: 2,
      penaltyOutcome: 'goal',
    });
    result.players[USER_A] = {
      totalPoints: 1600,
      pointsEarned: 100,
      isCorrect: true,
      timeMs: 1104,
      selectedIndex: 0,
      submittedOrderIds: [],
    };
    result.players[USER_B] = {
      totalPoints: 1550,
      pointsEarned: 100,
      isCorrect: true,
      timeMs: 800,
      selectedIndex: 0,
      submittedOrderIds: [],
    };

    store.setRoundResult(result);

    expect(useRealtimeMatchStore.getState().match).toMatchObject({
      opponentAnswered: true,
      opponentRecentPoints: 100,
      opponentAnsweredCorrectly: true,
      opponentSelectedIndex: 0,
      oppTotalPoints: 1550,
    });
  });

  it('stores terminal cancellation while clearing the abandoned match and transient state', () => {
    seedMatch();
    const store = useRealtimeMatchStore.getState();
    store.setMatchPaused({ graceMs: 30_000, remainingReconnects: 0 });

    store.setMatchCancelled({ matchId: MATCH_ID, ticketRefunded: true });

    const cancelled = useRealtimeMatchStore.getState();
    expect(cancelled.match).toBeNull();
    expect(cancelled.cancelledMatch).toEqual({ matchId: MATCH_ID, ticketRefunded: true });
    expect(cancelled.matchPaused).toBe(false);
    expect(cancelled.remainingReconnects).toBeNull();

    cancelled.reset();
    expect(useRealtimeMatchStore.getState().cancelledMatch).toBeNull();
  });

  // -------------------------------------------------------------------------
  // HALFTIME — existing behavior (was already working)
  // -------------------------------------------------------------------------

  describe('HALFTIME phase', () => {
    it('preserves lastRoundResult when round result arrived before halftime state', () => {
      seedMatch();
      const store = useRealtimeMatchStore.getState();

      // Simulate: question is shown, round result arrives, then match:state HALFTIME
      store.setMatchQuestion(makeQuestion(5));
      store.setRoundResult(makeRoundResult(5, { goalScoredBySeat: 1 }));

      // Sanity: round result is stored
      expect(useRealtimeMatchStore.getState().match?.lastRoundResult).not.toBeNull();
      expect(useRealtimeMatchStore.getState().match?.lastRoundResult?.qIndex).toBe(5);

      // match:state HALFTIME arrives
      store.setMatchState(makeMatchState('HALFTIME'));

      const state = useRealtimeMatchStore.getState();
      // lastRoundResult must be preserved for goal animation
      expect(state.match?.lastRoundResult).not.toBeNull();
      expect(state.match?.lastRoundResult?.qIndex).toBe(5);
      expect(state.match?.lastRoundResult?.deltas?.goalScoredBySeat).toBe(1);
      // currentQuestion must also be preserved (needed for roundResult qIndex matching)
      expect(state.match?.currentQuestion).not.toBeNull();
      expect(state.match?.possessionState?.phase).toBe('HALFTIME');
    });
  });

  // -------------------------------------------------------------------------
  // COMPLETED — the fixed behavior
  // -------------------------------------------------------------------------

  describe('COMPLETED phase', () => {
    it('preserves lastRoundResult when round result arrived before completed state (normal goal)', () => {
      seedMatch();
      const store = useRealtimeMatchStore.getState();

      // 2nd half, 6th question, normal goal → COMPLETED
      store.setMatchQuestion(makeQuestion(11));
      store.setRoundResult(makeRoundResult(11, { phaseKind: 'normal', goalScoredBySeat: 1 }));

      expect(useRealtimeMatchStore.getState().match?.lastRoundResult?.qIndex).toBe(11);

      store.setMatchState(makeMatchState('COMPLETED', { stateVersion: 2, half: 2 }));

      const state = useRealtimeMatchStore.getState();
      // Must be preserved — goal animation + hold timer depend on it
      expect(state.match?.lastRoundResult).not.toBeNull();
      expect(state.match?.lastRoundResult?.qIndex).toBe(11);
      expect(state.match?.lastRoundResult?.deltas?.goalScoredBySeat).toBe(1);
      expect(state.match?.currentQuestion).not.toBeNull();
      expect(state.match?.possessionState?.phase).toBe('COMPLETED');
    });
  });

  // -------------------------------------------------------------------------
  // NORMAL_PLAY — should never clear question state
  // -------------------------------------------------------------------------

  describe('NORMAL_PLAY phase', () => {
    it('never clears question state during normal play', () => {
      seedMatch();
      const store = useRealtimeMatchStore.getState();

      store.setMatchQuestion(makeQuestion(3));
      store.setRoundResult(makeRoundResult(3, { goalScoredBySeat: null }));

      store.setMatchState(makeMatchState('NORMAL_PLAY', { stateVersion: 2 }));

      const state = useRealtimeMatchStore.getState();
      expect(state.match?.lastRoundResult).not.toBeNull();
      expect(state.match?.currentQuestion).not.toBeNull();
    });

    it('clears stale first-half question state when second half starts after halftime', () => {
      seedMatch();
      const store = useRealtimeMatchStore.getState();

      store.setMatchQuestion(makeQuestion(5));
      store.setRoundResult(makeRoundResult(5, { goalScoredBySeat: null }));
      store.setMatchState(makeMatchState('HALFTIME', { stateVersion: 2, half: 1 }));

      expect(useRealtimeMatchStore.getState().match?.currentQuestion?.qIndex).toBe(5);
      expect(useRealtimeMatchStore.getState().match?.lastRoundResult?.qIndex).toBe(5);

      store.setMatchState(makeMatchState('NORMAL_PLAY', { stateVersion: 3, half: 2 }));

      const state = useRealtimeMatchStore.getState();
      expect(state.match?.possessionState?.phase).toBe('NORMAL_PLAY');
      expect(state.match?.possessionState?.half).toBe(2);
      expect(state.match?.currentQuestion).toBeNull();
      expect(state.match?.pendingQuestion).toBeNull();
      expect(state.match?.answerAck).toBeNull();
      expect(state.match?.lastRoundResult).toBeNull();
      expect(state.match?.opponentAnswered).toBe(false);
      expect(state.match?.currentQuestionPhase).toBe('reveal');
    });
  });

  // -------------------------------------------------------------------------
  // Stale state version rejection (unrelated, but ensures we don't regress)
  // -------------------------------------------------------------------------

  describe('stateVersion ordering', () => {
    it('rejects stale match:state with lower version', () => {
      seedMatch();
      const store = useRealtimeMatchStore.getState();

      store.setMatchState(makeMatchState('NORMAL_PLAY', { stateVersion: 5 }));
      expect(useRealtimeMatchStore.getState().match?.possessionState?.phase).toBe('NORMAL_PLAY');

      // Stale state with lower version should be ignored
      store.setMatchState(makeMatchState('COMPLETED', { stateVersion: 3 }));
      expect(useRealtimeMatchStore.getState().match?.possessionState?.phase).toBe('NORMAL_PLAY');
    });
  });

  describe('kickoff countdown handoff', () => {
    it('keeps resume waiting state paused until the refreshed question arrives', () => {
      seedMatch();
      const store = useRealtimeMatchStore.getState();

      store.setMatchPaused({ graceMs: 60_000, remainingReconnects: 2 });
      store.setMatchWaitingForReady({
        matchId: MATCH_ID,
        phase: 'resume',
        readyCount: 1,
        totalCount: 2,
        forceStartsAt: new Date(Date.now() + 8_000).toISOString(),
      });

      let state = useRealtimeMatchStore.getState();
      expect(state.matchPaused).toBe(true);
      expect(state.pauseUntil).toBeNull();
      expect(state.remainingReconnects).toBeNull();
      expect(state.match?.waitingForReady?.phase).toBe('resume');

      store.setMatchQuestion(makeQuestion(0));

      state = useRealtimeMatchStore.getState();
      expect(state.match?.waitingForReady).toBeNull();
      expect(state.match?.currentQuestion?.qIndex).toBe(0);
    });

    it('preserves a resume countdown when q0 timing is refreshed during reconnect handoff', () => {
      seedMatch();
      const store = useRealtimeMatchStore.getState();
      const initialQuestion = makeQuestion(0);

      store.setMatchQuestion(initialQuestion);
      store.setMatchPaused({ graceMs: 60_000, remainingReconnects: 2 });
      store.setMatchCountdown({
        matchId: MATCH_ID,
        seconds: 5,
        startsAt: new Date(Date.now() + 5_000).toISOString(),
        reason: 'resume',
      });

      const resumeCountdownEndsAt = useRealtimeMatchStore.getState().match?.countdownEndsAt;
      const refreshedQuestion: ResolvedMatchQuestionPayload = {
        ...initialQuestion,
        playableAt: new Date(Date.now() + 1_000).toISOString(),
        deadlineAt: new Date(Date.now() + 20_000).toISOString(),
      };

      store.setMatchQuestion(refreshedQuestion);

      const state = useRealtimeMatchStore.getState();
      expect(state.match?.currentQuestion?.deadlineAt).toBe(refreshedQuestion.deadlineAt);
      expect(state.match?.countdownEndsAt).toBe(resumeCountdownEndsAt);
      expect(state.match?.countdownReason).toBe('resume');
      expect(state.matchPaused).toBe(true);
    });
  });

  describe('pause/rejoin question refresh', () => {
    it('stores remaining reconnect metadata for rejoin availability', () => {
      seedMatch();
      const store = useRealtimeMatchStore.getState();

      store.setRejoinAvailable({
        matchId: MATCH_ID,
        mode: 'ranked',
        variant: 'ranked_sim',
        opponent: { id: USER_B, username: 'opponent', avatarUrl: null },
        participants: [
          { userId: USER_A, username: 'me', avatarUrl: null, seat: 1 },
          { userId: USER_B, username: 'opponent', avatarUrl: null, seat: 2 },
        ],
        graceMs: 60_000,
        remainingReconnects: 1,
      });

      const state = useRealtimeMatchStore.getState();
      expect(state.rejoinMatch).not.toBeNull();
      expect(state.rejoinMatch?.remainingReconnects).toBe(1);
      expect(state.rejoinMatch?.graceMs).toBe(60_000);

      store.clearMatchPaused();
      expect(useRealtimeMatchStore.getState().remainingReconnects).toBeNull();
    });

    it('hydrates a completed match when final results arrive after the local match was reset', () => {
      const store = useRealtimeMatchStore.getState();
      store.setSelfUserId(USER_A);
      store.setRejoinAvailable({
        matchId: MATCH_ID,
        mode: 'ranked',
        variant: 'ranked_sim',
        opponent: { id: USER_B, username: 'opponent', avatarUrl: null },
        participants: [
          { userId: USER_A, username: 'me', avatarUrl: null, seat: 1 },
          { userId: USER_B, username: 'opponent', avatarUrl: null, seat: 2 },
        ],
        graceMs: 60_000,
        remainingReconnects: 1,
      });

      store.setFinalResults({
        matchId: MATCH_ID,
        winnerId: USER_B,
        players: {
          [USER_A]: { totalPoints: 100, correctAnswers: 2, avgTimeMs: null },
          [USER_B]: { totalPoints: 200, correctAnswers: 4, avgTimeMs: null },
        },
        durationMs: 60_000,
        resultVersion: 123,
        winnerDecisionMethod: 'forfeit',
      });

      const state = useRealtimeMatchStore.getState();
      expect(state.match?.matchId).toBe(MATCH_ID);
      expect(state.match?.finalResults?.winnerDecisionMethod).toBe('forfeit');
      expect(state.match?.opponent.id).toBe(USER_B);
      expect(state.rejoinMatch).toBeNull();
    });

    it('ignores stale final results from a forfeited match when a new draft is active', () => {
      const store = useRealtimeMatchStore.getState();
      store.setSelfUserId(USER_A);
      store.setForfeitPending({
        matchId: OLD_MATCH_ID,
        reason: 'reconnect_limit',
        message: 'Finalizing result...',
      });
      store.setLobby(makeLobby());
      store.setDraftStart({
        lobbyId: NEW_LOBBY_ID,
        categories: [
          { id: 'cat-1', name: { en: 'Premier League' }, icon: null },
          { id: 'cat-2', name: { en: 'World Cup' }, icon: null },
        ],
        turnUserId: USER_A,
      });

      store.setFinalResults(makeFinalResults(OLD_MATCH_ID));

      const state = useRealtimeMatchStore.getState();
      expect(state.match).toBeNull();
      expect(state.draft?.lobbyId).toBe(NEW_LOBBY_ID);
      expect(state.forfeitPending).toBeNull();
    });

    it('hydrates a completed party quiz replay as a party quiz match', () => {
      const store = useRealtimeMatchStore.getState();
      store.setSelfUserId(USER_A);

      store.setFinalResults({
        matchId: MATCH_ID,
        variant: 'friendly_party_quiz',
        winnerId: USER_B,
        players: {
          [USER_A]: { totalPoints: 100, correctAnswers: 2, avgTimeMs: null },
          [USER_B]: { totalPoints: 200, correctAnswers: 4, avgTimeMs: null },
        },
        standings: [
          { userId: USER_B, rank: 1, totalPoints: 200, correctAnswers: 4, avgTimeMs: null },
          { userId: USER_A, rank: 2, totalPoints: 100, correctAnswers: 2, avgTimeMs: null },
        ],
        durationMs: 60_000,
        resultVersion: 124,
        winnerDecisionMethod: 'total_points',
      });

      const state = useRealtimeMatchStore.getState();
      expect(state.match?.matchId).toBe(MATCH_ID);
      expect(state.match?.variant).toBe('friendly_party_quiz');
      expect(state.match?.finalResults?.standings).toHaveLength(2);
    });
  });
});
