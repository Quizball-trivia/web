'use client';

/* eslint-disable @next/next/no-img-element -- Small navbar currency icons are static decorative assets. */

/**
 * Coins link to the store. Tickets open the refill details. Desktop and mobile
 * differ only in icon sizing and pill padding, so we expose a
 * `variant` prop instead of duplicating the markup in two layout
 * files.
 */

import { useRef, useState } from 'react';
import { Ticket } from 'lucide-react';
import { RankedTicketOffer } from '@/features/store/tickets/RankedTicketOffer';
import { SEASON_3_ENABLED } from '@/lib/config';
import Image from 'next/image';
import Link from 'next/link';
import { useLocale } from '@/contexts/LocaleContext';

interface AppShellCurrencyPillsProps {
  variant: 'desktop' | 'mobile';
  coins: number;
  tickets: number;
  showTickets: boolean;
}

/** Season 3: the coin pill opens the store's Coins section (buy coins); its "+" says so. */
const COINS_HREF = SEASON_3_ENABLED ? '/store#coins' : '/store';

/** Our flat "+" (Season 3 only). */
function PlusMark({ size }: { size: number }) {
  return (
    <span className="flex shrink-0 items-center justify-center rounded-full bg-black/85" style={{ width: size, height: size }} aria-hidden data-coins-plus>
      <svg viewBox="0 0 12 12" width={size * 0.6} height={size * 0.6}><path d="M6 2v8M2 6h8" stroke="#FFE500" strokeWidth="2.2" strokeLinecap="round" /></svg>
    </span>
  );
}

export function AppShellCurrencyPills({ variant, coins, tickets, showTickets }: AppShellCurrencyPillsProps) {
  const { t, locale } = useLocale();
  const coinsLabel = SEASON_3_ENABLED ? `${coins.toLocaleString(locale)} · ${t('store.buyCoins')}` : undefined;
  const [open, setOpen] = useState(false);
  const ticketButton = useRef<HTMLButtonElement>(null);
  const ticketPill = showTickets && (
    <>
      <button ref={ticketButton} type="button" aria-label={`${t('store.ticketsTitle')} · ${tickets}`} aria-haspopup="dialog"
        onClick={() => setOpen(true)}
        className={`flex min-h-8 shrink-0 items-center justify-center gap-1.5 rounded-full px-3 py-1 text-sm font-black tabular-nums text-white transition-transform active:scale-95 ${tickets === 0 ? 'bg-ticket-empty' : 'bg-brand-green-light'}`}>
        <Ticket size={17} aria-hidden strokeWidth={2.7} />
        {tickets}
      </button>
      {open && <RankedTicketOffer returnFocusRef={ticketButton} tickets={tickets} onClose={() => setOpen(false)} />}
    </>
  );
  if (variant === 'desktop') {
    return (
      <div className="flex items-center gap-3">
        <Link
          href={COINS_HREF}
          aria-label={coinsLabel}
          className="flex w-max items-center gap-1 pl-1.5 pr-3.5 py-1 rounded-full bg-brand-yellow hover:bg-brand-yellow-deep transition-all active:scale-95"
        >
          <Image src="/assets/coin-1.png?v=2" alt="Coins" width={24} height={24} className="size-6 shrink-0" />
          <span className="text-sm font-black text-black tabular-nums whitespace-nowrap">{coins.toLocaleString(locale)}</span>
          {SEASON_3_ENABLED && <PlusMark size={18} />}
        </Link>
        {ticketPill}
      </div>
    );
  }

  return (
    <>
      <Link
        href={COINS_HREF}
        aria-label={coinsLabel}
        className="flex h-8 w-max min-w-[72px] shrink-0 items-center gap-1.5 rounded-full bg-brand-yellow pl-1 pr-3 transition-colors hover:bg-brand-yellow-deep active:scale-95"
      >
        <span className="flex size-6 shrink-0 items-center justify-center">
          <img src="/assets/coin-1.png?v=2" alt="Coins" className="size-6 object-contain" />
        </span>
        <span className="text-sm font-black text-black tabular-nums whitespace-nowrap">{coins.toLocaleString(locale)}</span>
        {SEASON_3_ENABLED && <PlusMark size={18} />}
      </Link>

      {ticketPill}
    </>
  );
}
