"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { useLocale } from "@/contexts/LocaleContext";
import { RejoinCard } from "@/features/room/RejoinCard";
import { useRealtimeConnectionHealth } from "@/lib/realtime/connection-health";
import { useRealtimePrincipal } from "@/lib/realtime/realtime-principal";
import { getSocket } from "@/lib/realtime/socket-client";
import { useFootballGridStore } from "@/stores/footballGrid.store";

/** The game follows its own match, and the friend room hands off to it. */
const OWN_SCREENS = /^\/(tic-tac-toe|football-grid|friend\/room)(\/|$)/;

/** Tic Tac Toe's way back: the server sends a running match on every connect, and its screen resumes the match it finds. */
export function ActiveGridBanner({ className }: { className?: string }) {
  const { t } = useLocale();
  const pathname = usePathname();
  const { connected } = useRealtimeConnectionHealth();
  const owner = useRealtimePrincipal().userId;
  const matchId = useFootballGridStore(({ state }) => (state && state.phase !== "terminal" && state.players.some((player) => player.userId === owner) ? state.matchId : null));
  const shown = Boolean(matchId && connected && !OWN_SCREENS.test(pathname));
  // The match may have ended while this page was offline: the answer moves the store on, and the card with it.
  useEffect(() => {
    if (shown && matchId) getSocket().emit("grid:resync", { matchId });
  }, [shown, matchId]);
  if (!shown) return null;
  return <RejoinCard className={className} href="/tic-tac-toe" title={t("appShell.returnToLiveMatch")} action={t("appShell.rejoin")} />;
}
