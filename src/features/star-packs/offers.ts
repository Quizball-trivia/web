"use client";

import { useCallback } from "react";
import { useQuery } from "@tanstack/react-query";

import { ApiError } from "@/lib/api/api";
import { apiFetch } from "@/lib/api/client";
import { expectedUserHeaders } from "@/lib/auth/expectedUser";
import { SEASON_3_ENABLED } from "@/lib/config";
import type { paths } from "@/types/api.generated";
import { useHomeCountry } from "@/features/onboarding/useHomeCountry";
import { useAuthStore } from "@/stores/auth.store";
import { readStandard } from "@/features/store/coins/standardPrices";
import { starPackOfSlug, starPicksFor, starSlug, type StarPick } from "./catalog";

type Answer = paths["/api/v1/store/real-money/star-packs"]["get"]["responses"]["200"]["content"]["application/json"];
export type StarOffer = Answer["offers"][number];
/** An outfit on sale to this buyer, in the shirt they care about, and what it costs in coins. */
export interface StarDeal extends StarPick { offer: StarOffer; price: number }

/** Apart from the other offers': a server that has no packs yet must not make those look unanswered. */
export const STAR_PACKS_KEY = ["store", "real-money", "star-packs"] as const;

/**
 * The star outfits (Star Packs) on sale for coins, in the buyer's order (starPicksFor). Members on the web only.
 * `guess`: an account without a country is taken for one of where it visits from. Only the Store does: elsewhere a star is
 * offered to who said where they are from.
 * `standard`: at the standard prices, as the Store shows them after a card from a standard-price country was refused.
 */
export function useStarDeals(enabled = true, standard = readStandard(), guess = false) {
  const userId = useAuthStore((s) => (s.status === "authenticated" ? s.user?.id ?? null : null));
  const club = useAuthStore((s) => s.user?.favorite_club ?? null);
  const country = useAuthStore((s) => s.user?.country ?? null);
  const from = useHomeCountry();
  const visiting = guess ? from : null;
  return useQuery({
    queryKey: [...STAR_PACKS_KEY, userId, club, country, standard ? "standard" : "local"],
    // Named for its account: another one signing it (a second tab) is refused, never shown as this one's.
    queryFn: () => apiFetch("get", "/api/v1/store/real-money/star-packs", { headers: expectedUserHeaders(userId), ...(standard ? { query: { tier: "standard" as const } } : {}) }),
    enabled: enabled && SEASON_3_ENABLED && userId !== null && process.env.NEXT_PUBLIC_NATIVE_APP !== "1",
    staleTime: 30_000,
    // A refund elsewhere takes a pack away.
    refetchOnWindowFocus: true,
    // Switched off, or a server from before the packs: nothing to show, nothing to ask again.
    retry: (count, error) => !(error instanceof ApiError && error.status < 500) && count < 2,
    select: useCallback((answer: Answer) => dealsOf(answer, visiting), [visiting]),
  });
}

export function dealsOf(answer: Answer, visiting: string | null = null): StarDeal[] {
  const bySlug = new Map(answer.offers.map((offer) => [offer.slug, offer]));
  // A refunded one is neither the player's nor for sale again; one without a coin price (an older server) can't be bought here, only put on by who has it.
  const packs = answer.offers.flatMap((offer) => (offer.claimRefunded || !(offer.coinPrice || offer.claimed) ? [] : starPackOfSlug(offer.slug) ?? []));
  return starPicksFor(answer.club, answer.country ?? visiting, packs).map((pick) => {
    const offer = bySlug.get(starSlug(pick.pack))!;
    return { ...pick, offer, price: offer.coinPrice ?? 0 };
  });
}

const DAY_MS = 24 * 60 * 60 * 1000;
/**
 * The one outfit to show outside the Store, to who would want it: the player's goal, the one they looked at last, else
 * one of their country's and their club's in turn, another each day. Null for who has none of these: the best known ones
 * are only in the Store.
 */
export function starToShow(deals: readonly StarDeal[], goal: string | null, looked: string | null, now = Date.now()): StarDeal | null {
  const free = deals.filter((deal) => !deal.offer.claimed);
  const of = (id: string | null) => free.find((deal) => deal.pack.id === id);
  // Every other day one of their country, each going round its own.
  const own = [free.filter((deal) => deal.why === "country"), free.filter((deal) => deal.why === "club")].filter((some) => some.length > 0);
  // The player's own days, as the pace of the offers counts them.
  const day = Math.floor((now - new Date(now).getTimezoneOffset() * 60_000) / DAY_MS);
  const some = own[day % Math.max(1, own.length)] ?? [];
  return of(goal) ?? of(looked) ?? some[Math.floor(day / own.length) % some.length] ?? null;
}
