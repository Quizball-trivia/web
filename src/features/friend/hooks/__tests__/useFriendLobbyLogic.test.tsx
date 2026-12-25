import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useFriendLobbyLogic } from '../useFriendLobbyLogic';
import { useRealtimeMatchStore } from '@/stores/realtimeMatch.store';
import { useAuctionActiveMatchStore } from '@/stores/auctionActiveMatch.store';
import { useFriendDuelHandoffStore } from '@/stores/friendDuelHandoff.store';
import { useFriendRoomHandoffStore } from '@/stores/friendRoomHandoff.store';
import type { LobbyState } from '@/lib/realtime/socket.types';
import { ROOM_GAMES_ENABLED } from '@/lib/config';

const mocks = vi.hoisted(() => ({
  socketEmit: vi.fn(),
  socketHandlers: new Map<string, (payload: unknown) => void>(),
  warmRoom: vi.fn(),
  routerPush: vi.fn(),
  routerReplace: vi.fn(),
  startSession: vi.fn(),
  trackLobbyCreated: vi.fn(),
  trackLobbyJoined: vi.fn(),
  trackInviteLinkOpened: vi.fn(),
  trackInviteJoinAttempted: vi.fn(),
  trackInviteJoinFailed: vi.fn(),
  trackInviteJoinSucceeded: vi.fn(),
  toastError: vi.fn(),
  toastInfo: vi.fn(),
  retryFailureJoinCount: 0,
  authUserId: 'user-1' as string,
  openRoomJoins: 0,
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: mocks.routerPush,
    replace: mocks.routerReplace,
  }),
}));

vi.mock('@/contexts/PlayerContext', () => ({
  usePlayer: () => ({ player: { id: 'user-1' } }),
}));

vi.mock('@/stores/auth.store', () => ({
  useAuthStore: (selector?: (state: { user: { id: string } }) => unknown) => {
    const state = { status: 'authenticated', user: { id: mocks.authUserId } };
    return selector ? selector(state) : state;
  },
}));

vi.mock('@/stores/gameSession.store', () => ({
  useGameSessionStore: (selector?: (state: { startSession: typeof mocks.startSession }) => unknown) => {
    const state = { startSession: mocks.startSession };
    return selector ? selector(state) : state;
  },
}));

vi.mock('@/lib/realtime/useRealtimeConnection', () => ({
  useRealtimeConnection: () => undefined,
}));

vi.mock('@/lib/realtime/socket-client', () => ({
  connectSocket: () => ({ emit: mocks.socketEmit }),
  getSocket: () => ({
    emit: mocks.socketEmit,
    on: (event: string, handler: (payload: unknown) => void) => { mocks.socketHandlers.set(event, handler); },
    off: (event: string) => { mocks.socketHandlers.delete(event); },
  }),
}));

vi.mock('@/lib/queries/categories.queries', () => ({
  useCategoriesList: () => ({ data: { items: [] } }),
}));

vi.mock('@/lib/queries/stats.queries', () => ({
  useHeadToHead: () => ({ data: null }),
}));

vi.mock('@/lib/analytics/game-events', () => ({
  trackFriendInviteSent: vi.fn(),
  trackFriendInviteRecovery: vi.fn(),
  trackFriendInviteLinkOpened: (...args: unknown[]) => mocks.trackInviteLinkOpened(...args),
  trackFriendInviteJoinAttempted: (...args: unknown[]) => mocks.trackInviteJoinAttempted(...args),
  trackFriendInviteJoinFailed: (...args: unknown[]) => mocks.trackInviteJoinFailed(...args),
  trackFriendInviteJoinSucceeded: (...args: unknown[]) => mocks.trackInviteJoinSucceeded(...args),
  trackLobbyCreated: (...args: unknown[]) => mocks.trackLobbyCreated(...args),
  trackLobbyJoined: (...args: unknown[]) => mocks.trackLobbyJoined(...args),
}));

vi.mock('@/utils/clipboard', () => ({
  copyToClipboard: vi.fn(),
}));

vi.mock('sonner', () => ({
  toast: {
    error: mocks.toastError,
    info: mocks.toastInfo,
    success: vi.fn(),
  },
}));

function makeLobby(inviteCode: string): LobbyState {
  return {
    lobbyId: `lobby-${inviteCode}`,
    mode: 'friendly',
    status: 'waiting',
    inviteCode,
    displayName: 'Test Lobby',
    isPublic: false,
    hostUserId: 'user-1',
    settings: {
      gameMode: 'friendly_possession',
      duelGame: null,
      friendlyRandom: true,
      friendlyCategoryAId: null,
      friendlyCategoryBId: null,
    },
    members: [
      {
        userId: 'user-1',
        username: 'Me',
        avatarUrl: null,
        isReady: false,
        isHost: true,
      },
    ],
  };
}

