'use client';

import { useEffect, useState } from 'react';
import { animate, motion, useReducedMotion } from 'motion/react';
import { TrendingDown, TrendingUp } from 'lucide-react';
import { useLocale } from '@/contexts/LocaleContext';
import { useTierLabel } from '@/hooks/useTierLabel';
import { EMBLEM } from '@/features/showdown/emblems';
import { poppins } from '@/features/auction/constants/auction.constants';
import type { RankResultPayload } from '@/lib/realtime/socket.types';
import type { Auction2Seat, Auction2State } from '../types';
import { SeatAvatar } from './Auction2Bits';

const heavy = { ...poppins, fontWeight: 900 } as const;
const elo = (n: number) => Math.round(n).toLocaleString('en-US');
const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${Math.abs(n)}` : '0');
const tone = (n: number) => (n > 0 ? 'text-brand-green-light' : n < 0 ? 'text-brand-red-light' : 'text-white/70');

/** What the match did to each seat's Elo, by seat id; empty until the server has settled it (or the table was not rated). */
export function eloBySeat(state: Auction2State, result: RankResultPayload | null | undefined): Record<string, number> {
  if (result?.state !== 'settled') return {};
  return Object.fromEntries((result.table ?? []).flatMap((row) => {
    const seat = state.seats.find((entry) => entry.userId !== null && entry.userId === row.userId);
    return seat ? [[seat.seatId, row.deltaRp]] : [];
  }));
}

/** Counts from the Elo before the match to the one after it. */
function Counting({ from, to }: { from: number; to: number }) {
  const still = useReducedMotion();
  const [value, setValue] = useState(still ? to : from);
  useEffect(() => {
    if (still) return;
    const controls = animate(from, to, { delay: 0.7, duration: 1.3, ease: 'easeOut', onUpdate: setValue });
    return () => controls.stop();
  }, [from, to, still]);
  return <>{elo(still ? to : value)}</>;
}

/**
 * The end of a ranked auction in Elo: what it did to this manager, as large as the result deserves, and what it did to
 * everybody at the table.
 */
export function Auction2EloBoard({ state, result, selfSeat }: { state: Auction2State; result: RankResultPayload; selfSeat: Auction2Seat | null }) {
  const { t } = useLocale();
  const tierLabel = useTierLabel();
  const delta = result.deltaRp ?? 0;
  const after = result.placed ? result.rp : undefined;
  const bands = result.bands ?? [];
  const at = after === undefined ? -1 : bands.reduce((found, band, index) => (after >= band.minRp ? index : found), 0);
  const next = at >= 0 ? bands[at + 1] ?? null : null;
  const share = (value: number) => (next ? Math.min(1, Math.max(0, (value - bands[at].minRp) / (next.minRp - bands[at].minRp))) : 1);
  const emblem = result.tier && Object.hasOwn(EMBLEM, result.tier) ? EMBLEM[result.tier as keyof typeof EMBLEM] : null;
  const rows = (result.table ?? []).flatMap((row) => {
    const seat = state.seats.find((entry) => entry.userId !== null && entry.userId === row.userId);
    return seat ? [{ ...row, seat }] : [];
  });
  const Arrow = delta < 0 ? TrendingDown : TrendingUp;
  return (
    <motion.section
      initial={{ opacity: 0, y: 24, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: 'spring', stiffness: 200, damping: 22 }}
      className={`grid gap-5 rounded-3xl border-2 p-4 sm:p-6 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:grid-cols-1 lg:content-center ${delta > 0 ? 'border-brand-green/60 bg-gradient-to-br from-brand-green/20 to-black/50' : delta < 0 ? 'border-brand-red-rust/60 bg-gradient-to-br from-brand-red-rust/20 to-black/50' : 'border-white/15 bg-black/40'}`}
      style={poppins}
      data-elo-board
    >
      <div className="flex flex-col items-center justify-center gap-2 text-center">
        <p className="text-xs uppercase tracking-[0.2em] text-white/70">{t('auction2.eloTitle')}</p>
        <motion.p
          initial={{ scale: 0.3, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.25, type: 'spring', stiffness: 300, damping: 14 }}
          className={`flex items-center gap-2 text-6xl leading-none tabular-nums sm:text-8xl lg:text-7xl ${tone(delta)}`}
          style={heavy}
          data-elo-delta={delta}
        >
          {delta !== 0 && <Arrow className="size-9 sm:size-14" strokeWidth={3} aria-hidden="true" />}{signed(delta)}
        </motion.p>
        {after !== undefined ? (
          <>
            <p className="flex items-center gap-2.5 text-xl tabular-nums sm:text-2xl" style={heavy}>
              <span className="text-white/50">{elo(after - delta)}</span>
              <span className="text-white/40" aria-hidden="true">→</span>
              <span className="text-white"><Counting from={after - delta} to={after} /></span>
            </p>
            {result.tier && (
              <p className="flex items-center gap-2 text-base uppercase text-white" style={heavy}>
                {emblem && <span aria-hidden="true" className="size-10 bg-contain bg-center bg-no-repeat" style={{ backgroundImage: `url(/dev-emblems/patch/${emblem}.webp)` }} />}
                {tierLabel(result.tier)}
              </p>
            )}
            {next && (
              <div className="w-full max-w-xs">
                <div className="h-3 overflow-hidden rounded-full bg-white/15" aria-hidden="true">
                  <motion.div className={`h-full rounded-full ${delta < 0 ? 'bg-brand-red-rust' : 'bg-brand-green'}`} initial={{ width: `${share(after - delta) * 100}%` }} animate={{ width: `${share(after) * 100}%` }} transition={{ delay: 0.7, duration: 1.3, ease: 'easeOut' }} />
                </div>
                <p className="mt-1.5 text-xs text-white/60">{tierLabel(next.tier)} · {elo(next.minRp)}</p>
              </div>
            )}
          </>
        ) : result.placement && (
          <p className="rounded-full bg-brand-yellow/15 px-4 py-1.5 text-sm text-brand-yellow">{t('auction2.eloPlacing')} {result.placement.played}/{result.placement.needed}</p>
        )}
      </div>

      {rows.length > 0 && (
        <div>
          <p className="mb-2 text-xs uppercase tracking-[0.2em] text-white/70">{t('auction2.eloTable')}</p>
          <ol className="flex flex-col gap-1.5">
            {rows.map((row, index) => (
              <motion.li
                key={row.userId}
                initial={{ opacity: 0, x: 24 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.5 + index * 0.14 }}
                className={`flex items-center gap-2.5 rounded-2xl border px-3 py-2 ${row.seat.seatId === selfSeat?.seatId ? 'border-brand-yellow bg-brand-yellow/15' : 'border-white/10 bg-black/35'}`}
                data-elo-row={row.seat.seatId}
              >
                <span className="w-8 shrink-0 whitespace-nowrap text-lg tabular-nums text-white/70" style={heavy}>#{row.place}</span>
                <SeatAvatar seat={row.seat} size={38} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm text-white sm:text-base">{row.seat.displayName}</span>
                  <span className="block text-xs tabular-nums text-white/60">
                    {row.rp !== undefined ? <>{elo(row.rp - row.deltaRp)} → <span className="text-white">{elo(row.rp)}</span></> : t('auction2.eloPlacing')}
                  </span>
                </span>
                <span className={`shrink-0 text-2xl tabular-nums ${tone(row.deltaRp)}`} style={heavy}>{signed(row.deltaRp)}</span>
              </motion.li>
            ))}
          </ol>
        </div>
      )}
    </motion.section>
  );
}
