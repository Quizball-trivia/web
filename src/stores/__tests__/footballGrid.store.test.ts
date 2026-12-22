import { beforeEach, describe, expect, it } from 'vitest';
import { gridCommandBusy, useFootballGridStore } from '../footballGrid.store';
import { remembersLiveMatch } from '../liveMatchHint';
import type { FootballGridState, FootballGridSeriesInfo } from '@/lib/realtime/socket.types';

function state(overrides: Partial<FootballGridState> = {}): FootballGridState {
  const criterion = (id: string) => ({
    id,
    key: id,
    family: 'club' as const,
    labelEn: id,
    labelKa: id,
    assetKey: null,
    difficulty: 'normal' as const,
  });
  return {
    matchId: 'match-1',
    status: 'active',
    phase: 'turn',
    board: {
      boardId: 'board-1',
      boardVersion: 1,
      checksum: 'checksum',
      rows: [criterion('r1'), criterion('r2'), criterion('r3')],
      columns: [criterion('c1'), criterion('c2'), criterion('c3')],
    },
    players: [
      { userId: 'self', seat: 1, isBot: false, handoffAcknowledged: true, ready: true, noActionTimeouts: 0, pauseBudgetRemainingMs: 30_000 },
      { userId: 'rival', seat: 2, isBot: false, handoffAcknowledged: true, ready: true, noActionTimeouts: 0, pauseBudgetRemainingMs: 30_000 },
    ],
    openerUserId: 'self',
    currentPlayerUserId: 'self',
    winnerUserId: null,
    turnNumber: 1,
    stateVersion: 1,
    claims: [],
    phaseDeadlineAt: null,
    turnDeadlineAt: new Date(Date.now() + 20_000).toISOString(),
    turnRemainingMs: 20_000,
    pausedAt: null,
    pausedFromPhase: null,
    reconnectDeadlineAt: null,
    completionReason: null,
    ...overrides,
  };
}

