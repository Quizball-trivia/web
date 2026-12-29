import type { ChestView, RealMoneyOffer } from "@/features/store/coins/realMoney";

export interface NewsBundle { chest: ChestView; offer: RealMoneyOffer }

/** The new bundles this member can still buy, the Fan Kit first. */
export function newsBundles(chests: readonly ChestView[], offers: readonly RealMoneyOffer[]): NewsBundle[] {
  return (["fan_kit", "toxic_cards"] as const).flatMap((tier) => {
    const chest = chests.find((c) => c.tier === tier);
    const offer = chest && offers.find((o) => o.slug === chest.slug);
    return chest && offer && !offer.claimed ? [{ chest, offer }] : [];
  });
}
