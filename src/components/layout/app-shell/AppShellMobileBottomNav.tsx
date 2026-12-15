'use client';

/**
 * On the Play hub, phones use four text tabs with Events and Social under More.
 * Tablets and other pages keep the five icon tabs.
 *
 * Active state comes from the shell's path-active helper so the
 * highlight rule stays centralised.
 */

import Link from 'next/link';
import { useId } from 'react';
import { useLocale } from '@/contexts/LocaleContext';
import { cn } from '@/lib/utils';
import { MOBILE_NAV_ITEMS } from './appShell.helpers';
import type { MessageKey } from '@/lib/i18n/messages';

interface AppShellMobileBottomNavProps {
  playHub?: boolean;
  isPathActive: (path: string, exact?: boolean) => boolean;
  /** Home destination: the member Play or the guest's locale hub. */
  homeHref?: string;
  prefetchRoutes?: boolean;
  socialBadgeCount: number;
}

export function AppShellMobileBottomNav({ playHub, isPathActive, homeHref = '/play', prefetchRoutes = true, socialBadgeCount }: AppShellMobileBottomNavProps) {
  const { t } = useLocale();
  const moreId = useId();
  return (
    <div
      className={cn("fixed bottom-0 left-0 right-0 z-20 bg-background border-t border-border/50", playHub && "max-md:border-0 max-md:bg-play-nav")}
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      {playHub && (
        <nav className={cn(
          "flex h-14 items-stretch justify-evenly gap-1 font-poppins text-[clamp(9px,2.65vw,12px)] font-extrabold uppercase text-white md:hidden [&>a]:justify-center [&>a]:grow",
          // The Next and Query devtools float over the two bottom corners.
          process.env.NODE_ENV === "development" ? "px-[min(17vw,64px)]" : "px-3",
        )}>
          <Link className="flex items-center text-brand-green-light" aria-current="page" href={homeHref} prefetch={prefetchRoutes}>{t("navigation.play")}</Link>
          <Link className="flex items-center" href="/leaderboard" prefetch={prefetchRoutes}>{t("navigation.leaderboard")}</Link>
          <Link className="flex items-center" href="/store" prefetch={prefetchRoutes}>{t("navigation.store")}</Link>
          <button type="button" popoverTarget={moreId} className="relative grow uppercase">
            {t("playSeason3.more")}
            {socialBadgeCount > 0 && <span className="absolute right-0 top-2 size-2 rounded-full bg-brand-red" />}
          </button>
          <div id={moreId} popover="auto" onClickCapture={(e) => e.currentTarget.hidePopover()}
            className="fixed inset-auto bottom-[calc(4rem+env(safe-area-inset-bottom))] right-3 m-0 min-w-40 rounded-2xl border border-white/15 bg-play-panel p-2 text-sm text-white shadow-xl">
            <Link href="/events" prefetch={prefetchRoutes} className="flex min-h-12 items-center px-3">{t("navigation.events")}</Link>
            <Link href="/social" prefetch={prefetchRoutes} className="flex min-h-12 items-center justify-between gap-4 px-3">
              {t("navigation.social")}{socialBadgeCount > 0 && <span className="text-brand-yellow">{socialBadgeCount}</span>}
            </Link>
          </div>
        </nav>
      )}
      <nav className={cn("flex items-stretch px-1 py-2", playHub && "max-md:hidden")}>
        {MOBILE_NAV_ITEMS.map((item) => {
          const isActive = isPathActive(item.path, undefined);
          const showSocialBadge = item.path === '/social' && socialBadgeCount > 0;
          return (
            <Link
              key={item.path}
              href={item.path === '/play' ? homeHref : item.path}
              prefetch={prefetchRoutes ? undefined : false}
              className={cn(
                'relative flex min-w-0 flex-1 flex-col items-center gap-1 rounded-lg px-1 py-2 transition-colors',
                isActive ? 'text-primary bg-secondary' : 'text-muted-foreground',
              )}
            >
              <item.icon className="size-5 shrink-0" />
              <span className="max-w-full truncate text-[11px] leading-none">{t(item.labelKey as MessageKey)}</span>
              {showSocialBadge && (
                <span className="absolute right-1 top-1 min-w-4 rounded-full bg-red-500 px-1 py-0.5 text-center text-[9px] font-black text-white">
                  {socialBadgeCount}
                </span>
              )}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
