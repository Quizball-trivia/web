"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";

import { toCollectible, type Collectible } from "@/features/collection-layouts/model";
import { useHow } from "@/features/collection-layouts/shared";
import { useSetIdentityLoadout, type LoadoutChange } from "@/features/flair/api";
import { useFlairCopy } from "@/features/flair/copy";
import { entryName } from "@/features/profile/season3/collection/entry";
import { useAuthStore } from "@/stores/auth.store";
import { useGameSessionStore } from "@/stores/gameSession.store";
import { useImmersiveStore } from "@/stores/immersive.store";
import { momentShowing, resultShowing, useMomentStore } from "@/stores/moment.store";
import { useRankedMatchmakingStore } from "@/stores/rankedMatchmaking.store";
import type { AvatarCustomization } from "@/types/game";
import type { GameStage } from "@/types/game.runtime";
import { UnlockMoment, type EquipState, type UnlockItem } from "./UnlockMoment";
import { claimUnlocks, markUnlocksSeen, type UnlockEvent } from "./unlocks.api";
import { isIdleRoute } from "./unlockRoutes";
import { unlockPendingKey, useUnlockPending } from "./useUnlockFeed";

/** How often the host looks again for another dialog to finish and for a claim to run out. */
const WATCH_MS = 1_000;
/** A claim is given up this long before the server would hand it to another device. */
const EXPIRY_MARGIN_MS = 5_000;
/** Past a claim's lease (counted from its reply, which the server's stamp precedes), plus this, it is free again. */
const RELEASE_MARGIN_MS = 1_000;
/** After a claim lapsed unshown: ask again at its release, then after these waits; later only on focus or a new screen. */
const RECHECK_BACKOFF_MS = [0, 2_000, 5_000, 15_000] as const;
/** The server's claim lease (STALE_CLAIM_MS in unlocks.service.ts): a claim whose reply was lost is free again after it. */
export const CLAIM_LEASE_MS = 120_000;
/** A /seen with no answer is sent again after these waits, while its lease may still hold. */
const SEEN_RETRY_MS = [2_000, 5_000] as const;

/** Between games (no matchmaking, no match on screen): the only stages the moment may open in. */
const GAME_IDLE: ReadonlySet<GameStage> = new Set(["idle", "finalResults"]);

/**
 * One claimed unlock: the claim's token proves it to /seen; past `deadline` it may belong to another device, and by
 * `releaseAt` the server hands it out again.
 */
interface Held { event: UnlockEvent; token: string; deadline: number; releaseAt: number }

/**
 * Something is in the way: a moment or result sheet (they say so through the moment store), or any other dialog (a
 * crate reveal, a store sheet) by its aria-modal.
 */
const blockedNow = () => momentShowing() || !!document.querySelector("[aria-modal='true']");

/** The loadout write that equips an unlocked frame, stadium or title in one tap (UNLOCK-MOMENT §4); null: none. */
export function loadoutChangeFor(c: Collectible): LoadoutChange | null {
  if (c.entry.kind === "title") {
    const ref = /^t:([^|]+)\|(.+)$/.exec(c.key);
    return ref ? { title: { id: ref[1]!, ref: ref[2]! } } : null;
  }
  const id = c.entry.kind === "item" ? c.entry.itemId : undefined;
  if (!id) return null;
  if (c.entry.slot === "frame") return { frame: id };
  if (c.entry.slot === "stadium") return { stadium: id };
  return null;
}

/**
 * The one presenter of the server's unlock feed (Season 3, signed in): on Play, Profile, Store and the Collection, and
 * right after a result sheet closes, it claims what the member newly earned and plays it with the shared unlock
 * moment, marking each card seen once its face has been shown. Never while matchmaking or a match is on (whatever the
 * route), and never over another dialog or moment: none is claimed while one shows, and one opening over the moment
 * pauses it (cards already turned are acknowledged; the rest play when it closes). A claim belongs to the account that
 * made it and expires: switching accounts drops the queue; a claim dropped unshown (run out, or a game started) is
 * claimed again once the server releases it.
 */
