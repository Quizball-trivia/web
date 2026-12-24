'use client';

import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { FastForward, LogOut, Search } from 'lucide-react';
import { useLocale } from '@/contexts/LocaleContext';
import { poppins } from '@/features/auction/constants/auction.constants';
import { AuctionPrimaryButton } from '@/features/auction/components/shared/AuctionPrimaryButton';
import { GuestResultsCta } from '@/features/friend/components/GuestResultsCta';
import { seatOf } from '../logic';
import { REACTION_SHOWN_MS, bestScouts } from '../pace';
import type { Auction2FinishedPayload, Auction2ReactionKind, Auction2ReactionPayload, Auction2SkipStage, Auction2State } from '../types';
import { SeatAvatar } from './Auction2Bits';
import { ReactionBar, ReactionChip, useMutedReactions } from './Auction2RoomExtras';

const heavy = { ...poppins, fontWeight: 900 } as const;

/**
 * What a manager can do about the league besides watch it: send it ahead (when every manager agrees), leave for his
 * result, and react. `skipStage` is the part a fast forward would skip right now, null when there is none.
 */
export function LeagueControls({ state, selfSeatId, skipStage, onSkip, onAskLeave, onReact, reactions }: {
  state: Auction2State;
  selfSeatId: string;
  skipStage: Auction2SkipStage | null;
  onSkip?: (stage: Auction2SkipStage) => void;
  onAskLeave?: () => void;
  onReact?: (kind: Auction2ReactionKind) => void;
  reactions?: Auction2ReactionPayload[];
}) {
  const { t } = useLocale();
  const [muted, setMuted] = useMutedReactions();
  // Pressed here, before the server's answer: the button must not offer itself twice.
  const [pressed, setPressed] = useState<Auction2SkipStage | null>(null);
  const asked = state.skip && state.skip.stage === skipStage ? state.skip : null;
  const wanted = skipStage !== null && (Boolean(asked?.seatIds.includes(selfSeatId)) || pressed === skipStage);
  const label = skipStage === 'intro' ? t('auction2.introReady') : skipStage === 'final' ? t('auction2.skipFinal') : t('auction2.fastForward');
  return (
    <div className="flex flex-col gap-2" style={poppins}>
      <div className="flex flex-wrap items-center justify-center gap-2">
        {skipStage && onSkip && (
          <motion.button
            type="button"
            whileTap={{ scale: 0.96 }}
            disabled={wanted}
            onClick={() => { setPressed(skipStage); onSkip(skipStage); }}
            title={skipStage === 'league' ? t('auction2.fastForwardHint') : undefined}
            className={`flex h-10 items-center gap-2 rounded-full border-2 px-4 text-sm uppercase transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-yellow ${wanted ? 'border-brand-yellow/50 bg-brand-yellow/10 text-brand-yellow' : 'border-brand-yellow bg-brand-yellow text-black hover:bg-brand-yellow/90'}`}
            style={heavy}
            data-league-skip={skipStage}
          >
            <FastForward className="size-4 shrink-0" aria-hidden="true" />
            {wanted && !asked ? t('auction2.skipWaiting') : label}
          </motion.button>
        )}
        {onAskLeave && (
          <button
            type="button"
            onClick={onAskLeave}
            className="flex h-10 items-center gap-2 rounded-full border-2 border-white/15 bg-black/30 px-4 text-sm uppercase text-white transition hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            style={heavy}
            data-league-leave
          >
            <LogOut className="size-4 shrink-0" aria-hidden="true" />
            {t('auction2.leaveForResult')}
          </button>
        )}
      </div>
      {/* Who wants it so far, as soon as anybody does: everyone sees the same count. */}
      <p className="h-4 text-center text-xs tabular-nums text-white/70" role="status">
        {asked ? t('auction2.skipVotes', { count: asked.seatIds.length, total: asked.needed }) : skipStage === 'league' && !wanted ? t('auction2.fastForwardHint') : ''}
      </p>
      {onReact && (
        <div className="flex flex-col items-center gap-1.5">
          <ReactionBar onReact={onReact} muted={muted} onMuted={setMuted} />
          {!muted && <LeagueReactions state={state} reactions={reactions} />}
        </div>
      )}
    </div>
  );
}

