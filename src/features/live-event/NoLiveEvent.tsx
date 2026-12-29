'use client';

import Link from 'next/link';
import { Play } from 'lucide-react';
import { useLocale } from '@/contexts/LocaleContext';
import { PlayNext } from '@/features/play/season3/PlayNext';
import { skyShotCopy } from '@/features/sky-shot/skyShot.copy';
import { trackPlayCardClicked } from '@/lib/analytics/game-events';
import { STORAGE_KEYS, storage } from '@/utils/storage';

/** The Events tab when nothing is on: what can be played today instead (no show branding, so non-Georgian users never see ორშაბათობა). */
export function NoLiveEvent() {
  const { locale, t } = useLocale();
  return (
    <div className="mx-auto w-full max-w-xl px-4 py-6 font-poppins text-white" data-no-live-event>
      <p className="text-sm font-semibold text-white/65">{t('playSeason3.noLiveEvent')}</p>
      <h1 className="mt-1 text-2xl font-black uppercase leading-tight">{t('playSeason3.onToday')}</h1>
      <Link href="/sky-shot" onClick={() => {
        trackPlayCardClicked({ slug: 'sky-shot', group: 'daily', destination: 'quick_play' });
        storage.set(STORAGE_KEYS.LOCALE, locale);
      }}
        className="relative isolate mt-4 block overflow-hidden rounded-[20px] bg-surface-card-deep p-5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-yellow">
        <span className="absolute inset-0 -z-10 bg-[url(/assets/play-redesign/matchday/flat/longshot.webp)] bg-cover bg-right rtl:-scale-x-100" aria-hidden />
        <span className="absolute inset-0 -z-10 bg-gradient-to-r from-surface-page-alt via-surface-page-alt/85 to-transparent rtl:bg-gradient-to-l" aria-hidden />
        <span className="block max-w-[62%]">
          <b className="block text-2xl font-black uppercase leading-none">{t('playSeason3.longshotTitle', { title: skyShotCopy(locale).brand.join('') })}</b>
          <span className="mt-2 block text-sm font-medium text-white/85">{t('playSeason3.questionsToday')}</span>
          <span className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-xl bg-brand-yellow px-5 text-sm font-black uppercase text-black"><Play className="size-4" fill="currentColor" aria-hidden />{t('playSeason3.play')}</span>
        </span>
      </Link>
      <PlayNext className="mt-6" title={t('playSeason3.rankedGames')} />
    </div>
  );
}
