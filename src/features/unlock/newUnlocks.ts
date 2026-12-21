"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { create } from "zustand";

import { usePageVisible } from "@/features/streaks/usePageVisible";
import { useAuthStore } from "@/stores/auth.store";
import { claimUnlocks, markUnlocksSeen } from "./unlocks.api";
import { isIdleRoute } from "./unlockRoutes";
import { unlockPendingKey, useUnlockPending } from "./useUnlockFeed";

/**
 * Owner 12-21: no unlock moment. What the member newly earned shows as a red dot on Profile, and as a "New" tag on
 * those pieces once their Collection is opened (for the rest of this page session).
 */
interface NewUnlocks {
  owner: string | null;
  keys: ReadonlySet<string>;
  add: (owner: string, keys: readonly string[]) => void;
}

export const useNewUnlocksStore = create<NewUnlocks>((set) => ({
  owner: null,
  keys: new Set(),
  add: (owner, keys) => set((s) => ({ owner, keys: new Set([...(s.owner === owner ? s.keys : []), ...keys]) })),
}));

const viewerId = () => {
  const auth = useAuthStore.getState();
  return auth.status === "authenticated" ? auth.user?.id ?? null : null;
};

/** Unseen unlocks wait on the server. */
export function useHasNewUnlocks(): boolean {
  const { on, query } = useUnlockPending();
  return on && !!query.data?.enabled && query.data.count > 0;
}

/** Mounted once in the shell: the count is read again on every browsing screen (unlocks also come from outside a game). */
export function useRefreshNewUnlocksOnBrowse(): void {
  const pathname = usePathname();
  const { userId, on } = useUnlockPending();
  const queryClient = useQueryClient();
  const idle = isIdleRoute(pathname);
  useEffect(() => {
    if (on && userId && idle) void queryClient.invalidateQueries({ queryKey: unlockPendingKey(userId) });
  }, [pathname, idle, on, userId, queryClient]);
}

export function useNewKeys(): ReadonlySet<string> {
  const viewer = useAuthStore((s) => (s.status === "authenticated" ? s.user?.id ?? null : null));
  const owner = useNewUnlocksStore((s) => s.owner);
  const keys = useNewUnlocksStore((s) => s.keys);
  return viewer !== null && owner === viewer ? keys : EMPTY;
}
const EMPTY: ReadonlySet<string> = new Set();

const BATCH = 20;
/** A safety stop for one run (1,000 unlocks); the next run carries on. */
const MAX_ROUNDS = 50;
/** The server's claim lease (STALE_CLAIM_MS): rows a lost claim or a failed /seen holds are counted again after it. */
const LEASE_MS = 2 * 60_000;
/** The server caches a Collection read this long: what was just earned may still read as locked until it passes. */
const COLLECTION_CACHE_MS = 10_000;
/** An account's finished run starts again only after this, so a count that stays up cannot spin the loop. */
const RESTART_AFTER_MS = 10_000;
/** A run the server failed (no answer, refused, /seen failed) waits out the lease before it is tried again. */
const HOLD_AFTER_FAILURE_MS = LEASE_MS + 5_000;

let running: { user: string } | null = null;
const nextRunAt = new Map<string, number>();
/** Tests only: no run in progress, none just finished. */
export function resetNewUnlockRuns(): void {
  running = null;
  nextRunAt.clear();
}

/**
 * While the member's own Collection is on screen (loaded, tab in front): the count is read fresh, then everything
 * waiting is claimed, tagged "New" and marked seen, which clears the dot. Leaving the Collection stops the run; a batch
 * claimed as it closed is left to its lease. A claim with no answer or a /seen that fails stops it too; the count is
 * read again once the server's lease has run out.
 */
export function useTakeNewUnlocks(active: boolean): void {
  const { userId, on, query } = useUnlockPending();
  const queryClient = useQueryClient();
  const visible = usePageVisible();
  const live = on && active && visible && !!userId;
  const liveRef = useRef(live);
  useEffect(() => {
    liveRef.current = live;
    return () => {
      liveRef.current = false;
    };
  }, [live]);

  useEffect(() => {
    if (live && userId) void queryClient.invalidateQueries({ queryKey: unlockPendingKey(userId) });
  }, [live, userId, queryClient]);

  const waiting = live && !!query.data?.enabled && query.data.count > 0;
  const countedAt = query.dataUpdatedAt;
  useEffect(() => {
    if (!waiting || !userId || running?.user === userId) return;
    const wait = (nextRunAt.get(userId) ?? 0) - Date.now();
    if (wait > 0) {
      const again = window.setTimeout(() => void queryClient.invalidateQueries({ queryKey: unlockPendingKey(userId) }), wait);
      return () => window.clearTimeout(again);
    }
    const run = { user: userId };
    running = run;
    const mine = () => running === run && liveRef.current && viewerId() === userId;
    let stuck = false;
    let failed = false;
    let took = 0;
    void (async () => {
      try {
        for (let round = 0; round < MAX_ROUNDS; round++) {
          if (!mine()) return;
          const claim = await claimUnlocks(userId, BATCH);
          if (claim.uncertain) { stuck = failed = true; return; }
          if (!claim.enabled) { failed = true; return; }
          if (!claim.claimToken || claim.events.length === 0) return;
          if (!mine()) { stuck = true; return; }
          useNewUnlocksStore.getState().add(userId, claim.events.map((e) => e.entry.key));
          took += claim.events.length;
          const ids = claim.events.map((e) => e.id);
          let seen = await markUnlocksSeen(userId, claim.claimToken, ids);
          if (!seen.ok && seen.retry) seen = await markUnlocksSeen(userId, claim.claimToken, ids);
          if (!seen.ok) { stuck = failed = true; return; }
        }
      } finally {
        if (running === run) running = null;
        nextRunAt.set(userId, Date.now() + (failed ? HOLD_AFTER_FAILURE_MS : RESTART_AFTER_MS));
        void queryClient.invalidateQueries({ queryKey: unlockPendingKey(userId) });
        if (took > 0) {
          // Seen badges clear the cabinet's marker; the Collection reads what was just earned as owned (again once the
          // server's own short cache has passed).
          void queryClient.invalidateQueries({ queryKey: ["badges"] });
          void queryClient.invalidateQueries({ queryKey: ["profile-s3"] });
          window.setTimeout(() => void queryClient.invalidateQueries({ queryKey: ["profile-s3"] }), COLLECTION_CACHE_MS + 1_000);
        }
        if (stuck) window.setTimeout(() => void queryClient.invalidateQueries({ queryKey: unlockPendingKey(userId) }), LEASE_MS + 5_000);
      }
    })();
  }, [waiting, countedAt, userId, queryClient]);
}

/** The dotted Profile links: open the own Collection, also when the profile is already on screen. */
const OPEN_COLLECTION = "quizball:open-collection";
export function openOwnCollection(): void {
  window.dispatchEvent(new Event(OPEN_COLLECTION));
}
export function useOpenCollectionRequest(enabled: boolean, open: () => void): void {
  const openRef = useRef(open);
  useEffect(() => {
    openRef.current = open;
  }, [open]);
  useEffect(() => {
    if (!enabled) return;
    const onOpen = () => openRef.current();
    window.addEventListener(OPEN_COLLECTION, onOpen);
    return () => window.removeEventListener(OPEN_COLLECTION, onOpen);
  }, [enabled]);
}