/** The league has no room to stand in: a reaction shows here, next to its sender's face and name, for a moment. */
function LeagueReactions({ state, reactions }: { state: Auction2State; reactions?: Auction2ReactionPayload[] }) {
  const [shown, setShown] = useState<{ key: string; seatId: string; kind: Auction2ReactionKind }[]>([]);
  const latest = reactions?.[reactions.length - 1];
  const latestKey = latest ? `${latest.seatId}|${latest.at}|${latest.kind}` : null;
  const seenKey = useRef<string | null>(null);
  useEffect(() => {
    if (!latest || !latestKey || seenKey.current === latestKey) return;
    seenKey.current = latestKey;
    setShown((list) => [...list.filter((entry) => entry.seatId !== latest.seatId), { key: latestKey, seatId: latest.seatId, kind: latest.kind }].slice(-4));
    const id = window.setTimeout(() => setShown((list) => list.filter((entry) => entry.key !== latestKey)), REACTION_SHOWN_MS + 600);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [latestKey]);
  return (
    <div className="flex h-9 items-center justify-center gap-2" aria-live="polite">
      <AnimatePresence>
        {shown.map((entry) => {
          const seat = seatOf(state, entry.seatId);
          if (!seat) return null;
          return (
            <motion.span
              key={entry.key}
              layout
              initial={{ opacity: 0, y: 10, scale: 0.7 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8 }}
              className="flex items-center gap-1.5 rounded-full border border-white/10 bg-black/50 py-0.5 pl-0.5 pr-2.5"
            >
              <SeatAvatar seat={seat} size={26} />
              <span className="max-w-24 truncate text-xs text-white/80">{seat.displayName}</span>
              <ReactionChip kind={entry.kind} />
            </motion.span>
          );
        })}
      </AnimatePresence>
    </div>
  );
}

/** "Leave and get the result": what it means, said before it is done. */
export function LeaveLeagueDialog({ open, onLeave, onStay }: { open: boolean; onLeave: () => void; onStay: () => void }) {
  const { t } = useLocale();
  const stay = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') onStay(); };
    window.addEventListener('keydown', onKey);
    stay.current?.querySelector('button')?.focus();
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onStay]);
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[120] flex items-end justify-center bg-black/70 p-3 sm:items-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onStay}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={t('auction2.leaveForResult')}
            initial={{ y: 24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 16, opacity: 0 }}
            onClick={(event) => event.stopPropagation()}
            className="w-full max-w-md rounded-3xl border-2 border-white/10 bg-surface-page-alt p-5 text-center shadow-2xl"
            style={poppins}
          >
            <h2 className="text-lg uppercase text-white" style={heavy}>{t('auction2.leaveForResult')}</h2>
            <p className="mt-2 text-sm leading-relaxed text-white/75">{t('auction2.leaveForResultHint')}</p>
            <div ref={stay} className="mt-4 flex flex-col gap-2 sm:flex-row-reverse">
              <AuctionPrimaryButton onClick={onLeave}>{t('auction2.leaveForResultConfirm')}</AuctionPrimaryButton>
              <AuctionPrimaryButton onClick={onStay} variant="outline">{t('auction2.keepWatching')}</AuctionPrimaryButton>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** The auction's best scout: whoever called the most prices while he could not bid. Nothing when nobody called one. */
export function BestScoutCard({ state }: { state: Auction2State }) {
  const { t } = useLocale();
  const best = bestScouts(state.scout);
  if (!best) return null;
  const seats = best.seatIds.map((seatId) => seatOf(state, seatId)).filter((seat): seat is NonNullable<typeof seat> => seat !== null);
  if (seats.length === 0) return null;
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.6 }}
      className="flex items-center gap-3 rounded-2xl border border-brand-yellow/30 bg-gradient-to-r from-brand-yellow/15 to-black/40 px-4 py-3"
      style={poppins}
      data-best-scout
    >
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-yellow text-black"><Search className="size-5" aria-hidden="true" /></span>
      <div className="min-w-0 flex-1">
        <p className="text-[10px] uppercase tracking-wide text-brand-yellow">{t('auction2.awardBestScout')}</p>
        <p className="truncate text-sm text-white">{seats.map((seat) => seat.displayName).join(' · ')}</p>
      </div>
      <span className="flex shrink-0 -space-x-2">{seats.slice(0, 3).map((seat) => <SeatAvatar key={seat.seatId} seat={seat} size={32} />)}</span>
      <p className="shrink-0 rounded-full bg-brand-yellow px-3 py-0.5 text-sm tabular-nums text-black">{t('auction2.scoutRight', { count: best.points })}</p>
    </motion.div>
  );
}

/** Why the match paid this player no coins, in one line, and for a guest the way to an account. Nothing when it paid, or the reason is not known. */
export function CoinsNote({ finished, friendly }: { finished: Auction2FinishedPayload | null; friendly: boolean }) {
  const { t } = useLocale();
  if (!finished || finished.payoutPending || finished.coins > 0) return null;
  // An older server names no reason; a friendly table is known from the match itself.
  const reason = finished.coinsReason ?? (friendly ? 'friendly' : null);
  if (!reason) return null;
  const line = reason === 'guest' ? t('auction2.coinsNoneGuest') : reason === 'friendly' ? t('auction2.coinsNoneFriendly') : reason === 'left' ? t('auction2.coinsNoneLeft') : t('auction2.coinsNoneDaily');
  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-2" data-coins-note={reason}>
      <p className="rounded-2xl border border-white/10 bg-black/30 px-4 py-2 text-center text-xs text-white/75 sm:text-sm" style={poppins} role="note">{line}</p>
      {reason === 'guest' && <GuestResultsCta />}
    </div>
  );
}
