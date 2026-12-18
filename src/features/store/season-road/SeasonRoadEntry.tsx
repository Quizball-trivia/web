"use client";

import { nativeStore, DevicePremium } from "@/features/store/nativeBilling";
import dynamic from "next/dynamic";

import { SEASON_ROAD_ENABLED } from "@/features/season-road/flag";
import type { Membership } from "../premiumBilling";

const Offers = dynamic(() => import("../PremiumStoreOffer").then((m) => m.StoreOffers), { ssr: false });
const Entry = dynamic(() => import("./SeasonPassRow").then((m) => m.SeasonPassRow), { ssr: false });

export function SeasonRoadEntry({ membership }: { membership?: Membership }) {
  if (!SEASON_ROAD_ENABLED) return null;
  if (nativeStore) return <><DevicePremium membership={membership}/><Entry/></>;
  // Only local development may preview plans without a server-provided membership.
  if (membership || process.env.NODE_ENV === "development") return <Offers membership={membership} />;
  return <Entry />;
}
