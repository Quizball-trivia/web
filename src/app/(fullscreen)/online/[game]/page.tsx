"use client";

/**
 * Season 3: the ranked 1v1 queue of a room game (/online/tenable). Flag-gated in this build and by the backend's
 * release state; an unknown game or a build without Season 3 is a 404.
 */

import { use } from "react";
import { notFound } from "next/navigation";
import { useLocale } from "@/contexts/LocaleContext";
import { onlineGameBySlug } from "@/features/online-kit/onlineGames";
import { onlineBrand } from "@/features/online-kit/onlineBrands";
import { OnlineQueueScreen } from "@/features/online-kit/OnlineQueueScreen";
import { TrebleQueue } from "@/features/football-board/TrebleQueue";
import { isRoomGameEnabled } from "@/lib/lobby/lobbyModes";

export default function OnlineQueuePage({ params }: { params: Promise<{ game: string }> }) {
  const { game: slug } = use(params);
  const { locale } = useLocale();
  const game = onlineGameBySlug(slug);
  // A build without Season 3, or a game this build has no queue for: the route does not exist.
  if (!game) notFound();
  // A table switched off by the room-game kill switch has no queue either (its links are hidden too).
  if (game.table && !isRoomGameEnabled(game.id)) notFound();
  if (game.table) return <TrebleQueue game={game} />;
  return <OnlineQueueScreen game={game} brand={onlineBrand(game.id, locale)} />;
}
