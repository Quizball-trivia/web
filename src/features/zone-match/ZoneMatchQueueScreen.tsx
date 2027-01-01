'use client';

/**
 * Ranked 2.0 (beta) queue: search and play whoever the server finds — another searching human, or (after the server's
 * random 10–20 s window) the practice bot. The match itself is an ordinary zone-match room at /sala/<matchId>.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useLocale } from '@/contexts/LocaleContext';
import { useAuthStore } from '@/stores/auth.store';
import { ArrowRight } from 'lucide-react';
import { SEASON_3_ENABLED } from '@/lib/config';
import { useQuizMatchItems } from '@/features/play-redesign/cosmetics/quizMatchItems';
import { useEnsureGuestPrincipal, useRealtimePrincipal } from '@/lib/realtime/realtime-principal';
import { takePageReload } from '@/lib/realtime/pageReload';
import { useRealtimeConnection } from '@/lib/realtime/useRealtimeConnection';
import { getSocket } from '@/lib/realtime/socket-client';
import { useRealtimeMatchStore } from '@/stores/realtimeMatch.store';
import { createRealtimeCommandId } from '@/lib/realtime/command-id';
import type { ZoneMatchSearchStatePayload } from '@/lib/realtime/socket.types';
import { ScreenFrame } from './ZoneMatchPrototype';
import { SearchStadium3D } from './search/SearchStadium3D';
import { mysterySeat } from './search/searchShared';
import { handOffStadium, type StadiumHandoff } from './search/stadiumHandoff';
import type { FutSeat } from './ZoneMatchFutCard';
import { useZoneCopy } from './useZoneCopy';
import { useRoomHost } from '@/features/wordgames/roomHost';
import { aproximadoCopy } from '@/features/aproximado/aproximado.copy';
import { markZoneQueuedMatch, ZONE_QUEUED_MATCH_KEY } from './queuedMatch';
export { ZONE_QUEUED_MATCH_KEY };



const poppins = { fontFamily: "'Poppins', sans-serif", } as const;
/** Found, but still here after this long: the room route is stuck; offer it directly. */
const FOUND_STALL_MS = 8000;
/** A partner's player who cancels waits for the server's word; asked again after this, and the page is left after the second. */
const CANCEL_WAIT_MS = 3000;

