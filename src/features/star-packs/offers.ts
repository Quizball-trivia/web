"use client";

import { useQuery } from "@tanstack/react-query";

import { ApiError } from "@/lib/api/api";
import { apiFetch } from "@/lib/api/client";
import { expectedUserHeaders } from "@/lib/auth/expectedUser";
import { SEASON_3_ENABLED } from "@/lib/config";
import type { paths } from "@/types/api.generated";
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
 * The star outfits (Star Packs) on sale for coins: the buyer's club's first, then their country's, then the best known. Members on the web only.
 * `standard`: at the standard prices, as the Store shows them after a card from a standard-price country was refused.
 */
export function useStarDeals(enabled = true, standard = readStandard()) {
  const userId = useAuthStore((s) => (s.status === "authenticated" ? s.user?.id ?? null : null));
  const club = useAuthStore((s) => s.user?.favorite_club ?? null);
  const country = useAuthStore((s) => s.user?.country ?? null);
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
    select: dealsOf,
  });
}

export function dealsOf(answer: Answer): StarDeal[] {
  const bySlug = new Map(answer.offers.map((offer) => [offer.slug, offer]));
  // A refunded one is neither the player's nor for sale again; one without a coin price (an older server) can't be bought here, only put on by who has it.
  const packs = answer.offers.flatMap((offer) => (offer.claimRefunded || !(offer.coinPrice || offer.claimed) ? [] : starPackOfSlug(offer.slug) ?? []));
  return starPicksFor(answer.club, answer.country, packs).map((pick) => {
    const offer = bySlug.get(starSlug(pick.pack))!;
    return { ...pick, offer, price: offer.coinPrice ?? 0 };
  });
}

/** The one outfit to show outside the Store: the player's goal, else the first they don't have (their club's, their country's, the best known). */
export function starToShow(deals: readonly StarDeal[], goal: string | null): StarDeal | null {
  const free = deals.filter((deal) => !deal.offer.claimed);
  return free.find((deal) => deal.pack.id === goal) ?? free[0] ?? null;
}
