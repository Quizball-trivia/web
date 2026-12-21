"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useGameSessionStore } from "@/stores/gameSession.store";
import { useImmersiveStore } from "@/stores/immersive.store";
import { OPEN_DIALOG, momentShowing } from "@/stores/moment.store";
import { useRankedMatchmakingStore } from "@/stores/rankedMatchmaking.store";
import { isRewardRoute } from "./rewardRoutes";

/** The browsing screen lands first; then how often to look again while another dialog is open. */
const FIRST_LOOK_MS = 400;
const LOOK_AGAIN_MS = 1_000;
/** A slot taken but never confirmed on screen (its host went away first) frees itself after this. */
const UNCONFIRMED_MS = 5_000;

// Two hosts (the after-game streak and the Play page's saved notice) can both find the screen free in the same tick.
let holder: { id: string; until: number } | null = null;
const taken = (id: string) => holder !== null && holder.id !== id && holder.until > Date.now();
/** Tests only. */
export function resetRewardOpening(): void {
  holder = null;
}

/**
 * Whether the waiting reward `id` may be on screen: only once the player has left the result for a browsing screen,
 * never while a search or a match is on, and never opened over another dialog. Leaving for a game hides it; it opens
 * again on the next browsing screen.
 */
export function useRewardOpening(id: string | null): boolean {
  const pathname = usePathname();
  const immersive = useImmersiveStore((s) => s.count > 0);
  const inGame = useGameSessionStore((s) => s.stage !== "idle" && s.stage !== "finalResults");
  const searching = useRankedMatchmakingStore((s) => s.rankedSearching);
  const free = isRewardRoute(pathname) && !immersive && !inGame && !searching;
  const [opened, setOpened] = useState<string | null>(null);
  if (opened !== null && (!free || opened !== id)) setOpened(null);

  const waiting = free && id !== null && opened !== id;
  useEffect(() => {
    if (!waiting) return;
    let timer = 0;
    const look = () => {
      if (momentShowing() || document.querySelector(OPEN_DIALOG) || taken(id!)) timer = window.setTimeout(look, LOOK_AGAIN_MS);
      else {
        holder = { id: id!, until: Date.now() + UNCONFIRMED_MS };
        setOpened(id);
      }
    };
    timer = window.setTimeout(look, FIRST_LOOK_MS);
    return () => window.clearTimeout(timer);
  }, [waiting, id]);

  const open = free && id !== null && opened === id;
  useEffect(() => {
    if (!open || !id) return;
    holder = { id, until: Infinity };
    return () => {
      if (holder?.id === id) holder = null;
    };
  }, [open, id]);
  return open;
}
