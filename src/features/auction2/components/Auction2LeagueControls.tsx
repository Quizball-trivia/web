'use client';

import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Gauge } from 'lucide-react';
import { useLocale } from '@/contexts/LocaleContext';
import { poppins } from '@/features/auction/constants/auction.constants';
import { useMutedEmotes } from '@/features/emotes/mute';
import { GuestResultsCta } from '@/features/friend/components/GuestResultsCta';
import { seatOf } from '../logic';
import { useShownReactions } from '../useShownReactions';
import { LEAGUE_SPEEDS, REACTION_SHOWN_MS } from '../pace';
import type { Auction2FinishedPayload, Auction2ReactionKind, Auction2ReactionPayload, Auction2State } from '../types';
import { SeatAvatar } from './Auction2Bits';
import { ReactionBar, ReactionChip } from './Auction2RoomExtras';

const heavy = { ...poppins, fontWeight: 900 } as const;

/** What the page keeps free under itself on a phone for the bar at the bottom. */
export const LEAGUE_BAR_ROOM = 'pb-24 tall:sm:pb-8';

/** What a manager can do about the league besides watch it: react; and, for the host of a friendly table, set how fast it plays. */
export function LeagueControls({ state, playing, selfSeatId, onSpeed, onReact, reactions, emotes }: {
  state: Auction2State;
  /** A match is on; otherwise the squads, a table or a talk. */
  playing: boolean;
  selfSeatId: string;
  onSpeed?: (speed: number) => void;
  onReact?: (kind: Auction2ReactionKind) => boolean | void;
  reactions?: Auction2ReactionPayload[];
  emotes?: readonly Auction2ReactionKind[];
}) {
  const { t } = useLocale();
  const [muted] = useMutedEmotes();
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
        // On a phone at the bottom of the screen, by the thumb, with what is said rising over it (the page leaves room: LEAGUE_BAR_ROOM).
        <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 sideways:left-auto sideways:items-end sideways:bg-none flex flex-col-reverse items-center gap-1.5 bg-gradient-to-t from-black/80 to-transparent px-3 pb-[calc(env(safe-area-inset-bottom,0px)+10px)] pt-6 tall:sm:pointer-events-auto tall:sm:static tall:sm:z-auto tall:sm:flex-col tall:sm:bg-none tall:sm:p-0" data-league-bar>
          <ReactionBar opens="page" className="pointer-events-auto" onReact={onReact} owned={emotes} place={playing ? 'auctionMatch' : 'auctionTable'} matchId={state.matchId} />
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
function LeagueReactions({ state, reactions }: { state: Auction2State; reactions?: Auction2ReactionPayload[]; }) {
  const shown = useShownReactions(reactions, REACTION_SHOWN_MS + 600).slice(-4);
  return (
    // One row is kept free for them; more than that lie over the match, which never moves for them.
    <div className="pointer-events-none relative w-full tall:sm:h-11" aria-live="polite">
      <div className="absolute inset-x-0 bottom-0 z-20 flex flex-col-reverse items-center gap-1.5 sideways:items-end tall:sm:bottom-auto tall:sm:top-0 tall:sm:flex-row tall:sm:flex-wrap tall:sm:justify-center">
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
              className="flex items-center gap-1.5 rounded-full border border-white/10 bg-black/85 py-0.5 pl-0.5 pr-2.5"
            >
              <SeatAvatar seat={seat} size={26} />
              <span className="max-w-24 truncate text-xs text-white/80">{seat.displayName}</span>
              <ReactionChip kind={entry.kind} />
            </motion.span>
          );
        })}
      </AnimatePresence>
      </div>
    </div>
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
