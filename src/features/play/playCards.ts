"use client";

/**
 * What a Play-page game card is and where it goes: the catalog rows, links, guest handling, daily-reset clock and
 * search. Shared by today's AllGamesGrid and the Season 3 Play page so both behave the same.
 */

import { useCallback, useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { MouseEvent } from "react";
import { ALL_DEMO_MODES, modeText, type DemoModeCard } from "@/features/demos/demoModes";
import type { GameTexts } from "@/features/demos/texts/types";
import { DAILY_CHALLENGE_SLUGS, PLAY_WITH_COINS_SLUGS } from "@/features/play/playCatalog";
import { dailyChallengePlayPath } from "@/lib/domain/dailyChallengeSlugs";
import { findPublicGameForCard, guestCardHref } from "@/lib/seo/public-game-links";
import { isMiniGamesEnabled } from "@/lib/features/playModes";
import { ROOM_GAMES_ENABLED, SEASON_3_ENABLED } from "@/lib/config";
import { trackPlayCardClicked } from "@/lib/analytics/game-events";
import { trackGameCardClick } from "@/lib/analytics/public-games.analytics";
import { rememberPostAuthRedirect } from "@/lib/auth/postAuthRedirect";
import { useIsGuest } from "@/lib/auth/useIsGuest";
import { useAuthPromptStore } from "@/stores/authPrompt.store";
import { useAuthStore } from "@/stores/auth.store";
import { DONE_TODAY_QUERY_KEY, fetchDoneToday, PlayApiError, type DoneToday } from "@/features/play/season3/playApi";
import { useDailyChallenges } from "@/lib/queries/dailyChallenges.queries";
import type { DailyChallengeSummary } from "@/lib/domain/dailyChallenge";
import { useLocale } from "@/contexts/LocaleContext";
import type { Locale } from "@/lib/i18n/messages";
import { formatUnit } from "@/lib/i18n/units";

/** App pages a signed-out visitor may open from a card although the mode has no public page: guests play its past days there. */
export const GUEST_APP_SLUGS = new Set(["sky-shot"]);

/** Real in-app destinations for the modes that have shipped a page. */
export const REAL_ROUTES: Record<string, string> = {
  minuto: "/minuto",
  "sky-shot": "/sky-shot",
  "shared-player": "/ortak-futbolcu",
  "name-chain": "/son-harfle",
  "football-horserace": "/horserace",
  "football-codenames": "/codenames",
  "dato-falso-futbolero": "/dato-falso-futbolero",
  "conexiones-futboleras": "/conexiones-futboleras",
  "football-darts-501": "/football-darts-501",
  "football-draft": "/football-draft",
  buscaminas: "/buscaminas",
  pistas: "/pistas",
  ultimo: "/ultimo",
  tenable: "/football-tenable",
  "mini-final-third": "/free-kicks",
  "mini-road-to-goal": "/road-to-goal",
  "mini-guess-the-goal": "/guess-the-goal",
  "mini-trivia-mines": "/trivia-mines",
  "mini-squad-spin": "/squad-spin",
};

/** Where a card links: the real daily route or game route. Only concept
 *  prototypes that have no shipped page fall back to their /demos preview.
 *  Guests get the same links; the click handler opens the sign-in dialog
 *  for anything that needs an account instead of detouring through demos. */
export function hrefFor(mode: DemoModeCard): string {
  if (mode.dailyType) return dailyChallengePlayPath(mode.dailyType);
  return REAL_ROUTES[mode.slug] ?? `/demos/${mode.slug}?from=/play`;
}

/** True when the destination is a shipped game (which also needs an account). */
export function hasRealRoute(mode: DemoModeCard): boolean {
  return Boolean(mode.dailyType) || mode.slug in REAL_ROUTES;
}

const MODE_BY_SLUG = new Map(ALL_DEMO_MODES.map((mode) => [mode.slug, mode]));
export const resolveModes = (slugs: string[]): DemoModeCard[] =>
  slugs
    .map((slug) => MODE_BY_SLUG.get(slug))
    .filter((mode): mode is DemoModeCard => Boolean(mode));

// Prototype modes (no shipped route yet) stay listed — they are being turned
// into real games — and open their /demos preview until their route lands.
export const DAILY_CHALLENGE_MODES = resolveModes(DAILY_CHALLENGE_SLUGS);
export const PLAY_WITH_COINS_MODES = isMiniGamesEnabled ? resolveModes(PLAY_WITH_COINS_SLUGS) : [];

/** The row in the server's order; a game the server did not list keeps its hand-made place at the end. */
export function inOrder(modes: DemoModeCard[], order: string[] | null): DemoModeCard[] {
  if (!order) return modes;
  const place = new Map(order.map((slug, index) => [slug, index]));
  return [...modes].sort((a, b) => (place.get(a.slug) ?? order.length) - (place.get(b.slug) ?? order.length));
}

export const STAT_SNIPER_ROOMS = ROOM_GAMES_ENABLED.includes("aproximado");
/** Modes with their own entry dialog instead of a link. */
export const MODAL_SLUGS = new Set(["lab-missing-xi", ...(STAT_SNIPER_ROOMS ? ["daily-statSniper"] : [])]);
// Their dialog also offers a way to play once today's daily is done (Stat Sniper: friends), so the done tile opens it.
export const MODAL_WHEN_COMPLETED = new Set(STAT_SNIPER_ROOMS ? ["daily-statSniper"] : []);

export type PlayCardGroup = "daily" | "coins" | "other";
export function playCardGroup(slug: string): PlayCardGroup {
  return PLAY_WITH_COINS_SLUGS.includes(slug) ? "coins" : DAILY_CHALLENGE_SLUGS.includes(slug) ? "daily" : "other";
}

/** ms until the next 00:00 UTC — the classic daily challenges' reset boundary. */
export function msUntilUtcReset(now: Date = new Date()): number {
  const next = new Date(now);
  next.setUTCHours(24, 0, 0, 0);
  return Math.max(0, next.getTime() - now.getTime());
}

/** The clock each group of daily games turns over on (the backend's own days). */
export type ResetZone = "UTC" | "America/Argentina/Buenos_Aires" | "Asia/Tbilisi";
const GUESS_THE_GOAL_SLUG = "mini-guess-the-goal";

/** The run games and Sky Shot: Buenos Aires. Guess the Goal: Georgia. The classic daily challenges: UTC. */
export function resetZoneOf(slug: string): ResetZone {
  if (slug === GUESS_THE_GOAL_SLUG) return "Asia/Tbilisi";
  return DAILY_RUN_SLUGS.has(slug) || slug === "sky-shot" ? "America/Argentina/Buenos_Aires" : "UTC";
}

const zoneFormats = new Map<ResetZone, Intl.DateTimeFormat>();
/** The wall clock in `zone` at `at`, as if it were UTC. */
function wallClock(zone: ResetZone, at: number): number {
  let format = zoneFormats.get(zone);
  if (!format) {
    format = new Intl.DateTimeFormat("en-US", { timeZone: zone, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" });
    zoneFormats.set(zone, format);
  }
  const part = Object.fromEntries(format.formatToParts(at).map(({ type, value }) => [type, Number(value)]));
  return Date.UTC(part.year!, part.month! - 1, part.day!, part.hour!, part.minute!, part.second!);
}

/** ms until the next midnight in `zone`, read from the zone's own rules (a clock change that day is counted). */
export function msUntilReset(zone: ResetZone, now: Date = new Date()): number {
  const at = Math.floor(now.getTime() / 1000) * 1000;
  const midnight = new Date(wallClock(zone, at)).setUTCHours(24, 0, 0, 0);
  // The offset in force at that midnight, not now: ask at the first guess, then once more at the corrected time.
  let target = midnight - (wallClock(zone, at) - at);
  target = midnight - (wallClock(zone, target) - target);
  return Math.max(0, target - now.getTime());
}

export function formatCountdown(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000);
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(h)}:${pad(m)}:${pad(s)}`;
}

/** Coarse "7h 23m" label for a time left, with the units in the reader's language outside English. */
export function formatUnlockIn(ms: number, locale: Locale = "en"): string {
  const totalMinutes = Math.max(0, Math.floor(ms / 60_000));
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  if (locale !== "en") {
    const minutes = formatUnit(m, "minute", locale);
    return h > 0 ? `${formatUnit(h, "hour", locale)} ${minutes}` : minutes;
  }
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

/** Coarse "7h 23m" label until a game's own reset, by its slug, refreshed every 30s (drives the
 *  per-card "unlocks in" text; minute precision is plenty). Empty until mount. */
export function useUnlockInLabel(): (slug: string) => string {
  const { locale } = useLocale();
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    const tick = () => setNow(new Date());
    tick();
    const id = window.setInterval(tick, 30_000);
    return () => window.clearInterval(id);
  }, []);
  return useCallback((slug) => (now ? formatUnlockIn(msUntilReset(resetZoneOf(slug), now), locale) : ""), [now, locale]);
}

/** Live HH:MM:SS to the daily reset; null until mount (avoids a hydration mismatch). */
export function useDailyResetCountdown(): string | null {
  const [text, setText] = useState<string | null>(null);
  useEffect(() => {
    const tick = () => setText(formatCountdown(msUntilUtcReset()));
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, []);
  return text;
}

// Accent- and case-insensitive so "Gol" finds "Golü" and "sut" finds "Şut" (Turkish ı folds to i).
export function searchKey(value: string): string {
  return value.trim().toLowerCase().replace(/ς/g, "σ").replace(/ı/g, "i").replace(/ß/g, "ss").replace(/œ/g, "oe").replace(/æ/g, "ae").normalize("NFD").replace(/[\u0300-\u036f\u0640\u064b-\u065f\u0670]/g, "").replace(/ى/g, "ي");
}

/** What a search finds a game by: its title and description on screen and in English. The other languages load with the search. */
export function modeSearchTexts(mode: DemoModeCard, texts: GameTexts | undefined): string[] {
  const { title, description } = modeText(mode, texts);
  return [...new Set([title, description, mode.title, mode.description, mode.slug])];
}

export function matchesSearch(texts: string[], query: string): boolean {
  const q = searchKey(query);
  if (!q) return true;
  return texts.some((text) => searchKey(text).includes(q));
}

/** `allTextsOf`: every language, so a player can find a game by the name they know it under (null until it loads). */
export function matchesQuery(mode: DemoModeCard, query: string, texts?: GameTexts, allTextsOf?: ((slug: string) => string[]) | null): boolean {
  return matchesSearch([...modeSearchTexts(mode, texts), ...(allTextsOf?.(mode.slug) ?? [])], query);
}

/** What a tap on a catalog card does. */
export type CardClickAction =
  | { kind: "public_page" }
  | { kind: "auth"; redirect: string | null }
  | { kind: "modal" }
  | { kind: "route" | "demo" };

export function resolveCardClick({ mode, isGuest, locale, hasModal }: { mode: DemoModeCard; isGuest: boolean; locale: Locale; hasModal: boolean }): CardClickAction {
  if (isGuest) {
    // Public page when the mode has one; otherwise the sign-in dialog
    // (never a /demos preview, which production does not serve).
    if (guestCardHref(mode, locale) && findPublicGameForCard(mode)) return { kind: "public_page" };
    // An app page a signed-out visitor may open although the mode has no public page (guests play its past days).
    if (GUEST_APP_SLUGS.has(mode.slug)) return { kind: "route" };
    return { kind: "auth", redirect: hasRealRoute(mode) ? hrefFor(mode) : null };
  }
  if (hasModal) return { kind: "modal" };
  return { kind: hasRealRoute(mode) ? "route" : "demo" };
}

/** The link a card carries: a signed-out visitor's public page, else the game itself. */
export function playCardHref(mode: DemoModeCard, isGuest: boolean, locale: Locale): string {
  return (isGuest ? guestCardHref(mode, locale) : null) ?? hrefFor(mode);
}

/**
 * The click handler of a catalog card's link: tracks the tap, and for guests without a public page or for modes
 * with their own dialog, cancels the navigation and opens the sign-in dialog or the mode's dialog instead.
 */
export function usePlayCardClick() {
  const { locale } = useLocale();
  const isGuest = useIsGuest();
  const openAuthPrompt = useAuthPromptStore((state) => state.open);
  return useCallback((event: MouseEvent, mode: DemoModeCard, onOpenMode?: (slug: string) => void) => {
    const group = playCardGroup(mode.slug);
    const action = resolveCardClick({ mode, isGuest, locale, hasModal: Boolean(onOpenMode) });
    const publicGame = findPublicGameForCard(mode);
    switch (action.kind) {
      case "public_page":
        trackPlayCardClicked({ slug: mode.slug, group, destination: "public_page" });
        if (publicGame) trackGameCardClick({ modeId: publicGame.modeId, surface: "hub", group: publicGame.group, destination: publicGame.destination.kind });
        return;
      case "auth":
        event.preventDefault();
        trackPlayCardClicked({ slug: mode.slug, group, destination: "auth" });
        trackGameCardClick({ modeId: publicGame?.modeId ?? mode.dailyType ?? mode.slug, surface: "hub", group: publicGame?.group ?? group, destination: "auth" });
        rememberPostAuthRedirect(action.redirect);
        openAuthPrompt();
        return;
      case "modal":
        event.preventDefault();
        trackPlayCardClicked({ slug: mode.slug, group, destination: "modal" });
        onOpenMode?.(mode.slug);
        return;
      default:
        trackPlayCardClicked({ slug: mode.slug, group, destination: action.kind });
    }
  }, [isGuest, locale, openAuthPrompt]);
}

/** The daily games kept as one run per member and day, which `/play/done-today` reports (backend `play.games.ts`). */
export const DAILY_RUN_SLUGS: ReadonlySet<string> = new Set([
  "tenable", "conexiones-futboleras", "football-darts-501", "mini-football-grid", "pistas", "shared-player",
  "football-horserace", "football-codenames", "dato-falso-futbolero", "name-chain", "minuto", "ultimo", "buscaminas",
  "football-draft",
]);

const releaseDayFormat = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Argentina/Buenos_Aires", year: "numeric", month: "2-digit", day: "2-digit" });
const NO_GAMES: ReadonlySet<string> = new Set();

const dayIn = (zone: ResetZone, now: Date) => new Date(wallClock(zone, now.getTime())).toISOString().slice(0, 10);

/**
 * The finished games of an answer, each only while its day is still today's on its own clock (Buenos Aires for the run
 * games): a tab left open past midnight shows nothing done.
 */
export function doneTodayGames(answer: DoneToday | undefined, now: Date = new Date()): ReadonlySet<string> {
  if (!answer) return NO_GAMES;
  const own = (answer.ownDay ?? []).filter((entry) => entry.day === dayIn(resetZoneOf(entry.game), now)).map((entry) => entry.game);
  const games = [...(answer.day === releaseDayFormat.format(now) ? answer.games : []), ...own];
  return games.length ? new Set(games) : NO_GAMES;
}

/** Milliseconds to the next Buenos Aires midnight, when the daily run games roll over. */
export const msUntilNextReleaseDay = (now: Date): number => msUntilReset("America/Argentina/Buenos_Aires", now);

/** Done by either source: the classic daily summary by type, or a finished run of a run-table game. Guests: never. */
export function isDailyDone(
  mode: DemoModeCard,
  input: { isGuest: boolean; completedByType: ReadonlyMap<string, boolean>; doneToday: ReadonlySet<string> },
): boolean {
  if (input.isGuest) return false;
  return (mode.dailyType ? (input.completedByType.get(mode.dailyType) ?? false) : false) || input.doneToday.has(mode.slug);
}

/** Season 3, members: the run-table daily games finished today. A failed read keeps the last answer (or none). */
export function useDoneToday(): ReadonlySet<string> {
  const status = useAuthStore((state) => state.status);
  const accountId = useAuthStore((state) => state.user?.id ?? null);
  const queryClient = useQueryClient();
  const enabled = SEASON_3_ENABLED && status === "authenticated" && accountId !== null;
  const { data } = useQuery({
    queryKey: [...DONE_TODAY_QUERY_KEY, accountId],
    queryFn: () => fetchDoneToday(accountId!),
    enabled,
    staleTime: 30_000,
    // Switched off (404), signed out or refused: no retry; the cards show the classic summary only.
    retry: (count, error) => !(error instanceof PlayApiError && error.status < 500) && count < 2,
    // Back on the page right after a finish elsewhere: read again rather than show the answer from before it.
    refetchOnMount: "always",
    refetchOnWindowFocus: true,
  });
  // Re-render at the day boundary, then read the new day's answer.
  const [boundary, setBoundary] = useState(0);
  useEffect(() => {
    if (!enabled) return;
    const timer = window.setTimeout(() => {
      setBoundary((count) => count + 1);
      void queryClient.invalidateQueries({ queryKey: DONE_TODAY_QUERY_KEY });
    }, Math.min(msUntilNextReleaseDay(new Date()), msUntilReset(resetZoneOf(GUESS_THE_GOAL_SLUG))) + 250);
    return () => window.clearTimeout(timer);
  }, [enabled, boundary, queryClient]);
  const now = new Date();
  const days = `${releaseDayFormat.format(now)} ${dayIn(resetZoneOf(GUESS_THE_GOAL_SLUG), now)}`;
  // `days`: read again when either day turns.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => doneTodayGames(data), [data, days]);
}

/** Today's daily state for the cards on the page. */
export function useDailyCompletion() {
  const isGuest = useIsGuest();
  const { data: dailyChallenges = [] } = useDailyChallenges();
  const doneToday = useDoneToday();
  const completedByType = new Map(dailyChallenges.map((challenge) => [challenge.challengeType, challenge.completedToday]));
  // A guest never has a completed daily (an account's cached list can outlive a logout).
  const isDailyCompleted = (mode: DemoModeCard): boolean => isDailyDone(mode, { isGuest, completedByType, doneToday });
  // Completion is over the cards actually shown in this row, not the backend's
  // active-challenge count (which is smaller — e.g. inactive/hidden types).
  // Only cards that can report completion count (a daily type, or with Season 3 a run-table game), or the total
  // could never be reached.
  const dailyTotal = DAILY_CHALLENGE_MODES.filter((mode) => mode.dailyType || (SEASON_3_ENABLED && (DAILY_RUN_SLUGS.has(mode.slug) || mode.slug === GUESS_THE_GOAL_SLUG))).length;
  const dailyDone = DAILY_CHALLENGE_MODES.filter(isDailyCompleted).length;
  return { isGuest, dailyChallenges: dailyChallenges as DailyChallengeSummary[], completedByType, isDailyCompleted, dailyTotal, dailyDone };
}
