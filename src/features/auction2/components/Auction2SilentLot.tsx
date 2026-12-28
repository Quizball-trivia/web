'use client';

import { latinDigits } from '@/lib/i18n/digits';
import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Check, Crown, EyeOff, Lock } from 'lucide-react';
import { useLocale } from '@/contexts/LocaleContext';
import { formatMoney } from '@/features/auction/data';
import { poppins } from '@/features/auction/constants/auction.constants';
import { seatOf } from '../logic';
import { SILENT_REVEAL_MS, foldCost } from '../pace';
import type { Auction2Lot, Auction2Seat, Auction2State } from '../types';
import { useServerNow } from '../useAuction2Match';
import { SeatAvatar } from './Auction2Bits';

const heavy = { ...poppins, fontWeight: 900 } as const;
const MILLION = 1_000_000;

/**
 * The silent auction's numbers are opened before the hammer falls: for a moment the room stays as it was while they
 * turn over, then the sale goes on as any other. `opened` is the settled lot during that moment.
 */
export function useSilentReveal(state: Auction2State): { shown: Auction2State; opened: Auction2Lot | null } {
  const [seen, setSeen] = useState(state);
  const [held, setHeld] = useState<{ lotId: string; before: Auction2State } | null>(null);
  if (seen !== state) {
    const [was, is] = [seen.currentLot, state.currentLot];
    setSeen(state);
    if (was?.silent && was.resolution === null && is?.lotId === was.lotId && is.resolution === 'sold' && is.bids.length > 0) setHeld({ lotId: is.lotId, before: seen });
  }
  const heldLotId = held?.lotId ?? null;
  useEffect(() => {
    if (!heldLotId) return;
    const id = window.setTimeout(() => setHeld(null), SILENT_REVEAL_MS);
    return () => window.clearTimeout(id);
  }, [heldLotId]);
  // The next lot is up already (a slow tab): nothing to hold back.
  if (!held || state.currentLot?.lotId !== held.lotId) return { shown: state, opened: null };
  return { shown: { ...held.before, currentLot: { ...held.before.currentLot!, clockEndsAt: null } }, opened: state.currentLot };
}

