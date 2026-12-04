"use client";

import { useQuery } from "@tanstack/react-query";

import { SEASON_3_ENABLED } from "@/lib/config";
import { useAuthStore } from "@/stores/auth.store";
import { fetchUnlockPending } from "./unlocks.api";

export const unlockPendingKey = (userId: string | undefined) => ["unlocks", "pending", userId ?? "anon"] as const;

/** The signed-in member's waiting unlocks and whether the server's feed is on (shared by the host and the strip). */
export function useUnlockPending() {
  const userId = useAuthStore((s) => (s.status === "authenticated" ? s.user?.id : undefined));
  const on = SEASON_3_ENABLED && !!userId;
  const query = useQuery({
    queryKey: unlockPendingKey(userId),
    enabled: on,
    staleTime: 15_000,
    retry: 1,
    queryFn: fetchUnlockPending,
  });
  return { userId, on, query };
}

/**
 * Whether the server's unlock feed announces new badges: true, false, or null while unknown. The reward sheet's badge
 * strip shows only on a known false, so the strip and the feed never both announce a grade.
 */
export function useUnlockFeedEnabled(): boolean | null {
  const { on, query } = useUnlockPending();
  if (!on) return false;
  if (query.data) return query.data.enabled;
  return query.isError ? false : null;
}
