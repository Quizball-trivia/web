import { FOOTBALL_CHESS_ENABLED, GUEST_LOBBIES_ENABLED, SEASON_3_ENABLED } from "@/lib/config";
import { isLocale, type Locale } from "@/lib/i18n/locale";
import { PUBLIC_GAMES_FOLDER } from "@/lib/seo/game-page-paths";

/**
 * The Play screen is the hub for members (/play) and for signed-out visitors
 * (/en, /ka, /es). These helpers are the single place that knows which paths
 * belong to that public surface, so the auth gate, the shell chrome and the
 * nav active state agree.
 */
export const hubPath = (locale: Locale): string => `/${locale}`;

const segmentsOf = (pathname: string): string[] => pathname.split("/").filter(Boolean);

/** `/en` → "en"; anything else → null. */
export function hubLocaleOf(pathname: string | null | undefined): Locale | null {
  if (!pathname) return null;
  const segments = segmentsOf(pathname);
  return segments.length === 1 && isLocale(segments[0]) ? segments[0] : null;
}

export const isHubPath = (pathname: string | null | undefined): boolean => hubLocaleOf(pathname) !== null;

/** `/{locale}/{games folder}/...` — the public game pages and the daily collection. */
export function isPublicGamePath(pathname: string | null | undefined): boolean {
  if (!pathname) return false;
  const segments = segmentsOf(pathname);
  const [locale, folder] = segments;
  if (!folder || !isLocale(locale)) return false;
  // usePathname returns Arabic folders percent-encoded after hydration.
  // Compare a single segment so escaped separators cannot change the route.
  if (locale === "ar" && folder.includes("%")) {
    try {
      return decodeURIComponent(folder) === PUBLIC_GAMES_FOLDER.ar;
    } catch {
      return false;
    }
  }
  return folder === PUBLIC_GAMES_FOLDER[locale];
}

/** Locale of the public surface the visitor is on, if any. */
export function publicLocaleOf(pathname: string | null | undefined): Locale | null {
  const hub = hubLocaleOf(pathname);
  if (hub) return hub;
  if (!isPublicGamePath(pathname)) return null;
  const first = segmentsOf(pathname ?? "")[0];
  return isLocale(first) ? first : null;
}

/** Routes a signed-out visitor may browse; every auth-gated action there opens the sign-in dialog. */
/** Friend-room surfaces guests may use once guest lobbies ship: the hub, rooms, and the three game runtimes. */
export function isGuestLobbyPath(pathname: string): boolean {
  return (
    pathname === "/play/friend" ||
    pathname === "/friend" ||
    pathname.startsWith("/friend/room/") ||
    pathname === "/auction" ||
    pathname === "/tic-tac-toe" ||
    pathname === "/game" ||
    pathname.startsWith("/duelo/") ||
    pathname.startsWith("/sala/") ||
    // Season 3: the ranked 1v1 queue of a room game (guests play for a provisional rank).
    (SEASON_3_ENABLED && pathname.startsWith("/online/")) ||
    // Ranked 2.0 (zone match) beta queue: guests may search during the playtest.
    pathname === "/ranked2"
  );
}

export function isGuestAllowedPath(pathname: string | null | undefined): boolean {
  if (!pathname) return false;
  if (pathname === "/" || pathname === "/play") return true;
  // Same-phone Tic Tac Toe keeps the game on the device: no account and no guest session.
  if (pathname === "/tic-tac-toe/local") return true;
  if (pathname === "/leaderboard" || pathname === "/events" || pathname === "/orshabatoba" || pathname === "/orshabatoba/quiz" || pathname === "/weekend-league" || pathname === "/buscaminas" || pathname === "/pistas" || pathname === "/ultimo" || pathname === "/minuto" || pathname === "/ortak-futbolcu" || pathname === "/sky-shot" || pathname === "/son-harfle" || pathname === "/daily-grid" || pathname === "/football-tenable" || pathname === "/horserace" || pathname === "/codenames" || pathname === "/dato-falso-futbolero" || pathname === "/conexiones-futboleras" || pathname === "/football-darts-501" || pathname === "/football-draft") return true;
  // Season 3: Football Treble (online, friends) and, behind its own switch, Football Chess against the computer (their public pages' Play now).
  if (SEASON_3_ENABLED && pathname === "/football-treble") return true;
  if (pathname === "/football-chess") return FOOTBALL_CHESS_ENABLED;
  // Season 3: a member's game page sends a visitor on to that game's public page (or the Play page) itself.
  if (SEASON_3_ENABLED && pathname.startsWith("/play/game/")) return true;
  if (GUEST_LOBBIES_ENABLED && isGuestLobbyPath(pathname)) return true;
  return isHubPath(pathname) || isPublicGamePath(pathname);
}

/** Paths where the nav highlights "Play". */
export const isPlaySurface = (pathname: string | null | undefined): boolean =>
  pathname === "/play" || isHubPath(pathname) || isPublicGamePath(pathname);