describe('footballGrid.store', () => {
  beforeEach(() => useFootballGridStore.getState().clear());

  it('accepts board 1 of a new rematch series and ignores the prior series expiry', () => {
    const old: FootballGridSeriesInfo = { seriesId: 'old', format: 'bo3', gameIndex: 3, targetWins: 2, wins: { self: 2, rival: 0 }, draws: 0, winnerUserId: 'self', finished: true };
    const found = (matchId: string, series: FootballGridSeriesInfo) => ({ matchId, state: state({ matchId }), series, opponent: { id: 'rival', username: 'Rival', avatarUrl: null }, capabilities: { canAddFriend: true, canChallenge: true }, serverNow: new Date().toISOString() });
    const store = useFootballGridStore.getState();
    store.setMatchFound(found('old-final', old));
    store.setMatchFound(found('new-first', { ...old, seriesId: 'fresh', gameIndex: 1, finished: false, winnerUserId: null, wins: { self: 0, rival: 0 } }));
    store.setRematch({ seriesId: 'old', seriesVersion: 99, status: 'expired', acceptedUserIds: [], expiresAt: null });
    expect(useFootballGridStore.getState().state?.matchId).toBe('new-first');
    expect(useFootballGridStore.getState().rematch).toBeNull();
    expect(useFootballGridStore.getState().lastGameResult).toBeNull();
  });

  it('a reopened browser still knows of a series between two of its boards, not of one that is over', () => {
    const series = (finished: boolean): FootballGridSeriesInfo => ({ seriesId: 's1', format: 'bo3', gameIndex: 1, targetWins: 2, wins: {}, draws: 0, winnerUserId: null, finished });
    const show = (phase: FootballGridState['phase'], stateVersion: number, finished = false) => useFootballGridStore.getState()
      .setState({ matchId: 'match-1', state: state({ phase, stateVersion }), series: series(finished), serverNow: new Date().toISOString() } as never);
    show('turn', 1);
    expect(remembersLiveMatch()).toBe(true);
    show('terminal', 2);
    expect(remembersLiveMatch()).toBe(true);
    show('terminal', 3, true);
    expect(remembersLiveMatch()).toBe(false);
  });

  it('ignores stale state snapshots and keeps the newest board claims', () => {
    useFootballGridStore.getState().setState({
      matchId: 'match-1',
      state: state({ stateVersion: 5, turnNumber: 3 }),
      serverNow: new Date().toISOString(),
    });
    useFootballGridStore.getState().setState({
      matchId: 'match-1',
      state: state({ stateVersion: 4, turnNumber: 2 }),
      serverNow: new Date().toISOString(),
    });

    expect(useFootballGridStore.getState().state?.stateVersion).toBe(5);
    expect(useFootballGridStore.getState().state?.turnNumber).toBe(3);
  });

  it('clears an admitted command only after a newer authoritative state arrives', () => {
    useFootballGridStore.getState().setState({ matchId: 'match-1', state: state(), serverNow: new Date().toISOString() });
    useFootballGridStore.getState().markCommandPending('command-1');

    useFootballGridStore.getState().setState({ matchId: 'match-1', state: state(), serverNow: new Date().toISOString() });
    expect(useFootballGridStore.getState().pendingCommandId).toBe('command-1');

    useFootballGridStore.getState().setState({ matchId: 'match-1', state: state({ stateVersion: 2 }), serverNow: new Date().toISOString() });
    expect(useFootballGridStore.getState().pendingCommandId).toBeNull();
  });

  it('keeps an undecided answer with the square and turn it was typed in', () => {
    const error = { code: 'CONFLICT', message: 'undecided' };
    const typed = () => useFootballGridStore.getState().typed;
    const now = () => new Date().toISOString();
    const store = useFootballGridStore.getState();
    store.setState({ matchId: 'match-1', state: state(), serverNow: now() });
    store.markCommandPending('command-1', 4);
    store.setError(error);
    expect(typed()).toEqual({ commandId: 'command-1', matchId: 'match-1', turnNumber: 1, cellIndex: 4, error });

    // A resync of the same turn must not lose it, and a later turn must not adopt it.
    store.setState({ matchId: 'match-1', state: state({ stateVersion: 2 }), serverNow: now() });
    expect(typed()?.error).toBe(error);
    store.setState({ matchId: 'match-1', state: state({ stateVersion: 3, turnNumber: 3 }), serverNow: now() });
    expect(typed()?.turnNumber).toBe(1);

    // A late reply to the first answer leaves the next one alone; its own reply settles it.
    store.markCommandPending('command-3', 5);
    store.setError({ ...error, meta: { commandId: 'command-1' } });
    expect(typed()?.error).toBeNull();
    expect(useFootballGridStore.getState().pendingCommandId).toBe('command-3');
    store.setError({ ...error, meta: { commandId: 'command-3' } });
    expect(typed()?.error).toBeTruthy();
    expect(useFootballGridStore.getState().pendingCommandId).toBeNull();

    // The wait was given up, then the answer came after all.
    store.markCommandPending('command-4', 6);
    store.markCommandPending(null);
    store.setError({ ...error, meta: { commandId: 'command-4' } });
    expect(typed()).toMatchObject({ cellIndex: 6, error: { message: 'undecided' } });

    // A connection error does not replace it.
    store.setError({ code: 'CONFLICT', message: 'connection' });
    expect(typed()?.error?.message).toBe('undecided');

    // A pass made since is not released by it, nor is its own error replaced.
    store.markCommandPending('command-2');
    store.setError({ ...error, meta: { commandId: 'command-4' } });
    expect(typed()).toBeNull();
    expect(useFootballGridStore.getState().pendingCommandId).toBe('command-2');
    expect(useFootballGridStore.getState().error).toBeNull();
  });
});


function found(matchId: string, version = 1, series?: FootballGridSeriesInfo) {
  return {
    matchId, state: state({ matchId, stateVersion: version }), series,
    opponent: { id: 'rival', username: 'Rival', avatarUrl: null },
    capabilities: { canAddFriend: true, canChallenge: true },
    serverNow: new Date().toISOString(),
  };
}

function series(gameIndex: number): FootballGridSeriesInfo {
  return { seriesId: 'series-1', format: 'bo3', gameIndex, targetWins: 2,
    wins: { self: 1, rival: 0 }, draws: 0, winnerUserId: null, finished: false };
}

