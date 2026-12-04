"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence } from "motion/react";
import { useQueryClient } from "@tanstack/react-query";
import { getSocket } from "@/lib/realtime/socket-client";
import { useAuthStore } from "@/stores/auth.store";
import { FINISH_EVENT } from "./finishEvents";
import { fetchGuestTray, fetchRewards, reportTimeZone, type FinishKey, type GuestTray, type RewardsState } from "./rewards.api";
import { GuestTraySheet } from "./GuestTraySheet";
import { peekGuestToken } from "@/lib/guest/guestSession";
import { RewardSheet } from "./RewardSheet";
import { REWARDS_QUERY_KEY, rewardsQueryKey } from "./useRewards";
import { StreakMoment } from "@/features/streaks/StreakMoment";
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
 * server what each counted for, and shows one reward sheet. Also reports the browser's zone, once a session.
 */
export function RewardSheetHost() {
  const authStatus = useAuthStore((state) => state.status);
  const queryClient = useQueryClient();
  // One sheet at a time: a second finish while one is open waits for it to close.
  const [queue, setQueue] = useState<RewardsState[]>([]);
  const sheet = queue[0] ?? null;
  const [tray, setTray] = useState<GuestTray | null>(null);
  // The first online win of the day: its streak moment plays before that finish's sheet (once per finish).
  const [momentDone, setMomentDone] = useState<Set<string>>(() => new Set());
  const shown = useRef(new Set<string>());
  const alive = useRef(true);
  const active = authStatus === "authenticated";
  const guest = authStatus === "anonymous";

  useEffect(() => {
    alive.current = true;
    return () => { alive.current = false; };
  }, []);

  const lookUp = useCallback(async (key: FinishKey) => {
    const id = `${key.source}:${key.ref}`;
    if (shown.current.has(id)) return;
    shown.current.add(id);
    for (const [i, wait] of RETRY_MS.entries()) {
      await new Promise((resolve) => setTimeout(resolve, i === 0 ? SHOW_AFTER_MS : wait));
      if (!alive.current) return;
      const owner = signedInAccount();
      let state: RewardsState | null;
      try {
        state = await fetchRewards(key);
      } catch {
        continue; // a dropped request: ask again
      }
      if (!state || !owner) return; // rewards off or signed out
      if (signedInAccount() !== owner) return; // another account signed in meanwhile: not its finish
      if (state.finish) {
        queryClient.setQueryData(rewardsQueryKey(owner), { ...state, finish: null });
        if (alive.current) setQueue((list) => [...list, state]);
        return;
      }
    }
  }, [queryClient]);

  // A guest: after a finish, what signing up would keep (the server fills the tray; shown once it holds something).
  const lookUpTray = useCallback(async (key: FinishKey) => {
    const id = `guest:${key.source}:${key.ref}`;
    if (shown.current.has(id)) return;
    shown.current.add(id);
    const token = peekGuestToken();
    if (!token) return;
    for (const [i, wait] of RETRY_MS.slice(0, 3).entries()) {
      await new Promise((resolve) => setTimeout(resolve, i === 0 ? SHOW_AFTER_MS : wait));
      if (!alive.current) return;
      const next = await fetchGuestTray(token);
      if (next?.matchday && !next.claimed) { setTray(next); return; }
    }
  }, []);

  useEffect(() => {
    if (!guest) return;
    const onFinish = (event: Event) => {
      const key = (event as CustomEvent<FinishKey>).detail;
      if (key?.source && key.ref) void lookUpTray(key);
    };
    window.addEventListener(FINISH_EVENT, onFinish);
    return () => window.removeEventListener(FINISH_EVENT, onFinish);
  }, [guest, lookUpTray]);

  useEffect(() => {
    if (!active) return;
    const onFinish = (event: Event) => {
      const key = (event as CustomEvent<FinishKey>).detail;
      if (key?.source && key.ref) void lookUp(key);
    };
    window.addEventListener(FINISH_EVENT, onFinish);
    const socket = getSocket();
    const onRank = (p: { source: string; matchId: string; state: string }) => { if (p.state === "settled") void lookUp({ source: `rank:${p.source}`, ref: p.matchId }); };
    const onGrid = (p: { matchId: string }) => void lookUp({ source: "ttt", ref: p.matchId });
    const onAuction = (p: { matchId: string }) => void lookUp({ source: "auction", ref: p.matchId });
    socket.on("rank:result", onRank);
    socket.on("grid:completed", onGrid);
    socket.on("auction:match_finished", onAuction);
    return () => {
      window.removeEventListener(FINISH_EVENT, onFinish);
      socket.off("rank:result", onRank);
      socket.off("grid:completed", onGrid);
      socket.off("auction:match_finished", onAuction);
    };
  }, [active, lookUp]);

  useEffect(() => {
    if (!active) return;
    try {
      if (sessionStorage.getItem(ZONE_SYNC_KEY)) return;
    } catch { /* storage blocked: sync anyway */ }
    const zone = browserZone();
    if (!zone) return;
    void fetchRewards().then(async (state) => {
      if (!state) return; // off or unreachable: try again next load
      const done = () => { try { sessionStorage.setItem(ZONE_SYNC_KEY, "1"); } catch { /* optional */ } };
      if ((state.timeZone === zone && state.zoneSource === "browser") || (state.zoneSource === "browser" && state.zoneChangeFrom)) { done(); return; }
      await reportTimeZone(zone);
      done();
      await queryClient.invalidateQueries({ queryKey: REWARDS_QUERY_KEY });
    }).catch(() => undefined);
  }, [active, queryClient]);

  if (tray && guest) return <AnimatePresence><GuestTraySheet key="tray" tray={tray} onClose={() => setTray(null)} /></AnimatePresence>;
  const sheetKey = sheet ? `${sheet.finish?.source}:${sheet.finish?.ref}` : "";
  const moment = sheet && !momentDone.has(sheetKey) && !seen(`finish:${sheetKey}`) ? momentForFinish(sheet) : null;
  const closeMoment = () => {
    markSeen(`finish:${sheetKey}`);
    setMomentDone((done) => new Set(done).add(sheetKey));
  };
  return (
    <AnimatePresence mode="wait">
      {moment ? <StreakMoment key={`moment:${sheetKey}`} data={moment} onClose={closeMoment} />
        : sheet && <RewardSheet key={sheetKey} state={sheet} onClose={() => setQueue((list) => list.slice(1))} />}
    </AnimatePresence>
  );
}
