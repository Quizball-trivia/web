"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";

import { toCollectible, type Collectible } from "@/features/collection-layouts/model";
import { useHow } from "@/features/collection-layouts/shared";
import { useSetIdentityLoadout } from "@/features/flair/api";
import { useFlairCopy } from "@/features/flair/copy";
import { entryName } from "@/features/profile/season3/collection/entry";
import { useAuthStore } from "@/stores/auth.store";
import { useGameSessionStore } from "@/stores/gameSession.store";
import { useImmersiveStore } from "@/stores/immersive.store";
import { useRankedMatchmakingStore } from "@/stores/rankedMatchmaking.store";
import type { AvatarCustomization } from "@/types/game";
import type { GameStage } from "@/types/game.runtime";
import { UnlockMoment, type UnlockItem } from "./UnlockMoment";
import { claimUnlocks, markUnlocksSeen, type UnlockEvent } from "./unlocks.api";
import { isIdleRoute } from "./unlockRoutes";
import { unlockPendingKey, useUnlockPending } from "./useUnlockFeed";

/** A revealed card counts as seen once it has been face up this long (or when the moment closes over it). */
export const SEEN_AFTER_MS = 1_000;
/** How often the host looks for a result sheet closing and for another dialog to finish. */
const WATCH_MS = 1_000;
/** A claim is given up this long before the server would hand it to another device. */
const EXPIRY_MARGIN_MS = 5_000;

/** Between games (no matchmaking, no match on screen): the only stages the moment may open in. */
const GAME_IDLE: ReadonlySet<GameStage> = new Set(["idle", "finalResults"]);

/** One claimed unlock: the claim's token proves it to /seen; past `deadline` it may belong to another device. */
interface Held { event: UnlockEvent; token: string; deadline: number }

const sheetOpen = () => !!document.querySelector("[data-reward-sheet]");
/** Another modal (a crate reveal, the pass, a streak moment, a sheet) is up: wait for it. */
const otherModalOpen = () => sheetOpen() || !!document.querySelector("[aria-modal='true']");

/**
 * The one presenter of the server's unlock feed (Season 3, signed in): on Play, Profile, Store and the Collection, and
 * right after a result sheet closes, it claims what the member newly earned and plays it with the shared unlock
 * moment, marking each card seen once its face has been shown. Never while matchmaking or a match is on (whatever the
 * route), and never over another dialog. A claim belongs to the account that made it and expires: switching accounts
 * drops the queue, and an expired claim is dropped unplayed (the server hands it out again).
 */
