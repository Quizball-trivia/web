import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { MatchAnswerAckPayload, MatchPartyStatePayload, MatchRoundResultPayload, ResolvedMatchQuestionPayload } from '@/lib/realtime/socket.types';
import { usePartyScoreFlights } from '../realtime/usePartyScoreFlights';

const ME = 'me';
const partyState = {
  matchId: 'm1', totalQuestions: 10, currentQuestionIndex: 0, leaderUserId: ME, rankingOrder: [ME], stateVersion: 1,
  players: [{ userId: ME, totalPoints: 150, correctAnswers: 1, answered: false, rank: 1, avgTimeMs: 5000 }],
} as MatchPartyStatePayload;
const question = (correctIndex?: number) => ({ matchId: 'm1', qIndex: 0, correctIndex }) as ResolvedMatchQuestionPayload;
const ack = { matchId: 'm1', qIndex: 0, selectedIndex: 1, isCorrect: true, correctIndex: 1, pointsEarned: 40, myTotalPoints: 190 } as MatchAnswerAckPayload;
const result = { matchId: 'm1', qIndex: 0, players: { [ME]: { selectedIndex: 1, isCorrect: true, timeMs: 9000, pointsEarned: 40, totalPoints: 190, submittedOrderIds: [] } } } as unknown as MatchRoundResultPayload;

type Args = Parameters<typeof usePartyScoreFlights>[0];
const base: Args = {
  mobileStandingsPlacement: 'bottom-bar', partyState, currentQuestion: question(), answerAck: null, selfUserId: ME, roundResolved: false,
  roundResult: null, selectedAnswer: null, selectedAnswerQIndex: undefined, correctIndex: undefined, timeRemaining: 5,
};
const tapped: Args = { ...base, selectedAnswer: 1, selectedAnswerQIndex: 0 };

describe('usePartyScoreFlights when the question came without its answer', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    document.body.innerHTML = '<button data-mcq-option-index="1"></button><i style="opacity:1" data-party-score-anchor="me" data-party-score-anchor-placement="mobile-bottom"></i>';
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({ left: 10, top: 10, width: 20, height: 20, right: 30, bottom: 30, x: 10, y: 10, toJSON: () => ({}) });
  });
  afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); document.body.innerHTML = ''; });

  it('waits for the reply and shows its points, even when the clock ran out meanwhile', () => {
    const { result: hook, rerender } = renderHook((props: Args) => usePartyScoreFlights(props), { initialProps: base });
    rerender(tapped);
    expect(hook.current.scoreFlights).toEqual([]);
    rerender({ ...tapped, answerAck: ack, timeRemaining: 0 });
    expect(hook.current.scoreFlights).toMatchObject([{ points: 40, failed: false, targetTotal: 190 }]);
    expect(hook.current.displayedTotalsByUserId[ME]).toBe(150);
    act(() => { vi.runAllTimers(); });
    expect(hook.current.scoreFlights).toEqual([]);
    expect(hook.current.displayedTotalsByUserId[ME]).toBe(190);
  });

  it('takes the points from the round when the reply never came, and does not show them twice', () => {
    const { result: hook, rerender } = renderHook((props: Args) => usePartyScoreFlights(props), { initialProps: base });
    rerender(tapped);
    rerender({ ...tapped, roundResolved: true, roundResult: result, timeRemaining: 0 });
    expect(hook.current.scoreFlights).toMatchObject([{ points: 40, failed: false, targetTotal: 190 }]);
    rerender({ ...tapped, roundResolved: true, roundResult: result, answerAck: ack, timeRemaining: 0 });
    expect(hook.current.scoreFlights).toHaveLength(1);
    act(() => { vi.runAllTimers(); });
    expect(hook.current.displayedTotalsByUserId[ME]).toBe(190);
  });

  it('still answers at once while an older server sends the answer with the question', () => {
    const { result: hook, rerender } = renderHook((props: Args) => usePartyScoreFlights(props), { initialProps: { ...base, currentQuestion: question(1), correctIndex: 1 } });
    rerender({ ...tapped, currentQuestion: question(1), correctIndex: 1 });
    expect(hook.current.scoreFlights).toMatchObject([{ points: 50, failed: false }]);
    rerender({ ...tapped, currentQuestion: question(1), correctIndex: 1, answerAck: ack });
    expect(hook.current.scoreFlights).toHaveLength(1);
  });
});
