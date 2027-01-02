import type { User } from "@/lib/types";
import { storage, STORAGE_KEYS } from "@/utils/storage";
import {
  extractFriendInviteCodeFromPath,
  normalizeFriendInviteCode,
} from "@/lib/friend/inviteCode";
import { isOnboardingComplete } from "./onboarding";
import { SEASON_3_ENABLED } from "@/lib/config";

export function buildFriendInvitePath(code: string): string | null {
  const normalized = normalizeFriendInviteCode(code);
  return normalized ? `/friend/room/${normalized}` : null;
}

export function buildFriendInviteUrl(code: string, origin?: string): string | null {
  const path = buildFriendInvitePath(code);
  if (!path) return null;
  const baseOrigin = origin ?? (process.env.NEXT_PUBLIC_NATIVE_APP === "1" ? process.env.NEXT_PUBLIC_SITE_URL
    : typeof window !== "undefined" ? window.location.origin : "");
  return baseOrigin ? `${baseOrigin}${path}` : path;
}

/**
 * Internal destinations a sign-in may return to besides friend invites: the app's
 * game entry points and the public locale pages (a visitor who signed in from a
 * public game page lands back on it). Same-origin, path-only, no query/hash.
 */
const RETURNABLE_PATH = /^\/(play|play\/friend|leaderboard|events|orshabatoba(?:\/quiz)?|auction|tic-tac-toe|friend|weekend-league|free-kicks|road-to-goal|trivia-mines|buscaminas|pistas|ultimo|minuto|ortak-futbolcu|sky-shot|son-harfle|daily-grid|football-tenable|horserace|codenames|dato-falso-futbolero|conexiones-futboleras|football-darts-501|football-draft|squad-spin|guess-the-goal|missing-xi|daily\/challenges\/[a-z0-9-]+|(en|ka|es|tr|ru|pt|de|fr|el|it|id|ar)(\/[a-z0-9-]+(\/[a-z0-9-]+)?)?)\/?$/;

export function normalizePostAuthRedirect(pathname: string | null | undefined): string | null {
  if (!pathname) return null;
  const code = extractFriendInviteCodeFromPath(pathname.split(/[?#]/)[0]);
  if (code) return buildFriendInvitePath(code);
  let path = pathname.split(/[?#]/)[0];
  if (path.startsWith("/ar/")) {
    try {
      path = decodeURI(path);
    } catch {
      return null;
    }
    if (/^\/ar(?:\/[a-z0-9ء-غف-ي-]+){1,2}\/?$/u.test(path)) return path.replace(/\/$/, "") + sharedDayIn(pathname);
  }
  if (!path.startsWith("/") || path.startsWith("//")) return null;
  // Season 3: the store (its items need an account) is where a visitor who opened it lands after signing in.
  if (SEASON_3_ENABLED && /^\/store\/?$/.test(path)) return "/store";
  if (!RETURNABLE_PATH.test(path)) return null;
  // The queries kept: a friend's challenge or a past day of Football Draft, and a shared day of the daily grid, Played for Both, Top 10 or Horserace.
  const kept = /^\/(football-draft\?(challenge=[A-Za-z0-9_-]{6,16}|dia=\d{4}-\d{2}-\d{2})|(daily-grid|ortak-futbolcu|football-tenable|horserace)\?dia=\d{4}-\d{2}-\d{2}(&c=[a-z]{2,8})?)$/.exec(pathname);
  if (kept) return pathname;
  // The public page of such a game, in whatever language.
  if (/^\/[a-z]{2}\/./.test(path)) return path.replace(/\/$/, "") + sharedDayIn(pathname);
  return path.length > 1 ? path.replace(/\/$/, "") : path;
}

/** The day, and whose it is, that a friend's link names; nothing when the query holds anything else. */
const sharedDayIn = (address: string): string => /\?dia=\d{4}-\d{2}-\d{2}(?:&c=[a-z]{2,8})?$/.exec(address)?.[0] ?? "";

/**
 * Pure but for the address: the page, with the day and the country (or the draft challenge) its address names, as
 * normalizePostAuthRedirect keeps them. Whoever leaves it to sign in comes back to that very day.
 */
export function pageWithLinkedDay(pathname: string): string {
  if (typeof window === "undefined" || window.location.pathname !== pathname) return pathname;
  const query = new URLSearchParams(window.location.search);
  // The sign-in page itself: its window closed and the header's button pressed leads on to what the page was opened for.
  if (pathname === "/play" && query.get("signin") === "1") return normalizePostAuthRedirect(query.get("next")) ?? pathname;
  const [challenge, day, country] = ["challenge", "dia", "c"].map((name) => query.get(name));
  if (challenge && pathname === "/football-draft") return `${pathname}?challenge=${challenge}`;
  return day ? `${pathname}?dia=${day}${country ? `&c=${country}` : ""}` : pathname;
}

export function rememberPostAuthRedirect(pathname: string | null | undefined): void {
  const redirect = normalizePostAuthRedirect(pathname);
  if (!redirect) return;
  storage.set(STORAGE_KEYS.POST_AUTH_REDIRECT, redirect);
}

/** The same for a press that leads to the sign-in page: a place nobody may return to also clears what an earlier, abandoned sign-in left. */
export function rememberForSignIn(pathname: string | null | undefined): void {
  storage.remove(STORAGE_KEYS.POST_AUTH_REDIRECT);
  rememberPostAuthRedirect(pathname);
}

export function consumePostAuthRedirect(): string | null {
  const redirect = normalizePostAuthRedirect(storage.get(STORAGE_KEYS.POST_AUTH_REDIRECT, ""));
  storage.remove(STORAGE_KEYS.POST_AUTH_REDIRECT);
  return redirect;
}

export function peekPostAuthRedirect(): string | null {
  return normalizePostAuthRedirect(storage.get(STORAGE_KEYS.POST_AUTH_REDIRECT, ""));
}

export function getPostAuthEntryRoute(user: User | null | undefined): "/play" | "/onboarding" | string {
  if (!isOnboardingComplete(user)) return "/onboarding";
  return consumePostAuthRedirect() ?? "/play";
}
