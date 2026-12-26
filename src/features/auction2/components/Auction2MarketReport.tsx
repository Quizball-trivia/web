'use client';

import { motion } from 'motion/react';
import { useLocale } from '@/contexts/LocaleContext';
import { formatMoney } from '@/features/auction/data';
import type { MessageKey } from '@/lib/i18n/messages';
import { marketReport, seatOf, type MarketPick } from '../logic';
import { poppins } from '@/features/auction/constants/auction.constants';
import type { Auction2State } from '../types';
import { ReportFlag } from '@/features/report';
import { FootballerPhoto, RatingChip, SeatAvatar } from './Auction2Bits';

/**
 * Right after bidding, once every rating is out: the steal of the auction, the biggest flop, the priciest signing,
 * the best player bought, who splashed the cash and who kept it (owner 12-21).
 */
export function Auction2MarketReport({ state, selfSeatId }: { state: Auction2State; selfSeatId: string | null }) {
  const { t, locale } = useLocale();
  const report = marketReport(state);
  const name = (seatId: string) => seatOf(state, seatId)?.displayName ?? '';
  const picks: Array<{ key: MessageKey; pick: MarketPick | null; tone: string; note: MessageKey }> = [
    { key: 'auction2.marketSteal', pick: report.steal, tone: 'border-brand-green/60 bg-brand-green/10', note: 'auction2.marketStealNote' },
    { key: 'auction2.marketFlop', pick: report.flop, tone: 'border-brand-red/60 bg-brand-red/10', note: 'auction2.marketFlopNote' },
    { key: 'auction2.marketPriciest', pick: report.priciest, tone: 'border-brand-yellow/50 bg-brand-yellow/10', note: 'auction2.marketPriciestNote' },
    { key: 'auction2.marketBest', pick: report.best, tone: 'border-white/15 bg-white/5', note: 'auction2.marketBestNote' },
  ];
  return (
    <div className="flex flex-col gap-3">
      <div className="grid gap-3 sm:grid-cols-2">
        {picks.map(({ key, pick, tone, note }, index) => pick && (
          <motion.div
            key={key}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.35 }}
            className={`flex items-center gap-4 rounded-3xl border p-4 ${tone} ${pick.seatId === selfSeatId ? 'ring-2 ring-brand-yellow' : ''}`}
            data-market={key}
          >
            <FootballerPhoto footballer={pick.footballer} size={84} />
            <div className="min-w-0 flex-1">
              <p className="text-[11px] uppercase tracking-wide text-white/70" style={poppins}>{t(key)}</p>
              <p className="truncate text-lg text-white sm:text-xl" style={poppins}>{pick.footballer.name}</p>
              <p className="truncate text-sm text-white/75" style={poppins}>
                {t(note, { price: formatMoney(pick.price), manager: name(pick.seatId) })}
              </p>
            </div>
            {typeof pick.footballer.rating === 'number' && <RatingChip rating={pick.footballer.rating} size="xl" />}
            {!pick.footballer.academy && <ReportFlag target={{ game: 'auction', place: 'match', context: state.matchId }} locale={locale} items={[{ refId: pick.footballer.id, label: pick.footballer.name }]} bare className="-mx-2 self-start text-white" />}
          </motion.div>
        ))}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {report.spender && (
          <MoneyLine state={state} seatId={report.spender.seatId} label={t('auction2.marketSpender')} amount={formatMoney(report.spender.spent)} />
        )}
        {report.saver && (
          <MoneyLine state={state} seatId={report.saver.seatId} label={t('auction2.marketSaver')} amount={formatMoney(report.saver.left)} />
        )}
      </div>
    </div>
  );
}

function MoneyLine({ state, seatId, label, amount }: { state: Auction2State; seatId: string; label: string; amount: string }) {
  const seat = seatOf(state, seatId);
  if (!seat) return null;
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-black/30 px-3 py-2">
      <SeatAvatar seat={seat} size={36} />
      <div className="min-w-0 flex-1">
        <p className="text-[11px] uppercase tracking-wide text-white/70" style={poppins}>{label}</p>
        <p className="truncate text-sm text-white" style={poppins}>{seat.displayName}</p>
      </div>
      <p className="text-lg tabular-nums text-brand-yellow" style={poppins}>{amount}</p>
    </div>
  );
}
