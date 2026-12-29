'use client';

import { useEffect } from 'react';
import { motion } from 'motion/react';
import type { AuctionGameState, AuctionPlayer } from '../../types';
import { createEmptyTeam } from '../../data';
import { useLocale } from '@/contexts/LocaleContext';
import { SCREEN_GLOW } from '../shared/ScreenBackdrop';
import { AuctionScreen } from '../shared/AuctionScreen';
import { SquadPitch } from '../pitch/SquadPitch';

/**
 * Formation reveal: announces the shared formation and the empty pitch layout.
 *
 * Two modes:
 *  - `onContinue` only -> shows a "Start" button (user-driven).
 *  - `autoAdvanceMs` set -> no button; auto-continues after the delay. Used
 *    post-matchmaking, as a brief beat between "match found" and round 1.
 */
export function FormationReveal({
  state,
  onContinue,
  autoAdvanceMs,
}: {
  state: AuctionGameState;
  onContinue: () => void;
  autoAdvanceMs?: number;
}) {
  const { t } = useLocale();

  useEffect(() => {
    if (!autoAdvanceMs) return;
    const timer = setTimeout(onContinue, autoAdvanceMs);
    return () => clearTimeout(timer);
  }, [autoAdvanceMs, onContinue]);
  // An empty squad in the chosen formation — renders the real pitch with all
  // position slots laid out, so players see the actual layout they'll fill.
  const emptyPlayer: AuctionPlayer = {
    id: 'formation-preview',
    username: '',
    avatarSeed: '',
    budget: 0,
    team: createEmptyTeam(state.formation),
    isBot: false,
    isEliminated: false,
  };

  return (
    <AuctionScreen glow={SCREEN_GLOW.formation} className="flex flex-col items-center justify-center p-4">

      <motion.div
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ type: 'spring', stiffness: 200, damping: 15 }}
        className="relative z-10 flex flex-col items-center gap-6 text-center"
      >
        <motion.img
          src="/assets/brand/goal-ball-small.webp"
          alt=""
          aria-hidden="true"
          draggable={false}
          width={56}
          height={56}
          animate={{ rotate: [0, 10, -10, 0] }}
          transition={{ duration: 2, repeat: Infinity, repeatDelay: 1 }}
          className="block size-14 object-contain"
        />

        <div>
          <h2 className="font-poppins text-3xl font-black text-white sm:text-4xl">
            {t('auctionGame.formation')}
          </h2>
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="mt-2 font-poppins text-6xl font-black text-brand-yellow sm:text-7xl"
          >
            {state.formation.name}
          </motion.div>
        </div>

        {/* Actual pitch with the formation laid out (reuses the in-game SquadPitch) */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35 }}
          className="w-[200px] sm:w-[240px]"
        >
          <SquadPitch player={emptyPlayer} formation={state.formation} size="md" />
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6 }}
          className="text-xs font-poppins font-semibold text-white/50"
        >
          {t('auctionGame.allPlayersSameFormation')}
        </motion.div>

        {autoAdvanceMs ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.8 }}
            className="mt-4 flex h-14 items-center font-poppins text-sm font-semibold text-white/70"
          >
            {t('auctionGame.getReady')}
          </motion.div>
        ) : (
          <motion.button
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.8 }}
            whileTap={{ scale: 0.97 }}
            onClick={onContinue}
            className="mt-4 flex h-14 w-56 items-center justify-center rounded-xl bg-brand-yellow font-poppins text-lg font-semibold text-play-ink shadow-none transition-colors hover:bg-brand-yellow-deep/90 hover:shadow-none"
          >
            {t('auctionGame.startAuction')}
          </motion.button>
        )}
      </motion.div>
    </AuctionScreen>
  );
}
