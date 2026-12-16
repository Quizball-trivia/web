"use client";

import { Suspense } from "react";
import { AuctionPackReturn } from "@/features/auction-packs/AuctionPackReturn";

/** Stripe's return for an Auction pack, in the tab the room opened for paying. */
export default function AuctionPackDonePage() {
  return (
    <Suspense>
      <AuctionPackReturn />
    </Suspense>
  );
}
