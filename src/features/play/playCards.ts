"use client";

/**
 * What a Play-page game card is and where it goes: the catalog rows, links, guest handling, daily-reset clock and
 * search. Shared by today's AllGamesGrid and the Season 3 Play page so both behave the same.
 */

import { useCallback, useEffect, useState } from "react";
import type { MouseEvent } from "react";
import { ALL_DEMO_MODES, type DemoModeCard } from "@/features/demos/demoModes";
import { DAILY_CHALLENGE_SLUGS, PLAY_WITH_COINS_SLUGS } from "@/features/play/playCatalog";
import { dailyChallengePlayPath } from "@/lib/domain/dailyChallengeSlugs";
import { findPublicGameForCard, guestCardHref } from "@/lib/seo/public-games";
import { isMiniGamesEnabled } from "@/lib/features/playModes";
import { ROOM_GAMES_ENABLED } from "@/lib/config";
import { trackPlayCardClicked } from "@/lib/analytics/game-events";
import { trackGameCardClick } from "@/lib/analytics/public-games.analytics";
import { rememberPostAuthRedirect } from "@/lib/auth/postAuthRedirect";
import { useIsGuest } from "@/lib/auth/useIsGuest";
import { useAuthPromptStore } from "@/stores/authPrompt.store";
import { useDailyChallenges } from "@/lib/queries/dailyChallenges.queries";
import type { DailyChallengeSummary } from "@/lib/domain/dailyChallenge";
import { useLocale } from "@/contexts/LocaleContext";
import type { Locale } from "@/lib/i18n/messages";

/** Real in-app destinations for the modes that have shipped a page. */
export const REAL_ROUTES: Record<string, string> = {
  minuto: "/minuto",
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

/** ms until the next 00:00 UTC — the daily-challenge reset boundary. */
export function msUntilUtcReset(now: Date = new Date()): number {
  const next = new Date(now);
  next.setUTCHours(24, 0, 0, 0);
  return Math.max(0, next.getTime() - now.getTime());
}

export function formatCountdown(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000);
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(h)}:${pad(m)}:${pad(s)}`;
}

/** Coarse "7h 23m" label for a time left. */
export function formatUnlockIn(ms: number): string {
  const totalMinutes = Math.max(0, Math.floor(ms / 60_000));
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

/** Coarse "7h 23m" label until the daily reset, refreshed every 30s (drives the
 *  per-card "unlocks in" text; minute precision is plenty). Empty until mount. */
export function useUnlockInLabel(): string {
  const [ms, setMs] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setMs(msUntilUtcReset());
    tick();
    const id = window.setInterval(tick, 30_000);
    return () => window.clearInterval(id);
  }, []);
  return ms == null ? "" : formatUnlockIn(ms);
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
  return value.trim().toLowerCase().replace(/ς/g, "σ").replace(/ı/g, "i").replace(/ß/g, "ss").replace(/œ/g, "oe").replace(/æ/g, "ae").normalize("NFD").replace(/[̀-ͯ]/g, "");
}

/** Every language's title and description, so a player can find a game by the name they know it under. */
export function modeSearchTexts(mode: DemoModeCard): string[] {
  return [mode.title, mode.description]
    .flatMap((text) => [text.en, text.ka, text.es ?? "", text.tr ?? "", text.ru ?? "", text.pt ?? "", text.de ?? "", text.fr ?? "", text.el ?? ""])
    .concat(mode.slug);
}

export function matchesSearch(texts: string[], query: string): boolean {
  const q = searchKey(query);
  if (!q) return true;
  return texts.some((text) => searchKey(text).includes(q));
}

export function matchesQuery(mode: DemoModeCard, query: string): boolean {
  return matchesSearch(modeSearchTexts(mode), query);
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

/** Today's daily state for the cards on the page. */
export function useDailyCompletion() {
  const isGuest = useIsGuest();
  const { data: dailyChallenges = [] } = useDailyChallenges();
  const completedByType = new Map(dailyChallenges.map((challenge) => [challenge.challengeType, challenge.completedToday]));
  // A guest never has a completed daily (an account's cached list can outlive a logout).
  const isDailyCompleted = (mode: DemoModeCard): boolean =>
    !isGuest && mode.dailyType ? (completedByType.get(mode.dailyType) ?? false) : false;
  // Completion is over the cards actually shown in this row, not the backend's
  // active-challenge count (which is smaller — e.g. inactive/hidden types).
  // Only cards with a daily type report completion (Minuto, Buscaminas… don't),
  // so the rest stay out of the total or it could never be reached.
  const dailyTotal = DAILY_CHALLENGE_MODES.filter((mode) => mode.dailyType).length;
  const dailyDone = DAILY_CHALLENGE_MODES.filter(isDailyCompleted).length;
  return { isGuest, dailyChallenges: dailyChallenges as DailyChallengeSummary[], completedByType, isDailyCompleted, dailyTotal, dailyDone };
}
