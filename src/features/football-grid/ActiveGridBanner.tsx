"use client";

import { usePathname } from "next/navigation";
import { useLocale } from "@/contexts/LocaleContext";
import { RejoinCard } from "@/features/room/RejoinCard";
import { useRealtimeConnectionHealth } from "@/lib/realtime/connection-health";
import { useRealtimePrincipal } from "@/lib/realtime/realtime-principal";
import { useFootballGridStore } from "@/stores/footballGrid.store";
import { gridRejoinHref } from "./gridRejoin";

/** The game follows its own match, and the friend room hands off to it. */
const OWN_SCREENS = /^\/(tic-tac-toe|football-grid|friend\/room)(\/|$)/;

/**
 * Tic Tac Toe's way back. The server sends the running match, or the result of one that ended meanwhile, on every
 * connect, so the store is enough. Never resync from here: that marks the player present and resumes a paused match.
 */
export function ActiveGridBanner({ className }: { className?: string }) {
  const { t } = useLocale();
  const pathname = usePathname();
  const { connected } = useRealtimeConnectionHealth();
  const owner = useRealtimePrincipal().userId;
  const matchId = useFootballGridStore(({ state }) => (state && state.phase !== "terminal" && state.players.some((player) => player.userId === owner) ? state.matchId : null));
  if (!matchId || !connected || OWN_SCREENS.test(pathname)) return null;
  return <RejoinCard className={className} href={gridRejoinHref(matchId)} title={t("appShell.returnToLiveMatch")} action={t("appShell.rejoin")} />;
}
