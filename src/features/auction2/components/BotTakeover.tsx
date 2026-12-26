'use client';

import { useEffect, useState } from 'react';
import { Bot } from 'lucide-react';
import { useLocale } from '@/contexts/LocaleContext';
import { poppins } from '@/features/auction/constants/auction.constants';
import type { Auction2Seat } from '../types';

const NOTICE_MS = 5_000;

/** The mark on a seat whose manager left while a bot plays it on. */
export function BotTakeoverTag() {
  const { t } = useLocale();
  return (
    <span className="inline-flex items-center gap-1 whitespace-nowrap text-brand-yellow">
      <Bot className="size-3.5 shrink-0" aria-hidden="true" />
      {t('auction2.botPlays')}
    </span>
  );
}

/** Tells the table, once, that a manager left and a bot took the seat. Seats taken over before this screen opened are not news. */
export function BotTakeoverNotice({ seats }: { seats: readonly Auction2Seat[] }) {
  const { t } = useLocale();
  const taken = seats.filter((seat) => seat.botTakeover);
  const [told, setTold] = useState<readonly string[]>(() => taken.map((seat) => seat.seatId));
  const next = taken.find((seat) => !told.includes(seat.seatId));
  const nextId = next?.seatId;
  useEffect(() => {
    if (!nextId) return;
    const id = window.setTimeout(() => setTold((ids) => [...ids, nextId]), NOTICE_MS);
    return () => window.clearTimeout(id);
  }, [nextId]);
  return (
    <div role="status" className="pointer-events-none fixed inset-x-0 top-[calc(env(safe-area-inset-top)+6rem)] z-[95] flex justify-center px-4">
      {next && (
        <span className="flex max-w-full items-center gap-2 rounded-2xl border-2 border-brand-yellow bg-surface-page-alt/95 px-4 py-2.5 text-sm text-white shadow-lg" style={poppins}>
          <Bot className="size-5 shrink-0 text-brand-yellow" aria-hidden="true" />
          <span className="min-w-0 break-words">{t('auction2.botTookOver', { name: next.displayName })}</span>
        </span>
      )}
    </div>
  );
}
