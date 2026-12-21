/**
 * Whether the Season Road and Season Pass exist in this build: the Road page (also the pass's Stripe return), the pass
 * strip under the coin packs, the level bars and the Collection's Road items. Off unless NEXT_PUBLIC_S3_SEASON_ROAD=1
 * with Season 3 on (see lib/config); the server's switch then decides per member (`useRoad().road`), so the Road shows
 * only while both are on.
 */
export { SEASON_ROAD_ENABLED } from "@/lib/config";

export const SEASON_ROAD_ROUTE = "/store/road";
/** A Road level's link (the store's Earn row opens the Road on that level). */
export const seasonRoadHref = (level?: number) => (level ? `${SEASON_ROAD_ROUTE}?road=${level}` : SEASON_ROAD_ROUTE);
