"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence } from "motion/react";
import { useQueryClient } from "@tanstack/react-query";
import { getSocket } from "@/lib/realtime/socket-client";
import { OWN_BEST_RANK_KEY } from "@/features/profile/season3/ownBestRankKey";
import { useAuthStore } from "@/stores/auth.store";
import { FINISH_EVENT } from "./finishEvents";
import { ACCOUNT_MISMATCH, fetchGuestTray, fetchRewards, reportTimeZone, type FinishKey, type GuestTray, type RewardsState } from "./rewards.api";
import { GuestTraySheet } from "./GuestTraySheet";
import { peekGuestToken } from "@/lib/guest/guestSession";
import { RewardSheet, sheetHasContent } from "./RewardSheet";
import { useLocale } from "@/contexts/LocaleContext";
import { REWARDS_QUERY_KEY, rewardsQueryKey } from "./useRewards";
import { useRewardOpening } from "./useRewardOpening";
import { doneWaiting, dropWaitingOf, keepWaiting, waitingRewards } from "./waitingRewards";
import { StreakMoment } from "@/features/streaks/StreakMoment";
import { PaniniMoment } from "@/features/stickers/PaniniMoment";
import { STICKERS_ENABLED } from "@/lib/config";
import { markSeen, momentForFinish, seen } from "@/features/streaks/streakMoments";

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
 * server what each counted for, and shows one reward sheet once the player has left the result for a browsing screen
 * (useRewardOpening): never over the result, a search or another game. One not seen yet survives a reload. Also reports the browser's zone, once a session.
 */
