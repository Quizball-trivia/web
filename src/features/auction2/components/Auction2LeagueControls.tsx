'use client';

import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Gauge, Search } from 'lucide-react';
import { useLocale } from '@/contexts/LocaleContext';
import { poppins } from '@/features/auction/constants/auction.constants';
import { GuestResultsCta } from '@/features/friend/components/GuestResultsCta';
import { seatOf } from '../logic';
import { LEAGUE_SPEEDS, REACTION_SHOWN_MS, bestScouts } from '../pace';
import type { Auction2FinishedPayload, Auction2ReactionKind, Auction2ReactionPayload, Auction2State } from '../types';
import { SeatAvatar } from './Auction2Bits';
import { ReactionBar, ReactionChip, useMutedReactions } from './Auction2RoomExtras';

const heavy = { ...poppins, fontWeight: 900 } as const;

/** What a manager can do about the league besides watch it: react; and, for the host of a friendly table, set how fast it plays. */
export function LeagueControls({ state, selfSeatId, onSpeed, onReact, reactions, emotes }: {
  state: Auction2State;
  selfSeatId: string;
  onSpeed?: (speed: number) => void;
  onReact?: (kind: Auction2ReactionKind) => void;
  reactions?: Auction2ReactionPayload[];
  emotes?: readonly Auction2ReactionKind[];
}) {
  const { t } = useLocale();
  const [muted, setMuted] = useMutedReactions();
  const speed = state.tournamentTimeline.speed ?? 1;
  const host = state.friendly ? seatOf(state, state.hostSeatId ?? null) : null;
  const mine = host?.seatId === selfSeatId;
  return (
    <div className="flex flex-col gap-2" style={poppins}>
      {host && onSpeed && (
        <div className="flex flex-wrap items-center justify-center gap-2" data-league-speed={speed}>
          <span className="flex items-center gap-1.5 text-xs uppercase text-white/70"><Gauge className="size-4" aria-hidden="true" />{t('auction2.speedTitle')}</span>
          {mine ? (
            <span className="flex gap-1 rounded-full bg-black/40 p-1" role="group" aria-label={t('auction2.speedTitle')}>
              {LEAGUE_SPEEDS.map((value) => (
                <button key={value} type="button" aria-pressed={speed === value} onClick={() => onSpeed(value)}
                  className={`h-8 min-w-11 rounded-full px-3 text-sm tabular-nums transition ${speed === value ? 'bg-brand-yellow text-black' : 'text-white hover:bg-white/10'}`} style={heavy}>{value}×</button>
              ))}
            </span>
          ) : (
            <span className="text-xs text-white/70"><span className="text-white" style={heavy}>{speed}×</span> · {t('auction2.speedHost', { name: host.displayName })}</span>
          )}
        </div>
      )}
      {onReact && (
        <div className="flex flex-col items-center gap-1.5">
          <ReactionBar onReact={onReact} muted={muted} onMuted={setMuted} owned={emotes} />
          {!muted && <LeagueReactions state={state} reactions={reactions} />}
        </div>
      )}
    </div>
  );
}

/**
 * What starts next and in how many seconds, on every screen the league only passes through. In the last three seconds
 * before a match begins (`big`) the number counts down over the whole screen.
 */
export function StartsIn({ label, remainingMs, big = false }: { label: string; remainingMs: number; big?: boolean }) {
  const still = useReducedMotion();
  const seconds = Math.max(1, Math.ceil(remainingMs / 1000));
  return (
    <>
      <p className="mx-auto flex items-center gap-2.5 rounded-full border-2 border-brand-yellow/50 bg-black/40 py-1 pl-4 pr-1 text-sm text-white" style={poppins} role="timer" data-starts-in={seconds}>
        {label}
        <span className={`grid h-8 min-w-8 place-items-center rounded-full px-2 text-lg tabular-nums ${seconds <= 3 ? 'bg-brand-red text-white' : 'bg-brand-yellow text-black'}`} style={heavy}>{seconds}</span>
      </p>
      <AnimatePresence>
        {big && seconds <= 3 && (
          <motion.div key="count" className="pointer-events-none fixed inset-0 z-[90] flex flex-col items-center justify-center gap-2" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} aria-hidden="true">
            <span className="rounded-full bg-black/70 px-5 py-1.5 text-base uppercase text-white sm:text-xl" style={heavy}>{label}</span>
            <motion.span key={seconds} initial={still ? false : { scale: 2.2, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 380, damping: 20 }}
              className="text-[9rem] leading-none tabular-nums text-brand-yellow drop-shadow-[0_6px_30px_rgba(0,0,0,0.9)] sm:text-[14rem]" style={heavy}>{seconds}</motion.span>
          </motion.div>
        )}
      </AnimatePresence>
    </>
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
