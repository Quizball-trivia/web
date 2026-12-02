"use client";

import dynamic from "next/dynamic";

import { SEASON_ROAD_ENABLED } from "@/features/season-road/flag";

const Entry = dynamic(() => import("@/features/season-road/SeasonRoadEntry").then((m) => m.SeasonRoadEntry), { ssr: false });

/** Mount point under "New" for the free Season Road strip; the Road lives in features/season-road (/store/road). */
export function SeasonRoadEntry() {
  return SEASON_ROAD_ENABLED ? <Entry /> : null;
}
