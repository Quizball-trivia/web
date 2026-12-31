'use client';

import { motion } from 'motion/react';
import { ChevronUp, ClipboardList, Scale, Shield, Swords } from 'lucide-react';
import { useLocale } from '@/contexts/LocaleContext';
import { poppins } from '@/features/auction/constants/auction.constants';
import { tacticEdge } from '../logic';
import type { Auction2Seat, Auction2Tactic } from '../types';
import { tacticLabel } from './Auction2SetupScreens';

type Translate = ReturnType<typeof useLocale>['t'];

const ICON: Record<Auction2Tactic, typeof Scale> = { balanced: Scale, counter: Shield, aggressive: Swords, manager: ClipboardList };

export interface SideTactic { seat: Auction2Seat | null; tactic: Auction2Tactic; color: string; self: boolean }
export type MatchTactics = [home: SideTactic, away: SideTactic];

/** Who chose better, and why, in two short lines. */
function edgeLines(t: Translate, sides: MatchTactics): { edge: 0 | 1 | null; title: string; why: string } {
  const [home, away] = sides;
  const label = (side: SideTactic) => tacticLabel(t, side.tactic, side.seat?.manager);
  const edge = tacticEdge(home.tactic, away.tactic);
  if (edge !== null) {
    const winner = sides[edge], loser = sides[1 - edge];
    return {
      edge,
      title: winner.self ? t('auction2.edgeYou') : t('auction2.edgeOther', { name: winner.seat?.displayName ?? '' }),
      why: t('auction2.edgeWhy', { winner: label(winner), loser: label(loser) }),
    };
  }
  return {
    edge: null,
    title: t('auction2.edgeNone'),
    why: home.tactic === 'manager' || away.tactic === 'manager' ? t('auction2.edgeManager') : t('auction2.edgeSame', { tactic: label(home) }),
  };
}

/** Over the pitch while the teams line up: what each manager chose, and whose choice beats the other's. */
export function KickoffTactics({ sides }: { sides: MatchTactics }) {
  const { t } = useLocale();
  const { edge, title, why } = edgeLines(t, sides);
  const mine = edge !== null && sides[edge].self;
  // Green when it helps me (or when I only watch), red when it is against me.
  const against = edge !== null && !mine && sides[1 - edge].self;
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.25 } }}
      className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 rounded-2xl bg-black/65 p-3 sm:gap-4"
      style={poppins}
      role="status"
    >
      <div className="flex w-full max-w-md items-stretch justify-center gap-2 sm:gap-3">
        {sides.map((side, index) => {
          const Icon = ICON[side.tactic];
          const wins = edge === index;
          return (
            <motion.div
              key={side.seat?.seatId ?? index}
              initial={{ x: index === 0 ? -60 : 60, opacity: 0 }}
              animate={{ x: 0, opacity: 1, scale: wins ? [1, 1, 1.07, 1.03] : 1 }}
              transition={{ duration: 0.35, scale: { times: [0, 0.55, 0.8, 1], duration: 1.3 } }}
              className={`relative flex min-w-0 flex-1 flex-col items-center gap-1 rounded-2xl border-[3px] bg-black px-2 py-2.5 text-center sm:gap-1.5 sm:py-4 ${wins ? 'border-brand-green' : 'border-white/20'}`}
            >
              <span className="flex max-w-full items-center gap-1.5 text-xs text-white/80 sm:text-sm">
                <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: side.color }} aria-hidden="true" />
                <span className={`truncate ${side.self ? 'text-brand-yellow' : ''}`}>{side.seat?.displayName ?? ''}</span>
              </span>
              <Icon className={`size-7 sm:size-10 ${wins ? 'text-brand-green' : 'text-white'}`} aria-hidden="true" />
              <span className="max-w-full text-balance text-sm leading-tight text-white sm:text-xl">{tacticLabel(t, side.tactic, side.seat?.manager)}</span>
              {wins && (
                <motion.span
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.8, type: 'spring', stiffness: 380, damping: 16 }}
                  className="absolute -top-3 flex size-7 items-center justify-center rounded-full border-2 border-black bg-brand-green text-black"
                  aria-hidden="true"
                >
                  <ChevronUp className="size-5" strokeWidth={4} />
                </motion.span>
              )}
            </motion.div>
          );
        })}
      </div>
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.75 }} className="max-w-full text-center">
        <p className={`inline-block rounded-xl px-4 py-1 text-base leading-tight text-black sm:text-xl ${edge === null ? 'bg-white' : against ? 'bg-brand-red-soft' : 'bg-brand-green'}`}>{title}</p>
        <p className="mt-1 text-xs text-white sm:text-sm">{why}</p>
      </motion.div>
    </motion.div>
  );
}

/** The same thing, small, under the score for the rest of the match. */
export function TacticsStrip({ sides }: { sides: MatchTactics }) {
  const { t } = useLocale();
  const { edge, title, why } = edgeLines(t, sides);
  return (
    <div className="mt-1.5 text-xs" style={poppins}>
      <div className="flex items-center justify-center gap-2">
        {sides.map((side, index) => {
          const Icon = ICON[side.tactic];
          const wins = edge === index;
          return (
            <span key={side.seat?.seatId ?? index} className={`flex min-w-0 flex-1 ${index === 0 ? 'justify-end' : 'justify-start'}`}>
              <span className={`flex min-w-0 items-center gap-1 rounded-lg px-2 py-0.5 ${wins ? 'bg-brand-green text-black' : 'bg-line/50 text-white/80'}`}>
                <Icon className="size-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">{tacticLabel(t, side.tactic, side.seat?.manager)}</span>
                {wins && <ChevronUp className="size-3.5 shrink-0" strokeWidth={4} aria-hidden="true" />}
              </span>
            </span>
          );
        })}
      </div>
      <p className="mt-0.5 truncate text-center text-white/70">{edge === null ? title : why}</p>
    </div>
  );
}
