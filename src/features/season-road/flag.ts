import { SEASON_3_ENABLED } from "@/lib/config";

/**
 * Whether the Season Road exists in this build: its page, the store strip and the Earn rows' Road links all read this,
 * so none of them links to a missing page. The Road runs on placeholder XP until the season XP ledger exists, so it is
 * local development only: never in a staging or production build, whatever flags are set.
 */
export function seasonRoadAvailable(season3: boolean, nodeEnv: string | undefined): boolean {
  return season3 && nodeEnv === "development";
}

export const SEASON_ROAD_ENABLED = seasonRoadAvailable(SEASON_3_ENABLED, process.env.NODE_ENV);

export const SEASON_ROAD_ROUTE = "/store/road";
/** A Road level's link (the store's Earn row opens the Road on that level). */
export const seasonRoadHref = (level?: number) => (level ? `${SEASON_ROAD_ROUTE}?road=${level}` : SEASON_ROAD_ROUTE);
