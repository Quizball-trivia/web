"use client";

import { useMemo } from "react";

import { useAuthStore } from "@/stores/auth.store";
import { useRoadXp } from "./placeholderXp";
import { roadProgress, type RoadProgress } from "./road";

export interface RoadState {
  progress: RoadProgress;
  xpPerGame: number;
  /** Signed in: guests see the Road from level 1 with a sign-up line. */
  member: boolean;
  /** The session is still being read: draw a placeholder, not the guest view. */
  loading: boolean;
}

export function useRoad(): RoadState {
  const { xp, owned, xpPerGame } = useRoadXp();
  const status = useAuthStore((st) => st.status);
  const member = status === "authenticated";
  const progress = useMemo(() => roadProgress(member ? xp : 0, owned), [member, xp, owned]);
  return { progress, xpPerGame, member, loading: status === "loading" };
}
