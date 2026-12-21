"use client";

import { useMemo } from "react";
import { isItemRarity, type ItemRarity } from "@/features/store/rarity";
import { useStoreProducts } from "@/lib/queries/store.queries";
import { STADIUM_BY_ID, type HomeStadiumId } from "./catalog";

export const isStadiumId = (id: unknown): id is HomeStadiumId => typeof id === "string" && id in STADIUM_BY_ID;

export interface StadiumProduct {
  slug: string;
  price: number;
  rarity: ItemRarity | null;
  name: Record<string, string>;
}

/** Stadiums on sale: stadium id → product (the store catalogue's active profile stadiums). */
export function useStadiumCatalogue(): Partial<Record<HomeStadiumId, StadiumProduct>> {
  const products = useStoreProducts();
  return useMemo(() => {
    const out: Partial<Record<HomeStadiumId, StadiumProduct>> = {};
    for (const p of products.data?.items ?? []) {
      const m = (p.metadata ?? {}) as { game?: string; slot?: string; itemId?: string; rarity?: unknown; acquire?: string };
      if (p.type !== "cosmetic" || m.game !== "profile" || m.slot !== "stadium" || !isStadiumId(m.itemId) || m.acquire === "earn") continue;
      out[m.itemId] = { slug: p.slug, price: p.priceCents, rarity: isItemRarity(m.rarity) ? m.rarity : null, name: p.name };
    }
    return out;
  }, [products.data]);
}

/** The stadium's name in the viewer's language (the server's product name; an earn-only one's own), else in English. */
export const stadiumName = (id: HomeStadiumId, locale: string, product?: { name: Record<string, string> } | null) =>
  product?.name[locale] ?? STADIUM_BY_ID[id].names?.[locale] ?? product?.name.en ?? STADIUM_BY_ID[id].name;

/** The stadium's name only where it reads in the viewer's language (null while untranslated or still loading). */
export const localStadiumName = (id: HomeStadiumId, locale: string, product?: { name: Record<string, string> } | null) =>
  product?.name[locale] ?? STADIUM_BY_ID[id].names?.[locale] ?? (locale === "en" ? product?.name.en ?? STADIUM_BY_ID[id].name : null);
