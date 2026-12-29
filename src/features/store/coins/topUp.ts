import type { RealMoneyOffer } from "./realMoney";

/** What it pays whichever of its items the buyer picks: an owned one is paid as coins, the others are not. */
export function coinsOf(offer: RealMoneyOffer): number {
  return Math.min(offer.quote.totalCoins, ...(offer.choices ?? []).map((choice) => choice.quote.totalCoins));
}

/**
 * The offer for a player `short` coins away from an item: the cheapest one whose coins cover it (more coins on a tie),
 * else none: paying must never leave them still short. Never one already bought, and never a bundle without coins.
 */
export function topUpFor(short: number, offers: readonly RealMoneyOffer[]): RealMoneyOffer | null {
  const open = offers.filter((offer) => !offer.claimed && coinsOf(offer) > 0 && (offer.quote.kind === "coin_pack" || offer.quote.kind === "chest"));
  const covering = open.filter((offer) => coinsOf(offer) >= short);
  return covering.reduce<RealMoneyOffer | null>((best, offer) =>
    !best || offer.quote.priceCents < best.quote.priceCents
    || (offer.quote.priceCents === best.quote.priceCents && coinsOf(offer) > coinsOf(best)) ? offer : best, null);
}
