'use client';

import { useRouter } from 'next/navigation';
import { LogOut, Settings, User, Users } from 'lucide-react';
import { useLocale } from '@/contexts/LocaleContext';
import { openOwnCollection } from '@/features/unlock/newUnlocks';
import { NewDot } from '@/features/unlock/NewDot';
import {
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
} from '@/components/ui/dropdown-menu';

interface AccountMenuContentProps {
  username: string;
  level: number;
  /** Null until the player is placed: the label shows the level alone rather than a placeholder RP. */
  rankPoints: number | null;
  align: 'start' | 'end';
  /** The Play hero leaves Settings out where the desktop sidebar already has it (owner 12-21). */
  showSettings?: boolean;
  /** Unseen unlocks: Profile carries the red dot and opens the Collection. */
  showNew?: boolean;
  onRequestLogout: () => void;
  onCloseAutoFocus?: (event: Event) => void;
}

/** The account dropdown (Profile, Settings, Log out): the navbar's profile menu and the Play hero share it. */
export function AccountMenuContent({ username, level, rankPoints, align, showSettings = true, showNew = false, onRequestLogout, onCloseAutoFocus }: AccountMenuContentProps) {
  const router = useRouter();
  const { t } = useLocale();
  return (
    <DropdownMenuContent
      className="w-64 rounded-[20px] border-0 p-3 text-white font-poppins shadow-[0_18px_48px_rgba(0,0,0,0.45)]"
      style={{ backgroundColor: '#1645FF' }}
      align={align}
      onCloseAutoFocus={onCloseAutoFocus}
      forceMount
    >
      <DropdownMenuLabel className="font-normal px-2 pb-3">
        <div className="flex flex-col space-y-1">
          <p className="font-poppins text-base font-semibold uppercase tracking-[0.03em] leading-none text-white">
            {username}
          </p>
          <p className="font-poppins text-xs font-medium leading-none text-white/70">
            {rankPoints === null ? `${t('playProfile.level')} ${level}` : t('accountMenu.levelAndRp', { level, rp: rankPoints })}
          </p>
        </div>
      </DropdownMenuLabel>
      <DropdownMenuItem
        className="rounded-[12px] px-3 py-2.5 font-poppins text-sm font-semibold text-white focus:bg-white/15 focus:text-white"
        onClick={() => {
          if (!showNew) return router.push('/profile');
          router.push('/profile?tab=collection');
          openOwnCollection();
        }}
      >
        <User className="me-2 h-4 w-4 text-brand-yellow" />
        <span>{t('navigation.profile')}</span>
        {showNew && <NewDot className="ms-auto" />}
      </DropdownMenuItem>
      {showSettings && <DropdownMenuItem
        className="rounded-[12px] px-3 py-2.5 font-poppins text-sm font-semibold text-white focus:bg-white/15 focus:text-white"
        onClick={() => router.push('/settings')}
      >
        <Settings className="me-2 h-4 w-4 text-brand-yellow" />
        <span>{t('navigation.settings')}</span>
      </DropdownMenuItem>}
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
        <LogOut className="me-2 h-4 w-4 text-white" />
        <span>{t('accountMenu.logOut')}</span>
      </DropdownMenuItem>
    </DropdownMenuContent>
  );
}