describe('Grid snapshot delivery ordering', () => {
  beforeEach(() => useFootballGridStore.getState().clear());

  it.each([
    ['ended before the match on screen was found', '2026-01-01T10:00:00.000Z', 'new-match'],
    ['ended after it (played in another tab)', '2026-01-01T12:00:00.000Z', 'other-match'],
    ['is not dated (an older server)', undefined, 'other-match'],
  ])('a result that %s', (_what, endedAt, shown) => {
    const store = useFootballGridStore.getState();
    store.setMatchFound({ ...found('new-match'), serverNow: '2026-01-01T11:00:00.000Z' });
    store.setCompleted({ ...found('other-match', 9), state: state({ matchId: 'other-match', phase: 'terminal', stateVersion: 9 }), endedAt, terminalStateVersion: 9, ackToken: 'late', samples: [] } as never);
    expect(useFootballGridStore.getState().state?.matchId).toBe(shown);
    // The match found again, as every start does: it must still be playable.
    store.setMatchFound({ ...found('new-match', 2), serverNow: '2026-01-01T11:00:01.000Z' });
    expect(useFootballGridStore.getState().state?.matchId).toBe(shown);
    if (shown === 'new-match') expect(useFootballGridStore.getState().supersededMatchIds).toEqual([]);
  });

  it('ignores old-match snapshots and turn resolutions after the next handoff', () => {
    const store = useFootballGridStore.getState();
    store.setMatchFound(found('match-2', 3));
    store.markCommandPending('current-command');
    const before = useFootballGridStore.getState();
    store.setState({ ...found('match-1', 20), state: state({ phase: 'terminal', stateVersion: 20 }) });
    store.setTurnResolved({ ...found('match-1', 20), actorUserId: 'rival', outcome: 'pass', cellIndex: null, resolvedPlayerId: null });
    store.setCommandResult({ matchId: 'match-1', commandId: 'old-command', stateVersion: 20, outcome: 'pass', resolvedPlayerId: null, attemptId: null, duplicate: true });
    expect(useFootballGridStore.getState()).toBe(before);
  });

  it('ignores stale and repeated handoffs without clearing a pending command', () => {
    const store = useFootballGridStore.getState();
    store.setMatchFound(found('match-1', 7));
    store.markCommandPending('current-command');
    store.setMatchFound(found('match-1', 1));
    store.setMatchFound(found('match-1', 7));
    expect(useFootballGridStore.getState().state?.stateVersion).toBe(7);
    expect(useFootballGridStore.getState().pendingCommandId).toBe('current-command');
  });

  it('retires old handoffs across a series transition and a fresh search', () => {
    const store = useFootballGridStore.getState();
    store.setMatchFound(found('match-1', 8));
    store.setMatchFound(found('match-2', 1));
    store.setMatchFound(found('match-1', 9));
    expect(useFootballGridStore.getState().state?.matchId).toBe('match-2');
    store.setState({ ...found('match-2', 20), state: state({ matchId: 'match-2', stateVersion: 20, phase: 'terminal', status: 'completed' }) });
    store.beginFreshSearch();
    store.setState(found('match-2', 20));
    store.setMatchFound(found('match-2', 20));
    expect(useFootballGridStore.getState().state).toBeNull();
    store.setState(found('fresh-rejoined-match', 5));
    expect(useFootballGridStore.getState().state?.matchId).toBe('fresh-rejoined-match');
  });

  it('accepts a forward series snapshot before handoff, but never an earlier game', () => {
    const store = useFootballGridStore.getState();
    store.setMatchFound(found('match-1', 20, series(1)));
    store.markCommandPending('old-command');
    store.setState(found('match-2', 1, series(2)));
    expect(useFootballGridStore.getState().state?.matchId).toBe('match-2');
    expect(useFootballGridStore.getState().pendingCommandId).toBeNull();
    store.setState(found('match-1', 21, series(1)));
    store.setMatchFound(found('unseen-previous-match', 21, series(1)));
    expect(useFootballGridStore.getState().state?.matchId).toBe('match-2');
  });

  it('allows PLAY to rejoin the same still-active match when the server redirects the search', () => {
    const store = useFootballGridStore.getState();
    store.setMatchFound(found('active-match', 7));
    store.beginFreshSearch();
    store.setMatchFound(found('active-match', 8));
    expect(useFootballGridStore.getState().state?.matchId).toBe('active-match');
  });

  it('keeps a square\'s answers when a late failure arrives, and drops the review of another match', () => {
    const store = useFootballGridStore.getState();
    const players = [{ playerId: 'p1', name: 'Invented One', nameKa: null, nameRu: null, nameEl: null, imageUrl: null }];
    store.setAnswers({ matchId: 'match-1', cellIndex: 2, total: 1, players } as never);
    store.setAnswers({ matchId: 'match-1', cellIndex: 2, total: 0, players: null } as never);
    expect(useFootballGridStore.getState().answers['match-1:2'].players).toEqual(players);
    store.setReview({ matchId: 'another', boards: [] } as never);
    expect(useFootballGridStore.getState().review).toBeNull();
  });
});

