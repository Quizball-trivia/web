"use client";

import { useMemo } from "react";

import { useAuthStore } from "@/stores/auth.store";
import { PASS_ITEM_IDS, type PassState } from "./pass";
import { useRoadXp } from "./placeholderXp";
import { roadProgress, type RoadItemId, type RoadProgress } from "./road";
import { useSeasonPass } from "./usePass";

export interface RoadState {
  progress: RoadProgress;
  xpPerGame: number;
  /** Signed in: guests see the Road from level 1 with a sign-up line. */
  member: boolean;
  /** The session is still being read: draw a placeholder, not the guest view. */
  loading: boolean;
  /** The Season Pass: with it, every Road skin is the player's and the next-item line skips them (the free track). */
  pass: PassState;
  passOwned: boolean;
}

export function useRoad(): RoadState {
  const { xp, owned, xpPerGame } = useRoadXp();
  const status = useAuthStore((st) => st.status);
  const { state: pass } = useSeasonPass();
  const member = status === "authenticated";
  const passOwned = pass === "owned";
  const ownedIds = useMemo<ReadonlySet<RoadItemId>>(() => (passOwned ? new Set([...owned, ...PASS_ITEM_IDS]) : owned), [owned, passOwned]);
  const progress = useMemo(() => roadProgress(member ? xp : 0, ownedIds), [member, xp, ownedIds]);
  return { progress, xpPerGame, member, loading: status === "loading", pass, passOwned };
}
