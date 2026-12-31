'use client';

/** Full time of a queue match: the offer to play the same rival again (backend zone-match-rematch.service). */

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getSocket } from '@/lib/realtime/socket-client';
import type { ZoneMatchRematchPayload } from '@/lib/realtime/socket.types';
import { markZoneQueuedMatch } from './queuedMatch';

/** `none`: never offered here (an older server says nothing at all); `gone`: it was, and the rival left. */
export type RematchState = 'none' | 'open' | 'asked' | 'waiting' | 'gone' | 'matched';

/** The server closes an ask after 25 s; this is for the answer that never comes. */
const GIVE_UP_MS = 32_000;
/** A screen that only remounts (React does, in development) hasn't left. */
const LEAVE_AFTER_MS = 400;
const leaving = new Map<string, number>();

export function nextRematchState(now: RematchState, payload: ZoneMatchRematchPayload): RematchState {
  if (now === 'matched') return now;
  if (payload.state === 'closed') return now === 'none' ? 'none' : 'gone';
  // A match this tab did not ask for (another tab of the player's did) is not this screen's to open.
  if (payload.state === 'matched') return now === 'waiting' && payload.nextMatchId ? 'matched' : now === 'none' ? 'none' : 'gone';
  // Asked, and the server's "they want one too" crossed it: still waiting for the start.
  if (payload.state === 'asked' && now === 'waiting') return now;
  return payload.state;
}

export function useZoneRematch(matchId: string | null): { state: RematchState; ask: () => void; leave: () => void } {
  const router = useRouter();
  const [state, setState] = useState<RematchState>('none');
  const latest = useRef(state);
  const move = useCallback((next: RematchState) => { latest.current = next; setState(next); }, []);
  const emit = useCallback((action: 'look' | 'ask' | 'leave') => {
    const socket = getSocket();
    if (matchId && socket.connected) socket.emit('zone:rematch', { matchId, action });
  }, [matchId]);

  useEffect(() => {
    if (!matchId) return;
    const socket = getSocket();
    window.clearTimeout(leaving.get(matchId));
    leaving.delete(matchId);
    const onState = (payload: ZoneMatchRematchPayload) => {
      if (payload.matchId !== matchId || latest.current === 'matched') return;
      const next = nextRematchState(latest.current, payload);
      move(next);
      // (Also just after leaving for a new opponent: both had asked and the rated match exists, so not going would lose it.)
      if (next === 'matched' && payload.nextMatchId) {
        markZoneQueuedMatch(payload.nextMatchId);
        router.replace(`/sala/${payload.nextMatchId}`);
      }
    };
    // On a new connection an ask still waiting is made again: the server starts a match only for the tab that asked.
    const onConnect = () => emit(latest.current === 'waiting' ? 'ask' : 'look');
    socket.on('zone:rematch', onState);
    socket.on('connect', onConnect);
    onConnect();
    return () => {
      socket.off('zone:rematch', onState);
      socket.off('connect', onConnect);
      if (latest.current === 'matched') return;
      leaving.set(matchId, window.setTimeout(() => { leaving.delete(matchId); emit('leave'); }, LEAVE_AFTER_MS));
    };
  }, [matchId, emit, move, router]);

  useEffect(() => {
    if (state !== 'waiting') return;
    const id = window.setTimeout(() => { emit('leave'); move('gone'); }, GIVE_UP_MS);
    return () => window.clearTimeout(id);
  }, [state, emit, move]);

  const ask = useCallback(() => {
    if (latest.current !== 'open' && latest.current !== 'asked') return;
    move('waiting');
    emit('ask');
  }, [emit, move]);
  const leave = useCallback(() => { if (latest.current !== 'none' && latest.current !== 'matched') emit('leave'); }, [emit]);
  return { state, ask, leave };
}