describe('useFriendLobbyLogic invite links', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.sessionStorage.clear();
    mocks.retryFailureJoinCount = 0;
    mocks.socketEmit.mockImplementation((event: string, payload?: unknown, ack?: (result: unknown) => void) => {
      if (typeof ack !== 'function') return;
      const correlationId =
        payload && typeof payload === 'object' && 'correlationId' in payload
          ? String((payload as { correlationId: unknown }).correlationId)
          : 'test-correlation';
      if (event === 'lobby:create') {
        ack({
          ok: true,
          lobbyId: 'created-lobby',
          inviteCode: 'CRE8ED',
          correlationId,
        });
      }
      if (event === 'lobby:join_by_code') {
        const inviteCode =
          payload && typeof payload === 'object' && 'inviteCode' in payload
            ? String((payload as { inviteCode: unknown }).inviteCode)
            : 'JOINED';
        if (inviteCode === 'OPEN01' && (mocks.openRoomJoins += 1) === 1) {
          // The room reopened between the server's two lookups: "not found", but it is open now.
          ack({ ok: false, code: 'LOBBY_NOT_FOUND', message: 'Invalid invite code', retryable: false, correlationId,
            room: { roomState: 'open', gameMode: 'auction', duelGame: null, hostNickname: 'Lionel' } });
          return;
        }
        if (inviteCode === 'ACCT01' && mocks.authUserId === 'user-1') {
          ack({ ok: false, code: 'LOBBY_MODE_REQUIRES_ACCOUNT', message: 'needs an account', retryable: false, correlationId,
            room: { roomState: 'open', gameMode: 'friendly_possession', duelGame: null, hostNickname: 'Lionel' } });
          return;
        }
        if (inviteCode === 'MISSING') {
          ack({
            ok: false,
            code: 'LOBBY_NOT_FOUND',
            message: 'Lobby not found.',
            retryable: false,
            correlationId,
          });
          return;
        }
        if (inviteCode === 'FLAKY1') {
          mocks.retryFailureJoinCount += 1;
          if (mocks.retryFailureJoinCount > 1) {
            ack({
              ok: false,
              code: 'LOBBY_NOT_FOUND',
              message: 'Lobby closed during retry.',
              retryable: false,
              correlationId,
            });
            return;
          }
        }
        ack({
          ok: true,
          lobbyId: 'joined-lobby',
          inviteCode,
          alreadyMember: false,
          correlationId,
        });
      }
      if (event === 'lobby:leave') {
        ack({
          ok: true,
          lobbyId: 'left-lobby',
          closed: false,
          correlationId,
        });
      }
    });
    vi.useRealTimers();
    useRealtimeMatchStore.getState().reset();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it.each(['LOBBY_READY_ERROR', 'GAME_NEEDS_RELOAD', 'LOBBY_SETTINGS_CHANGED', 'LOBBY_BUSY', 'TRANSITION_IN_PROGRESS', 'LOBBY_NOT_WAITING', 'LOBBY_MODE_REQUIRES_ACCOUNT'])('rolls back Ready after %s', async code => {
    useRealtimeMatchStore.setState({ lobby: makeLobby('NAYRR5'), selfUserId: 'user-1' });
    const { result } = renderHook(() => useFriendLobbyLogic({ roomCode: 'NAYRR5', isHost: true }));
    act(() => result.current.actions.handleReadyToggle());
    expect(result.current.optimisticReady).toBe(true);
    await act(async () => { useRealtimeMatchStore.getState().setError({ code, message: 'refused' }); });
    expect(result.current.optimisticReady).toBeNull();
  });

  it('requests authoritative room state when Ready has no reply', async () => {
    vi.useFakeTimers();
    useRealtimeMatchStore.setState({ lobby: makeLobby('NAYRR5'), selfUserId: 'user-1' });
    const { result } = renderHook(() => useFriendLobbyLogic({ roomCode: 'NAYRR5', isHost: true }));
    act(() => result.current.actions.handleReadyToggle());
    await act(async () => { await vi.advanceTimersByTimeAsync(6000); });
    expect(mocks.socketEmit).toHaveBeenCalledWith('lobby:resync');
    expect(result.current.optimisticReady).toBeNull();
  });

  it('joins a concrete invite code instead of creating a lobby even if host query state is present', async () => {
    renderHook(() =>
      useFriendLobbyLogic({ roomCode: 'NAYRR5', isHost: true }),
    );

    await waitFor(() => {
      expect(mocks.socketEmit).toHaveBeenCalledWith('lobby:join_by_code', {
        inviteCode: 'NAYRR5',
        correlationId: expect.any(String),
      }, expect.any(Function));
    });

    expect(mocks.socketEmit).not.toHaveBeenCalledWith('lobby:create', expect.objectContaining({ mode: 'friendly' }), expect.any(Function));
  });

  it('moves a created room off /new so a reload rejoins it instead of creating another', async () => {
    renderHook(() => useFriendLobbyLogic({ roomCode: 'new', isHost: true, newRoomRoomGame: 'football_race' }));
    await waitFor(() => expect(mocks.routerReplace).toHaveBeenCalledWith('/friend/room/CRE8ED?source=create'));
    expect(useRealtimeMatchStore.getState().pendingLobbyHandoffCode).toBe('CRE8ED');
  });

  it('creates one room while the move to its link is still on its way, whatever room state arrives meanwhile', async () => {
    const { rerender } = renderHook(({ roomCode }) => useFriendLobbyLogic({ roomCode, isHost: true, newRoomRoomGame: 'codenames' }), { initialProps: { roomCode: 'new' } });
    await waitFor(() => expect(mocks.routerReplace).toHaveBeenCalledWith('/friend/room/CRE8ED?source=create'));
    const creates = () => mocks.socketEmit.mock.calls.filter(([event]) => event === 'lobby:create').length;
    // The room's state comes and goes (a reconnect, the previous room closing) before the slow route change lands.
    await act(async () => { useRealtimeMatchStore.getState().setLobby(makeLobby('CRE8ED')); });
    await act(async () => { useRealtimeMatchStore.setState({ lobby: null }); });
    rerender({ roomCode: 'new' });
    await act(async () => { await Promise.resolve(); });
    expect(creates()).toBe(1);
    // Moving to the room's own link creates nothing either.
    rerender({ roomCode: 'CRE8ED' });
    expect(creates()).toBe(1);
  });

  it('does not expose a stale lobby when the URL invite code points to another room', async () => {
    act(() => {
      useRealtimeMatchStore.getState().setLobby(makeLobby('N3K5UZ'));
    });

    const { result } = renderHook(() =>
      useFriendLobbyLogic({ roomCode: 'NAYRR5', isHost: false }),
    );

    await waitFor(() => {
      expect(mocks.socketEmit).toHaveBeenCalledWith('lobby:join_by_code', {
        inviteCode: 'NAYRR5',
        correlationId: expect.any(String),
      }, expect.any(Function));
    });

    expect(result.current.lobby).toBeNull();
    expect(result.current.members).toEqual([]);
    expect(result.current.lobbyCode).toBe('NAYRR5');
    expect(result.current.isResolvingInvite).toBe(true);
    expect(mocks.startSession).not.toHaveBeenCalled();
  });

  it('a room that reopened mid-lookup is joined by one automatic retry (no spinner, no failure)', async () => {
    mocks.openRoomJoins = 0;
    const { result } = renderHook(() => useFriendLobbyLogic({ roomCode: 'OPEN01', isHost: false }));
    await waitFor(() => expect(mocks.openRoomJoins).toBe(2));
    expect(result.current.inviteJoinFailure).toBeNull();
  });

  it('after signing up on a refused invite, the new identity joins again (no stale failure)', async () => {
    mocks.authUserId = 'user-1';
    const { result, rerender } = renderHook(() => useFriendLobbyLogic({ roomCode: 'ACCT01', isHost: false }));
    await waitFor(() => expect(result.current.inviteJoinFailure).toEqual(expect.objectContaining({
      reasonCode: 'LOBBY_MODE_REQUIRES_ACCOUNT', room: expect.objectContaining({ hostNickname: 'Lionel' }),
    })));
    const joinsBefore = mocks.socketEmit.mock.calls.filter(([event]) => event === 'lobby:join_by_code').length;
    // A real sign-in passes through "no identity" while the session loads.
    mocks.authUserId = '';
    rerender();
    mocks.authUserId = 'user-2';
    rerender();
    await waitFor(() => expect(result.current.inviteJoinFailure).toBeNull());
    await waitFor(() => expect(mocks.socketEmit.mock.calls.filter(([event]) => event === 'lobby:join_by_code').length).toBe(joinsBefore + 1));
    mocks.authUserId = 'user-1';
  });

  it('stops resolving and exposes a terminal invite failure when the lobby is gone', async () => {
    const { result } = renderHook(() =>
      useFriendLobbyLogic({ roomCode: 'MISSING', isHost: false }),
    );

    await waitFor(() => {
      expect(mocks.socketEmit).toHaveBeenCalledWith('lobby:join_by_code', {
        inviteCode: 'MISSING',
        correlationId: expect.any(String),
      }, expect.any(Function));
    });

    await waitFor(() => {
      expect(result.current.inviteJoinFailure).toEqual({
        inviteCode: 'MISSING',
        reasonCode: 'LOBBY_NOT_FOUND',
        messageKey: 'friend.inviteExpiredReason',
        retryable: false,
        room: null,
      });
    });

    expect(result.current.isResolvingInvite).toBe(false);
    // The full-page screen explains a dead link: no extra toast.
    expect(mocks.toastError).not.toHaveBeenCalled();
    expect(mocks.trackInviteLinkOpened).toHaveBeenCalledTimes(1);
    expect(mocks.trackInviteJoinAttempted).toHaveBeenCalledWith({
      attemptNumber: 1,
    });
    expect(mocks.trackInviteJoinFailed).toHaveBeenCalledWith(expect.objectContaining({
      failureCode: 'LOBBY_NOT_FOUND',
      attemptNumber: 1,
    }));

    act(() => {
      useRealtimeMatchStore.getState().setError({
        code: 'LOBBY_NOT_FOUND',
        message: 'Raw backend error.',
      });
    });

    await waitFor(() => {
      expect(useRealtimeMatchStore.getState().error).toBeNull();
    });
    // Neither the dead link (explained on screen) nor its stray echo toasts.
    expect(mocks.toastError).not.toHaveBeenCalled();
    expect(result.current.settingsErrorVersion).toBe(0);
  });

  it('ignores a late join failure after navigating to another invite code', async () => {
    let resolveFirstJoin: ((result: unknown) => void) | undefined;
    mocks.socketEmit.mockImplementationOnce((event: string, _payload: unknown, ack?: (result: unknown) => void) => {
      expect(event).toBe('lobby:join_by_code');
      resolveFirstJoin = ack;
    });

    const { result, rerender } = renderHook(
      ({ roomCode }) => useFriendLobbyLogic({ roomCode, isHost: false }),
      { initialProps: { roomCode: 'ROOMA1' } },
    );

    await waitFor(() => expect(resolveFirstJoin).toBeDefined());
    rerender({ roomCode: 'ROOMB2' });

    await waitFor(() => {
      expect(mocks.socketEmit).toHaveBeenCalledWith('lobby:join_by_code', {
        inviteCode: 'ROOMB2',
        correlationId: expect.any(String),
      }, expect.any(Function));
    });

    act(() => {
      resolveFirstJoin?.({
        ok: false,
        code: 'LOBBY_NOT_FOUND',
        message: 'Old lobby no longer exists.',
        retryable: false,
        correlationId: 'stale-request',
      });
    });

    await act(async () => {
      await Promise.resolve();
    });

    expect(result.current.targetInviteCode).toBe('ROOMB2');
    expect(result.current.inviteJoinFailure).toBeNull();
    expect(mocks.toastError).not.toHaveBeenCalledWith('Old lobby no longer exists.');
    expect(mocks.trackInviteJoinFailed).not.toHaveBeenCalled();
  });

  it('accepts authoritative lobby state that arrives just after the terminal timeout', async () => {
    vi.useFakeTimers();
    const { result } = renderHook(() =>
      useFriendLobbyLogic({ roomCode: 'LATE01', isHost: false }),
    );

    await act(async () => {
      await Promise.resolve();
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(4_000);
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(4_000);
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(4_000);
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(4_000);
    });

    expect(result.current.inviteJoinFailure?.reasonCode).toBe('LOBBY_STATE_TIMEOUT');

    act(() => {
      useRealtimeMatchStore.getState().setLobby(makeLobby('LATE01'));
    });
    await act(async () => {
      await Promise.resolve();
    });

    expect(result.current.inviteJoinFailure).toBeNull();
    expect(mocks.trackInviteJoinSucceeded).toHaveBeenCalledWith({
      lobbyId: 'lobby-LATE01',
      attemptNumber: 3,
    });
  });

  it('keeps a retry command failure from being overwritten by the confirmation timeout', async () => {
    vi.useFakeTimers();
    const { result } = renderHook(() =>
      useFriendLobbyLogic({ roomCode: 'FLAKY1', isHost: false }),
    );

    await act(async () => {
      await Promise.resolve();
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(4_000);
    });

    expect(result.current.inviteJoinFailure).toEqual(expect.objectContaining({
      reasonCode: 'LOBBY_NOT_FOUND',
      messageKey: 'friend.inviteExpiredReason',
      retryable: false,
    }));
    expect(mocks.trackInviteJoinFailed).toHaveBeenCalledTimes(1);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(8_000);
    });

    expect(result.current.inviteJoinFailure?.reasonCode).toBe('LOBBY_NOT_FOUND');
    expect(mocks.trackInviteJoinFailed).toHaveBeenCalledTimes(1);
  });

  const joins = () => mocks.socketEmit.mock.calls.filter(([event]) => event === 'lobby:join_by_code');

  it('a room that goes private moves this page to its new link, without asking for the old code', async () => {
    const room = { ...makeLobby('OLD123'), isPublic: true };
    useRealtimeMatchStore.setState({ lobby: room });
    const { result } = renderHook(() => useFriendLobbyLogic({ roomCode: 'OLD123', isHost: false }));
    act(() => useRealtimeMatchStore.setState({ lobby: { ...room, isPublic: false, inviteCode: 'NEW456' } }));

    expect(result.current.lobby?.lobbyId).toBe(room.lobbyId);
    await waitFor(() => expect(mocks.routerReplace).toHaveBeenCalledWith('/friend/room/NEW456?source=current_lobby'));
    expect(mocks.routerReplace).toHaveBeenCalledTimes(1);
    expect(mocks.toastInfo).toHaveBeenCalledTimes(1);
    expect(joins()).toHaveLength(0);
  });

  it('a guest of that room moves along quietly', async () => {
    const room = { ...makeLobby('OLD123'), hostUserId: 'user-2' };
    room.members = [{ ...room.members[0]!, isHost: false }, { ...room.members[0]!, userId: 'user-2', username: 'Host', isHost: true }];
    useRealtimeMatchStore.setState({ lobby: room });
    renderHook(() => useFriendLobbyLogic({ roomCode: 'OLD123', isHost: false }));
    act(() => useRealtimeMatchStore.setState({ lobby: { ...room, inviteCode: 'NEW456' } }));

    await waitFor(() => expect(mocks.routerReplace).toHaveBeenCalledWith('/friend/room/NEW456?source=current_lobby'));
    expect(mocks.toastInfo).not.toHaveBeenCalled();
  });

  it('a page reloaded at the old link finds its room again', async () => {
    const room = makeLobby('OLD123');
    useRealtimeMatchStore.setState({ lobby: room });
    const first = renderHook(() => useFriendLobbyLogic({ roomCode: 'OLD123', isHost: false }));
    first.unmount();
    useRealtimeMatchStore.setState({ lobby: null });

    renderHook(() => useFriendLobbyLogic({ roomCode: 'OLD123', isHost: false }));
    act(() => useRealtimeMatchStore.setState({ lobby: { ...room, inviteCode: 'NEW456' } }));
    await waitFor(() => expect(mocks.routerReplace).toHaveBeenCalledWith('/friend/room/NEW456?source=current_lobby'));
  });

  it('a slow move after such a reload never shows the room as gone', async () => {
    vi.useFakeTimers();
    try {
      const room = makeLobby('OLD123');
      useRealtimeMatchStore.setState({ lobby: room });
      renderHook(() => useFriendLobbyLogic({ roomCode: 'OLD123', isHost: false })).unmount();
      useRealtimeMatchStore.setState({ lobby: null });
      mocks.socketEmit.mockImplementation((event: string, payload?: { correlationId?: string }, ack?: (result: unknown) => void) => {
        if (event !== 'lobby:join_by_code' || typeof ack !== 'function') return;
        ack({ ok: false, code: 'LOBBY_NOT_FOUND', message: '', retryable: false, correlationId: payload?.correlationId, stateSnapshot: { openLobbyIds: [room.lobbyId] } });
      });
      const { result } = renderHook(() => useFriendLobbyLogic({ roomCode: 'OLD123', isHost: false }));
      await act(async () => { await vi.advanceTimersByTimeAsync(500); });
      act(() => useRealtimeMatchStore.setState({ lobby: { ...room, inviteCode: 'NEW456' } }));
      await act(async () => { await vi.advanceTimersByTimeAsync(5_000); });
      expect(joins()).toHaveLength(1);
      expect(result.current.inviteJoinFailure).toBeNull();
      expect(mocks.trackInviteJoinFailed).not.toHaveBeenCalled();
    } finally { vi.useRealTimers(); }
  });

  it('leaving while the page moves to the new link goes to the menu, not back into the room', async () => {
    const room = makeLobby('OLD123');
    useRealtimeMatchStore.setState({ lobby: room });
    mocks.socketEmit.mockImplementation(() => undefined);
    const { result } = renderHook(() => useFriendLobbyLogic({ roomCode: 'OLD123', isHost: false }));
    act(() => useRealtimeMatchStore.setState({ lobby: { ...room, inviteCode: 'NEW456' } }));
    act(() => result.current.actions.handleLeaveLobby());
    expect(mocks.routerReplace.mock.calls.map(([path]) => path)).toEqual(['/friend/room/NEW456?source=current_lobby', '/play']);
    expect(mocks.socketEmit.mock.calls.filter(([event]) => event === 'lobby:leave')).toHaveLength(1);
  });

  it('an ordinary leave names its room too', () => {
    const room = makeLobby('OLD123');
    useRealtimeMatchStore.setState({ lobby: room });
    mocks.socketEmit.mockImplementation(() => undefined);
    const { result } = renderHook(() => useFriendLobbyLogic({ roomCode: 'OLD123', isHost: false }));
    act(() => result.current.actions.handleLeaveLobby());
    expect(mocks.socketEmit).toHaveBeenCalledWith('lobby:leave', { lobbyId: room.lobbyId, correlationId: expect.any(String) }, expect.any(Function));
  });

  describe('a leave during that move, when the page closes before the server answers', () => {
    const busy = { ok: false, code: 'LOBBY_BUSY', message: '', retryable: true };
    const leaves = () => mocks.socketEmit.mock.calls.filter(([event]) => event === 'lobby:leave');
    const answer = (result: object) => act(async () => { (leaves().at(-1)![2] as (r: object) => void)(result); await vi.advanceTimersByTimeAsync(1_000); });

    beforeEach(() => {
      vi.useFakeTimers();
      const room = makeLobby('OLD123');
      useRealtimeMatchStore.setState({ lobby: room });
      mocks.socketEmit.mockImplementation(() => undefined);
      const page = renderHook(() => useFriendLobbyLogic({ roomCode: 'OLD123', isHost: false }));
      act(() => useRealtimeMatchStore.setState({ lobby: { ...room, inviteCode: 'NEW456' } }));
      act(() => page.result.current.actions.handleLeaveLobby());
      page.unmount();
      mocks.routerReplace.mockClear();
    });

    it('forgets the room once the server confirms', async () => {
      await answer({ ok: true, lobbyId: 'lobby-OLD123', closed: false });
      expect(useRealtimeMatchStore.getState().lobby).toBeNull();
      expect(mocks.routerReplace).not.toHaveBeenCalled();
      expect(mocks.toastError).not.toHaveBeenCalled();
    });

    it('asks again while the room is busy, and says so when it never works', async () => {
      await answer(busy);
      expect(leaves()).toHaveLength(2);
      const room = useRealtimeMatchStore.getState().lobby!.lobbyId;
      expect(leaves().map(([, payload]) => (payload as { lobbyId?: string }).lobbyId)).toEqual([room, room]);
      await answer(busy);
      await answer(busy);
      expect(mocks.toastError).not.toHaveBeenCalled();
      await answer(busy);
      expect(leaves()).toHaveLength(4);
      expect(mocks.toastError).toHaveBeenCalledTimes(1);
    });

    it('a busy answer on the way out is not left for the next room page to show', async () => {
      act(() => useRealtimeMatchStore.getState().setError({ code: 'LOBBY_BUSY', message: '' }));
      await answer(busy);
      act(() => useRealtimeMatchStore.getState().setSessionState({ state: 'IDLE', activeMatchId: null, waitingLobbyId: null, queueSearchId: null, openLobbyIds: [], resolvedAt: new Date().toISOString() }));
      expect(useRealtimeMatchStore.getState().lobby).toBeNull();
      await answer({ ok: true, lobbyId: 'lobby-OLD123', closed: false });
      expect(useRealtimeMatchStore.getState().error).toBeNull();
      expect(mocks.toastError).not.toHaveBeenCalled();
    });

    it('never touches another room entered meanwhile', async () => {
      const other = { ...makeLobby('OTHER2'), lobbyId: 'another-room' };
      act(() => useRealtimeMatchStore.setState({ lobby: other }));
      await answer(busy);
      expect(leaves()).toHaveLength(1);
      expect(useRealtimeMatchStore.getState().lobby?.lobbyId).toBe('another-room');
      expect(mocks.toastError).not.toHaveBeenCalled();
    });

    it('a late yes leaves that other room alone too', async () => {
      act(() => useRealtimeMatchStore.setState({ lobby: { ...makeLobby('OTHER2'), lobbyId: 'another-room' } }));
      await answer({ ok: true, lobbyId: 'x', closed: false });
      expect(useRealtimeMatchStore.getState().lobby?.lobbyId).toBe('another-room');
    });
  });

  it("another room's invite is not mistaken for this room's new code", async () => {
    const room = makeLobby('ROOM11');
    useRealtimeMatchStore.setState({ lobby: room });
    const { result, rerender } = renderHook(({ code }) => useFriendLobbyLogic({ roomCode: code, isHost: false }), { initialProps: { code: 'ROOM11' } });
    rerender({ code: 'OTHER2' });

    expect(result.current.lobby).toBeNull();
    await waitFor(() => expect(joins()).toHaveLength(1));
    expect(mocks.routerReplace).not.toHaveBeenCalled();
  });

  it('does not try to rejoin the invite while the lobby is handing off to an active match', async () => {
    act(() => {
      useRealtimeMatchStore.getState().setSessionState({
        state: 'IN_ACTIVE_MATCH',
        activeMatchId: 'match-1',
        waitingLobbyId: null,
        queueSearchId: null,
        openLobbyIds: [],
        resolvedAt: new Date().toISOString(),
      });
    });

    const { result } = renderHook(() =>
      useFriendLobbyLogic({ roomCode: 'NAYRR5', isHost: true }),
    );

    await Promise.resolve();

    expect(result.current.isPreparingMatch).toBe(true);
    expect(result.current.isResolvingInvite).toBe(false);
    expect(result.current.inviteJoinFailure).toBeNull();
    expect(mocks.socketEmit).not.toHaveBeenCalledWith('lobby:join_by_code', expect.anything(), expect.any(Function));
  });

  it('an invite opened during another match stops preparing and says so; the join runs once that match is over', async () => {
    vi.useFakeTimers();
    const session = (state: 'IN_ACTIVE_MATCH' | 'IDLE') => useRealtimeMatchStore.getState().setSessionState({
      state, activeMatchId: state === 'IDLE' ? null : 'match-1', waitingLobbyId: null, queueSearchId: null, openLobbyIds: [], resolvedAt: new Date().toISOString(),
    });
    act(() => session('IN_ACTIVE_MATCH'));
    const { result } = renderHook(() => useFriendLobbyLogic({ roomCode: 'NAYRR5', isHost: false }));
    await act(async () => { await vi.advanceTimersByTimeAsync(3_000); });
    expect(result.current.isPreparingMatch).toBe(true);
    expect(result.current.isInOtherMatch).toBe(false);
    await act(async () => { await vi.advanceTimersByTimeAsync(2_000); });
    expect(result.current.isInOtherMatch).toBe(true);
    expect(result.current.isPreparingMatch).toBe(false);
    expect(result.current.isResolvingInvite).toBe(false);
    expect(mocks.socketEmit).not.toHaveBeenCalledWith('lobby:join_by_code', expect.anything(), expect.any(Function));
    await act(async () => { session('IDLE'); });
    expect(result.current.isInOtherMatch).toBe(false);
    expect(mocks.socketEmit).toHaveBeenCalledWith('lobby:join_by_code', expect.objectContaining({ inviteCode: 'NAYRR5' }), expect.any(Function));
    vi.useRealTimers();
  });

  it('the match of the room on this screen is prepared for as long as it takes', async () => {
    vi.useFakeTimers();
    act(() => { useRealtimeMatchStore.getState().setLobby(makeLobby('NAYRR5')); });
    const { result } = renderHook(() => useFriendLobbyLogic({ roomCode: 'NAYRR5', isHost: true }));
    act(() => {
      useRealtimeMatchStore.getState().setSessionState({
        state: 'IN_ACTIVE_MATCH', activeMatchId: 'match-1', waitingLobbyId: null, queueSearchId: null, openLobbyIds: [], resolvedAt: new Date().toISOString(),
      });
      useRealtimeMatchStore.setState({ lobby: null });
    });
    await act(async () => { await vi.advanceTimersByTimeAsync(6_000); });
    expect(result.current.isInOtherMatch).toBe(false);
    expect(result.current.isPreparingMatch).toBe(true);
    vi.useRealTimers();
  });

  it.each(['NAYRR5', 'new'])('a room (%s) refused over a running match says so instead of a room error', async (roomCode) => {
    vi.useFakeTimers();
    mocks.socketEmit.mockImplementation((event: string, payload?: { correlationId?: string }, ack?: (result: unknown) => void) => {
      if (typeof ack !== 'function' || !['lobby:join_by_code', 'lobby:create'].includes(event)) return;
      mocks.socketHandlers.get('session:blocked')?.({ reason: 'ACTIVE_MATCH', message: '', stateSnapshot: {} });
      ack({ ok: false, code: 'ALREADY_IN_LOBBY', message: '', retryable: false, correlationId: payload?.correlationId, stateSnapshot: { openLobbyIds: [] } });
    });
    const { result } = renderHook(() => useFriendLobbyLogic({ roomCode, isHost: roomCode === 'new' }));
    await act(async () => { await vi.advanceTimersByTimeAsync(4_500); });
    expect(result.current.isInOtherMatch).toBe(true);
    expect(result.current.inviteJoinFailure).toBeNull();
    expect(mocks.toastError).not.toHaveBeenCalled();
    vi.useRealTimers();
  });

  it.each(['NAYRR5', 'new'])('a room (%s) the server could not check is asked for again without an error for every try', async (roomCode) => {
    vi.useFakeTimers();
    let tries = 0;
    mocks.socketEmit.mockImplementation((event: string, payload?: { correlationId?: string }, ack?: (result: unknown) => void) => {
      if (typeof ack !== 'function' || !['lobby:join_by_code', 'lobby:create'].includes(event)) return;
      tries += 1;
      if (tries > 1) return;
      const say = useRealtimeMatchStore.getState().setError;
      window.setTimeout(() => say({ code: 'QUEUE_UNAVAILABLE', message: '', meta: { source: 'session:blocked', reason: 'QUEUE_UNAVAILABLE' } }), 5);
      window.setTimeout(() => say({ code: 'TRANSITION_IN_PROGRESS', message: '' }), 10);
      window.setTimeout(() => ack({ ok: false, code: 'TRANSITION_IN_PROGRESS', message: '', retryable: true, correlationId: payload?.correlationId }), 15);
    });
    renderHook(() => useFriendLobbyLogic({ roomCode, isHost: roomCode === 'new' }));
    for (let i = 0; i < 30; i += 1) await act(async () => { await vi.advanceTimersByTimeAsync(50); });
    expect(tries).toBe(2);
    expect(mocks.toastError).not.toHaveBeenCalled();
    vi.useRealTimers();
  });

  it('a join refused just before that match ends is asked again, not left hanging', async () => {
    vi.useFakeTimers();
    const session = (state: 'IN_ACTIVE_MATCH' | 'IDLE') => useRealtimeMatchStore.getState().setSessionState({
      state, activeMatchId: state === 'IDLE' ? null : 'match-1', waitingLobbyId: null, queueSearchId: null, openLobbyIds: [], resolvedAt: new Date().toISOString(),
    });
    mocks.socketEmit.mockImplementation((event: string, payload?: { correlationId?: string }, ack?: (result: unknown) => void) => {
      if (typeof ack !== 'function' || event !== 'lobby:join_by_code') return;
      session('IN_ACTIVE_MATCH');
      mocks.socketHandlers.get('session:blocked')?.({ reason: 'ACTIVE_MATCH', message: '', stateSnapshot: {} });
      ack({ ok: false, code: 'ALREADY_IN_LOBBY', message: '', retryable: false, correlationId: payload?.correlationId, stateSnapshot: { openLobbyIds: [] } });
    });
    const { result } = renderHook(() => useFriendLobbyLogic({ roomCode: 'NAYRR5', isHost: false }));
    await act(async () => { await vi.advanceTimersByTimeAsync(500); });
    const joins = () => mocks.socketEmit.mock.calls.filter(([event]) => event === 'lobby:join_by_code').length;
    expect(joins()).toBe(1);
    mocks.socketEmit.mockImplementation(() => {});
    await act(async () => { session('IDLE'); await vi.advanceTimersByTimeAsync(100); });
    expect(joins()).toBe(2);
    expect(mocks.socketEmit.mock.calls.filter(([event]) => event === 'lobby:join_by_code').map(([, payload]) => (payload as { automatic?: boolean }).automatic)).toEqual([undefined, true]);
    await act(async () => { await vi.advanceTimersByTimeAsync(3_000); });
    expect(result.current.isInOtherMatch).toBe(false);
    vi.useRealTimers();
  });

  it('a room refused over a match this tab hears nothing about is asked for again, quietly', async () => {
    vi.useFakeTimers();
    let playing = true;
    mocks.socketEmit.mockImplementation((event: string, payload?: { correlationId?: string }, ack?: (result: unknown) => void) => {
      if (typeof ack !== 'function' || event !== 'lobby:join_by_code') return;
      if (playing) mocks.socketHandlers.get('session:blocked')?.({ reason: 'ACTIVE_MATCH', message: '', stateSnapshot: {} });
      ack({ ok: false, code: playing ? 'ALREADY_IN_LOBBY' : 'LOBBY_ENDED', message: '', retryable: false, correlationId: payload?.correlationId, stateSnapshot: { openLobbyIds: [] } });
    });
    const { result } = renderHook(() => useFriendLobbyLogic({ roomCode: 'NAYRR5', isHost: false }));
    const joins = () => mocks.socketEmit.mock.calls.filter(([event]) => event === 'lobby:join_by_code').length;
    await act(async () => { await vi.advanceTimersByTimeAsync(2_000); });
    expect(result.current.isInOtherMatch).toBe(true);
    const asked = 1;
    await act(async () => { await vi.advanceTimersByTimeAsync(10_000); });
    expect(joins()).toBe(asked);
    await act(async () => { await vi.advanceTimersByTimeAsync(6_000); });
    expect([result.current.isInOtherMatch, joins()]).toEqual([true, asked + 1]);
    // Over at last, and this time the server has something else to say about the room.
    playing = false;
    await act(async () => { document.dispatchEvent(new Event('visibilitychange')); await vi.advanceTimersByTimeAsync(100); });
    expect(joins()).toBe(asked + 2);
    expect(result.current.isInOtherMatch).toBe(false);
    expect(result.current.inviteJoinFailure?.reasonCode).toBe('LOBBY_ENDED');
    // Asked by the page: the server must not end a search or room the player started in another tab since.
    expect(mocks.socketEmit.mock.calls.filter(([event]) => event === 'lobby:join_by_code').map(([, payload]) => (payload as { automatic?: boolean }).automatic)).toEqual([undefined, true, true]);
    vi.useRealTimers();
  });

  it('a new room asked for again by the page says so too', async () => {
    vi.useFakeTimers();
    mocks.socketEmit.mockImplementation((event: string, payload?: { correlationId?: string }, ack?: (result: unknown) => void) => {
      if (typeof ack !== 'function' || event !== 'lobby:create') return;
      mocks.socketHandlers.get('session:blocked')?.({ reason: 'ACTIVE_MATCH', message: '', stateSnapshot: {} });
      ack({ ok: false, code: 'ALREADY_IN_LOBBY', message: '', retryable: false, correlationId: payload?.correlationId, stateSnapshot: { openLobbyIds: [] } });
    });
    renderHook(() => useFriendLobbyLogic({ roomCode: 'new', isHost: true }));
    await act(async () => { await vi.advanceTimersByTimeAsync(18_000); });
    expect(mocks.socketEmit.mock.calls.filter(([event]) => event === 'lobby:create').map(([, payload]) => (payload as { automatic?: boolean }).automatic)).toEqual([undefined, true]);
    vi.useRealTimers();
  });

  it('opens the challenge room already joined as host and leaves without rejoining by code', async () => {
    const code = 'N3K5UZ';
    useRealtimeMatchStore.getState().setLobby(makeLobby(code));
    useRealtimeMatchStore.getState().beginLobbyHandoff(code);
    const { result, rerender } = renderHook(() =>
      useFriendLobbyLogic({ roomCode: code, isHost: false, inviteSource: 'challenge' }),
    );
    expect(result.current.lobby?.inviteCode).toBe(code);
    expect(useRealtimeMatchStore.getState().pendingLobbyHandoffCode).toBeNull();
    await act(async () => { result.current.actions.handleLeaveLobby(); });
    rerender();
    expect(mocks.routerReplace).toHaveBeenCalledWith('/play');
    expect(useRealtimeMatchStore.getState().lobby).toBeNull();
    expect(mocks.socketEmit.mock.calls.filter(([event]) => event === 'lobby:leave')).toHaveLength(1);
    expect(mocks.socketEmit.mock.calls.filter(([event]) => event === 'lobby:join_by_code' || event === 'lobby:create')).toHaveLength(0);
  });

  it('a room that takes a new code (it went private) stays on screen and moves to its new link, with no second join', async () => {
    const room = makeLobby('PUBL1C');
    useRealtimeMatchStore.getState().setLobby(room);
    const { result, rerender } = renderHook(({ roomCode }) => useFriendLobbyLogic({ roomCode, isHost: true }), { initialProps: { roomCode: 'PUBL1C' } });
    expect(result.current.lobby?.lobbyId).toBe(room.lobbyId);
    await act(async () => { useRealtimeMatchStore.getState().setLobby({ ...room, inviteCode: 'SECR3T' }); });
    expect(result.current.lobby?.lobbyId).toBe(room.lobbyId);
    expect(result.current.lobbyCode).toBe('SECR3T');
    expect(result.current.isResolvingInvite).toBe(false);
    expect(mocks.routerReplace).toHaveBeenCalledWith('/friend/room/SECR3T?source=current_lobby');
    rerender({ roomCode: 'SECR3T' });
    expect(result.current.lobby?.inviteCode).toBe('SECR3T');
    expect(mocks.socketEmit.mock.calls.filter(([event]) => event === 'lobby:join_by_code')).toHaveLength(0);
  });

  it('removed by the host: says so, and does not walk back in by the code in the address', async () => {
    const room = makeLobby('K1CKED');
    useRealtimeMatchStore.getState().setLobby(room);
    const { result, rerender } = renderHook(() => useFriendLobbyLogic({ roomCode: 'K1CKED', isHost: false }));
    // Another room's removal is not this one's.
    await act(async () => { mocks.socketHandlers.get('lobby:kicked')!({ lobbyId: 'someone-elses' }); });
    expect(result.current.inviteJoinFailure).toBeNull();
    await act(async () => { mocks.socketHandlers.get('lobby:kicked')!({ lobbyId: room.lobbyId }); });
    rerender();
    expect(result.current.lobby).toBeNull();
    expect(result.current.inviteJoinFailure).toEqual(expect.objectContaining({ reasonCode: 'LOBBY_KICKED', retryable: false }));
    expect(mocks.socketEmit.mock.calls.filter(([event]) => event === 'lobby:join_by_code')).toHaveLength(0);
    // Invited again and accepted: the room shows, the notice goes.
    await act(async () => { useRealtimeMatchStore.getState().setLobby(room); });
    expect(result.current.inviteJoinFailure).toBeNull();
    expect(result.current.lobby?.lobbyId).toBe(room.lobbyId);
  });

  it.each(['waiting', 'active'] as const)('an old link of the room this player already sits in (%s) leads to that room, not to "link expired"', async (status) => {
    const room = { ...makeLobby('N3WC0D'), status };
    const plain = mocks.socketEmit.getMockImplementation()!;
    mocks.socketEmit.mockImplementation((event: string, payload?: unknown, ack?: (result: unknown) => void) => {
      if (event !== 'lobby:join_by_code') return plain(event, payload, ack);
      ack?.({ ok: false, code: 'LOBBY_NOT_FOUND', message: 'Invalid invite code', retryable: false, correlationId: 'c',
        stateSnapshot: { state: 'IN_WAITING_LOBBY', activeMatchId: null, waitingLobbyId: room.lobbyId, queueSearchId: null, openLobbyIds: [room.lobbyId], resolvedAt: '' } });
    });
    useRealtimeMatchStore.getState().setLobby(room);
    const { result } = renderHook(() => useFriendLobbyLogic({ roomCode: 'OLDC0D', isHost: false }));
    await waitFor(() => expect(mocks.routerReplace).toHaveBeenCalledWith('/friend/room/N3WC0D?source=current_lobby'));
    expect(result.current.inviteJoinFailure).toBeNull();
  });

  it('being removed from a room left behind does not refuse the invite being opened here', async () => {
    const old = makeLobby('0LDR0M');
    useRealtimeMatchStore.getState().setLobby(old);
    const { result } = renderHook(() => useFriendLobbyLogic({ roomCode: 'NAYRR5', isHost: false }));
    await act(async () => { mocks.socketHandlers.get('lobby:kicked')?.({ lobbyId: old.lobbyId }); });
    expect(result.current.inviteJoinFailure).toBeNull();
    expect(result.current.isResolvingInvite).toBe(true);
  });

  it('a guest removed by the host does not get back in by signing up', async () => {
    const room = makeLobby('GUEST1');
    mocks.authUserId = 'user-1';
    useRealtimeMatchStore.getState().setLobby(room);
    const { result, rerender } = renderHook(() => useFriendLobbyLogic({ roomCode: 'GUEST1', isHost: false }));
    await act(async () => { await Promise.resolve(); });
    await act(async () => { mocks.socketHandlers.get('lobby:kicked')!({ lobbyId: room.lobbyId }); });
    mocks.authUserId = '';
    rerender();
    mocks.authUserId = 'user-2';
    rerender();
    await act(async () => { await Promise.resolve(); });
    expect(result.current.inviteJoinFailure?.reasonCode).toBe('LOBBY_KICKED');
    expect(mocks.socketEmit.mock.calls.filter(([event]) => event === 'lobby:join_by_code')).toHaveLength(0);
    mocks.authUserId = 'user-1';
  });

  it('"opponent left" stays quiet for a player this host removed, and only for them', async () => {
    const { toast } = await import('sonner');
    const guest = { userId: 'user-2', username: 'Beto', avatarUrl: null, isReady: false, isHost: false };
    const alone = makeLobby('DU0001');
    const both = { ...alone, members: [...alone.members, guest] };
    useRealtimeMatchStore.getState().setLobby(both);
    const { result } = renderHook(() => useFriendLobbyLogic({ roomCode: 'DU0001', isHost: true }));
    act(() => result.current.actions.noteRemoval('user-2', true));
    await act(async () => { useRealtimeMatchStore.getState().setLobby(alone); });
    expect(toast.info).not.toHaveBeenCalled();
    // Invited back, then leaves by themselves: that is news.
    await act(async () => { useRealtimeMatchStore.getState().setLobby(both); });
    await act(async () => { useRealtimeMatchStore.getState().setLobby(alone); });
    expect(toast.info).toHaveBeenCalledTimes(1);
  });

  it('cancels pending invite retries when the user leaves from the resolving state', async () => {
    act(() => {
      useRealtimeMatchStore.getState().setLobby(makeLobby('N3K5UZ'));
    });

    const { result } = renderHook(() =>
      useFriendLobbyLogic({ roomCode: 'NAYRR5', isHost: false }),
    );

    expect(mocks.socketEmit).toHaveBeenCalledWith('lobby:join_by_code', {
      inviteCode: 'NAYRR5',
      correlationId: expect.any(String),
    }, expect.any(Function));

    await act(async () => {
      result.current.actions.handleLeaveLobby();
    });

    const joinCalls = mocks.socketEmit.mock.calls.filter(([event]) => event === 'lobby:join_by_code');
    expect(joinCalls).toHaveLength(1);
    expect(mocks.socketEmit).toHaveBeenCalledWith('lobby:leave', {
      correlationId: expect.any(String),
    }, expect.any(Function));
    await waitFor(() => {
      expect(mocks.routerReplace).toHaveBeenCalledWith('/play');
    });
  });

  it('exposes the lobby only after it matches the URL invite code', async () => {
    act(() => {
      useRealtimeMatchStore.getState().setLobby(makeLobby('NAYRR5'));
    });

    const { result } = renderHook(() =>
      useFriendLobbyLogic({ roomCode: 'NAYRR5', isHost: false }),
    );

    await waitFor(() => {
      expect(result.current.lobby?.inviteCode).toBe('NAYRR5');
    });

    expect(result.current.isResolvingInvite).toBe(false);
    expect(mocks.socketEmit).not.toHaveBeenCalledWith('lobby:join_by_code', {
      inviteCode: 'NAYRR5',
      correlationId: expect.any(String),
    }, expect.any(Function));
    await waitFor(() => {
      expect(mocks.startSession).toHaveBeenCalledWith({
        mode: 'quizball',
        matchType: 'friendly',
        questionCount: 10,
      });
    });
  });
});

