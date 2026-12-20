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
import { AnimatePresence } from 'motion/react';
import { SEASON_3_ENABLED } from '@/lib/config';
import { QuizMatchShopSheet, type ShopSection } from '@/features/play-redesign/cosmetics/GameShops';
import { LoadoutChips } from '@/features/play-redesign/cosmetics/CosmeticsShop';
import { LOCKER_ERROR, useQuizMatchItems } from '@/features/play-redesign/cosmetics/quizMatchItems';
import { useEnsureGuestPrincipal, useRealtimePrincipal } from '@/lib/realtime/realtime-principal';
import { useRealtimeConnection } from '@/lib/realtime/useRealtimeConnection';
import { getSocket } from '@/lib/realtime/socket-client';
import { useRealtimeMatchStore } from '@/stores/realtimeMatch.store';
import { createRealtimeCommandId } from '@/lib/realtime/command-id';
import type { ZoneMatchSearchStatePayload } from '@/lib/realtime/socket.types';
import { ScreenFrame } from './ZoneMatchPrototype';
import { SearchStadium3D } from './search/SearchStadium3D';
import { useWebGL } from './zoneMatch3d.webgl';
import { mysterySeat } from './search/searchShared';
import { handOffStadium, type StadiumHandoff } from './search/stadiumHandoff';
import type { FutSeat } from './ZoneMatchFutCard';
import { useZoneCopy } from './useZoneCopy';
import { aproximadoCopy } from '@/features/aproximado/aproximado.copy';
import { ZONE_QUEUED_MATCH_KEY } from './queuedMatch';
export { ZONE_QUEUED_MATCH_KEY };


const poppins = { fontFamily: "'Poppins', sans-serif", fontWeight: 600 } as const;
/** Found, but still here after this long: the room route is stuck; offer it directly. */
const FOUND_STALL_MS = 8000;
/** The hidden stadium mounts this long after the queue screen opens (its own entrance first). */
const STADIUM_WARM_MS = 1200;