export function ZoneMatchQueueScreen() {
  const router = useRouter();
  const host = useRoomHost();
  const hostRef = useRef(host);
  useEffect(() => { hostRef.current = host; }, [host]);
  const { t } = useLocale();
  const { c, locale } = useZoneCopy();
  // Guests may queue in the beta: without a principal the socket never connects — and the connection itself is
  // driven here (nothing else on this screen opens it).
  const guestStatus = useEnsureGuestPrincipal(locale);
  const principal = useRealtimePrincipal();
  const items = useQuizMatchItems();
  const ballId = items.signedIn && items.my?.balls.includes(items.my.ball) ? items.my.ball : null;
  const authUser = useAuthStore((state) => state.user);
  // Form and club arrive with the server's 'searching' state (form newest first there; the card reads oldest first).
  const [card, setCard] = useState<Pick<FutSeat, 'form' | 'clubId'>>({});
  // The player's own name and avatar on the search screen (a guest's or a member's).
  const self: FutSeat = useMemo(() => {
    if (principal.kind === 'guest') return { name: principal.guest.nickname ?? c.common.you, avatarCustomization: principal.guest.avatarCustomization, rankPoints: null, ...card };
    if (host) return { name: host.selfName ?? c.common.you, avatarCustomization: host.selfLook, rankPoints: null, ...card };
    return { name: authUser?.nickname ?? c.common.you, avatarCustomization: authUser?.avatar_customization ?? null, rankPoints: null, ballId, ...card };
  }, [principal, authUser, c, card, ballId, host]);
  useRealtimeConnection({ enabled: principal.kind !== 'none', selfUserId: principal.userId });
  /**
   * This screen's search: its own attempt id (sent with the start), the server's search id once it answers, and the
   * connection the start went out on. Every queue event is checked against these: another tab's search, or an
   * attempt this screen already left, never moves this screen.
   */
  const [attempt, setAttemptState] = useState<{ id: string; searchId: string | null; startedAt: number; sentOn: string | null } | null>(null);
  const attemptRef = useRef(attempt);
  const setAttempt = useCallback((next: typeof attempt) => {
    attemptRef.current = next;
    setAttemptState(next);
  }, []);
  const started = useRef(false);
  const matchedRef = useRef(false);
  // The player pressed Cancel and is on the way out: nothing the queue says afterwards moves this screen.
  const leftRef = useRef(false);
  const cancelTimer = useRef(0);
  useEffect(() => () => window.clearTimeout(cancelTimer.current), []);
  // The match this screen accepted (and when its search began): the found stadium stays until the room opens.
  const [found, setFound] = useState<{ matchId: string; startedAt: number } | null>(null);
  const [stalled, setStalled] = useState(false);
  const acceptedRef = useRef<string | null>(null);
  // Season 3: what the room's stadium carries on with when the match is found (the same silhouette, cards, stands).
  const [mystery] = useState(() => mysterySeat(null));
  const handoffRef = useRef<Omit<StadiumHandoff, 'matchId'> | null>(null);
  const selfRef = useRef<FutSeat | null>(null);
  /**
   * A tab opened (or reloaded) while the account is already searching follows that search: it asks the server about the
   * search the session state names, under an attempt id of its own, and takes it on only once the server confirms it
   * is a Quiz Match search (the session's id may be another game's queue). Each search id is asked about once.
   */
  const followRef = useRef<{ id: string; searchId: string; fresh: boolean } | null>(null);
  const followedRef = useRef(new Set<string>());
  const sessionState = useRealtimeMatchStore((st) => st.sessionState);
  const sessionSearchId = sessionState?.queueSearchId ?? null;
  // The session state this screen opened with may be left over from an earlier search of this tab (already matched and
  // played): only one received while the screen is open may take it into a match the search already became.
  const [openingSession] = useState(sessionState);
  // The router in a ref: the listener below is set up once (its cleanup cancels the search, so it must not re-run).
  const routerRef = useRef(router);
  useEffect(() => { routerRef.current = router; }, [router]);
  const search = attempt?.searchId ? { searchId: attempt.searchId, startedAt: attempt.startedAt } : null;

  useEffect(() => {
    const socket = getSocket();
    const isMine = (payload: ZoneMatchSearchStatePayload) => {
      const a = attemptRef.current;
      if (!a) return false;
      // This screen's attempt, or the search it follows (another tab's search this one joined: its match too).
      if (payload.attemptId === a.id || (!!payload.searchId && payload.searchId === a.searchId)) return true;
      // A server from before attempt ids: its first 'searching' is this start's answer.
      if (!payload.attemptId && payload.state === 'searching' && a.searchId === null) return true;
      // An older screen's '*' cancel removes whatever search the user has.
      return payload.state === 'idle' && payload.searchId === '*';
    };
    const toMatch = (matchId: string) => {
      // The same match delivered again (another tab, a resync): already on its way.
      if (acceptedRef.current === matchId || leftRef.current) return;
      acceptedRef.current = matchId;
      matchedRef.current = true;
      const a0 = attemptRef.current;
      setFound({ matchId, startedAt: handoffRef.current?.startedAt ?? a0?.startedAt ?? Date.now() });
      if (hostRef.current) {
        const last = handoffRef.current ?? (selfRef.current ? { self: selfRef.current, startedAt: a0?.startedAt ?? Date.now(), mystery } : null);
        if (last) handOffStadium({ matchId, ...last });
        hostRef.current.onMatched(matchId);
        return;
      }
      // Full time reads it: "Play again" after a queued match means a new search, not the synthetic lobby.
      markZoneQueuedMatch(matchId);
      // A search that matched in the same batch as its first answer (or a followed one) has no rendered stadium yet:
      // the room still starts from the player's card.
      const a = attemptRef.current;
      const handoff = handoffRef.current ?? (selfRef.current ? { self: selfRef.current, startedAt: a?.startedAt ?? Date.now(), mystery } : null);
      if (SEASON_3_ENABLED && handoff) handOffStadium({ matchId, ...handoff });
      if (SEASON_3_ENABLED) routerRef.current.replace(`/sala/${matchId}`);
      else routerRef.current.push(`/sala/${matchId}`);
    };
    const exitSearch = () => {
      started.current = true;
      setAttempt(null);
      if (hostRef.current) {
        if (!matchedRef.current) hostRef.current.onExit();
        return;
      }
      if (SEASON_3_ENABLED && !matchedRef.current) routerRef.current.replace('/play');
    };
    const onState = (payload: ZoneMatchSearchStatePayload) => {
      if (leftRef.current) return;
      const follow = followRef.current;
      if (follow && (payload.attemptId === follow.id || (!!payload.searchId && payload.searchId === follow.searchId))) {
        followRef.current = null;
        // This screen started its own search meanwhile: that one stands.
        if (attemptRef.current) return;
        if (payload.state === 'searching' && payload.searchId) {
          setCard({ form: payload.form?.slice().reverse(), clubId: payload.clubId ?? null });
          setAttempt({ id: follow.id, searchId: payload.searchId, startedAt: payload.queuedAt ? Date.parse(payload.queuedAt) : Date.now(), sentOn: socket.id ?? null });
        } else if (payload.state === 'matched' && payload.matchId && (hostRef.current || follow.fresh || payload.attemptId !== follow.id)) {
          // The server's answer about a session state left over from before may name a match long played; the match
          // announced live (not this screen's question) is the search becoming one now.
          toMatch(payload.matchId);
        } else if (SEASON_3_ENABLED) {
          // The search the session named is gone: cancelled in another tab, or already over. The server answers both
          // the same way, so this screen never starts a new one behind the player's back: back to Play.
          exitSearch();
        }
        return;
      }
      if (!isMine(payload)) return;
      const a = attemptRef.current!;
      if (payload.state === 'searching' && payload.searchId) {
        followedRef.current.add(payload.searchId);
        setCard({ form: payload.form?.slice().reverse(), clubId: payload.clubId ?? null });
        setAttempt({ ...a, searchId: payload.searchId, startedAt: payload.queuedAt ? Date.parse(payload.queuedAt) : a.startedAt });
        return;
      }
      if (payload.state === 'matched' && payload.matchId) {
        toMatch(payload.matchId);
        return;
      }
      if (payload.state === 'idle') exitSearch();
    };
    // Back on a new connection while searching: the server may have dropped the search (the last tab disconnected),
    // or matched it while this screen was away. It answers with where the search stands (and an attempt it never
    // queued can no longer queue). A start still waiting to go out (sent while offline) goes out on this connection.
    const onConnect = () => {
      // A follow whose answer was lost with the old connection is asked again.
      const f = followRef.current;
      if (f && !attemptRef.current) socket.emit('zone:search_sync', { searchId: f.searchId, attemptId: f.id });
      const a = attemptRef.current;
      if (!a || matchedRef.current || a.sentOn === socket.id) return;
      // Sent while offline: the buffered start goes out on this connection — it is now the one it was sent on.
      if (!a.sentOn) {
        setAttempt({ ...a, sentOn: socket.id ?? null });
        return;
      }
      socket.emit('zone:search_sync', { searchId: a.searchId, attemptId: a.id });
    };
    // The server refused this screen's start (queue off, an outdated client, a busy or rate-limited session, a match or
    // a search elsewhere): it never answers with 'idle', and nothing was queued to show.
    const onRefused = () => {
      if (matchedRef.current || leftRef.current) return;
      // A question about the account's search that failed (busy, rate limited): nothing to follow, back to Play.
      if (followRef.current && !attemptRef.current) {
        followRef.current = null;
        exitSearch();
        return;
      }
      const a = attemptRef.current;
      if (!a || a.searchId) return;
      socket.emit('zone:search_cancel', { searchId: '*', attemptId: a.id });
      exitSearch();
    };
    // On a partner's page the reason is said there; whatever the queue says after it changes nothing.
    const refusedByHost = (code: string): boolean => {
      if (!hostRef.current) return false;
      if (!matchedRef.current && !leftRef.current && !attemptRef.current?.searchId) {
        leftRef.current = true;
        hostRef.current.onRefused(code);
      }
      return true;
    };
    const onError = (e: { code?: string }) => {
      if (e.code?.startsWith('PARTNER_')) refusedByHost(e.code);
      else if (e.code?.startsWith('ZONE_') && !refusedByHost(e.code)) onRefused();
    };
    const onBlocked = (b: { operation?: string; reason?: string }) => { if (b.operation === 'zone:search_start' && !refusedByHost(b.reason ?? 'BLOCKED')) onRefused(); };
    socket.on('zone:search_state', onState);
    socket.on('connect', onConnect);
    socket.on('error', onError);
    socket.on('session:blocked', onBlocked);
    return () => {
      socket.off('zone:search_state', onState);
      socket.off('connect', onConnect);
      socket.off('error', onError);
      socket.off('session:blocked', onBlocked);
      // Leaving the page (back navigation, a different screen) must not leave the search running — unless we are
      // leaving BECAUSE a match was found. By attempt id: this screen's own search goes; one it only followed (another
      // tab started it) stays with that tab.
      const a = attemptRef.current;
      if (!matchedRef.current && a) socket.emit('zone:search_cancel', { searchId: '*', attemptId: a.id });
    };
    // `mystery` never changes (a state with no setter): the listener is still set up once.
  }, [setAttempt, mystery]);

  // The account is searching (another tab's search, or this tab's own before a reload) and this screen has none: ask
  // where it stands. Sent again on a new connection, as the session state arrives anew with it.
  useEffect(() => {
    if (!sessionSearchId || attemptRef.current || matchedRef.current || followedRef.current.has(sessionSearchId)) return;
    const socket = getSocket();
    if (!socket.connected) return;
    followedRef.current.add(sessionSearchId);
    const id = createRealtimeCommandId();
    followRef.current = { id, searchId: sessionSearchId, fresh: sessionState !== openingSession };
    socket.emit('zone:search_sync', { searchId: sessionSearchId, attemptId: id });
  }, [sessionSearchId, sessionState, openingSession, attempt]);

  const findMatch = useCallback((resume = false) => {
    const socket = getSocket();
    setFound(null);
    setStalled(false);
    // A start still unanswered is replaced: it is cancelled first, so it can never queue behind this one.
    const previous = attemptRef.current;
    if (previous && !previous.searchId) socket.emit('zone:search_cancel', { searchId: '*', attemptId: previous.id });
    const id = createRealtimeCommandId();
    setAttempt({ id, searchId: null, startedAt: Date.now(), sentOn: socket.connected ? socket.id ?? null : null });
    socket.emit('zone:search_start', { attemptId: id, ...(resume ? { resume } : {}) });
  }, [setAttempt]);

  const loading = principal.kind === 'none';
  /**
   * Season 3 starts the search by itself, but only once this connection's session state is in: a search or a match
   * the account already has (a reload, another tab, a reconnect) is followed instead of a second start. No session
   * state within a moment of connecting (an older server, a lost message): the screen does not wait for ever.
   */
  const [sessionReady, setSessionReady] = useState(false);
  useEffect(() => {
    if (!SEASON_3_ENABLED) return;
    const socket = getSocket();
    let timer = 0;
    const ready = (after: number) => { window.clearTimeout(timer); timer = window.setTimeout(() => setSessionReady(true), after); };
    const onSession = () => ready(0);
    const onConnect = () => ready(1500);
    const onDisconnect = () => { window.clearTimeout(timer); setSessionReady(false); };
    socket.on('session:state', onSession);
    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    if (socket.connected) ready(useRealtimeMatchStore.getState().sessionState ? 0 : 1500);
    return () => {
      window.clearTimeout(timer);
      socket.off('session:state', onSession);
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
    };
  }, []);
  // No guest identity to play under (the server refused one): there is nothing to search with.
  useEffect(() => {
    if (SEASON_3_ENABLED && loading && guestStatus === 'refused') routerRef.current.replace('/play');
  }, [loading, guestStatus]);
  const reloadedRef = useRef(false);
  useEffect(() => { if (takePageReload()) reloadedRef.current = true; }, []);
  // Play online is the confirmation. Defer the emit until the route is mounted
  // so a Strict Mode mount/cleanup or a quick Back cannot leave a queued start.
  useEffect(() => {
    if (!SEASON_3_ENABLED || loading || !sessionReady || attempt || found) return;
    const timer = window.setTimeout(() => {
      if (started.current || leftRef.current || attemptRef.current || matchedRef.current || followRef.current) return;
      started.current = true;
      // Reloaded while in a room (joined in another tab): searching would take the player out of it.
      if (hostRef.current) findMatch();
      else if (reloadedRef.current && useRealtimeMatchStore.getState().sessionState?.waitingLobbyId) routerRef.current.replace('/play');
      else findMatch(reloadedRef.current);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loading, sessionReady, attempt, found, findMatch]);

  const cancel = useCallback(() => {
    // The screen keeps 'searching' until the server confirms idle: a cancel the server missed must not leave a
    // hidden search that pairs behind the player's back.
    const a = attemptRef.current;
    const follow = followRef.current;
    const mine = a ? { searchId: a.searchId ?? '*', attemptId: a.id } : follow ? { searchId: follow.searchId, attemptId: follow.id } : null;
    if (hostRef.current && mine) {
      // The match may already be made, with this player's play on it: the server's word decides (home, or that match).
      const ask = () => getSocket().emit('zone:search_cancel', mine);
      ask();
      window.clearTimeout(cancelTimer.current);
      cancelTimer.current = window.setTimeout(() => {
        ask();
        cancelTimer.current = window.setTimeout(() => { if (!matchedRef.current) hostRef.current?.onExit(); }, CANCEL_WAIT_MS);
      }, CANCEL_WAIT_MS);
      return;
    }
    if (!a?.searchId && SEASON_3_ENABLED) {
      // No search id yet (the start is unanswered, or a followed search is still being asked about): cancelled now,
      // by attempt id (fenced, so it can never queue) or by the followed search's id, and nothing after moves us.
      leftRef.current = true;
      started.current = true;
      const socket = getSocket();
      const f = followRef.current;
      if (a) socket.emit('zone:search_cancel', { searchId: '*', attemptId: a.id });
      else if (f) socket.emit('zone:search_cancel', { searchId: f.searchId, attemptId: f.id });
      // Already cancelled: the unmount cleanup has nothing left to send.
      attemptRef.current = null;
      followRef.current = null;
      if (hostRef.current) hostRef.current.onExit();
      else routerRef.current.replace('/play');
      return;
    }
    if (a?.searchId) getSocket().emit('zone:search_cancel', { searchId: a.searchId, attemptId: a.id });
  }, []);

  // The room should open within a moment; if it hasn't, a way in (a full page load of it).
  useEffect(() => {
    if (!found) return;
    const id = window.setTimeout(() => setStalled(true), FOUND_STALL_MS);
    return () => window.clearTimeout(id);
  }, [found]);

  const searchStartedAt = search?.startedAt ?? null;
  useEffect(() => {
    selfRef.current = self;
  }, [self]);
  useEffect(() => {
    handoffRef.current = searchStartedAt === null ? null : { self, startedAt: searchStartedAt, mystery };
  }, [searchStartedAt, self, mystery]);

  const [openedAt] = useState(() => Date.now());
  if (!SEASON_3_ENABLED && search) {
    return <SearchStadium3D self={self} deck={[]} startedAt={search.startedAt} opponent={null} onCancel={cancel} />;
  }
  if (SEASON_3_ENABLED) {
    // Found: the room may take a moment to open; the search stops counting and its Cancel goes (whatever the queue
    // says meanwhile: a late idle, a followed search's first answer).
    return (
      <>
        <SearchStadium3D self={self} deck={[]} startedAt={found?.startedAt ?? attempt?.startedAt ?? openedAt} opponent={null}
          mystery={mystery} onCancel={cancel} reveal={!!found} />
        {found && stalled && !host && (
          <a href={`/sala/${found.matchId}`} className="fixed bottom-[max(20px,env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 rounded-xl bg-brand-yellow px-5 py-2.5 text-sm text-black" style={poppins} data-zm-open-match>
            {aproximadoCopy(locale).backToRoom}
          </a>
        )}
      </>
    );
  }
  return (
    <ScreenFrame wide>
      <div className="mx-auto flex min-h-[calc(100dvh-1.5rem)] w-full max-w-xl flex-col gap-4" data-zm-queue>
        <div className="rounded-xl border border-raised bg-raised px-3 py-2 text-center text-xs text-white" style={{ fontFamily: "'Poppins', sans-serif" }}>
          {c.room.queueNotice}
        </div>
        <div className="flex flex-1 flex-col justify-center gap-4">
          <h1 className="text-center text-3xl text-white md:text-4xl" style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 700 }}>
            {t('playSeason3.quizMatch')}
          </h1>
        </div>
        <button
          type="button"
          onClick={() => findMatch()}
          disabled={loading}
          className="mb-2 flex h-14 w-full items-center justify-center gap-2 rounded-xl bg-brand-yellow text-play-ink hover:bg-brand-yellow-deep disabled:bg-line/50 disabled:text-white/50"
          style={poppins}
          data-zm-find-match
        >
          {loading ? c.common.loading : <>{c.common.findMatch} <ArrowRight className="size-5" strokeWidth={3} /></>}
        </button>
      </div>
    </ScreenFrame>
  );
}
