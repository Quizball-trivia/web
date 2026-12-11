"use client";

import Link from "next/link";
import { Trophy } from "lucide-react";
import { poppins } from "@/features/wordgames/ui";
import { GUEST_LOBBIES_ENABLED } from "@/lib/config";
import { STORAGE_KEYS, storage } from "@/utils/storage";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/auth.store";
import { onlineCopy } from "./copy";
import { onlineGameById, onlineQueuePath } from "./onlineGames";
import { useRankedOpen } from "./useRankState";

/**
 * The way into a game's ranked 1v1 queue from its own page. Draws nothing unless Season 3 is on in this build, the
 * backend lists the game's ranked queue as open, and the visitor can hold a seat (an account, or a guest session
 * where guest play is on) — so with the switch off the page is exactly today's.
 */
export function PlayRankedLink({ roomGame, locale, className }: { roomGame: string; locale: string; className?: string }) {
  const game = onlineGameById(roomGame);
  const open = useRankedOpen(roomGame);
  const authStatus = useAuthStore((state) => state.status);
  if (!game || !open || (!GUEST_LOBBIES_ENABLED && authStatus !== "authenticated")) return null;
  return (
    <Link href={onlineQueuePath(game)} prefetch={false} onClick={() => storage.set(STORAGE_KEYS.LOCALE, locale)} data-play-ranked={roomGame}
      className={cn("flex h-12 w-full items-center justify-center gap-2 rounded-full bg-brand-yellow text-sm font-black uppercase tracking-wide text-black hover:bg-brand-yellow-deep", className)} style={poppins}>
      <Trophy className="size-4" aria-hidden />{onlineCopy(locale).playRanked}
    </Link>
  );
}
