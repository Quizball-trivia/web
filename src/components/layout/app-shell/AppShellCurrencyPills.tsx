'use client';

/* eslint-disable @next/next/no-img-element -- Small navbar currency icons are static decorative assets. */

/**
 * The coin balance, linked to the store. Desktop and mobile differ only in
 * icon sizing and pill padding, so we expose a `variant` prop instead of
 * duplicating the markup in two layout files.
 */

import { markStoreSource } from '@/lib/analytics/storeSource';
import { SEASON_3_ENABLED } from '@/lib/config';
import Image from 'next/image';
import Link from 'next/link';
import { useLocale } from '@/contexts/LocaleContext';

interface AppShellCurrencyPillsProps {
  variant: 'desktop' | 'mobile';
  coins: number;
}

/** Season 3: the coin pill opens the store's Coins section (buy coins); its "+" says so. */
const COINS_HREF = SEASON_3_ENABLED ? '/store#coins' : '/store';

/** Our flat "+" (Season 3 only). */
function PlusMark({ size, className = "" }: { size: number; className?: string }) {
  return (
    <span className={`flex shrink-0 items-center justify-center rounded-full bg-black/85 ${className}`} style={{ width: size, height: size }} aria-hidden data-coins-plus>
      <svg viewBox="0 0 12 12" width={size * 0.6} height={size * 0.6}><path d="M6 2v8M2 6h8" stroke="#FFE500" strokeWidth="2.2" strokeLinecap="round" /></svg>
    </span>
  );
}

export function AppShellCurrencyPills({ variant, coins }: AppShellCurrencyPillsProps) {
  const { t } = useLocale();
  const coinsLabel = SEASON_3_ENABLED ? `${coins.toLocaleString()} · ${t('store.buyCoins')}` : undefined;
  if (variant === 'desktop') {
    return (
      <div className="flex items-center gap-3">
        <Link
          href={COINS_HREF}
        onClick={() => markStoreSource("coin_pill")}
          aria-label={coinsLabel}
          className="flex w-max items-center gap-1 pl-1.5 pr-3.5 py-1 rounded-full bg-brand-yellow hover:bg-brand-yellow-deep transition-all active:scale-95"
        >
          <Image src="/assets/coin-1.png?v=2" alt="Coins" width={24} height={24} className="size-6 shrink-0" />
          <span className="text-sm font-black text-black tabular-nums whitespace-nowrap">{coins.toLocaleString()}</span>
          {SEASON_3_ENABLED && <PlusMark size={18} />}
        </Link>
      </div>
    );
  }

  return (
    <>
      <Link
        href={COINS_HREF}
        onClick={() => markStoreSource("coin_pill")}
        aria-label={coinsLabel}
        className="flex h-8 w-max min-w-[72px] shrink-0 items-center gap-1.5 rounded-full bg-brand-yellow pl-1 pr-3 transition-colors hover:bg-brand-yellow-deep active:scale-95"
      >
        <span className="flex size-6 shrink-0 items-center justify-center">
          <img src="/assets/coin-1.png?v=2" alt="Coins" className="size-6 object-contain" />
        </span>
        <span className="text-sm font-black text-black tabular-nums whitespace-nowrap">{coins.toLocaleString()}</span>
        {/* The smallest phones need its room for the account menu; the pill still opens the coin shop. */}
        {SEASON_3_ENABLED && <PlusMark size={18} className="max-[360px]:hidden" />}
      </Link>
    </>
  );
}
