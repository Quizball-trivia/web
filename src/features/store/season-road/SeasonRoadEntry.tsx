"use client";

import dynamic from "next/dynamic";

import { SEASON_ROAD_ENABLED } from "@/features/season-road/flag";

const Premium = process.env.NODE_ENV === "development"
  ? dynamic(() => import("../PremiumStoreOffer").then(m => m.PremiumStoreOffer), { ssr: false })
  : null;

const Entry = dynamic(() => import("./SeasonPassRow").then((m) => m.SeasonPassRow), { ssr: false });

/** Keep test-mode subscriptions local. All builds can show the server-priced coin pass. */
export function SeasonRoadEntry() {
  if (!SEASON_ROAD_ENABLED) return null;
  return Premium ? <Premium /> : <Entry />;
}
