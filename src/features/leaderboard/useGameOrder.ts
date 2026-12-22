"use client";

import { useEffect, useState } from "react";

import { usePlayOrder } from "@/features/play/PlayOrderProvider";
import { lastRankState } from "@/features/online-kit/useRankState";
import { SEASON_3_ENABLED } from "@/lib/config";
import { useBoardRank } from "@/lib/queries/leaderboard.queries";
import { useAuthStore } from "@/stores/auth.store";
import { RANKED_SLUGS, LEADERBOARD_GAMES, leaderboardGame, rankLayerBoardOf, type LeaderboardMode } from "./boards";
import { useRankGames, useRankLayerBoardRank } from "./rankLayerBoards";
import { orderLeaderboardGames, popularityOrder } from "./gameOrder";

/** The order last decided, so coming back to the tab shows the strip at once instead of looking the places up first. */
let lastOrder: { viewer: string; order: string[]; at: number } | null = null;
const KEEP_ORDER_MS = 5 * 60_000;
/** Tests only. */
export const forgetLeaderboardOrder = (): void => { lastOrder = null; };

const WORLD = { kind: "global" } as const;
/**
 * Rank lookups slower than this stop holding the strip: it is drawn with what is known. A session check gets longer
 * (giving up on it draws a guest's order, which reorders once the member is known).
 */
const RANKS_WAIT_MS = 6000;
const SESSION_WAIT_MS = 10000;

const slugOf = (mode: LeaderboardMode) => LEADERBOARD_GAMES.find((game) => game.board === mode)?.slug;

/** Done, and not refreshing an old answer (a cached place may be out of date). */
const settled = (query: { status: string; fetchStatus: string }) => query.status === "error" || (query.status === "success" && query.fetchStatus !== "fetching");

/**
 * Season 3's game strip order (orderLeaderboardGames): the player's places on the world tables (the only games with
 * a table today — Quiz Match, Tic Tac Toe, Auction), then the Play page's popularity. Decided once per viewer, when
 * everything it needs is in; null until then, so the strip waits instead of reordering under the player.
 */
export function useLeaderboardGameOrder(enabled: boolean): string[] | null {
  const playOrder = usePlayOrder();
  // Identity and status from the same snapshot, so a lookup is never filed under the previous account.
  const status = useAuthStore((state) => state.status);
  const userId = useAuthStore((state) => state.user?.id);
  const member = status === "authenticated" && !!userId;
  // The place on whichever table the leaderboard shows (the rank layer's once it is listed).
  const rankGames = useRankGames();
  const zone = rankLayerBoardOf(leaderboardGame("match"), rankGames);
  const grid = rankLayerBoardOf(leaderboardGame("mini-football-grid"), rankGames);
  const auctionLayer = rankLayerBoardOf(leaderboardGame("auction"), rankGames);
  const look = enabled && member && rankGames !== null;
  const ranked = useBoardRank("ranked", WORLD, userId, undefined, look && !zone);
  const zoneRank = useRankLayerBoardRank(zone, WORLD, userId, look && !!zone);
  const ticTacToe = useBoardRank("ticTacToe", WORLD, userId, undefined, look && !grid);
  const gridRank = useRankLayerBoardRank(grid, WORLD, userId, look && !!grid);
  const auction = useBoardRank("auction", WORLD, userId, undefined, look && !auctionLayer);
  const auctionRank = useRankLayerBoardRank(auctionLayer, WORLD, userId, look && !!auctionLayer);
  const lookups = [["ranked", zone ? zoneRank : ranked], ["ticTacToe", grid ? gridRank : ticTacToe], ["auction", auctionLayer ? auctionRank : auction]] as const;
  const ranksIn = rankGames !== null && lookups.every(([, query]) => settled(query));

  // What is being waited for: this member's lookups, or the session check. The deadline belongs to that wait only.
  const waitingFor = !enabled ? null : status === "loading" ? "session" : member && !ranksIn ? `ranks:${userId}` : null;
  const [timedOut, setTimedOut] = useState<string | null>(null);
  // Nothing pending: a later wait (signing in again) gets a deadline of its own.
  if (waitingFor === null && timedOut !== null) setTimedOut(null);
  useEffect(() => {
    if (!waitingFor) return;
    const timer = window.setTimeout(() => setTimedOut(waitingFor), waitingFor === "session" ? SESSION_WAIT_MS : RANKS_WAIT_MS);
    return () => window.clearTimeout(timer);
  }, [waitingFor]);
  const gaveUp = waitingFor !== null && timedOut === waitingFor;

  // A session still unknown after the wait is drawn as a guest's; it reorders once if it turns out to be a member.
  const viewerKnown = status !== "loading" || gaveUp;
  const ready = viewerKnown && (!member || ranksIn || gaveUp);
  const viewer = member ? userId : "guest";

  const [kept, setKept] = useState<{ viewer: string; order: string[]; whole: boolean } | null>(() => (
    lastOrder && lastOrder.viewer === viewer && status !== "loading" && Date.now() - lastOrder.at < KEEP_ORDER_MS ? { ...lastOrder, whole: true } : null
  ));
  // Remembered once it is on screen, unless a place or the games' release state could not be read (the next visit asks again).
  useEffect(() => {
    if (kept?.whole && lastOrder?.order !== kept.order && (!SEASON_3_ENABLED || lastRankState())) lastOrder = { ...kept, at: Date.now() };
  }, [kept]);
  if (enabled && ready && kept?.viewer !== viewer) {
    const ranks: Record<string, number | undefined> = {};
    for (const [mode, query] of lookups) {
      const slug = slugOf(mode);
      if (slug && member) ranks[slug] = query.data?.entry.rank;
    }
    const order = orderLeaderboardGames(RANKED_SLUGS, popularityOrder(playOrder), ranks);
    setKept({ viewer, order, whole: !gaveUp && (!member || lookups.every(([, query]) => query.status === "success")) });
    return order;
  }
  // Another viewer not ready yet (signing in or out): the strip shown so far stays until its order is known.
  return kept?.order ?? null;
}
