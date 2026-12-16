/**
 * Pure helpers + constants for the AppShell split.
 *
 * No React, no hooks. The view-model hook + scene components consume
 * these without dragging extra deps.
 */

import { CalendarDays, Home, Medal, Gem, UserRound } from 'lucide-react';
import type { MessageKey } from '@/lib/i18n/messages';
import { isPlaySurface } from '@/lib/routes/publicHub';

const ALL_MOBILE_NAV_ITEMS = [
  { path: '/play', labelKey: 'navigation.home', icon: Home },
  { path: '/leaderboard', labelKey: 'navigation.leaderboard', icon: Medal },
  { path: '/events', labelKey: 'navigation.events', icon: CalendarDays },
  { path: '/social', labelKey: 'navigation.social', icon: UserRound },
  { path: '/store', labelKey: 'navigation.store', icon: Gem },
] as const;

// Events stays visible while the Weekend League is paused: it hosts live
// events such as the Orshabatoba podcast night (2026-11-23).
export const MOBILE_NAV_ITEMS = ALL_MOBILE_NAV_ITEMS;

export const HIDE_NAV_PATHS = ['/game', '/onboarding', '/pistas', '/buscaminas', '/ultimo', '/minuto', '/ortak-futbolcu', '/son-harfle', '/daily-grid', '/football-tenable', '/horserace', '/codenames', '/dato-falso-futbolero', '/conexiones-futboleras', '/football-darts-501', '/football-draft'];
export const HEADER_PATHS = ['/', '/play', '/events', '/leaderboard', '/social', '/profile', '/store', '/career', '/daily'];

/** The mobile header shows on the listed app paths and on the public hub / game pages. */
export function showsHeader(currentPath: string): boolean {
  if (isPlaySurface(currentPath)) return true;
  return HEADER_PATHS.some((p) => (p === '/' ? currentPath === '/' : currentPath.startsWith(p)));
}

/** Path used for nav highlighting: the public hub and game pages count as Play. */
export const navPathOf = (currentPath: string): string => (isPlaySurface(currentPath) ? '/play' : currentPath);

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
  const basePath = path.split('?')[0];
  if (exact) return currentPath === basePath;
  return currentPath === basePath || currentPath.startsWith(`${basePath}/`);
}