describe('useFriendLobbyLogic auction hand-off', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useRealTimers();
    useRealtimeMatchStore.getState().reset();
    useAuctionActiveMatchStore.getState().clear();
  });

  function makeAuctionLobby(status: LobbyState['status'] = 'active'): LobbyState {
    const lobby = makeLobby('AUCT10');
    return {
      ...lobby,
      status,
      settings: { ...lobby.settings, gameMode: 'auction' },
    };
  }

  it('navigates to /auction once an auction lobby match exists', async () => {
    act(() => {
      useRealtimeMatchStore.getState().setLobby(makeAuctionLobby('active'));
      useAuctionActiveMatchStore.getState().setFromRejoinAvailable({
        matchId: 'auction-match-1',
      } as Parameters<
        ReturnType<typeof useAuctionActiveMatchStore.getState>['setFromRejoinAvailable']
      >[0]);
    });

    renderHook(() => useFriendLobbyLogic({ roomCode: 'AUCT10', isHost: true }));

    await waitFor(() => {
      expect(mocks.routerPush).toHaveBeenCalledWith('/auction');
    });
    expect(mocks.routerPush).not.toHaveBeenCalledWith('/game');
  });

  it('still navigates to /auction when the lobby snapshot is cleared before hand-off', async () => {
    // A descriptor already present while the lobby is WAITING is some earlier
    // match — it must be treated as stale, not as the started match.
    act(() => {
      useAuctionActiveMatchStore.getState().setFromRejoinAvailable({
        matchId: 'stale-earlier-match',
      } as Parameters<
        ReturnType<typeof useAuctionActiveMatchStore.getState>['setFromRejoinAvailable']
      >[0]);
      useRealtimeMatchStore.getState().setLobby(makeAuctionLobby('waiting'));
    });

    const { result } = renderHook(() =>
      useFriendLobbyLogic({ roomCode: 'AUCT10', isHost: false }),
    );
    await waitFor(() => {
      expect(result.current.lobby?.inviteCode).toBe('AUCT10');
    });

    // session:state(IN_ACTIVE_MATCH) clears the snapshot before this client
    // observes the active flip. The STALE descriptor alone must not route.
    act(() => {
      useRealtimeMatchStore.setState({ lobby: null });
    });
    expect(mocks.routerPush).not.toHaveBeenCalledWith('/auction');

    // The freshly started match's descriptor lands — now the hand-off fires.
    act(() => {
      useAuctionActiveMatchStore.getState().setFromRejoinAvailable({
        matchId: 'auction-match-cleared-lobby',
      } as Parameters<
        ReturnType<typeof useAuctionActiveMatchStore.getState>['setFromRejoinAvailable']
      >[0]);
    });

    await waitFor(() => {
      expect(mocks.routerPush).toHaveBeenCalledWith('/auction');
    });
    expect(mocks.routerPush).not.toHaveBeenCalledWith('/game');
  });

  it('routes a non-auction lobby to /game, not /auction', async () => {
    act(() => {
      useRealtimeMatchStore.getState().setLobby(makeLobby('NAYRR5'));
    });

    renderHook(() => useFriendLobbyLogic({ roomCode: 'NAYRR5', isHost: true }));

    act(() => {
      useRealtimeMatchStore.getState().setDraftStart({
        lobbyId: 'lobby-NAYRR5',
        categories: [],
        turnUserId: 'user-1',
      } as Parameters<ReturnType<typeof useRealtimeMatchStore.getState>['setDraftStart']>[0]);
    });

    await waitFor(() => {
      expect(mocks.routerPush).toHaveBeenCalledWith('/game');
    });
    expect(mocks.routerPush).not.toHaveBeenCalledWith('/auction');
  });
});

