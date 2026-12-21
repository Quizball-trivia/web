"use client";

import dynamic from "next/dynamic";

import { SEASON_ROAD_ENABLED } from "@/features/season-road/flag";

const Entry = dynamic(() => import("./SeasonPassRow").then((m) => m.SeasonPassRow), { ssr: false });

export function SeasonRoadEntry() {
  return SEASON_ROAD_ENABLED ? <Entry /> : null;
}
