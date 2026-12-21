import { isIdleRoute } from "@/features/unlock/unlockRoutes";

/**
 * Where a reward may open on its own: the browsing screens. Never on a game's own route, which holds the result (and
 * the next game started from it), nor in a friend room, where the next match starts.
 */
const BROWSING = new Set(["/leaderboard", "/events", "/social", "/settings", "/career", "/stickers", "/objectives", "/play/friend", "/daily/challenges"]);

export function isRewardRoute(pathname: string | null | undefined): boolean {
  if (!pathname) return false;
  const path = pathname.split(/[?#]/)[0]!.replace(/\/+$/, "") || "/";
  return isIdleRoute(path) || BROWSING.has(path) || path.startsWith("/play/game/");
}