export function ZoneMatchQueueScreen() {
  const router = useRouter();
  const { t } = useLocale();
  const { c, locale } = useZoneCopy();
  // Guests may queue in the beta: without a principal the socket never connects — and the connection itself is
  // driven here (nothing else on this screen opens it).
  useEnsureGuestPrincipal(locale);
  const principal = useRealtimePrincipal();
  const items = useQuizMatchItems();
  const ballId = items.signedIn && items.my?.balls.includes(items.my.ball) ? items.my.ball : null;
  const authUser = useAuthStore((state) => state.user);
  // Form and club arrive with the server's 'searching' state (form newest first there; the card reads oldest first).
  const [card, setCard] = useState<Pick<FutSeat, 'form' | 'clubId'>>({});
  // The player's own name and avatar on the search screen (a guest's or a member's).
  const self: FutSeat = useMemo(() => {
    if (principal.kind === 'guest') return { name: principal.guest.nickname ?? c.common.you, avatarCustomization: principal.guest.avatarCustomization, rankPoints: null, ...card };
    return { name: authUser?.nickname ?? c.common.you, avatarCustomization: authUser?.avatar_customization ?? null, rankPoints: null, ballId, ...card };
  }, [principal, authUser, c, card, ballId]);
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
  const matchedRef = useRef(false);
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
      if (acceptedRef.current === matchId) return;
      acceptedRef.current = matchId;
      matchedRef.current = true;
      const a0 = attemptRef.current;
      setFound({ matchId, startedAt: handoffRef.current?.startedAt ?? a0?.startedAt ?? Date.now() });
      try {
        // Full time reads it: "Play again" after a queued match means a new search, not the synthetic lobby.
        sessionStorage.setItem(ZONE_QUEUED_MATCH_KEY, matchId);
      } catch { /* storage may be unavailable: full time then offers the room's rematch */ }
      // A search that matched in the same batch as its first answer (or a followed one) has no rendered stadium yet:
      // the room still starts from the player's card.
      const a = attemptRef.current;
      const handoff = handoffRef.current ?? (selfRef.current ? { self: selfRef.current, startedAt: a?.startedAt ?? Date.now(), mystery } : null);
      if (SEASON_3_ENABLED && handoff) handOffStadium({ matchId, ...handoff });
      routerRef.current.push(`/sala/${matchId}`);
    };
    const onState = (payload: ZoneMatchSearchStatePayload) => {
      const follow = followRef.current;
      if (follow && (payload.attemptId === follow.id || (!!payload.searchId && payload.searchId === follow.searchId))) {
        followRef.current = null;
        // This screen started its own search meanwhile: that one stands.
        if (attemptRef.current) return;
        if (payload.state === 'searching' && payload.searchId) {
          setCard({ form: payload.form?.slice().reverse(), clubId: payload.clubId ?? null });
          setAttempt({ id: follow.id, searchId: payload.searchId, startedAt: payload.queuedAt ? Date.parse(payload.queuedAt) : Date.now(), sentOn: socket.id ?? null });
        } else if (payload.state === 'matched' && payload.matchId && (follow.fresh || payload.attemptId !== follow.id)) {
          // The server's answer about a session state left over from before may name a match long played; the match
          // announced live (not this screen's question) is the search becoming one now.
          toMatch(payload.matchId);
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
      if (payload.state === 'idle') setAttempt(null);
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
    socket.on('zone:search_state', onState);
    socket.on('connect', onConnect);
    return () => {
      socket.off('zone:search_state', onState);
      socket.off('connect', onConnect);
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

  const findMatch = useCallback(() => {
    const socket = getSocket();
    setFound(null);
    setStalled(false);
    // A start still unanswered is replaced: it is cancelled first, so it can never queue behind this one.
    const previous = attemptRef.current;
    if (previous && !previous.searchId) socket.emit('zone:search_cancel', { searchId: '*', attemptId: previous.id });
    const id = createRealtimeCommandId();
    setAttempt({ id, searchId: null, startedAt: Date.now(), sentOn: socket.connected ? socket.id ?? null : null });
    socket.emit('zone:search_start', { attemptId: id });
  }, [setAttempt]);

  const [shopOpen, setShopOpen] = useState(false);
  const [shopFocus, setShopFocus] = useState<ShopSection>();
  // The categories are drafted in the match itself (ZoneMatchDraft), after the opponent is found.

  const cancel = useCallback(() => {
    // The screen keeps 'searching' until the server confirms idle: a cancel the server missed must not leave a
    // hidden search that pairs behind the player's back.
    const a = attemptRef.current;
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

  // Season 3: the stadium is mounted (hidden, one frame drawn) a moment after the queue screen opens shows, so Find opens on a scene
  // whose WebGL is already up instead of a second or so without stands.
  const [warm, setWarm] = useState(false);
  // Only where WebGL works (without it the search keeps its gradient; nothing to warm).
  const webgl = useWebGL();
  const [openedAt] = useState(() => Date.now());
  useEffect(() => {
    if (!SEASON_3_ENABLED) return;
    const id = window.setTimeout(() => setWarm(true), STADIUM_WARM_MS);
    return () => window.clearTimeout(id);
  }, []);

  if (!SEASON_3_ENABLED && search) {
    return <SearchStadium3D self={self} deck={[]} startedAt={search.startedAt} opponent={null} onCancel={cancel} />;
  }
  const loading = principal.kind === 'none';
  if (SEASON_3_ENABLED) {
    // Found: the room may take a moment to open; the search stops counting and its Cancel goes (whatever the queue
    // says meanwhile: a late idle, a followed search's first answer).
    const searching = !!(search || found);
    return (
      <>
        {(searching || (warm && webgl === true)) && (
          <SearchStadium3D self={self} deck={[]} startedAt={found?.startedAt ?? search?.startedAt ?? openedAt} opponent={null}
            mystery={mystery} onCancel={cancel} reveal={!!found} hidden={!searching} />
        )}
        {found && stalled && (
          <a href={`/sala/${found.matchId}`} className="fixed bottom-[max(20px,env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 rounded-full bg-brand-yellow px-5 py-2.5 text-sm uppercase text-black" style={poppins} data-zm-open-match>
            {aproximadoCopy(locale).backToRoom}
          </a>
        )}
        {!searching && (
          <ScreenFrame wide>
            <div data-zm-queue className="mx-auto flex min-h-[65dvh] max-w-xl flex-col items-center justify-center gap-8 px-4 text-center">
              <h1 className="text-4xl uppercase text-white" style={poppins}>{t('playSeason3.quizMatch')}</h1>
              <LoadoutChips onChange={(section) => { setShopFocus(section); setShopOpen(true); }} />
              {items.failed && (
                <p className="mt-3 font-poppins text-[13px] font-semibold text-brand-yellow" data-zm-locker-error>{LOCKER_ERROR}</p>
              )}
              <button type="button" data-zm-find-match disabled={loading} onClick={findMatch} style={poppins}
                className="flex h-14 w-full max-w-sm items-center justify-center gap-2 rounded-[14px] bg-brand-green uppercase text-white hover:bg-brand-green-deep disabled:opacity-50">
                {loading ? c.common.loading : <>{c.common.findMatch} <ArrowRight className="size-5" strokeWidth={3} /></>}
              </button>
            </div>
            <AnimatePresence>{shopOpen && <QuizMatchShopSheet focus={shopFocus} onClose={() => setShopOpen(false)} />}</AnimatePresence>
          </ScreenFrame>
        )}
      </>
    );
  }
  return (
    <ScreenFrame wide>
      <div className="mx-auto flex min-h-[calc(100dvh-1.5rem)] w-full max-w-xl flex-col gap-4" data-zm-queue>
        <div className="rounded-xl border border-brand-yellow/30 bg-brand-yellow/10 px-3 py-2 text-center text-xs text-white/85" style={{ fontFamily: "'Poppins', sans-serif" }}>
          {c.room.queueNotice}
        </div>
        <div className="flex flex-1 flex-col justify-center gap-4">
          <h1 className="text-center text-3xl uppercase text-white md:text-4xl" style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 800 }}>
            {t('playSeason3.quizMatch')}
          </h1>
        </div>
        <button
          type="button"
          onClick={() => findMatch()}
          disabled={loading}
          className="mb-2 flex h-14 w-full items-center justify-center gap-2 rounded-[14px] bg-brand-green uppercase text-white hover:bg-brand-green-deep disabled:bg-white/10 disabled:text-white/40"
          style={poppins}
          data-zm-find-match
        >
          {loading ? c.common.loading : <>{c.common.findMatch} <ArrowRight className="size-5" strokeWidth={3} /></>}
        </button>
      </div>
    </ScreenFrame>
  );
}