describe('useFriendLobbyLogic duel rooms', () => {
  function duelLobby(status: LobbyState['status'] = 'waiting'): LobbyState {
    const base = makeLobby('DUEL01');
    return {
      ...base,
      status,
      settings: { ...base.settings, gameMode: 'duel', duelGame: 'pistas' },
      members: [
        { ...base.members[0], isReady: true },
        { userId: 'user-2', username: 'Friend', avatarUrl: null, isReady: true, isHost: false },
      ],
    };
  }

  beforeEach(() => {
    vi.clearAllMocks();
    mocks.socketEmit.mockImplementation(() => undefined);
    useRealtimeMatchStore.getState().reset();
    useFriendDuelHandoffStore.setState({ found: null });
  });

  it('gives the next duel in the same room its own handoff window', async () => {
    vi.useFakeTimers();
    try {
      useRealtimeMatchStore.getState().setLobby(duelLobby('active'));
      const { result } = renderHook(() => useFriendLobbyLogic({ roomCode: 'DUEL01', isHost: false }));
      await act(async () => { await vi.advanceTimersByTimeAsync(8000); });
      expect(result.current.roomHandoffStalled).toBe(true);
      act(() => useRealtimeMatchStore.getState().setLobby(duelLobby('waiting')));
      act(() => useRealtimeMatchStore.getState().setLobby(duelLobby('active')));
      expect(result.current.roomHandoffStalled).toBe(false);
    } finally { vi.useRealTimers(); }
  });

  it("hands off to /duelo/<matchId> when this room's duel is found", async () => {
    useRealtimeMatchStore.getState().setLobby(duelLobby());
    const { result } = renderHook(() => useFriendLobbyLogic({ roomCode: 'DUEL01', isHost: true }));
    expect(result.current.isDuelLobby).toBe(true);

    act(() => {
      useFriendDuelHandoffStore.getState().setFound({ matchId: 'duel-1', game: 'pistas', lobbyId: 'lobby-DUEL01' });
    });

    await waitFor(() => expect(mocks.routerPush).toHaveBeenCalledWith('/duelo/duel-1'));
    expect(mocks.routerPush).not.toHaveBeenCalledWith('/game');
    expect(useFriendDuelHandoffStore.getState().found).toBeNull();
  });

  it("ignores another room's duel", async () => {
    useRealtimeMatchStore.getState().setLobby(duelLobby());
    renderHook(() => useFriendLobbyLogic({ roomCode: 'DUEL01', isHost: true }));
    act(() => {
      useFriendDuelHandoffStore.getState().setFound({ matchId: 'duel-9', game: 'pistas', lobbyId: 'lobby-OTHER' });
    });
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(mocks.routerPush).not.toHaveBeenCalled();
  });

  it('drops a leftover found from a finished duel when the room is back to waiting', async () => {
    useFriendDuelHandoffStore.setState({
      found: { matchId: 'old-duel', game: 'pistas', lobbyId: 'lobby-DUEL01', receivedAt: Date.now() - 60_000 },
    });
    useRealtimeMatchStore.getState().setLobby(duelLobby('waiting'));
    renderHook(() => useFriendLobbyLogic({ roomCode: 'DUEL01', isHost: true }));
    await waitFor(() => expect(useFriendDuelHandoffStore.getState().found).toBeNull());
    expect(mocks.routerPush).not.toHaveBeenCalled();
  });

  it('follows a found that arrived before the room screen while the duel is live (reconnect)', async () => {
    useFriendDuelHandoffStore.setState({
      found: { matchId: 'live-duel', game: 'pistas', lobbyId: 'lobby-DUEL01', receivedAt: Date.now() - 60_000 },
    });
    useRealtimeMatchStore.getState().setLobby(duelLobby('active'));
    renderHook(() => useFriendLobbyLogic({ roomCode: 'DUEL01', isHost: false }));
    await waitFor(() => expect(mocks.routerPush).toHaveBeenCalledWith('/duelo/live-duel'));
  });

  it('never falls back to /game for a duel room', async () => {
    useRealtimeMatchStore.getState().setLobby(duelLobby('active'));
    useRealtimeMatchStore.setState({ draft: { lobbyId: 'lobby-DUEL01' } as never });
    renderHook(() => useFriendLobbyLogic({ roomCode: 'DUEL01', isHost: true }));
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(mocks.routerPush).not.toHaveBeenCalledWith('/game');
  });

  it('opens /friend/room/new?duel=<game> as a private duel of that game', async () => {
    renderHook(() => useFriendLobbyLogic({ roomCode: 'new', isHost: true, newRoomDuelGame: 'pistas' }));
    await waitFor(() => {
      expect(mocks.socketEmit).toHaveBeenCalledWith('lobby:create', expect.objectContaining({
        mode: 'friendly', isPublic: false, gameMode: 'duel', duelGame: 'pistas',
      }), expect.any(Function));
    });
  });
});

