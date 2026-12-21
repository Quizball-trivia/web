import { FOOTBALL_CHESS_ENABLED, SEASON_ROAD_ENABLED, STICKERS_ENABLED } from "@/lib/config";

/**
 * The addresses of hidden Season 3 features. The middleware answers them with a 404 while their switch is off: the
 * pages sit behind AppAuthGate, which streams its loading screen (status 200) before a page's notFound() is reached.
 */
const HIDDEN: ReadonlyArray<readonly [path: string, on: boolean]> = [
  ["/football-chess", FOOTBALL_CHESS_ENABLED],
  ["/play/game/football-chess", FOOTBALL_CHESS_ENABLED],
  ["/stickers", STICKERS_ENABLED],
  ["/store/road", SEASON_ROAD_ENABLED],
];

export function isHiddenFeaturePath(decodedPathname: string): boolean {
  const path = decodedPathname.replace(/(.)\/+$/, "$1");
  return HIDDEN.some(([hidden, on]) => !on && path === hidden);
}
