"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";

import { apiFetch } from "@/lib/api/client";
import { queryKeys } from "@/lib/queries/queryKeys";
import { SEASON_3_ENABLED } from "@/lib/config";
import { useAuthStore } from "@/stores/auth.store";
import { isItemRarity, type ItemRarity } from "../rarity";

/**
 * Season 3 earn-only items (GET /store/earn): the path, the viewer's progress (signed in) and the owned share. The
 * server hands over anything already earned when this is read, so the locker queries are refreshed after it.
 */
export interface EarnItem {
  slug: string;
  type: "cosmetic" | "avatar";
  slot: string;
  itemId: string;
  name: Record<string, string>;
  rarity: ItemRarity | null;
  acquire: "buy" | "earn" | "both";
  buyVia: string | null;
  season: number | null;
  path: { source: "badge" | "road" | "season_tier" | "event" | "ranked_wins"; badge?: string; grade?: number; target: number | null; level?: number; wins?: number; season?: number };
  owned: boolean;
  progress: { current: number; target: number } | null;
  ownedShare: { pct: number; below: boolean } | null;
}

/** The Earn row's slot for a server item: cosmetics by their slot, kit (shorts, socks, boots) together. */
export type EarnSlot = "ball" | "celebration" | "tifo" | "card_animation" | "frame" | "stadium" | "jersey" | "kit";
const KIT = new Set(["shorts", "socks", "boots"]);
export const earnSlotOf = (item: Pick<EarnItem, "slot">): EarnSlot | null =>
  KIT.has(item.slot) ? "kit" : (["ball", "celebration", "tifo", "card_animation", "frame", "stadium", "jersey"] as const).find((s) => s === item.slot) ?? null;

const NO_ITEMS: EarnItem[] = [];

/** `enabled`: off where nothing reads them (the store's local preview). */
export function useEarnItems(enabled = true) {
  const status = useAuthStore((s) => s.status);
  const userId = useAuthStore((s) => s.user?.id);
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ["store", "earn", userId ?? "anon"] as const,
    enabled: enabled && SEASON_3_ENABLED && status !== "loading",
    staleTime: 60_000,
    retry: 2,
    queryFn: async (): Promise<EarnItem[]> => {
      const data = await apiFetch("get", "/api/v1/store/earn", { auth: status === "authenticated" });
      if (data.granted.length > 0) {
        // Handed over just now: the slot grids (inventory, Quiz Match locker, card moves) show them as owned.
        void queryClient.invalidateQueries({ queryKey: queryKeys.store.inventory() });
        void queryClient.invalidateQueries({ queryKey: ["zone-match", "locker"] });
        void queryClient.invalidateQueries({ queryKey: ["profile-items"] });
      }
      return data.items.map((item) => ({ ...item, rarity: isItemRarity(item.rarity) ? item.rarity : null }) as EarnItem);
    },
  });
  return query.data ?? NO_ITEMS;
}
