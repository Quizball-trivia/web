'use client';

/**
 * Season 3 full time: the two FutCards (the same as the search, VS and ready gate show) either side of the score. The
 * winner's card is raised and lit, with a crown, and plays a goal celebration (yours: the one you equipped; theirs:
 * the classic jump, as their pick isn't sent yet); the loser's is dimmed. The form pills already count this result.
 */

import { fitTitle } from '@/lib/fitTitle';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { motion } from 'motion/react';
import { SeatFriendButton } from '@/features/online-kit/SeatFriendButton';
import { AnimatedCounter } from '@/features/game/results/AnimatedCounter';
import { useEquippedCelebration } from '@/features/play-redesign/cosmetics/quizMatchItems';
import { useZoneLoadouts } from './zoneMatch.loadouts';
import type { DuelSide } from '@/features/numeric-question/numericDuel';
import { FutCard, type FormResult, type FutReaction, type FutSeat } from './ZoneMatchFutCard';
import { CELEBRATION_LIST, CLASSIC_CELEBRATION, type Celebration } from './zoneMatch.celebrations';
import { cn } from '@/lib/utils';
import { useZoneCopy } from './useZoneCopy';

const HEADING_COLOR = { won: '#22C55E', draw: '#FACC15', lost: '#FB3101' } as const;
/** The celebration starts once the cards have landed, and plays again after a pause. */
const CELEBRATE_AFTER_MS = 700;
const CELEBRATE_PAUSE_MS = 2200;
/** Two cards and the score in a row from this width; below it the score sits above the cards. */
const ROW_MIN_W = 640;

/** The container's width (callback ref, so it is measured as soon as it mounts). */
function useWidth() {
  const [width, setWidth] = useState(0);
  const observer = useRef<ResizeObserver | null>(null);
  const ref = useCallback((el: HTMLDivElement | null) => {
    observer.current?.disconnect();
    observer.current = null;
    if (!el) return;
    setWidth(el.clientWidth);
    observer.current = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.current.observe(el);
  }, []);
  return [ref, width] as const;
}

/** The winner's celebration, replayed: a fresh reaction key each time. */
function useCelebration(celebration: Celebration | null): FutReaction | null {
  const [key, setKey] = useState(0);
  useEffect(() => {
    if (!celebration) return;
    const period = celebration.length * 1000 + CELEBRATE_PAUSE_MS;
    let interval = 0;
    const start = window.setTimeout(() => {
      setKey(1);
      interval = window.setInterval(() => setKey((k) => k + 1), period);
    }, CELEBRATE_AFTER_MS);
    return () => {
      window.clearTimeout(start);
      window.clearInterval(interval);
    };
  }, [celebration]);
  return useMemo(() => (celebration && key > 0 ? { kind: 'complete', key, seed: 0, celebration } : null), [celebration, key]);
}

const resultFor = (winner: DuelSide | null, side: DuelSide): FormResult => (winner === null ? 'D' : winner === side ? 'W' : 'L');

