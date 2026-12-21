'use client';

/**
 * Avatar + username trigger that opens a dropdown with Profile,
 * Settings, and Log Out actions. Shared by the desktop and mobile
 * headers; only the trigger layout + dropdown alignment differs.
 */

import { useOwnedBall } from "@/features/zone-match/api/zoneItems";
import dynamic from 'next/dynamic';
import { useOwnBestRankState } from '@/features/profile/season3/useOwnBestRank';
import { SEASON_3_ENABLED } from '@/lib/config';
import { useRankedProfile } from '@/lib/queries/ranked.queries';
import { DropdownMenu, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { AccountMenuContent } from './AccountMenuContent';
import { useLocale } from '@/contexts/LocaleContext';
import { useHasNewUnlocks } from '@/features/unlock/newUnlocks';
import { NewDot } from '@/features/unlock/NewDot';
import type { PlayerStats } from '@/types/game';

// Signed-out headers never render this menu, so they do not need the avatar
// catalogue. Preserve the existing 44 x round(44 * 1.4) frame while it loads.
const TierFrameAvatar = dynamic(
  () => import('@/components/TierFrameAvatar').then((module) => module.TierFrameAvatar),
  { ssr: false, loading: () => <div aria-hidden="true" className="shrink-0" style={{ width: 44, height: 62 }} /> },
);

interface AppShellProfileMenuProps {
  variant: 'desktop' | 'mobile';
  compactOnPhone?: boolean;
  playerStats: PlayerStats;
  authUserCountry?: string | null;
  onRequestLogout: () => void;
}

export function AppShellProfileMenu({
  variant,
  compactOnPhone,
  playerStats,
  authUserCountry,
  onRequestLogout,
}: AppShellProfileMenuProps) {
  const ballId = useOwnedBall();
  const { t, locale } = useLocale();
  const isDesktop = variant === 'desktop';
  const align = isDesktop ? 'end' : 'start';
  const { data: rankedProfile } = useRankedProfile();
  // Season 3: the best Elo of any ranked game (the one the player's card shows), nothing before the first rank.
  const { best, known } = useOwnBestRankState();
  const tier = (SEASON_3_ENABLED ? best?.tier : rankedProfile?.tier) ?? 'Academy';
  const rp = SEASON_3_ENABLED ? best?.rp ?? null : playerStats.rankPoints ?? 0;
  const unit = t('leaderboard.colRP');
  // Until the standings are read the pill waits; "Unranked" only for a read that found no rank.
  const waiting = SEASON_3_ENABLED && !known;
  const hasNew = useHasNewUnlocks();
  // Computers have the dotted Profile link in the sidebar; phones reach the profile only through this avatar.
  const phoneDot = hasNew && !isDesktop;

  const trigger = isDesktop ? (
    <button data-qb-profile-trigger="desktop" className="flex items-center gap-3 rounded-full px-1 py-1 hover:bg-white/5 transition-colors focus:outline-none">
      <TierFrameAvatar
        tier={tier}
        ballId={ballId}
        avatarCustomization={playerStats.avatarCustomization || { base: playerStats.avatar }}
        avatarFallback={playerStats.avatar}
        countryCode={authUserCountry ?? undefined}
        size="sm"
      />
      <div className="text-left">
        <div className="text-sm font-black uppercase tracking-wide text-white">
          {playerStats.username}
        </div>
        <div className="mt-0.5 inline-flex items-center rounded-full bg-brand-yellow px-2.5 py-0.5 text-xs font-black text-black">
          {waiting ? '…' : rp === null ? t('profileScreen.unranked') : SEASON_3_ENABLED ? `${rp.toLocaleString('en-US')} ${unit}` : `${rp}RP`}
        </div>
      </div>
    </button>
  ) : (
    <button data-qb-profile-trigger="mobile" className="flex min-w-0 items-center gap-2 rounded-full focus:outline-none">
      <span className="relative shrink-0">
        <TierFrameAvatar
          className={compactOnPhone ? "max-md:scale-110" : undefined}
          tier={tier}
          ballId={ballId}
          avatarCustomization={playerStats.avatarCustomization || { base: playerStats.avatar }}
          avatarFallback={playerStats.avatar}
          countryCode={authUserCountry ?? undefined}
          size="sm"
        />
        {phoneDot && <NewDot className="absolute -right-0.5 -top-0.5 z-10" />}
      </span>
      <div className={`flex min-w-0 flex-col items-start text-left ${compactOnPhone ? "max-md:sr-only" : ""}`}>
        <div className="max-w-[min(100%,8.5rem)] truncate text-sm max-[360px]:text-xs font-black uppercase tracking-[0.03em] text-white">
          {playerStats.username}
        </div>
        <div className="mt-1 inline-flex items-baseline gap-1 whitespace-nowrap self-start rounded-full bg-brand-yellow px-2 py-1 font-black uppercase leading-none text-black">
          <span className="text-[12px] tabular-nums">{waiting ? '…' : rp === null ? t('profileScreen.unranked') : SEASON_3_ENABLED ? rp.toLocaleString('en-US') : rp}</span>
          {!waiting && rp !== null && <span className="text-[9px] tracking-wide">{SEASON_3_ENABLED ? unit : 'RP'}</span>}
        </div>
      </div>
    </button>
  );

  return (
    <DropdownMenu dir={locale === 'ar' ? 'rtl' : 'ltr'}>
      <DropdownMenuTrigger asChild>{trigger}</DropdownMenuTrigger>
      <AccountMenuContent
        username={playerStats.username}
        level={playerStats.level}
        rankPoints={rp}
        align={align}
        showNew={phoneDot}
        onRequestLogout={onRequestLogout}
      />
    </DropdownMenu>
  );
}
