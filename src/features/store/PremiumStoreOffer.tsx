"use client";

import { useStoreWallet } from "@/lib/queries/store.queries";
import { StoreRoadBoundary } from "@/features/season-road/SeasonRoadEntry";
import type { Membership } from "./premiumBilling";
import { PremiumBanner } from "./PremiumPreview";
import { SeasonPassRow } from "./season-road/SeasonPassRow";

export function PremiumStoreOffer() {
  const { data } = useStoreWallet();
  return <StoreOffers membership={data?.premium} />;
}

export function StoreOffers({ membership, onPreview, previewPlans }: {
  membership?: Membership;
  onPreview?: () => void;
  previewPlans?: boolean;
}) {
  return (
    <div className="space-y-3">
      <section className="overflow-hidden rounded-[20px] bg-gradient-to-br from-brand-blue to-premium-deep">
        <PremiumBanner membership={membership} defaultOpen={previewPlans} />
      </section>
      <StoreRoadBoundary>
        <SeasonPassRow onPreview={onPreview} />
      </StoreRoadBoundary>
      <a href={onPreview ? "/store#coins" : "#coins"} className="block text-right text-sm font-semibold text-brand-yellow hover:underline">Coin packs ›</a>
    </div>
  );
}
