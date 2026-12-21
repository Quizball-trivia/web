"use client";

import { useQuery } from "@tanstack/react-query";

import { SEASON_3_ENABLED } from "@/lib/config";
import { useAuthStore } from "@/stores/auth.store";
import { fetchUnlockPending } from "./unlocks.api";

export const unlockPendingKey = (userId: string | undefined) => ["unlocks", "pending", userId ?? "anon"] as const;

/** The signed-in member's waiting unlocks and whether the server's feed is on (the "New" dot). */
export function useUnlockPending() {
  const userId = useAuthStore((s) => (s.status === "authenticated" ? s.user?.id : undefined));
  const on = SEASON_3_ENABLED && !!userId;
  const query = useQuery({
    queryKey: unlockPendingKey(userId),
    enabled: on,
    staleTime: 15_000,
    retry: 1,
    // The "New" dot: unlocks also come from outside a game here (a Road level, an event's awards).
    refetchOnWindowFocus: true,
    refetchInterval: 5 * 60_000,
    queryFn: fetchUnlockPending,
  });
  return { userId, on, query };
}
