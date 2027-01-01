'use client';

import Link from 'next/link';
import { useLocale } from '@/contexts/LocaleContext';
import { StoreNewTag } from '@/features/store/news/StoreNewTag';
import { NewDot } from '@/features/unlock/NewDot';
import { openOwnCollection, useHasNewUnlocks } from '@/features/unlock/newUnlocks';
import { cn } from '@/lib/utils';
import { useShowsEventsTab } from '@/features/live-event/useShowsEventsTab';
import { MOBILE_NAV_ITEMS, visibleNavItems } from './appShell.helpers';
import { TabSettled, useTabNavigation } from './tabNavigation';
import type { MessageKey } from '@/lib/i18n/messages';

interface AppShellMobileBottomNavProps {
  isPathActive: (path: string, exact?: boolean) => boolean;
  /** Home destination: the member Play or the guest's locale hub. */
  homeHref?: string;
  prefetchRoutes?: boolean;
  socialBadgeCount: number;
}

export function AppShellMobileBottomNav({ isPathActive, homeHref = '/play', prefetchRoutes = true, socialBadgeCount }: AppShellMobileBottomNavProps) {
  const { t } = useLocale();
  const hasNew = useHasNewUnlocks();
  const items = visibleNavItems(MOBILE_NAV_ITEMS, useShowsEventsTab());
  const tabs = useTabNavigation(prefetchRoutes, items.length);
  return (
    <div
      className="fixed inset-x-0 bottom-0 z-20 border-t border-border/50 bg-background"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      {/* Five tabs, six with Events: each as wide as its word needs, or "Leaderboard" is cut on every phone. */}
      <nav className={cn('grid items-stretch px-1 py-1.5', items.length === 6 ? 'grid-cols-[repeat(6,auto)]' : 'grid-cols-[repeat(5,auto)]')}>
        {items.map((item, index) => {
          const isActive = tabs.tapped ? tabs.tapped === item.path : isPathActive(item.path, undefined);
          const showNew = item.path === '/profile' && hasNew;
          const href = item.path === '/play' ? homeHref : showNew ? '/profile?tab=collection' : item.path;
          const showSocialBadge = item.path === '/social' && socialBadgeCount > 0;
          return (
            <Link
              key={item.path}
              aria-current={isActive ? 'page' : undefined}
              href={href}
              onClick={showNew ? (event) => {
                // A new tab or window opens its own Collection; this one stays where it is.
                if (event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) openOwnCollection();
              } : undefined}
              {...tabs.linkProps(item.path, href, index)}
              className={cn(
                'relative flex min-w-0 flex-col items-center justify-center gap-1 rounded-lg py-2 transition-colors',
                isActive ? 'font-bold text-white' : 'text-muted-foreground',
              )}
            >
              <TabSettled path={item.path} onSettled={tabs.settled} />
              <item.icon className="size-5 shrink-0" />
              <span className="block max-w-full truncate px-0.5 text-center text-xs leading-tight">{t(item.labelKey as MessageKey)}</span>
              {item.path === '/store' && <StoreNewTag className="absolute end-1 top-0.5" />}
              {showNew && <NewDot className="absolute start-1/2 top-1.5 ms-1.5" />}
              {showSocialBadge && (
                <span className="absolute right-1 top-1 min-w-4 rounded-full bg-red-500 px-1 py-0.5 text-center text-xs font-black text-white">
                  {socialBadgeCount > 99 ? '99+' : socialBadgeCount}
                </span>
              )}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
