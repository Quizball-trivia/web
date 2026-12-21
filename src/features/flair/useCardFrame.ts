"use client";

import { useCallback, useContext, useEffect, useMemo, useSyncExternalStore } from "react";
import { QueryClientContext, hashKey, notifyManager } from "@tanstack/react-query";

import { SEASON_3_ENABLED } from "@/lib/config";
import { useAuthStore } from "@/stores/auth.store";
import type { AvatarCustomization } from "@/types/game";
import { fetchLoadout, loadoutKey, type IdentityLoadout, type ServerFrame } from "./api";
import { useFlairCopy } from "./copy";
import { resolveFrame, tierOf } from "./display";
import type { FrameRef } from "./FlairFrame";

type Resolver = (customization: AvatarCustomization | null | undefined, flair: { frame: ServerFrame | null } | null | undefined, tier: string | null | undefined) => FrameRef;

/**
 * Store frames from a raw avatar show only while the viewer's own loadout says items are on. Read from the query cache
 * (and fetched once if missing), so a surface rendered without a QueryClient simply shows none.
 */
function useItemsEnabledS3(): boolean {
  const client = useContext(QueryClientContext);
  const userId = useAuthStore((st) => (st.status === "authenticated" ? st.user?.id : undefined));
  const key = useMemo(() => loadoutKey(userId), [userId]);
  // Cache events also fire while another component renders (useQuery builds a new query in render), and React refuses
  // a store update then: hear only the loadout query, a tick later.
  const subscribe = useCallback((onChange: () => void) => {
    if (!client) return () => {};
    const hash = hashKey(key);
    return client.getQueryCache().subscribe((event) => {
      if (event.query.queryHash === hash) notifyManager.schedule(onChange);
    });
  }, [client, key]);
  const enabled = useSyncExternalStore(
    subscribe,
    () => (userId ? (client?.getQueryData<IdentityLoadout>(key)?.enabled ?? false) : false),
    () => false,
  );
  useEffect(() => {
    if (client && userId) void client.prefetchQuery({ queryKey: key, queryFn: fetchLoadout, staleTime: 30_000 });
  }, [client, userId, key]);
  return enabled;
}
const useItemsEnabled: () => boolean = SEASON_3_ENABLED ? useItemsEnabledS3 : () => false;

/**
 * For lists (board rows, seats) and cards: one resolver for many players (features/flair/display resolveFrame): the
 * server's flair frame where the surface carries flair, else what the avatar holds.
 */
export function useFrameResolver(): Resolver {
  const { copy, locale } = useFlairCopy();
  const itemsEnabled = useItemsEnabled();
  return useMemo<Resolver>(
    () => (customization, flair, tier) =>
      resolveFrame({ customization, flairFrame: flair ? flair.frame : undefined, tier: tierOf(tier), itemsEnabled, copy, locale }),
    [itemsEnabled, copy, locale],
  );
}

/** One player's card frame. `flairFrame`: undefined = no flair on this surface; null = flair without a frame. */
export function useCardFrame(opts: { customization: AvatarCustomization | null | undefined; flairFrame?: ServerFrame | null; tier: string | null | undefined }): FrameRef {
  const resolve = useFrameResolver();
  const { customization, flairFrame, tier } = opts;
  return useMemo(() => resolve(customization, flairFrame === undefined ? undefined : { frame: flairFrame }, tier), [resolve, customization, flairFrame, tier]);
}
