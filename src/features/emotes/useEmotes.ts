'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { getSocket } from '@/lib/realtime/socket-client';
import { EMOTES, EMOTE_EVERY_MS, EMOTE_SHOWN_MS, FREE_WORDS, isEmote, isEmoteLine, isMatchEmote, type Emote, type MatchEmote } from './emotes';

export type EmoteSource = 'room' | 'grid';
export interface ShownEmote { key: string; userId: string; kind: MatchEmote }

/** Asked again: the match may only just be admitted, or the socket was reconnecting. */
const RETRY_MS = [1_500, 4_000];

/** The storyboards in development: every emote is there to try (`?emotes=free`: as for a player who has bought none). */
const onDevPage = () => process.env.NODE_ENV === 'development' && window.location.pathname.startsWith('/dev/');

const devKinds = (source: EmoteSource): MatchEmote[] => [...FREE_WORDS[source], ...(new URLSearchParams(window.location.search).get('emotes') === 'free' ? [] : EMOTES)];

const usedKey = (matchId: string) => `emotes:said:${matchId}`;
function readUsed(matchId: string): Emote[] {
  try { return (JSON.parse(window.sessionStorage.getItem(usedKey(matchId)) ?? '[]') as string[]).filter(isEmote); } catch { return []; }
}

/** The lines this player has said in this match, kept over a reload: each is said once. */
export function useSaidLines(matchId: string): [readonly Emote[], (kind: MatchEmote) => void] {
  const [held, setHeld] = useState<{ matchId: string; said: Emote[] }>({ matchId: '', said: [] });
  useEffect(() => {
    const id = window.setTimeout(() => setHeld({ matchId, said: readUsed(matchId) }), 0);
    return () => window.clearTimeout(id);
  }, [matchId]);
  const add = useCallback((kind: MatchEmote) => {
    if (!isEmoteLine(kind)) return;
    const said = [...new Set([...readUsed(matchId), kind])];
    try { window.sessionStorage.setItem(usedKey(matchId), JSON.stringify(said)); } catch { /* storage unavailable */ }
    setHeld({ matchId, said });
  }, [matchId]);
  return [held.matchId === matchId ? held.said : [], add];
}

/**
 * The emotes of one ranked Kickoff or Tic Tac Toe match: which this player may send (the game's two free words and the
 * ones he has bought), the ones showing now (one per player,
 * a new one replaces his last) and how to send one.
 */
export function useMatchEmotes(source: EmoteSource, matchId: string | null | undefined, selfUserId: string, enabled = true) {
  const [owned, setOwned] = useState<{ matchId: string; kinds: MatchEmote[] }>({ matchId: '', kinds: [] });
  const [shown, setShown] = useState<ShownEmote[]>([]);
  const lastSent = useRef(0);
  const on = enabled && Boolean(matchId);
  const showOne = useRef<(userId: string, kind: MatchEmote, at: string) => void>(() => {});
  useEffect(() => {
    if (!on || !matchId) return;
    const socket = getSocket();
    const timers = new Set<number>();
    const ask = () => { if (socket.connected) socket.emit('match:emotes_get', { source, matchId }); };
    const onOwned = (data: { source: EmoteSource; matchId: string; owned: string[] }) => {
      if (data.matchId === matchId && data.source === source) setOwned({ matchId, kinds: data.owned.filter(isMatchEmote) });
    };
    const onEmote = (data: { source: EmoteSource; matchId: string; userId: string; kind: string; at: string }) => {
      if (data.matchId === matchId && data.source === source && isMatchEmote(data.kind)) showOne.current(data.userId, data.kind, data.at);
    };
    showOne.current = (userId, kind, at) => {
      const key = `${userId}|${at}`;
      setShown((now) => [...now.filter((entry) => entry.userId !== userId), { key, userId, kind }]);
      const timer = window.setTimeout(() => { timers.delete(timer); setShown((now) => now.filter((entry) => entry.key !== key)); }, EMOTE_SHOWN_MS);
      timers.add(timer);
    };
    socket.on('match:emotes', onOwned);
    socket.on('match:emote', onEmote);
    socket.on('connect', ask);
    ask();
    const asks = RETRY_MS.map((ms) => window.setTimeout(ask, ms));
    if (onDevPage()) asks.push(window.setTimeout(() => setOwned({ matchId, kinds: devKinds(source) }), 0));
    return () => {
      socket.off('match:emotes', onOwned);
      socket.off('match:emote', onEmote);
      socket.off('connect', ask);
      for (const id of [...asks, ...timers]) window.clearTimeout(id);
      setShown([]);
    };
  }, [on, source, matchId]);

  /** False when it was too soon after the last one, or there is no connection to send it on. */
  const send = useCallback((kind: MatchEmote): boolean => {
    const socket = getSocket();
    if (!on || !matchId || Date.now() - lastSent.current < EMOTE_EVERY_MS) return false;
    if (onDevPage()) {
      // No server behind a dev page: this player's shows at once, and the rival gives it back.
      lastSent.current = Date.now();
      showOne.current(selfUserId, kind, String(Date.now()));
      window.setTimeout(() => showOne.current('dev-rival', kind, String(Date.now())), 1_200);
      return true;
    }
    if (!socket.connected) return false;
    lastSent.current = Date.now();
    socket.emit('match:emote_send', { source, matchId, kind });
    return true;
  }, [on, source, matchId, selfUserId]);

  return { owned: owned.matchId === matchId ? owned.kinds : [], shown, send };
}