describe('Live answer check', () => {
  beforeEach(() => useFootballGridStore.getState().clear());
  const payload = { matchId: 'match-1', get serverNow() { return new Date().toISOString(); }, series: null };
  const checking = (overrides: Partial<{ stateVersion: number; until: string; matchId: string }> = {}) => ({
    matchId: 'match-1', actorUserId: 'self', cellIndex: 4, typed: 'Ivo Lumen', turnNumber: 1, stateVersion: 1,
    until: new Date(Date.now() + 10_000).toISOString(), ...overrides,
  });

  it('uses the corrected server clock to discard a check on a same-turn resync', () => {
    const store = useFootballGridStore.getState();
    store.setState({ ...payload, state: state() });
    store.setChecking(checking());
    store.setState({ ...payload, serverNow: new Date(Date.now() + 30_000).toISOString(), state: state() });
    expect(useFootballGridStore.getState().checking).toBeNull();
  });

  it('holds only for the state version it was typed on', () => {
    const store = useFootballGridStore.getState();
    store.setState({ ...payload, state: state() });
    store.setChecking(checking());
    expect(useFootballGridStore.getState().checking?.typed).toBe('Ivo Lumen');
    store.setState({ ...payload, state: state() });
    expect(useFootballGridStore.getState().checking).not.toBeNull();
    store.setState({ ...payload, state: state({ stateVersion: 2, currentPlayerUserId: 'rival' }) });
    expect(useFootballGridStore.getState().checking).toBeNull();
  });

  it('ignores a check that arrives after its move was resolved, for another match, or already run out', () => {
    const store = useFootballGridStore.getState();
    store.setState({ ...payload, state: state({ stateVersion: 2 }) });
    store.setChecking(checking());
    store.setChecking(checking({ stateVersion: 2, matchId: 'other' }));
    store.setChecking(checking({ stateVersion: 2, until: new Date(Date.now() - 10_000).toISOString() }));
    expect(useFootballGridStore.getState().checking).toBeNull();
  });

  it('outlives an unrelated error, and ends on its own expiry, the next match and a fresh start', () => {
    const store = useFootballGridStore.getState();
    store.setState({ ...payload, state: state() });
    store.setChecking(checking());
    store.setError({ code: 'COMMAND_FAILED', message: 'failed' });
    expect(useFootballGridStore.getState().checking).not.toBeNull();
    expect(gridCommandBusy(useFootballGridStore.getState())).toBe(true);
    store.expireChecking('another-check');
    expect(useFootballGridStore.getState().checking).not.toBeNull();
    store.expireChecking(useFootballGridStore.getState().checking!.until);
    expect(useFootballGridStore.getState().checking).toBeNull();

    store.setChecking(checking());
    store.setMatchFound({ ...payload, matchId: 'match-2', state: state({ matchId: 'match-2' }), opponent: { id: 'rival', username: 'Rival', avatarUrl: null }, capabilities: { canAddFriend: true, canChallenge: true } });
    expect(useFootballGridStore.getState().checking).toBeNull();

    store.clear();
    store.setState({ ...payload, state: state() });
    store.setChecking(checking());
    store.clear();
    expect(useFootballGridStore.getState().checking).toBeNull();
  });

  it('blocks new moves while a check restored after a reload runs, even with no command of this tab', () => {
    const store = useFootballGridStore.getState();
    store.setState({ ...payload, state: state() });
    expect(gridCommandBusy(useFootballGridStore.getState())).toBe(false);
    store.setChecking(checking());
    expect(useFootballGridStore.getState().pendingCommandId).toBeNull();
    expect(gridCommandBusy(useFootballGridStore.getState())).toBe(true);
  });

  it('ends when the server says the check is over, even if the move was cancelled and the state did not move', () => {
    const store = useFootballGridStore.getState();
    store.setState({ ...payload, state: state() });
    store.setChecking(checking());
    store.endChecking({ matchId: 'other', stateVersion: 1 });
    expect(useFootballGridStore.getState().checking).not.toBeNull();
    store.endChecking({ matchId: 'match-1', stateVersion: 1 });
    expect(useFootballGridStore.getState().checking).toBeNull();
    expect(gridCommandBusy(useFootballGridStore.getState())).toBe(false);
  });
});