export function FullTimeCards({
  player,
  opponent,
  winner,
  heading,
  label,
  playerScore,
  opponentScore,
  pens = null,
  countsForm,
  friendId,
  emotes,
}: {
  player: FutSeat;
  opponent: FutSeat;
  /** null: a draw. */
  winner: DuelSide | null;
  heading: string;
  /** Under the score: how it ended (full time, on penalties, someone left…). */
  label: string;
  playerScore: number;
  opponentScore: number;
  /** The shootout's goals, beside the score they settled: 0 (2) : (1) 0. */
  pens?: Record<DuelSide, number> | null;
  /** A queue match: it joins each player's form (friends rooms don't count). */
  countsForm: boolean;
  /** The rival's account, for "Add friend" under their card. */
  friendId?: string | null;
  /** Over each player's head: what he says. */
  emotes?: (side: 'me' | 'rival') => ReactNode;
}) {
  const { c } = useZoneCopy();
  const [ref, width] = useWidth();
  const row = width >= ROW_MIN_W;
  const cardW = Math.max(0, Math.floor(row ? Math.min(230, (width - 220) / 2) : Math.min(168, (width - 16) / 2)));
  const equippedCelebration = useEquippedCelebration();
  // A v5 match sends both seats' celebrations: the winner's own plays, whoever is watching.
  const loadouts = useZoneLoadouts();
  const equipped = loadouts?.you.celebration ?? equippedCelebration;
  const theirs = loadouts?.them.celebration ?? null;
  const celebration = winner === null ? null : winner === 'player' ? (CELEBRATION_LIST.find((x) => x.id === equipped) ?? CLASSIC_CELEBRATION) : (CELEBRATION_LIST.find((x) => x.id === theirs) ?? CLASSIC_CELEBRATION);
  const reaction = useCelebration(celebration);

  const seatOf = (side: DuelSide): FutSeat => {
    const seat = side === 'player' ? { ...player, name: c.common.you } : opponent;
    return countsForm ? { ...seat, form: [...(seat.form ?? []), resultFor(winner, side)].slice(-3) } : { ...seat, rankPoints: null, form: undefined };
  };

  const card = (side: DuelSide) => {
    const won = winner === side;
    const lost = winner !== null && !won;
    return (
      <div className="relative flex flex-col items-center self-start pt-8 md:pt-10" data-zm-ft-card={side} data-zm-ft-result={won ? 'won' : lost ? 'lost' : 'draw'}>
        {/* Right beside the player's mouth/cheek: clear of the crown on top and close to the face. */}
        {emotes && (
          <div className={cn('pointer-events-none absolute inset-x-0 top-8 z-30 md:top-10', won ? (row ? '[--say-x:66%] [--say-y:-6px]' : '[--say-x:68%] [--say-y:-10px]') : (row ? '[--say-x:66%] [--say-y:10px]' : '[--say-x:68%] [--say-y:6px]'))}>
            {emotes(side === 'player' ? 'me' : 'rival')}
          </div>
        )}
        <motion.div
          className="relative"
          initial={{ opacity: 0, x: side === 'player' ? -40 : 40 }}
          animate={{ opacity: lost ? 0.62 : 1, x: 0, y: won ? -6 : 0, scale: won ? 1.04 : lost ? 0.94 : 1 }}
          transition={{ type: 'spring', stiffness: 200, damping: 22 }}
          style={{ filter: lost ? 'grayscale(0.65) brightness(0.85)' : undefined }}
        >
          {won && (
            <motion.div
              aria-hidden
              className="pointer-events-none absolute -inset-[18%] rounded-full blur-2xl"
              style={{ background: 'radial-gradient(closest-side, rgba(255,229,0,0.55), rgba(255,229,0,0.12) 60%, transparent)' }}
              animate={{ opacity: [0.65, 1, 0.65] }}
              transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
            />
          )}
          {won && (
              <motion.svg
                viewBox="0 0 48 32"
                role="img"
                aria-label={c.fullTime.winner}
                className="pointer-events-none absolute left-1/2 -top-[8%] z-20 h-[9%] w-[26%] text-brand-yellow drop-shadow-[0_0_10px_rgba(255,229,0,0.55)]"
                initial={{ scale: 0, y: 10, x: '-50%' }}
                animate={{ scale: 1, y: '-78%', x: '-50%' }}
                transition={{ delay: 0.45, type: 'spring', stiffness: 320, damping: 16 }}
              >
                {/* A plain three-point crown: one flat shape, no outline, no gems. */}
                <path d="M4 26 L2 7 L14 16 L24 3 L34 16 L46 7 L44 26 Z" fill="currentColor" />
                <rect x="4" y="27.5" width="40" height="3.5" rx="1.75" fill="currentColor" />
              </motion.svg>
          )}
          <FutCard seat={seatOf(side)} width={cardW} slots={[]} mirror={side === 'opponent'} reaction={won ? reaction : null} />
        </motion.div>
        {side === 'opponent' && <SeatFriendButton friendId={friendId} name={opponent.name} className={countsForm ? 'mt-3' : 'relative z-10 -mt-5'} />}
      </div>
    );
  };

  const score = (
    <div className="flex flex-col items-center" data-zm-ft-score>
      <div className="scoreline flex h-[48px] min-w-[116px] items-center justify-center rounded-[20px] bg-brand-blue px-5 font-poppins text-[28px] font-semibold tabular-nums text-white sm:h-[56px] sm:min-w-[140px] sm:text-[36px]">
        <AnimatedCounter from={0} to={playerScore} delay={0.25} />
        {pens && <span className="ml-1.5 text-[18px] text-brand-yellow sm:text-[22px]" data-zm-ft-pens="player">({pens.player})</span>}
        <span className="mx-1 sm:mx-1.5">:</span>
        {pens && <span className="mr-1.5 text-[18px] text-brand-yellow sm:text-[22px]" data-zm-ft-pens="opponent">({pens.opponent})</span>}
        <AnimatedCounter from={0} to={opponentScore} delay={0.25} />
      </div>
      <div className="mt-2 max-w-[220px] text-center font-poppins text-xs font-semibold uppercase text-white/50 sm:text-sm">{label}</div>
    </div>
  );

  const tone = winner === null ? 'draw' : winner === 'player' ? 'won' : 'lost';
  return (
    <div ref={ref} className="mx-auto w-full max-w-[1100px]" data-zm-ft-hero>
      <h1 className="text-center font-poppins text-[length:min(2.6rem,var(--fit))] font-black uppercase leading-[1.2] md:text-[3.5rem]" style={{ ...fitTitle(heading), color: HEADING_COLOR[tone] }}>
        {heading}
      </h1>
      {cardW > 0 &&
        (row ? (
          <div className="mt-2 flex items-center justify-center gap-10">
            {card('player')}
            {score}
            {card('opponent')}
          </div>
        ) : (
          <div className="mt-1 flex flex-col items-center gap-5">
            {score}
            <div className="flex items-start justify-center gap-4">
              {card('player')}
              {card('opponent')}
            </div>
          </div>
        ))}
    </div>
  );
}