export function UnlockHost() {
  const pathname = usePathname();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { userId, on, query } = useUnlockPending();
  const immersive = useImmersiveStore((s) => s.count > 0);
  const stage = useGameSessionStore((s) => s.stage);
  const searching = useRankedMatchmakingStore((s) => s.rankedSearching);
  const avatar = useAuthStore((s) => s.user?.avatar_customization ?? null) as AvatarCustomization | null;
  const { copy, locale } = useFlairCopy();
  const how = useHow();
  const { set: setLoadout } = useSetIdentityLoadout();

  const inGame = searching || !GAME_IDLE.has(stage);
  const [queue, setQueue] = useState<Held[]>([]);
  const [playing, setPlaying] = useState<Held[] | null>(null);
  const [run, setRun] = useState(0);
  const [afterResult, setAfterResult] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  const [held, setHeld] = useState<string | null>(null);

  const owner = useRef(userId);
  /** The account a claim is in flight for (a claim for an earlier account never blocks the next one). */
  const claiming = useRef<string | null>(null);
  /** Bumped when a game starts: a claim begun before it is dropped when it lands. */
  const gameEpoch = useRef(0);
  const inGameNow = useRef(inGame);
  const emptyOn = useRef<string | null>(null);
  /** Event ids whose face was up in the moment playing now: exactly these may be acknowledged. */
  const revealedIds = useRef(new Set<string>());
  const acked = useRef(new Set<string>());
  const timers = useRef<number[]>([]);
  const path = useRef(pathname);
  const live = useRef({ queued: 0, playing: false });
  useEffect(() => {
    path.current = pathname;
    live.current = { queued: queue.length, playing: !!playing };
  });

  const clearTimers = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  };

  // Another account (or signed out): nothing claimed for the last one is ever shown to this one.
  useEffect(() => {
    if (owner.current === userId) return;
    owner.current = userId;
    claiming.current = null;
    clearTimers();
    acked.current = new Set();
    emptyOn.current = null;
    setQueue([]);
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

  useEffect(() => () => clearTimers(), []);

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

  const feedOff = query.data?.enabled === false;
  const pull = useCallback(async () => {
    if (!on || !userId || feedOff || inGameNow.current || claiming.current === userId) return;
    const me = userId;
    const epoch = gameEpoch.current;
    claiming.current = me;
    try {
      const sentAt = Date.now();
      const claim = await claimUnlocks(me);
      // Another account, or a game started meanwhile: dropped (claimed but unseen, handed out again later).
      if (owner.current !== me || gameEpoch.current !== epoch || inGameNow.current) return;
      if (claim.events.length === 0 || !claim.claimToken) {
        emptyOn.current = path.current;
        return;
      }
      const token = claim.claimToken;
      // The server lease started no earlier than the request left: count from then, not from the reply.
      const deadline = sentAt + claim.expiresInMs - EXPIRY_MARGIN_MS;
      setQueue((q) => [
        ...q,
        ...claim.events.filter((e) => !acked.current.has(e.id) && !q.some((x) => x.event.id === e.id)).map((event) => ({ event, token, deadline })),
      ]);
    } finally {
      if (claiming.current === me) claiming.current = null;
      if (owner.current === me) void queryClient.invalidateQueries({ queryKey: unlockPendingKey(me) });
    }
  }, [on, feedOff, userId, queryClient]);

  // A result sheet closing opens this screen to the moment once; while queued, recheck blocked dialogs and expiry.
  useEffect(() => {
    if (!on) return;
    let wasOpen = sheetOpen();
    const id = window.setInterval(() => {
      const open = sheetOpen();
      if (wasOpen && !open && !inGameNow.current) {
        setAfterResult(path.current);
        emptyOn.current = null;
        void pull();
      }
      wasOpen = open;
      if (live.current.queued > 0 && !live.current.playing) setTick((n) => n + 1);
    }, WATCH_MS);
    return () => window.clearInterval(id);
  }, [on, pull]);

  const waiting = query.data?.enabled ? query.data.count : 0;
  useEffect(() => {
    if (!place || playing || queue.length > 0 || waiting === 0 || emptyOn.current === pathname) return;
    void pull();
  }, [place, playing, queue.length, waiting, pathname, pull]);

  const ack = useCallback((items: Held[]) => {
    const fresh = items.filter((h) => !acked.current.has(h.event.id));
    if (fresh.length === 0 || !owner.current) return;
    fresh.forEach((h) => acked.current.add(h.event.id));
    setQueue((q) => q.filter((h) => !fresh.some((f) => f.event.id === h.event.id)));
    const byToken = new Map<string, string[]>();
    for (const h of fresh) byToken.set(h.token, [...(byToken.get(h.token) ?? []), h.event.id]);
    for (const [token, ids] of byToken) void markUnlocksSeen(owner.current, token, ids);
  }, []);

  useEffect(() => {
    if (playing && !place) {
      // A game started (or another screen): stop; what was not revealed yet waits for the next idle screen.
      clearTimers();
      setPlaying(null);
      return;
    }
    if (playing || !place || queue.length === 0) return;
    // An expired claim may be another device's now: dropped unplayed (the server hands it out again).
    const now = Date.now();
    const fresh = queue.filter((h) => h.deadline > now);
    if (fresh.length < queue.length) {
      setQueue(fresh);
      return;
    }
    if (otherModalOpen()) return;
    revealedIds.current = new Set();
    setPlaying(queue);
    setRun((n) => n + 1);
  }, [place, playing, queue, tick]);

  const onRevealed = useCallback((index: number) => {
    const item = playing?.[index];
    if (!item) return;
    revealedIds.current.add(item.event.id);
    if (item.deadline <= Date.now()) return;
    timers.current.push(window.setTimeout(() => ack([item]), SEEN_AFTER_MS));
  }, [playing, ack]);

  const close = useCallback(() => {
    clearTimers();
    const list = playing ?? [];
    // Only cards that were face up count as seen (a card skipped past stays unseen and comes back later), and only
    // while this device's claim still holds them.
    const revealed = list.filter((h) => revealedIds.current.has(h.event.id));
    ack(revealed.filter((h) => h.deadline > Date.now()));
    if (revealed.length < list.length) setHeld(path.current);
    setPlaying(null);
    setAfterResult(null);
    void queryClient.invalidateQueries({ queryKey: ["profile-s3"] });
    void queryClient.invalidateQueries({ queryKey: ["badges"] });
  }, [playing, ack, queryClient]);

  // The claim runs out mid-moment: stop there; the cards not yet seen go back to the server's pool.
  useEffect(() => {
    if (!playing || playing.length === 0) return;
    const first = Math.min(...playing.map((h) => h.deadline));
    const id = window.setTimeout(() => {
      clearTimers();
      setPlaying(null);
      setQueue((q) => q.filter((h) => h.deadline > Date.now()));
    }, Math.max(0, first - Date.now()));
    return () => window.clearTimeout(id);
  }, [playing]);

  const items = useMemo<UnlockItem[]>(() => (playing ?? []).map(({ event: e }) => {
    const item = toCollectible(e.entry, null, entryName(e.entry, copy, locale));
    const gradeUp = e.kind === "badge" && (e.display.grade ?? 1) > 1;
    return { item, how: how(item), ...(gradeUp ? { kicker: copy.ui.gradeUp } : {}) };
  }), [playing, copy, locale, how]);

  const equip = useCallback(async (c: Collectible) => {
    const ref = /^t:([^|]+)\|(.+)$/.exec(c.key);
    if (!ref) return false;
    return (await setLoadout({ title: { id: ref[1]!, ref: ref[2]! } })).ok;
  }, [setLoadout]);

  if (!playing || items.length === 0) return null;
  return (
    <UnlockMoment
      key={`unlocks-${run}`}
      queue={items}
      owner={avatar}
      onRevealed={onRevealed}
      onDone={close}
      onSee={() => {
        close();
        router.push("/profile?tab=collection");
      }}
      canEquip={(c) => c.entry.kind === "title"}
      onEquip={equip}
    />
  );
}