/** "Silent auction": what is about to happen, over the whole room, and three seconds to get ready. */
export function SilentAnnouncement({ lot, serverOffsetMs }: { lot: Auction2Lot; serverOffsetMs: number }) {
  const { t } = useLocale();
  const now = useServerNow(serverOffsetMs, 100, true);
  const still = useReducedMotion();
  const leftMs = lot.silent ? Date.parse(lot.silent.from) - now : 0;
  const open = lot.resolution === null && leftMs > 0;
  const seconds = Math.min(3, Math.ceil(leftMs / 1000));
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="pointer-events-none absolute inset-0 z-[60] flex items-center justify-center bg-black/75 px-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          role="alert"
          data-silent-announcement
        >
          <motion.div
            className="relative flex w-full max-w-lg flex-col items-center gap-3 overflow-hidden rounded-[28px] border-4 border-brand-yellow bg-surface-page-alt px-6 py-7 text-center shadow-[0_0_80px_rgba(255,216,77,0.35)]"
            initial={still ? false : { scale: 0.6, rotate: -5, y: 30 }}
            animate={{ scale: 1, rotate: 0, y: 0 }}
            exit={still ? undefined : { scale: 1.15, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 320, damping: 20 }}
          >
            <motion.span
              className="grid size-16 place-items-center rounded-full bg-brand-yellow text-black"
              animate={still ? undefined : { rotate: [0, -8, 8, 0], scale: [1, 1.08, 1] }}
              transition={{ duration: 0.9, delay: 0.3 }}
            >
              <EyeOff className="size-9" strokeWidth={2.5} aria-hidden="true" />
            </motion.span>
            <h2 className="text-3xl uppercase leading-none text-brand-yellow sm:text-5xl" style={heavy}>{t('auction2.silentTitle')}</h2>
            <p className="max-w-sm text-sm leading-snug text-white sm:text-lg" style={poppins}>{t('auction2.silentIntro')}</p>
            <motion.span key={seconds} initial={still ? false : { scale: 1.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="text-5xl tabular-nums leading-none text-white" style={heavy} aria-hidden="true">
              {seconds}
            </motion.span>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** Where a manager writes his number: one field, one button, no taking it back. Everybody sees who is ready, nobody what they wrote. */
export function SilentControls({ state, lot, seat, held, onBid, onPass }: {
  state: Auction2State;
  lot: Auction2Lot;
  seat: Auction2Seat | null;
  /** His number as the server holds it (after a reload): 0 when he passed. */
  held: number | null;
  onBid: (amount: number) => void;
  onPass: () => void;
}) {
  const { t } = useLocale();
  const [typed, setTyped] = useState('');
  const [sent, setSent] = useState<number | null>(null);
  const inIt = lot.eligibleSeatIds.filter((id) => !lot.outSeatIds.includes(id));
  const ready = lot.silent?.seatIds ?? [];
  const arrived = seat !== null && ready.includes(seat.seatId);
  // Written here but never heard of by the server (the connection died with it): the field comes back, to write again.
  useEffect(() => {
    if (sent === null || arrived || held !== null) return;
    const id = window.setTimeout(() => setSent(null), 2_500);
    return () => window.clearTimeout(id);
  }, [sent, arrived, held]);
  const mine = held ?? sent;
  const step = state.rules.bidStep;
  const amount = typed === '' ? null : Number(typed) * MILLION;
  const valid = amount !== null && amount >= lot.minBid && seat !== null && amount <= seat.maxBid && amount % step === 0;
  const add = (millions: number) => setTyped(String(Math.min((seat?.maxBid ?? 0) / MILLION, Math.max(lot.minBid / MILLION, Number(typed || 0) + millions))));
  const cost = seat ? foldCost(seat, lot, state.rules.minBid) : null;
  const canWrite = seat !== null && !seat.forfeited && inIt.includes(seat.seatId);
  const people = (
    <div className="flex items-center justify-center gap-3" style={poppins}>
      <span className="flex gap-1.5">
        {inIt.map((id) => {
          const entry = seatOf(state, id);
          const done = ready.includes(id);
          return entry && (
            <span key={id} className={`relative rounded-full transition ${done ? '' : 'opacity-40'}`} title={entry.displayName}>
              <SeatAvatar seat={entry} size={30} />
              {done && <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} className="absolute -bottom-1 -right-1 grid size-4 place-items-center rounded-full bg-brand-green text-white"><Check className="size-3" strokeWidth={4} aria-hidden="true" /></motion.span>}
            </span>
          );
        })}
      </span>
      <span className="text-xs tabular-nums text-white/70" role="status">{t('auction2.silentCount', { count: ready.filter((id) => inIt.includes(id)).length, total: inIt.length })}</span>
    </div>
  );
  if (!canWrite || mine !== null) {
    return (
      <div className="flex flex-col gap-2.5">
        {canWrite && (
          <p className="flex items-center justify-center gap-2 rounded-2xl bg-white/5 px-4 py-3 text-center text-sm text-white" style={poppins} role="status" data-silent-written>
            <Lock className="size-4 shrink-0 text-brand-yellow" aria-hidden="true" />
            {mine ? t('auction2.silentWritten', { amount: formatMoney(mine) }) : t('auction2.silentPassed')}
          </p>
        )}
        {people}
      </div>
    );
  }
  return (
    <form
      className="flex flex-col gap-2"
      onSubmit={(event) => { event.preventDefault(); if (valid && amount !== null) { setSent(amount); onBid(amount); } }}
      data-silent-controls
    >
      <div className="flex flex-wrap items-stretch gap-2">
        <label className="flex h-14 sideways:h-11 min-w-[9rem] flex-1 items-center gap-1.5 rounded-2xl border-2 border-brand-yellow bg-black/40 px-4 focus-within:ring-2 focus-within:ring-brand-yellow">
          <span className="text-2xl text-white/60" style={heavy}>€</span>
          <input
            type="text"
            inputMode="numeric"
            autoFocus
            value={typed}
            onChange={(event) => setTyped(latinDigits(event.target.value).replace(/[^0-9]/g, '').slice(0, 4))}
            aria-label={t('auction2.silentWrite')}
            placeholder="?"
            className="w-full min-w-0 bg-transparent text-center text-3xl tabular-nums text-white outline-none placeholder:text-white/30"
            style={heavy}
          />
          <span className="text-2xl text-white/60" style={heavy}>M</span>
        </label>
        <div className="flex gap-1.5 sideways:order-last">
          {[1, 5, 20].map((millions) => (
            <button key={millions} type="button" onClick={() => add(millions)} className="h-14 sideways:h-11 w-12 rounded-2xl bg-white/10 text-base text-white transition hover:bg-white/15" style={heavy}>+{millions}</button>
          ))}
        </div>
        <button type="submit" disabled={!valid} className="h-14 sideways:h-11 flex-1 whitespace-nowrap rounded-2xl bg-brand-yellow px-4 text-base uppercase text-black transition hover:bg-brand-yellow/90 disabled:opacity-35" style={heavy}>
          {t('auction2.silentSend')}
        </button>
        <button type="button" onClick={() => { setSent(0); onPass(); }} className="h-14 sideways:h-11 rounded-2xl bg-white/10 px-4 text-sm text-white/85 transition hover:bg-white/15" style={poppins}
          title={cost && 'pay' in cost ? t('auction2.foldCost', { amount: formatMoney(cost.pay) }) : undefined}>
          {t('auction2.silentPass')}
        </button>
      </div>
      <p className="text-center text-[11px] text-white/60" style={poppins}>{t('auction2.maxBid', { amount: formatMoney(seat.maxBid) })}</p>
      {people}
    </form>
  );
}

/** Every number turned over at the same moment, then the highest one stands out. */
export function SilentReveal({ state, lot, selfSeatId }: { state: Auction2State; lot: Auction2Lot | null; selfSeatId: string | null }) {
  const { t } = useLocale();
  const still = useReducedMotion();
  const top = lot?.bids[lot.bids.length - 1]?.amount ?? 0;
  const tied = lot ? lot.bids.filter((bid) => bid.amount === top).length > 1 : false;
  return (
    <AnimatePresence>
      {lot && (
        <motion.div key={lot.lotId} className="pointer-events-none absolute inset-0 z-[60] flex items-center justify-center bg-black/80 px-3 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} data-silent-reveal>
          <div className="flex w-full max-w-3xl flex-col items-center gap-4">
            <motion.h2 initial={still ? false : { y: -16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="text-center text-2xl uppercase text-brand-yellow sm:text-4xl" style={heavy}>{t('auction2.silentReveal')}</motion.h2>
            <div className="flex w-full flex-wrap justify-center gap-2 sm:gap-3">
              {lot.eligibleSeatIds.map((seatId) => {
                const seat = seatOf(state, seatId);
                const written = lot.bids.find((bid) => bid.seatId === seatId)?.amount ?? 0;
                const winner = seatId === lot.winnerSeatId;
                if (!seat) return null;
                return (
                  <motion.div
                    key={seatId}
                    className="flex w-[46%] flex-col items-center gap-2 rounded-3xl border-4 bg-surface-page-alt px-2 py-3 sm:w-40 sm:py-4"
                    initial={{ borderColor: 'rgba(255,255,255,0.15)', scale: 1, filter: 'brightness(1)' }}
                    // The numbers are out for a second before the winner's card lights up.
                    animate={winner ? { borderColor: '#FFD84D', scale: still ? 1 : 1.08 } : { filter: 'brightness(0.55)' }}
                    transition={{ delay: 1.7, duration: 0.3 }}
                  >
                    <span className="relative">
                      <SeatAvatar seat={seat} size={52} />
                      {winner && <motion.span initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.7 }} className="absolute -top-4 left-1/2 -translate-x-1/2"><Crown className="size-6 text-brand-yellow" aria-hidden="true" /></motion.span>}
                    </span>
                    <span className={`max-w-full truncate text-xs sm:text-sm ${seatId === selfSeatId ? 'text-brand-yellow' : 'text-white'}`} style={poppins}>{seat.displayName}</span>
                    <span className="grid h-12 w-full place-items-center [perspective:400px]">
                      <motion.span className="absolute grid h-10 w-20 place-items-center rounded-xl bg-white/15 text-2xl text-white/70" style={{ ...heavy, backfaceVisibility: 'hidden' }} initial={{ rotateX: 0 }} animate={{ rotateX: 180, opacity: 0 }} transition={{ delay: 0.6, duration: still ? 0 : 0.35 }} aria-hidden="true">?</motion.span>
                      <motion.span className={`${written ? 'text-2xl sm:text-3xl' : 'text-sm text-white/60'} ${winner ? 'text-brand-yellow' : 'text-white'} tabular-nums`} style={{ ...heavy, backfaceVisibility: 'hidden' }} initial={{ rotateX: -180, opacity: 0 }} animate={{ rotateX: 0, opacity: 1 }} transition={{ delay: 0.75, duration: still ? 0 : 0.35 }}>
                        {written ? formatMoney(written) : t('auction2.silentNone')}
                      </motion.span>
                    </span>
                  </motion.div>
                );
              })}
            </div>
            {tied && <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.7 }} className="text-center text-sm text-white/80" style={poppins}>{t('auction2.silentTie')}</motion.p>}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
