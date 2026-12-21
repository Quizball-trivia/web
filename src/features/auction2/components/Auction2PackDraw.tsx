'use client';

import { useEffect, useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { useLocale } from '@/contexts/LocaleContext';
import type { MessageKey } from '@/lib/i18n/messages';
import { poppins } from '@/features/auction/constants/auction.constants';
import { useUserPreferences } from '@/lib/preferences/userPreferences';
import { useGameSounds } from '@/lib/sounds/useGameSounds';
import { noise } from '../matchSim';
import { VersionTag } from './Auction2Bits';

/**
 * How this match's pack was drawn: a reel of packs runs past a marker, slows
 * and stops on the one the server picked. The reel shows every pack the mode
 * can offer, including ones that are not playable yet; the result is always
 * the server's.
 */

const SHOW_KEYS = [
  'auction2.packShow1', 'auction2.packShow2', 'auction2.packShow3', 'auction2.packShow4', 'auction2.packShow5',
  'auction2.packShow6', 'auction2.packShow7', 'auction2.packShow8', 'auction2.packShow9', 'auction2.packShow10',
  'auction2.packShow11', 'auction2.packShow12', 'auction2.packShow13', 'auction2.packShow14', 'auction2.packShow15',
] as const satisfies readonly MessageKey[];

const TILE_W = 168;
const TILE_GAP = 10;
const STEP = TILE_W + TILE_GAP;
/** The winning tile's place in the reel: far enough along for a proper run-up. */
const WIN_AT = 26;
const REEL_LENGTH = WIN_AT + 4;
const SPIN_S = 3.6;
/** One accent per tile, cycled; the winner turns gold. */
const ACCENTS = ['#1CB0F6', '#FF4B4B', '#58CC02', '#CE82FF', '#FF9600'];

// The formation screen is remounted when the server's own state arrives; a draw already watched is not replayed.
const watched = new Set<string>();

function hashText(text: string): number {
  let h = 2166136261;
  for (let index = 0; index < text.length; index++) { h ^= text.charCodeAt(index); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

export function Auction2PackDraw({ title, drawKey }: {
  /** The pack the server drew. */
  title: string;
  /** Identifies this match's draw, so a remount of the screen does not spin it again. */
  drawKey: string;
}) {
  const { t } = useLocale();
  const { playSfx } = useGameSounds();
  const { soundEnabled } = useUserPreferences();
  const still = useReducedMotion();
  const [skip] = useState(() => watched.has(drawKey));
  const [landed, setLanded] = useState(skip);
  const done = landed || Boolean(still);

  const reel = useMemo(() => {
    const seed = hashText(drawKey);
    const others = SHOW_KEYS.map((key) => t(key)).filter((name) => name.trim().toLowerCase() !== title.trim().toLowerCase());
    const tiles: string[] = [];
    for (let index = 0; index < REEL_LENGTH; index++) {
      if (index === WIN_AT) { tiles.push(title); continue; }
      // Never the same pack twice in a row.
      let at = Math.floor(noise(seed, index) * others.length) % others.length;
      if (others[at] === tiles[index - 1]) at = (at + 1) % others.length;
      tiles.push(others[at]);
    }
    return tiles;
  }, [drawKey, t, title]);
  // It stops a little off-centre, like a real reel, but always well inside the winning tile.
  const rest = useMemo(() => (noise(hashText(drawKey), 99) - 0.5) * TILE_W * 0.5, [drawKey]);
  const centre = (index: number) => -(index * STEP + TILE_W / 2);

  useEffect(() => {
    if (skip || still) return;
    const id = window.setTimeout(() => { watched.add(drawKey); setLanded(true); if (soundEnabled) playSfx('auctionReveal'); }, SPIN_S * 1000);
    return () => window.clearTimeout(id);
  }, [drawKey, playSfx, skip, soundEnabled, still]);

  return (
    <div className="relative mx-auto flex w-full max-w-xl flex-col items-center gap-2 overflow-hidden rounded-3xl border-2 border-brand-blue bg-gradient-to-b from-brand-blue/40 via-brand-blue/15 to-black/70 pb-3 text-center shadow-[0_0_50px_rgba(22,69,255,0.35)]">
      <p className="w-full bg-brand-blue py-1.5 text-[10px] font-bold uppercase tracking-[0.3em] text-brand-yellow" style={poppins} role="status">
        {done ? t('auction2.packLabel') : t('auction2.packDrawing')}
        {/* The reel is for the eye; a screen reader is told the result. */}
        {done && <span className="sr-only">: {title}</span>}
      </p>
      <div className="relative h-[76px] w-full overflow-hidden" aria-hidden="true">
        <motion.div
          className="absolute left-1/2 top-0 flex h-full items-stretch"
          style={{ gap: TILE_GAP }}
          initial={{ x: done ? centre(WIN_AT) : centre(1) }}
          animate={{ x: done ? centre(WIN_AT) : centre(WIN_AT) + rest }}
          transition={done ? { type: 'spring', stiffness: 160, damping: 20 } : { duration: SPIN_S, ease: [0.1, 0.62, 0.12, 1] }}
        >
          {reel.map((name, index) => {
            const won = done && index === WIN_AT;
            return (
              <motion.div
                key={index}
                animate={{ scale: won ? 1.06 : 1, opacity: done && !won ? 0.3 : 1 }}
                className={`flex shrink-0 items-center justify-center rounded-2xl border-2 px-2 ${won ? 'border-brand-yellow bg-brand-yellow text-black shadow-[0_0_30px_rgba(255,200,0,0.6)]' : 'bg-black/55 text-white'}`}
                style={{ width: TILE_W, ...poppins, ...(won ? {} : { borderColor: ACCENTS[index % ACCENTS.length] }) }}
              >
                <span className="line-clamp-2 text-sm uppercase leading-tight sm:text-base">{name}</span>
              </motion.div>
            );
          })}
        </motion.div>
        {/* The marker the reel stops under, and a fade at both edges. */}
        <div className="pointer-events-none absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 bg-brand-yellow shadow-[0_0_12px_rgba(255,200,0,0.9)]" style={{ opacity: done ? 0 : 1 }} />
        <div className="pointer-events-none absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-black/70 to-transparent" />
        <div className="pointer-events-none absolute inset-y-0 right-0 w-16 bg-gradient-to-l from-black/70 to-transparent" />
      </div>
      <motion.div
        initial={false}
        animate={{ opacity: done ? 1 : 0 }}
        className="flex flex-col items-center gap-1.5 px-4 text-[11px] text-white/75 sm:text-xs"
        style={poppins}
      >
        {/* Tags in one column, their meaning in the next, so the two lines start together. */}
        <div className="grid grid-cols-[auto_1fr] items-center gap-x-2 gap-y-1.5 text-left">
          <span className="flex"><VersionTag version="prime" size="sm" /></span>
          <span>{t('auction2.packLegendPrime')}</span>
          <span className="flex"><VersionTag version="today" size="sm" /></span>
          <span>{t('auction2.packLegendToday')}</span>
        </div>
        {/* Only once the legend is on screen: a link nobody can see must not take the keyboard. */}
        {done && <a href="/photo-credits" target="_blank" rel="noopener" className="text-white/50 underline underline-offset-2 hover:text-white">{t('auction2.photoCredits')}</a>}
      </motion.div>
    </div>
  );
}
