'use client';

/**
 * Avatar + username trigger that opens a dropdown with Profile,
 * Settings, and Log Out actions. Shared by the desktop and mobile
 * headers; only the trigger layout + dropdown alignment differs.
 */

import { useOwnedBall } from "@/features/zone-match/api/zoneItems";
import { useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import { useOwnBestRankState } from '@/features/profile/season3/useOwnBestRank';
import { SEASON_3_ENABLED } from '@/lib/config';
import { useRankedProfile } from '@/lib/queries/ranked.queries';
import { useLocale } from '@/contexts/LocaleContext';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { LogOut, Settings, User, Users } from 'lucide-react';
import { openOwnCollection, useHasNewUnlocks } from '@/features/unlock/newUnlocks';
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
  const router = useRouter();
  const ballId = useOwnedBall();
  const { t } = useLocale();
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
    <DropdownMenu>
      <DropdownMenuTrigger asChild>{trigger}</DropdownMenuTrigger>
      <DropdownMenuContent
        className="w-64 rounded-[20px] border-0 p-3 text-white font-poppins shadow-[0_18px_48px_rgba(0,0,0,0.45)]"
        style={{ backgroundColor: '#1645FF' }}
        align={align}
        forceMount
      >
        <DropdownMenuLabel className="font-normal px-2 pb-3">
          <div className="flex flex-col space-y-1">
            <p className="font-poppins text-base font-semibold uppercase tracking-[0.03em] leading-none text-white">
              {playerStats.username}
            </p>
            <p className="font-poppins text-xs font-medium leading-none text-white/70">
              {t('accountMenu.levelAndRp', { level: playerStats.level, rp: rp === null ? '–' : rp })}
            </p>
          </div>
        </DropdownMenuLabel>
        <DropdownMenuItem
          className="rounded-[12px] px-3 py-2.5 font-poppins text-sm font-semibold text-white focus:bg-white/15 focus:text-white"
          onClick={() => {
            if (!phoneDot) return router.push('/profile');
            router.push('/profile?tab=collection');
            openOwnCollection();
          }}
        >
          <User className="mr-2 h-4 w-4 text-brand-yellow" />
          <span>{t('navigation.profile')}</span>
          {phoneDot && <NewDot className="ml-auto" />}
        </DropdownMenuItem>
        <DropdownMenuItem
          className="rounded-[12px] px-3 py-2.5 font-poppins text-sm font-semibold text-white focus:bg-white/15 focus:text-white"
          onClick={() => router.push('/settings')}
        >
          <Settings className="mr-2 h-4 w-4 text-brand-yellow" />
          <span>{t('navigation.settings')}</span>
        </DropdownMenuItem>
        {process.env.NEXT_PUBLIC_NATIVE_APP === "1" && <DropdownMenuItem
          className="rounded-[12px] px-3 py-2.5 font-poppins text-sm font-semibold text-white focus:bg-white/15 focus:text-white"
          onClick={() => router.push('/social')}
        >
          <Users className="me-2 size-4 text-brand-yellow" />
          <span>{t('navigation.social')}</span>
        </DropdownMenuItem>}
        <DropdownMenuItem
          onClick={onRequestLogout}
          className="mt-2 justify-center rounded-[16px] bg-brand-red-soft px-3 py-3 font-poppins text-sm font-semibold uppercase text-white transition-colors focus:bg-brand-red-deep focus:text-white hover:bg-brand-red-deep"
        >
          <LogOut className="mr-2 h-4 w-4 text-white" />
          <span>{t('accountMenu.logOut')}</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
