'use client';

import Link from 'next/link';
import { useLocale } from '@/contexts/LocaleContext';
import { cn } from '@/lib/utils';
import { MOBILE_NAV_ITEMS } from './appShell.helpers';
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
  return (
    <div
      className="fixed inset-x-0 bottom-0 z-20 border-t border-border/50 bg-background"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      <nav className="grid grid-cols-5 max-[360px]:grid-cols-[1fr_1.25fr_1fr_1fr_1fr] items-stretch px-1 py-1.5">
        {MOBILE_NAV_ITEMS.map((item) => {
          const isActive = isPathActive(item.path, undefined);
          const showSocialBadge = item.path === '/play/friend' && socialBadgeCount > 0;
          return (
            <Link
              key={item.path}
              aria-current={isActive ? 'page' : undefined}
              href={item.path === '/play' ? homeHref : item.path}
              prefetch={prefetchRoutes ? undefined : false}
              className={cn(
                'relative flex min-w-0 flex-col items-center justify-center gap-1 rounded-lg py-2 transition-colors',
                isActive ? 'text-primary bg-secondary' : 'text-muted-foreground',
              )}
            >
              <item.icon className="size-5 shrink-0" />
              <span className="max-w-full text-center max-[360px]:tracking-tight text-[clamp(9px,2.6vw,11px)] leading-tight [overflow-wrap:anywhere]">{t(item.labelKey as MessageKey)}</span>
              {showSocialBadge && (
                <span className="absolute right-1 top-1 min-w-4 rounded-full bg-red-500 px-1 py-0.5 text-center text-[9px] font-black text-white">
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
