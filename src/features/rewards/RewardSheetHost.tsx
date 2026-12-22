"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence } from "motion/react";
import { CancelledError, useQueryClient } from "@tanstack/react-query";
import { getSocket } from "@/lib/realtime/socket-client";
import { OWN_BEST_RANK_KEY } from "@/features/profile/season3/ownBestRankKey";
import { useAuthStore } from "@/stores/auth.store";
import { FINISH_EVENT } from "./finishEvents";
import { ACCOUNT_MISMATCH, fetchRewards, reportTimeZone, type FinishKey } from "./rewards.api";
import { REWARDS_QUERY_KEY, rewardsQuery, rewardsQueryKey } from "./useRewards";
import { useRewardOpening } from "./useRewardOpening";
import { doneWaiting, dropWaitingOf, keepWaiting, waitingRewards } from "./waitingRewards";
import { StreakMoment, type StreakMomentData } from "@/features/streaks/StreakMoment";
import { markSeen, momentForFinish, seen } from "@/features/streaks/streakMoments";
import { unlockPendingKey } from "@/features/unlock/useUnlockFeed";
import { usePageVisible } from "@/features/streaks/usePageVisible";

/** Ask again while a finish is still being counted (a ranked settlement, a match persisted after its end). */
const RETRY_MS = [0, 800, 1_500, 2_500, 4_000, 6_000];
/** Let the game's own result land first. */
const SHOW_AFTER_MS = 900;
const ZONE_SYNC_KEY = "quizball:rewards:zone-sync";

function browserZone(): string | null {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || null;
  } catch {
    return null;
  }
}

const signedInAccount = () => {
  const auth = useAuthStore.getState();
  return auth.status === "authenticated" ? auth.user?.id : undefined;
};

/**
 * Mounted once (Season 3 only): hears finishes (API clients, ranked / Tic Tac Toe / Auction socket results), asks the
 * server what each counted for, and plays the streak animation when one extended the streak (owner 12-21: the only thing
 * after a game; no reward window, card moment or sign-up tray). Waits until the player has left the result for a browsing
 * screen (useRewardOpening). One not played yet survives a reload. Also reports the browser's zone, once a session.
 */
