import { describe, expect, it } from 'vitest';
import type { FootballGridChallenge, FootballGridState } from '@/lib/realtime/socket.types';
import { challengeOpen, challengePlayerName, challengeTarget } from '../realtime/useRealtimeFootballGrid';
import { challengeOptionLabel, challengeView } from '../components/GridChallenge';

/** A live board where "rival" claimed cell 4 on turn 2 and it is now "me" to move on turn 3. */
function state(over: Partial<FootballGridState> = {}, challenges: { me?: boolean; rival?: boolean } = { me: true, rival: true }): FootballGridState {
  return {
    matchId: 'm1',
    status: 'active',
    phase: 'turn',
    board: { boardId: 'b', boardVersion: 1, checksum: 'c', rows: [], columns: [] } as unknown as FootballGridState['board'],
    players: [
      { userId: 'me', seat: 1, isBot: false, handoffAcknowledged: true, ready: true, noActionTimeouts: 0, pauseBudgetRemainingMs: 0, challengeAvailable: challenges.me },
      { userId: 'rival', seat: 2, isBot: false, handoffAcknowledged: true, ready: true, noActionTimeouts: 0, pauseBudgetRemainingMs: 0, challengeAvailable: challenges.rival },
    ],
    openerUserId: 'me',
    currentPlayerUserId: 'me',
    winnerUserId: null,
    turnNumber: 3,
    stateVersion: 9,
    claims: [{ cellIndex: 4, footballPlayerId: 'p', displayName: 'Jay-Jay Okocha', claimantUserId: 'rival', turnNumber: 2 }],
    phaseDeadlineAt: null,
    turnDeadlineAt: null,
    turnRemainingMs: null,
    pausedAt: null,
    reconnectDeadlineAt: null,
    completionReason: null,
    ...over,
  };
}

const challenge = (over: Partial<FootballGridChallenge>): FootballGridChallenge => ({
  status: 'quiz', byUserId: 'me', targetUserId: 'rival', cellIndex: 4, playerName: 'Jay-Jay Okocha', pendingWin: false, ...over,
});

describe('"Prove it" on the client', () => {
  it('offers the challenge at the start of your turn, about the square the rival just took', () => {
    expect(challengeTarget(state(), 'me')).toEqual({ cellIndex: 4, playerName: 'Jay-Jay Okocha' });
  });

  it('does not offer it when it is spent, switched off, not your turn, or the answer is an older one', () => {
    expect(challengeTarget(state({}, { me: false, rival: true }), 'me')).toBeNull();
    expect(challengeTarget(state({}, {}), 'me')).toBeNull();
    expect(challengeTarget(state({ currentPlayerUserId: 'rival' }), 'me')).toBeNull();
    expect(challengeTarget(state({ turnNumber: 5 }), 'me')).toBeNull();
    expect(challengeTarget(state({ phase: 'terminal' }), 'me')).toBeNull();
    expect(challengeTarget(state(), null)).toBeNull();
    const limited = state();
    limited.claims[0].challengeable = false;
    expect(challengeTarget(limited, 'me')).toBeNull();
  });

  it('a winning answer is offered to the rival only, with the name read off the square', () => {
    const window = state({ challenge: challenge({ status: 'window', playerName: '', pendingWin: true }) });
    expect(challengeTarget(window, 'me')).toEqual({ cellIndex: 4, playerName: 'Jay-Jay Okocha' });
    expect(challengeTarget(window, 'rival')).toBeNull();
    expect(challengePlayerName(window)).toBe('Jay-Jay Okocha');
    expect(challengeView(window, 'me')?.kind).toBe('decide');
    expect(challengeView(window, 'rival')?.kind).toBe('awaiting');
    expect(challengeOpen(window)).toBe(true);
  });

  it('shows the quiz to the challenged player and a waiting card to the challenger', () => {
    const quiz = state({ challenge: challenge({ status: 'quiz' }) });
    expect(challengeView(quiz, 'rival')?.kind).toBe('quiz');
    expect(challengeView(quiz, 'me')?.kind).toBe('watch');
    expect(challengeTarget(quiz, 'me')).toBeNull();
    expect(challengeOpen(quiz)).toBe(true);
  });

  it('a resolved challenge blocks nothing and draws no prompt', () => {
    const resolved = state({ challenge: challenge({ status: 'resolved', outcome: 'failed' }), claims: [] });
    expect(challengeOpen(resolved)).toBe(false);
    expect(challengeView(resolved, 'me')).toBeNull();
    // The cleared footballer's name survives in the result.
    expect(challengePlayerName(resolved)).toBe('Jay-Jay Okocha');
  });

  it('labels positions and decades, and leaves country names as sent', () => {
    const copy = { GK: 'Goalkeeper', DEF: 'Defender', MID: 'Midfielder', FWD: 'Forward', decade: '{year}s' } as never;
    expect(challengeOptionLabel({ kind: 'position', options: [] }, 'MID', copy)).toBe('Midfielder');
    expect(challengeOptionLabel({ kind: 'birth_decade', options: [] }, '1970', copy)).toBe('1970s');
    expect(challengeOptionLabel({ kind: 'nationality', options: [] }, 'Nigeria', copy)).toBe('Nigeria');
  });
});
