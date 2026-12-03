"use client";

import { PassStrip, TicketBanner } from "./SeasonRoadBanners";

export { SEASON_ROAD_ROUTE, seasonRoadHref } from "./SeasonRoadBanners";

/**
 * The store's top strip for the free Season 3 Road: the next item, the XP to it, and a way into the Road. No timer, no
 * price: the Road is free and the season ends when the owner closes it.
 */
export function SeasonRoadEntry({ className, previewGuest = false }: { className?: string; previewGuest?: boolean }) {
  return (
    <div className={className} data-season-road-strip>
      <TicketBanner previewGuest={previewGuest} />
      {!previewGuest && <PassStrip className="mt-2" />}
    </div>
  );
}