export function UnlockHost() {
  const pathname = usePathname();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { userId, on, query } = useUnlockPending();
  const immersive = useImmersiveStore((s) => s.count > 0);
  const stage = useGameSessionStore((s) => s.stage);
  const searching = useRankedMatchmakingStore((s) => s.rankedSearching);
  const momentUp = useMomentStore((s) => momentShowing(s));
  const resultUp = useMomentStore(resultShowing);
  const avatar = useAuthStore((s) => s.user?.avatar_customization ?? null) as AvatarCustomization | null;
  const { copy, locale } = useFlairCopy();
  const how = useHow();
  const { set: setLoadout } = useSetIdentityLoadout();

  const inGame = searching || !GAME_IDLE.has(stage);
  const [queue, setQueue] = useState<Held[]>([]);
  /** Turned (and acknowledged) cards whose Equip was still running when a moment paused this one: shown again first. */
  const [resume, setResume] = useState<Held[]>([]);
  const [playing, setPlaying] = useState<Held[] | null>(null);
  const [run, setRun] = useState(0);
  const [afterResult, setAfterResult] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  const [held, setHeld] = useState<string | null>(null);
  /** Equip per event, kept here so a pause or a remount never offers a second write. */
  const [equips, setEquips] = useState<Record<string, EquipState>>({});

  const owner = useRef(userId);
  /** The account a claim is in flight for (a claim for an earlier account never blocks the next one). */
  const claiming = useRef<string | null>(null);
  /** Bumped when a game starts: a claim begun before it is dropped when it lands. */
  const gameEpoch = useRef(0);
  const inGameNow = useRef(inGame);
  const emptyOn = useRef<string | null>(null);
  /**
   * Event ids whose face has been up (in any run): exactly these are acknowledged, and never turned again. One the
   * server hands out again (its /seen was lost) is acknowledged under the new claim instead of played.
   */
  const revealedIds = useRef(new Set<string>());
  /** Acknowledgements sent and not yet answered, and those the server confirmed. */
  const sending = useRef(new Set<string>());
  const confirmed = useRef(new Set<string>());
  const seenRetries = useRef<number[]>([]);
  const equipsNow = useRef<Record<string, EquipState>>({});
  /** Claims dropped unshown, by event id: when the server can hand each out again. */
  const lapsed = useRef(new Map<string, number>());
  /** A claim whose reply never came may hold a batch this host never saw: free again by then. */
  const unknownUntil = useRef<number | null>(null);
  const recheck = useRef<{ timer: number | null; attempt: number }>({ timer: null, attempt: 0 });
  const path = useRef(pathname);
  const live = useRef({ queued: 0, playing: false, waiting: false });
  const resultWasUp = useRef(false);
  useEffect(() => {
    path.current = pathname;
  });

  const clearRecheck = () => {
    if (recheck.current.timer !== null) window.clearTimeout(recheck.current.timer);
    recheck.current = { timer: null, attempt: 0 };
  };
  const clearSeenRetries = () => {
    seenRetries.current.forEach((t) => window.clearTimeout(t));
    seenRetries.current = [];
  };
  const awaitingRelease = () => lapsed.current.size > 0 || unknownUntil.current !== null;
  const setEquip = useCallback((id: string, state: EquipState) => {
    equipsNow.current = { ...equipsNow.current, [id]: state };
    setEquips(equipsNow.current);
  }, []);

  // Another account (or signed out): nothing claimed for the last one is ever shown to this one.
  useEffect(() => {
    if (owner.current === userId) return;
    owner.current = userId;
    claiming.current = null;
    clearRecheck();
    clearSeenRetries();
    lapsed.current = new Map();
    unknownUntil.current = null;
    revealedIds.current = new Set();
    sending.current = new Set();
    confirmed.current = new Set();
    equipsNow.current = {};
    emptyOn.current = null;
    setEquips({});
    setQueue([]);
    setResume([]);
    setPlaying(null);
    setAfterResult(null);
    setHeld(null);
  }, [userId]);

  // Matchmaking or a match began: the result's allowance is over, and any claim still in flight is stale.
  useEffect(() => {
    inGameNow.current = inGame;
    if (!inGame) return;
    gameEpoch.current += 1;
    setAfterResult(null);
  }, [inGame]);

  useEffect(() => () => {
    clearRecheck();
    clearSeenRetries();
  }, []);

  // A new screen: the result allowance and a dismissal's hold end there.
  useEffect(() => {
    setAfterResult((r) => (r === pathname ? r : null));
    setHeld((h) => (h === pathname ? h : null));
    emptyOn.current = null;
  }, [pathname]);

  const place = on && !immersive && !inGame && (isIdleRoute(pathname) || afterResult === pathname) && held !== pathname;

  // Entering an idle screen: ask how many wait (cheap) before claiming.
  useEffect(() => {
    if (on && isIdleRoute(pathname)) void queryClient.invalidateQueries({ queryKey: unlockPendingKey(userId) });
  }, [on, pathname, userId, queryClient]);

  /**
   * Asks for the waiting count again once the claims dropped unshown are the server's again; while it still says none,
   * a few more times with backoff. Each answer with something waiting lets this screen claim again.
   */
  const scheduleRecheck = useCallback(() => {
    if (recheck.current.timer !== null) window.clearTimeout(recheck.current.timer);
    recheck.current.timer = null;
    const attempt = recheck.current.attempt;
    if (!awaitingRelease() || attempt >= RECHECK_BACKOFF_MS.length) return;
    const me = owner.current;
    const at = Math.max(unknownUntil.current ?? 0, ...lapsed.current.values()) + RECHECK_BACKOFF_MS[attempt]!;
    recheck.current.timer = window.setTimeout(async () => {
      recheck.current = { timer: null, attempt: attempt + 1 };
      if (owner.current !== me || !me) return;
      emptyOn.current = null;
      await queryClient.invalidateQueries({ queryKey: unlockPendingKey(me) });
      if (owner.current !== me || !awaitingRelease()) return;
      const pending = queryClient.getQueryData<{ enabled: boolean; count: number }>(unlockPendingKey(me));
      if (!pending?.enabled || pending.count === 0) scheduleRecheck();
    }, Math.max(0, at - Date.now()));
  }, [queryClient]);

  const markLapsed = useCallback((list: Held[]) => {
    const fresh = list.filter((h) => !confirmed.current.has(h.event.id));
    if (fresh.length === 0) return;
    for (const h of fresh) lapsed.current.set(h.event.id, Math.max(h.releaseAt, lapsed.current.get(h.event.id) ?? 0));
    recheck.current.attempt = 0;
    scheduleRecheck();
  }, [scheduleRecheck]);

  // Back to this tab: a claim dropped unshown may be free again (the backoff has given up by then, or not).
  useEffect(() => {
    if (!on) return;
    const onFocus = () => {
      if (!awaitingRelease() || !owner.current) return;
      emptyOn.current = null;
      void queryClient.invalidateQueries({ queryKey: unlockPendingKey(owner.current) });
    };
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [on, queryClient]);

  /**
   * Tells the server these turned cards were seen, under the claim that holds them, the moment they turn. Unanswered:
   * sent again while that lease may hold, then left to the server, which hands them out again (acknowledged then under
   * the new claim, never played again).
   */
  const ack = useCallback((items: Held[]) => {
    const me = owner.current;
    const key = (h: Held) => `${h.token}|${h.event.id}`;
    const fresh = items.filter((h) => revealedIds.current.has(h.event.id) && !confirmed.current.has(h.event.id) && !sending.current.has(key(h)));
    if (fresh.length === 0 || !me) return;
    fresh.forEach((h) => sending.current.add(key(h)));
    setQueue((q) => q.filter((h) => !fresh.some((f) => f.event.id === h.event.id)));
    const send = (token: string, list: Held[], attempt: number) => {
      void markUnlocksSeen(me, token, list.map((h) => h.event.id)).then((res) => {
        if (owner.current !== me) return;
        if (res.ok && res.seen >= list.length) {
          list.forEach((h) => {
            sending.current.delete(key(h));
            confirmed.current.add(h.event.id);
          });
          return;
        }
        const wait = !res.ok && res.retry ? SEEN_RETRY_MS[attempt] : undefined;
        if (wait !== undefined && Date.now() + wait < Math.min(...list.map((h) => h.releaseAt))) {
          seenRetries.current.push(window.setTimeout(() => send(token, list, attempt + 1), wait));
          return;
        }
        list.forEach((h) => sending.current.delete(key(h)));
        // Not all marked (the lease ran out, or no answer at all): they come back with a later claim.
        if (res.ok || res.retry) markLapsed(list);
      });
    };
    const byToken = new Map<string, Held[]>();
    for (const h of fresh) byToken.set(h.token, [...(byToken.get(h.token) ?? []), h]);
    for (const [token, list] of byToken) send(token, list, 0);
  }, [markLapsed]);

  const feedOff = query.data?.enabled === false;
  const pull = useCallback(async () => {
    // Claiming under a moment would hold the claim's lease while nothing can show it.
    if (!on || !userId || feedOff || inGameNow.current || claiming.current === userId || blockedNow()) return;
    const me = userId;
    const epoch = gameEpoch.current;
    claiming.current = me;
    try {
      const sentAt = Date.now();
      const claim = await claimUnlocks(me);
      // The server stamps the lease before it replies: free again by the reply plus the lease, whatever the clocks say.
      const releaseAt = Date.now() + claim.expiresInMs + RELEASE_MARGIN_MS;
      if (owner.current !== me) return;
      if (claim.uncertain) {
        // It may have claimed a batch it never told us about: the server frees that a full lease from now.
        unknownUntil.current = Math.max(unknownUntil.current ?? 0, Date.now() + CLAIM_LEASE_MS + RELEASE_MARGIN_MS);
        emptyOn.current = path.current;
        recheck.current.attempt = 0;
        scheduleRecheck();
        return;
      }
      if (unknownUntil.current !== null && Date.now() >= unknownUntil.current) unknownUntil.current = null;
      const token = claim.claimToken;
      const held: Held[] = token
        // The server lease started no earlier than the request left: played until then, not from the reply.
        ? claim.events.map((event) => ({ event, token, deadline: sentAt + claim.expiresInMs - EXPIRY_MARGIN_MS, releaseAt }))
        : [];
      for (const h of held) lapsed.current.delete(h.event.id);
      const again = held.filter((h) => revealedIds.current.has(h.event.id));
      again.forEach((h) => confirmed.current.delete(h.event.id));
      ack(again);
      const got = held.filter((h) => !revealedIds.current.has(h.event.id));
      // A game started meanwhile: dropped unshown, and asked for again once the server frees it.
      if (gameEpoch.current !== epoch || inGameNow.current) {
        markLapsed(got);
        return;
      }
      if (got.length === 0) {
        emptyOn.current = path.current;
        // Still holding some that lapsed here: the server frees them later.
        if (awaitingRelease() && recheck.current.timer === null) scheduleRecheck();
        return;
      }
      setQueue((q) => [...q, ...got.filter((h) => !q.some((x) => x.event.id === h.event.id))]);
    } finally {
      if (claiming.current === me) claiming.current = null;
      if (owner.current === me) void queryClient.invalidateQueries({ queryKey: unlockPendingKey(me) });
    }
  }, [on, feedOff, userId, queryClient, markLapsed, scheduleRecheck, ack]);

  // A result sheet closing opens this screen to the moment once.
  useEffect(() => {
    const closed = resultWasUp.current && !resultUp;
    resultWasUp.current = resultUp;
    if (!on || !closed || inGameNow.current) return;
    setAfterResult(path.current);
    emptyOn.current = null;
    // The count may predate this finish; fresh, it lets a claim blocked by another dialog follow when that closes.
    void queryClient.invalidateQueries({ queryKey: unlockPendingKey(userId) });
    void pull();
  }, [on, resultUp, pull, queryClient, userId]);

  // While something waits (queued, or unclaimed behind a dialog), look again for the dialog closing and for expiry.
  useEffect(() => {
    if (!on) return;
    const id = window.setInterval(() => {
      if ((live.current.queued > 0 || live.current.waiting) && !live.current.playing) setTick((n) => n + 1);
    }, WATCH_MS);
    return () => window.clearInterval(id);
  }, [on]);

  const waiting = query.data?.enabled ? query.data.count : 0;
  useEffect(() => {
    live.current = { queued: queue.length + resume.length, playing: !!playing, waiting: waiting > 0 && place && emptyOn.current !== pathname };
  });
  useEffect(() => {
    if (!place || momentUp || playing || queue.length > 0 || waiting === 0 || emptyOn.current === pathname) return;
    void pull();
  }, [place, momentUp, playing, queue.length, waiting, pathname, pull, tick]);

  useEffect(() => {
    if (playing && (!place || momentUp)) {
      // A game started, another screen, or a moment opened over it: stop. Cards already turned count as seen now
      // (never turned again); one whose Equip is still running comes back face up, the unturned ones play next time.
        const turned = playing.filter((h) => revealedIds.current.has(h.event.id));
      ack(turned);
      setResume(turned.filter((h) => equipsNow.current[h.event.id] === "busy"));
      setPlaying(null);
      return;
    }
    if (playing || !place || (queue.length === 0 && resume.length === 0)) return;
    const now = Date.now();
    const fresh = queue.filter((h) => h.deadline > now);
    if (fresh.length < queue.length) {
      // Run out here: another device may hold it now. Dropped unshown, and asked for again once the server frees it.
      setQueue(fresh);
      markLapsed(queue.filter((h) => h.deadline <= now));
      return;
    }
    if (momentUp || blockedNow()) return;
    setPlaying([...resume, ...queue.filter((h) => !resume.some((r) => r.event.id === h.event.id))]);
    setResume([]);
    setRun((n) => n + 1);
  }, [place, momentUp, playing, queue, resume, tick, ack, markLapsed]);

  const onRevealed = useCallback((index: number) => {
    const item = playing?.[index];
    if (!item) return;
    revealedIds.current.add(item.event.id);
    ack([item]);
  }, [playing, ack]);

  const close = useCallback(() => {
    const list = playing ?? [];
    // Only cards that were face up count as seen (a card skipped past stays unseen and comes back later).
    const revealed = list.filter((h) => revealedIds.current.has(h.event.id));
    ack(revealed);
    if (revealed.length < list.length) setHeld(path.current);
    setPlaying(null);
    setAfterResult(null);
    void queryClient.invalidateQueries({ queryKey: ["profile-s3"] });
    void queryClient.invalidateQueries({ queryKey: ["badges"] });
  }, [playing, ack, queryClient]);

  // The claim runs out mid-moment: stop there; the cards not yet seen go back to the server's pool.
  useEffect(() => {
    const open = (playing ?? []).filter((h) => !revealedIds.current.has(h.event.id));
    if (open.length === 0) return;
    const first = Math.min(...open.map((h) => h.deadline));
    let id: number;
    const checkExpiry = () => {
      const pending = open.filter((h) => !revealedIds.current.has(h.event.id));
      if (pending.length === 0) return;
      const now = Date.now();
      const expired = pending.filter((h) => h.deadline <= now);
      if (expired.length === 0) {
        // Timers can wake just before the wall-clock deadline, or the earliest card may have
        // been revealed. Keep watching the next unseen card until its claim actually expires.
        id = window.setTimeout(checkExpiry, Math.min(...pending.map((h) => h.deadline)) - now);
        return;
      }
      setPlaying(null);
      setQueue((q) => q.filter((h) => h.deadline > now));
      markLapsed(expired);
    };
    id = window.setTimeout(checkExpiry, Math.max(0, first - Date.now()));
    return () => window.clearTimeout(id);
  }, [playing, markLapsed]);

  /** The event behind each card the moment hands back (for its Equip). */
  const eventOf = useRef(new WeakMap<Collectible, string>());
  const items = useMemo<UnlockItem[]>(() => (playing ?? []).map(({ event: e }) => {
    const item = toCollectible(e.entry, null, entryName(e.entry, copy, locale));
    eventOf.current.set(item, e.id);
    const gradeUp = e.kind === "badge" && (e.display.grade ?? 1) > 1;
    // Turned already: shown again after a pause, face up.
    return { item, how: how(item), faceUp: revealedIds.current.has(e.id), ...(gradeUp ? { kicker: copy.ui.gradeUp } : {}) };
  }), [playing, copy, locale, how]);
  const queueShown = useMemo(() => items.map((it) => ({ ...it, equip: equips[eventOf.current.get(it.item) ?? ""] ?? "idle" })), [items, equips]);

  const equip = useCallback(async (c: Collectible) => {
    const id = eventOf.current.get(c);
    const change = loadoutChangeFor(c);
    const me = owner.current;
    // One write per card: a pause and resume, or a second tap, never sends another while one runs or after it landed.
    if (!id || !change || !me || (equipsNow.current[id] ?? "idle") !== "idle") return false;
    setEquip(id, "busy");
    const result = await setLoadout(change, me);
    if (owner.current !== me) return false;
    setEquip(id, result.ok ? "done" : "idle");
    return result.ok;
  }, [setLoadout, setEquip]);

  if (!playing || items.length === 0) return null;
  return (
    <UnlockMoment
      key={`unlocks-${run}`}
      queue={queueShown}
      owner={avatar}
      layer="unlock"
      onRevealed={onRevealed}
      onDone={close}
      onSee={() => {
        close();
        router.push("/profile?tab=collection");
      }}
      canEquip={(c) => loadoutChangeFor(c) !== null}
      onEquip={equip}
    />
  );
}
