"use client";

import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api/client";
import { SEASON_3_ENABLED } from "@/lib/config";
import type { KarmaBand } from "@/lib/realtime/socket.types";
import { useAuthStore } from "@/stores/auth.store";

/** The player's own karma in full, or someone else's colour. */
export interface Karma { band: KarmaBand; score?: number; blockedUntil?: string | null }

/** Null while it loads, when it can't be read, and where karma is switched off. */
export function useKarma(userId: string | null | undefined): Karma | null {
  const viewer = useAuthStore((s) => (s.status === "authenticated" ? s.user?.id : undefined));
  const { data } = useQuery({
    queryKey: ["karma", viewer ?? "none", userId ?? "none"],
    enabled: SEASON_3_ENABLED && !!viewer && !!userId,
    // It moves with every ranked match: read again each time a screen shows it.
    staleTime: 0,
    retry: false,
    // Not in the generated API types yet.
    queryFn: async () => ((await apiFetch("get", "/api/v1/users/{userId}/karma" as never, { params: { userId: userId! } } as never)) as { karma: Karma | null }).karma,
  });
  return data ?? null;
}
