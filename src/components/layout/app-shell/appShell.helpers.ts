/**
 * Pure helpers + constants for the AppShell split.
 *
 * No React, no hooks. The view-model hook + scene components consume
 * these without dragging extra deps.
 */

import { CalendarDays, CircleUserRound, Home, Medal, Gem, Users } from 'lucide-react';
import type { MessageKey } from '@/lib/i18n/messages';
import { isHubPath, isPlaySurface } from '@/lib/routes/publicHub';

export const MOBILE_NAV_ITEMS = [
  { path: '/play', labelKey: 'navigation.home', icon: Home },
  { path: '/social', labelKey: 'navigation.friends', icon: Users },
  // Five or six tabs share a phone's width: the full word broke mid-word in Spanish and Georgian.
  { path: '/leaderboard', labelKey: 'navigation.leaderboardShort', icon: Medal },
  { path: '/events', labelKey: 'navigation.events', icon: CalendarDays },
  { path: '/store', labelKey: 'navigation.store', icon: Gem },
  { path: '/profile', labelKey: 'navigation.profile', icon: CircleUserRound },
] as const;

/** The Events tab is for the people the Monday show is for (useShowsEventsTab); its page stays open to direct links. */
export const visibleNavItems = <T extends { path: string }>(items: readonly T[], eventsTab: boolean): readonly T[] =>
  eventsTab ? items : items.filter((item) => item.path !== '/events');

export const HIDE_NAV_PATHS = ['/game', '/onboarding', '/pistas', '/buscaminas', '/ultimo', '/minuto', '/ortak-futbolcu', '/son-harfle', '/daily-grid', '/football-tenable', '/horserace', '/codenames', '/dato-falso-futbolero', '/conexiones-futboleras', '/football-darts-501', '/football-draft'];
export const HEADER_PATHS = ['/', '/play', '/events', '/leaderboard', '/social', '/profile', '/store', '/career', '/daily'];

/** The floating friends button: built, but not in this release (owner, 2026-12-21). */
export const FRIENDS_LAUNCHER_RELEASED = false;

// Only browsing surfaces opt in. New game routes should never pick up a floating control.
const FRIENDS_SCREENS = new Set([
  '/', '/play', '/play/friend', '/friend', '/social', '/leaderboard', '/events', '/weekend-league',
  '/profile', '/settings', '/career', '/stickers', '/collection', '/badges', '/store', '/store/road',
  '/objectives', '/daily/challenges', '/mini-games',
]);

export function showsFriendsLauncher(path: string, immersive: boolean, waiting: boolean): boolean {
  // The mobile waiting room takes over the shell too, but still needs invites.
  if (path.startsWith('/friend/room/')) return waiting;
  if (immersive) return false;
  return FRIENDS_SCREENS.has(path) || isHubPath(path) || path.startsWith('/profile/') ||
    path.startsWith('/badges/') || /^\/season\/[^/]+\/team$/.test(path);
}

/** The mobile header shows on the listed app paths and on the public hub / game pages. */
export function showsHeader(currentPath: string): boolean {
  if (isPlaySurface(currentPath)) return true;
  return HEADER_PATHS.some((p) => (p === '/' ? currentPath === '/' : currentPath.startsWith(p)));
}

/** Friends and Rooms share one Friends navigation entry, with tabs to switch between them (owner 12-21). */
export function navPathOf(currentPath: string): string {
  if (currentPath === '/social' || currentPath === '/play/friend' || currentPath === '/friend' || currentPath.startsWith('/friend/room/')) {
    return '/social';
  }
  return isPlaySurface(currentPath) ? '/play' : currentPath;
}

type TranslateFn = (key: MessageKey, params?: Record<string, string | number>) => string;

export function formatRejoinCopy(t: TranslateFn, remainingReconnects: number, compact = false): string {
  if (remainingReconnects <= 0) {
    return compact
      ? t('appShell.rejoinNowLastMobile')
      : t('appShell.rejoinNowLastDesktop');
  }

  const label = remainingReconnects === 1
    ? t('appShell.reconnect')
    : t('appShell.reconnects');
  return compact
    ? t('appShell.rejoinShortMany', { count: remainingReconnects, label })
    : t('appShell.rejoinNowToContinue', { count: remainingReconnects, label });
}

export function isPathActive(currentPath: string, path: string, exact?: boolean): boolean {
  if (path === '/') return currentPath === '/';
  if (currentPath === '/play/friend' && path === '/play') return false;
  const basePath = path.split('?')[0];
  if (exact) return currentPath === basePath;
  return currentPath === basePath || currentPath.startsWith(`${basePath}/`);
}