export function RewardSheetHost() {
  const authStatus = useAuthStore((state) => state.status);
  const viewer = useAuthStore((state) => (state.status === "authenticated" ? state.user?.id ?? null : null));
  const queryClient = useQueryClient();
  const { t } = useLocale();
  // One sheet at a time: a second finish while one is open waits for it to close. Each result is the account's that
  // finished it: only the signed-in viewer's are shown, and a sign-out or another account clears the rest.
  const [queue, setQueue] = useState<Array<{ owner: string; key: FinishKey; state: RewardsState }>>([]);
  const entry = queue.find((e) => e.owner === viewer) ?? null;
  const sheet = entry?.state ?? null;
  const [tray, setTray] = useState<{ keys: FinishKey[]; tray: GuestTray } | null>(null);
  // The daily Sky Shot completion: its streak moment plays before that finish's sheet (once per finish).
  const [momentDone, setMomentDone] = useState<Set<string>>(() => new Set());
  // Then the Panini cards and packs that finish brought (nothing new: it closes at once).
  const [paniniDone, setPaniniDone] = useState<Set<string>>(() => new Set());
  const shown = useRef(new Set<string>());
  const alive = useRef(true);
  const active = authStatus === "authenticated";
  const guest = authStatus === "anonymous";

  useEffect(() => {
    alive.current = true;
    return () => { alive.current = false; };
  }, []);

  // Another account or signed out: the last one's results are dropped, not kept for later.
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
    // Kept for the next page load only when the server could not be asked; a finish that counted for nothing is done.
    let unanswered = false;
    for (const [i, wait] of RETRY_MS.entries()) {
      await new Promise((resolve) => setTimeout(resolve, i === 0 ? SHOW_AFTER_MS : wait));
      if (!alive.current || signedInAccount() !== owner) return; // signed out or another account: not its finish
      let state: RewardsState | null | typeof ACCOUNT_MISMATCH;
      try {
        state = await fetchRewards(key, owner);
        unanswered = false;
      } catch {
        unanswered = true;
        continue; // a dropped request: ask again
      }
      if (!state || state === ACCOUNT_MISMATCH) return doneWaiting({ owner, ...key }); // rewards off, signed out, or answered for another account
      if (signedInAccount() !== owner) return; // another account signed in meanwhile: not its finish
      if (state.finish) {
        queryClient.setQueryData(rewardsQueryKey(owner), { ...state, finish: null });
        // Nothing to tell at all (a rated result with no streak moment, and no sticker check to run): not queued.
        if (!STICKERS_ENABLED && !sheetHasContent(state, (label) => label) && momentForFinish(state) === null) return doneWaiting({ owner, ...key });
        if (alive.current) setQueue((list) => [...list, { owner, key, state }]);
        return;
      }
    }
    if (!unanswered) doneWaiting({ owner, ...key });
  }, [queryClient]);

  // A guest: after a finish, what signing up would keep (the server fills the tray; shown once it holds something).
  const lookUpTray = useCallback(async (key: FinishKey) => {
    const id = `guest:${key.source}:${key.ref}`;
    if (shown.current.has(id)) return;
    shown.current.add(id);
    const token = peekGuestToken();
    if (!token) return;
    keepWaiting({ owner: "guest", ...key });
    for (const [i, wait] of RETRY_MS.slice(0, 3).entries()) {
      await new Promise((resolve) => setTimeout(resolve, i === 0 ? SHOW_AFTER_MS : wait));
      if (!alive.current) return;
      const next = await fetchGuestTray(token);
      // One tray sums every finish waiting: it stands for all of them, so closing it retires them all.
      if (next?.matchday && !next.claimed) { setTray((prev) => ({ keys: [...(prev?.keys ?? []).filter((k) => k.source !== key.source || k.ref !== key.ref), key], tray: next })); return; }
    }
    doneWaiting({ owner: "guest", ...key });
  }, []);

  useEffect(() => {
    if (!guest) return;
    const onFinish = (event: Event) => {
      const key = (event as CustomEvent<FinishKey>).detail;
      if (key?.source && key.ref) void lookUpTray(key);
    };
    window.addEventListener(FINISH_EVENT, onFinish);
    // Not seen before a reload: asked for again.
    const restore = window.setTimeout(() => {
      for (const { owner, source, ref } of waitingRewards()) if (owner === "guest") void lookUpTray({ source, ref });
    }, 0);
    return () => { window.clearTimeout(restore); window.removeEventListener(FINISH_EVENT, onFinish); };
  }, [guest, lookUpTray]);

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

  // Not seen before a reload: asked for again. Another account or a sign-out: the last one's are dropped for good.
  const waitingOwner = viewer ?? (guest ? "guest" : null);
  const lastOwner = useRef<string | null>(null);
  useEffect(() => {
    if (!waitingOwner) return;
    if (lastOwner.current && lastOwner.current !== waitingOwner) dropWaitingOf(lastOwner.current);
    lastOwner.current = waitingOwner;
    if (waitingOwner === "guest") return;
    const restore = window.setTimeout(() => {
      for (const { owner, source, ref } of waitingRewards()) if (owner === waitingOwner) void lookUp({ source, ref }, owner);
    }, 0);
    return () => window.clearTimeout(restore);
  }, [waitingOwner, lookUp]);

  useEffect(() => {
    if (!active) return;
    try {
      if (sessionStorage.getItem(ZONE_SYNC_KEY)) return;
    } catch { /* storage blocked: sync anyway */ }
    const zone = browserZone();
    if (!zone) return;
    const owner = signedInAccount();
    if (!owner) return;
    void fetchRewards(undefined, owner).then(async (state) => {
      if (!state || state === ACCOUNT_MISMATCH) return; // off, unreachable or another account: try again next load
      const done = () => { try { sessionStorage.setItem(ZONE_SYNC_KEY, "1"); } catch { /* optional */ } };
      if ((state.timeZone === zone && state.zoneSource === "browser") || (state.zoneSource === "browser" && state.zoneChangeFrom)) { done(); return; }
      await reportTimeZone(zone);
      done();
      await queryClient.invalidateQueries({ queryKey: REWARDS_QUERY_KEY });
    }).catch(() => undefined);
  }, [active, queryClient]);

  const sheetKey = sheet ? `${sheet.finish?.source}:${sheet.finish?.ref}` : "";
  const open = useRewardOpening(tray && guest ? "tray" : entry ? `${entry.owner}:${sheetKey}` : null);
  const moment = sheet && !momentDone.has(sheetKey) && !seen(`finish:${sheetKey}`) ? momentForFinish(sheet) : null;
  if (tray && guest) {
    const closeTray = () => { for (const key of tray.keys) doneWaiting({ owner: "guest", ...key }); setTray(null); };
    return <AnimatePresence>{open && <GuestTraySheet key="tray" tray={tray.tray} onClose={closeTray} />}</AnimatePresence>;
  }
  const closeSheet = () => {
    if (entry) doneWaiting({ owner: entry.owner, ...entry.key });
    setQueue((list) => list.filter((e) => e !== entry));
  };
  // A finish with nothing to tell on a sheet (a rated result: its own result screen showed its coins) still has its
  // turn, for the streak moment and the Panini cards it may have brought; then it is done, with no empty sheet.
  const nothingToTell = !!sheet && !sheetHasContent(sheet, t as unknown as (key: string, params?: Record<string, string | number>) => string);
  const closeMoment = () => {
    markSeen(`finish:${sheetKey}`);
    // The moment was all this finish had (no sheet to follow, no sticker check): it is done.
    if (nothingToTell && !STICKERS_ENABLED) closeSheet();
    else setMomentDone((done) => new Set(done).add(sheetKey));
  };
  // Keyed by viewer: on an account change the last account's sheet goes at once, without an exit animation.
  return (
    <AnimatePresence key={viewer ?? "none"} mode="wait">
      {!open ? null : moment ? <StreakMoment key={`moment:${sheetKey}`} data={moment} onClose={closeMoment} />
        : sheet && STICKERS_ENABLED && !paniniDone.has(sheetKey) ? <PaniniMoment key={`panini:${sheetKey}`} onClose={() => (nothingToTell ? closeSheet() : setPaniniDone((done) => new Set(done).add(sheetKey)))} />
        : sheet && !nothingToTell && <RewardSheet key={sheetKey} state={sheet} onClose={closeSheet} />}
    </AnimatePresence>
  );
}