vi.mock('@/features/room/RoomScreen', () => {
  mocks.warmRoom();
  return { RoomScreen: () => null };
});

describe('useFriendLobbyLogic room-game rooms', () => {
  function roomLobby(status: 'waiting' | 'active' = 'waiting'): LobbyState {
    const base = makeLobby('ROOM01');
    return {
      ...base,
      status,
      settings: { ...base.settings, gameMode: 'room_game', duelGame: null, roomGame: 'aproximado' },
      members: [
        { ...base.members[0], isReady: true },
        { userId: 'user-2', username: 'Friend', avatarUrl: null, isReady: true, isHost: false },
        { userId: 'user-3', username: 'Third', avatarUrl: null, isReady: true, isHost: false },
      ],
    };
  }

  beforeEach(() => {
    vi.clearAllMocks();
    mocks.socketEmit.mockImplementation(() => undefined);
    useRealtimeMatchStore.getState().reset();
    useFriendRoomHandoffStore.setState({ found: null, sittingOut: null, endedIds: [], answers: 0, lastAnswerLive: false });
  });

  it('loads the room screen in the waiting lobby before the server starts its ready timer', async () => {
    useRealtimeMatchStore.getState().setLobby(roomLobby());
    renderHook(() => useFriendLobbyLogic({ roomCode: 'ROOM01', isHost: false }));
    await waitFor(() => expect(mocks.warmRoom).toHaveBeenCalled());
    expect(mocks.routerPush).not.toHaveBeenCalled();
    expect(mocks.socketEmit).not.toHaveBeenCalledWith('room:ready', expect.anything());
  });

  it("hands off to /sala/<matchId> when this room's game starts", async () => {
    useRealtimeMatchStore.getState().setLobby(roomLobby());
    renderHook(() => useFriendLobbyLogic({ roomCode: 'ROOM01', isHost: true }));
    act(() => useFriendRoomHandoffStore.getState().setFound({ matchId: 'room-1', game: 'aproximado', lobbyId: 'lobby-ROOM01' }));
    await waitFor(() => expect(mocks.routerPush).toHaveBeenCalledWith('/sala/room-1'));
    expect(mocks.routerPush).not.toHaveBeenCalledWith('/game');
  });

  it('coming back to the room while its match runs (browser Back) asks the server, and returns to the match', async () => {
    useRealtimeMatchStore.getState().setLobby(roomLobby('active'));
    useFriendRoomHandoffStore.setState({ found: { matchId: 'room-1', game: 'aproximado', lobbyId: 'lobby-ROOM01', receivedAt: Date.now() - 60_000, seq: 0 } });
    renderHook(() => useFriendLobbyLogic({ roomCode: 'ROOM01', isHost: true }));
    expect(mocks.socketEmit).toHaveBeenCalledWith('room:pointer');
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(mocks.routerPush).not.toHaveBeenCalled(); // an old pointer alone is not trusted
    act(() => useFriendRoomHandoffStore.getState().setFound({ matchId: 'room-1', game: 'aproximado', lobbyId: 'lobby-ROOM01' })); // the answer
    await waitFor(() => expect(mocks.routerPush).toHaveBeenCalledWith('/sala/room-1'));
  });

  it('a pointer kept from a match whose end was missed never hijacks the next start', async () => {
    useRealtimeMatchStore.getState().setLobby(roomLobby('waiting'));
    useFriendRoomHandoffStore.setState({ found: { matchId: 'room-old', game: 'aproximado', lobbyId: 'lobby-ROOM01', receivedAt: Date.now() - 60_000, seq: 0 } });
    const { result } = renderHook(() => useFriendLobbyLogic({ roomCode: 'ROOM01', isHost: true }));
    act(() => result.current.actions.handleStartMatch());
    act(() => useRealtimeMatchStore.getState().setLobby(roomLobby('active')));
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(mocks.routerPush).not.toHaveBeenCalledWith('/sala/room-old');
    act(() => useFriendRoomHandoffStore.getState().setFound({ matchId: 'room-new', game: 'aproximado', lobbyId: 'lobby-ROOM01' }));
    await waitFor(() => expect(mocks.routerPush).toHaveBeenCalledWith('/sala/room-new'));
  });

  it('review 2026-10-06 W4: when every pointer question goes unanswered, the spinner turns into Retry / Leave, and Retry asks again', async () => {
    vi.useFakeTimers();
    try {
    useRealtimeMatchStore.getState().setLobby(roomLobby('active'));
    const { result } = renderHook(() => useFriendLobbyLogic({ roomCode: 'ROOM01', isHost: false }));
    const asks = () => mocks.socketEmit.mock.calls.filter(([event]) => event === 'room:pointer').length;
    expect(result.current.isPreparingMatch).toBe(true);
    expect(result.current.roomHandoffStalled).toBe(false);
    act(() => { vi.advanceTimersByTime(16_000); }); // the whole retry budget, no answer
    expect(asks()).toBe(5);
    expect(result.current.roomHandoffStalled).toBe(true);
    act(() => result.current.actions.handleRoomHandoffRetry());
    expect(asks()).toBe(6);
    expect(result.current.roomHandoffStalled).toBe(false);
    act(() => useFriendRoomHandoffStore.getState().answered(true));
    act(() => { vi.advanceTimersByTime(16_000); });
    expect(result.current.roomHandoffStalled).toBe(false);
    // Round 4 (#7): the way out cannot be lobby:leave (refused while the player still holds a live seat): it goes
    // back to the menu; the unused seat is withdrawn by the match's own absence rules.
    act(() => result.current.actions.handleRoomHandoffExit());
    expect(mocks.routerPush).toHaveBeenCalledWith('/play');
    expect(mocks.socketEmit.mock.calls.filter(([event]) => event === 'lobby:leave')).toHaveLength(0);
    } finally { vi.useRealTimers(); }
  });

  it('a late found for a match that already ended is ignored', () => {
    useFriendRoomHandoffStore.getState().ended('room-old');
    useFriendRoomHandoffStore.getState().setFound({ matchId: 'room-old', game: 'aproximado', lobbyId: 'lobby-ROOM01' });
    expect(useFriendRoomHandoffStore.getState().found).toBeNull();
  });

  it('a late pointer to the match this player sits out does not send them back into it', async () => {
    useRealtimeMatchStore.getState().setLobby(roomLobby('active'));
    useFriendRoomHandoffStore.getState().setSittingOut({ matchId: 'room-1', lobbyId: 'lobby-ROOM01' });
    renderHook(() => useFriendLobbyLogic({ roomCode: 'ROOM01', isHost: false }));
    act(() => useFriendRoomHandoffStore.getState().setFound({ matchId: 'room-1', game: 'aproximado', lobbyId: 'lobby-ROOM01' }));
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(mocks.routerPush).not.toHaveBeenCalledWith('/sala/room-1');
  });

  it('a player sitting the running match out sees the room (not the preparing spinner)', () => {
    useRealtimeMatchStore.getState().setLobby(roomLobby('active'));
    const { result, rerender } = renderHook(() => useFriendLobbyLogic({ roomCode: 'ROOM01', isHost: false }));
    expect(result.current.isPreparingMatch).toBe(true);
    act(() => useFriendRoomHandoffStore.getState().setSittingOut({ matchId: 'room-1', lobbyId: 'lobby-ROOM01' }));
    rerender();
    expect(result.current.isSittingOutRoomGame).toBe(true);
    expect(result.current.isPreparingMatch).toBe(false);
  });

  it('sends the room game with a switch into it and drops it when leaving', () => {
    useRealtimeMatchStore.getState().setLobby(makeLobby('ROOM01'));
    const { result, rerender } = renderHook(() => useFriendLobbyLogic({ roomCode: 'ROOM01', isHost: true }));
    act(() => result.current.actions.handleUpdateSettings({ gameMode: 'room_game' }));
    // Without a named game the first enabled one is sent.
    expect(mocks.socketEmit).toHaveBeenCalledWith('lobby:update_settings', expect.objectContaining({ gameMode: 'room_game', roomGame: ROOM_GAMES_ENABLED[0] }));
    mocks.socketEmit.mockClear();
    act(() => useRealtimeMatchStore.getState().setLobby(roomLobby()));
    rerender();
    act(() => result.current.actions.handleUpdateSettings({ gameMode: 'auction' }));
    const sent = mocks.socketEmit.mock.calls.find(([event]) => event === 'lobby:update_settings')?.[1] as Record<string, unknown>;
    expect(sent).toMatchObject({ gameMode: 'auction' });
    expect(sent).not.toHaveProperty('roomGame');
  });
});

