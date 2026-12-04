import { SEASON_3_ENABLED } from "@/lib/config";

/**
 * Whether the Season Road exists in this build: its page (also the Season Pass's Stripe return), the store strip and the
 * Earn rows' Road links. Season 3 on; the server's switch then decides per member (`useRoad().road`), so the Road shows
 * only while both are on.
 */
export const SEASON_ROAD_ENABLED = SEASON_3_ENABLED;

export const SEASON_ROAD_ROUTE = "/store/road";
/** A Road level's link (the store's Earn row opens the Road on that level). */
export const seasonRoadHref = (level?: number) => (level ? `${SEASON_ROAD_ROUTE}?road=${level}` : SEASON_ROAD_ROUTE);