export function RewardSheetHost() {
  const authStatus = useAuthStore((state) => state.status);
  const viewer = useAuthStore((state) => (state.status === "authenticated" ? state.user?.id ?? null : null));
  const queryClient = useQueryClient();
  // One at a time. Each is the account's that finished it: a sign-out or another account clears the rest.
  const [queue, setQueue] = useState<Array<{ owner: string; key: FinishKey; seenKey: string; moment: StreakMomentData }>>([]);
  const entry = queue.find((e) => e.owner === viewer) ?? null;
  const shown = useRef(new Set<string>());
  const alive = useRef(true);
  // Bumped on every sign-in change: a look-up begun before it is dropped, even when the same account is back.
  const session = useRef(0);
  const active = authStatus === "authenticated";

  useEffect(() => {
    alive.current = true;
    const idOf = (s: ReturnType<typeof useAuthStore.getState>) => (s.status === "authenticated" ? s.user?.id ?? null : null);
    const stop = useAuthStore.subscribe((now, before) => {
      if (idOf(now) !== idOf(before)) session.current += 1;
    });
    return () => {
      alive.current = false;
      stop();
    };
  }, []);

  const [queueViewer, setQueueViewer] = useState(viewer);
  if (queueViewer !== viewer) {
    setQueueViewer(viewer);
    setQueue((list) => list.filter((e) => e.owner === viewer));
  }

  /** `owner`: the account signed in when the finish was heard; every retry and the result stay that account's. */
  const lookUp = useCallback(async (key: FinishKey, owner: string | undefined) => {
    if (!owner) return;
    if (key.source === "sky_shot") void queryClient.invalidateQueries({ queryKey: ["sky-shot"] });
    const id = `${owner}:${key.source}:${key.ref}`;
    if (shown.current.has(id)) return;
    shown.current.add(id);
    keepWaiting({ owner, ...key });
    const began = session.current;
    const current = () => alive.current && session.current === began && signedInAccount() === owner;
    // Kept for the next page load only when the server could not be asked; a finish that counted for nothing is done.
    let unanswered = false;
    for (const [i, wait] of RETRY_MS.entries()) {
      await new Promise((resolve) => setTimeout(resolve, i === 0 ? SHOW_AFTER_MS : wait));
      if (!current()) return;
      let state: Awaited<ReturnType<typeof fetchRewards>>;
      try {
        state = await fetchRewards(key, owner);
        unanswered = false;
      } catch {
        unanswered = true;
        continue;
      }
      if (!state || state === ACCOUNT_MISMATCH) return doneWaiting({ owner, ...key });
      if (!current()) return;
      if (state.finish) {
        // A read begun before this finish must not land on top of it. Not awaited: whoever was reading finds this state.
        void queryClient.cancelQueries({ queryKey: rewardsQueryKey(owner), exact: true });
        queryClient.setQueryData(rewardsQueryKey(owner), { ...state, finish: null });
        // What this finish unlocked shows as the "New" dot on Profile.
        void queryClient.invalidateQueries({ queryKey: unlockPendingKey(owner) });
        const seenKey = `finish:${state.finish.source}:${state.finish.ref}`;
        const found = seen(seenKey) ? null : momentForFinish(state);
        // The day's coins and their ladder belong to Longshot's own moment; here (missed there) it is the animation.
        const moment = found ? { ...found, pay: null } : null;
        if (!moment) return doneWaiting({ owner, ...key });
        setQueue((list) => [...list, { owner, key, seenKey, moment }]);
        return;
      }
    }
    if (!unanswered) doneWaiting({ owner, ...key });
  }, [queryClient]);

  useEffect(() => {
    if (!active) return;
    const onFinish = (event: Event) => {
      const key = (event as CustomEvent<FinishKey>).detail;
      if (key?.source && key.ref) void lookUp(key, signedInAccount());
    };
    window.addEventListener(FINISH_EVENT, onFinish);
    const socket = getSocket();
    const onRank = (p: { source: string; matchId: string; state: string }) => {
      if (p.state !== "settled") return;
      // The header's best Elo, even when the result screen is already gone.
      void queryClient.invalidateQueries({ queryKey: OWN_BEST_RANK_KEY });
      void lookUp({ source: `rank:${p.source}`, ref: p.matchId }, signedInAccount());
    };
    const onGrid = (p: { matchId: string }) => void lookUp({ source: "ttt", ref: p.matchId }, signedInAccount());
    const onAuction = (p: { matchId: string }) => void lookUp({ source: "auction", ref: p.matchId }, signedInAccount());
    socket.on("rank:result", onRank);
    socket.on("grid:completed", onGrid);
    socket.on("auction:match_finished", onAuction);
    return () => {
      window.removeEventListener(FINISH_EVENT, onFinish);
      socket.off("rank:result", onRank);
      socket.off("grid:completed", onGrid);
      socket.off("auction:match_finished", onAuction);
    };
  }, [active, lookUp, queryClient]);

  // Not played before a reload: asked for again. Another account or a sign-out: the last one's are dropped for good.
  const lastOwner = useRef<string | null>(null);
  useEffect(() => {
    if (!viewer && authStatus === "loading") return;
    if (lastOwner.current && lastOwner.current !== viewer) dropWaitingOf(lastOwner.current);
    lastOwner.current = viewer;
    if (!viewer) return;
    // Finishes a guest left waiting under an older build (the sign-up tray is gone): nothing will show them.
    dropWaitingOf("guest");
    const restore = window.setTimeout(() => {
      for (const { owner, source, ref } of waitingRewards()) if (owner === viewer) void lookUp({ source, ref }, owner);
    }, 0);
    return () => window.clearTimeout(restore);
  }, [viewer, authStatus, lookUp]);

  useEffect(() => {
    if (!active) return;
    try {
      if (sessionStorage.getItem(ZONE_SYNC_KEY)) return;
    } catch { /* storage blocked: sync anyway */ }
    const zone = browserZone();
    if (!zone) return;
    const owner = signedInAccount();
    if (!owner) return;
    const read = () => queryClient.fetchQuery(rewardsQuery(owner));
    // A finish landing meanwhile cancels the read and leaves its own answer.
    void read().catch((error) => (error instanceof CancelledError ? read() : Promise.reject(error))).then(async (state) => {
      if (!state) return; // off, unreachable or another account: try again next load
      const done = () => { try { sessionStorage.setItem(ZONE_SYNC_KEY, "1"); } catch { /* optional */ } };
      if ((state.timeZone === zone && state.zoneSource === "browser") || (state.zoneSource === "browser" && state.zoneChangeFrom)) { done(); return; }
      await reportTimeZone(zone);
      done();
      await queryClient.invalidateQueries({ queryKey: REWARDS_QUERY_KEY });
    }).catch(() => undefined);
  }, [active, queryClient]);

  const finishKey = entry ? `${entry.key.source}:${entry.key.ref}` : "";
  const visible = usePageVisible();
  const open = useRewardOpening(entry && visible ? `${entry.owner}:${finishKey}` : null);
  const close = useCallback((done: typeof entry) => {
    if (!done) return;
    markSeen(done.seenKey);
    doneWaiting({ owner: done.owner, ...done.key });
    setQueue((list) => list.filter((e) => e !== done));
  }, []);
  // Another tab may have played it while this one waited (the seen list is shared): retired without playing.
  const playedElsewhere = open && !!entry && seen(entry.seenKey);
  useEffect(() => {
    if (!playedElsewhere) return;
    const timer = window.setTimeout(() => close(entry), 0);
    return () => window.clearTimeout(timer);
  }, [playedElsewhere, entry, close]);
  // Keyed by viewer: on an account change the last account's moment goes at once, without an exit animation.
  return (
    <AnimatePresence key={viewer ?? "none"} mode="wait">
      {open && entry && !playedElsewhere && <StreakMoment key={`moment:${finishKey}`} data={entry.moment} onClose={() => close(entry)} />}
    </AnimatePresence>
  );
}
