import type { RealMoneyOffer } from "./realMoney";

/**
 * The offer for a player `short` coins away from an item: the cheapest one whose coins cover it (more coins on a tie),
 * else none: paying must never leave them still short. Never one already bought, and never a bundle without coins.
 */
export function topUpFor(short: number, offers: readonly RealMoneyOffer[]): RealMoneyOffer | null {
  const open = offers.filter((offer) => !offer.claimed && offer.quote.totalCoins > 0 && (offer.quote.kind === "coin_pack" || offer.quote.kind === "chest"));
  const covering = open.filter((offer) => offer.quote.totalCoins >= short);
  return covering.reduce<RealMoneyOffer | null>((best, offer) =>
    !best || offer.quote.priceCents < best.quote.priceCents
    || (offer.quote.priceCents === best.quote.priceCents && offer.quote.totalCoins > best.quote.totalCoins) ? offer : best, null);
}
