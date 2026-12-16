"use client";

import type { ReactNode } from "react";
import dynamic from "next/dynamic";
import { useRoad } from "./useRoad";
import { TicketBanner } from "./SeasonRoadBanners";

export { SEASON_ROAD_ROUTE, seasonRoadHref } from "./SeasonRoadBanners";

const LocalRoad = process.env.NODE_ENV === "development"
  ? dynamic(() => import("./RoadDevPanel").then(m => m.RoadDevFixture), { ssr: false })
  : null;

/** Only substitute a sample track when the local API explicitly disables the Road. */
export function StoreRoadBoundary({ children, skipPreview = false }: { children: ReactNode; skipPreview?: boolean }) {
  const state = useRoad();
  if (!LocalRoad || !state.serverDisabled || skipPreview) return children;
  return <LocalRoad>{children}</LocalRoad>;
}

export function SeasonRoadEntry({ className, previewGuest = false }: { className?: string; previewGuest?: boolean }) {
  return (
    <div className={className} data-season-road-strip>
      <StoreRoadBoundary skipPreview={previewGuest}>
        <TicketBanner previewGuest={previewGuest} />
      </StoreRoadBoundary>
    </div>
  );
}
