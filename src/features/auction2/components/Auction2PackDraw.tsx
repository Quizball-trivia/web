'use client';

import { useEffect, useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { useLocale } from '@/contexts/LocaleContext';
import { poppins } from '@/features/auction/constants/auction.constants';
import { PackWrapper, type PackFace } from '@/features/auction-packs/PackWrapper';
import { useAuctionFriendlyOptions } from '@/lib/queries/auctionFriendly.queries';
import { useUserPreferences } from '@/lib/preferences/userPreferences';
import { useGameSounds } from '@/lib/sounds/useGameSounds';
import { noise } from '../matchSim';
import { VersionTag } from './Auction2Bits';

/**
 * How this match's pack was drawn: a reel of pack wrappers (the ones a friendly room's shelf shows) runs past a
 * marker, slows and stops on the one the server picked. The reel holds only the packs this table's draw was really
 * made from (`drawnFrom`, from the server); when the server names none, nothing spins and the pack is simply shown.
 */

/** Small enough that the formation screen under the reel still fits a phone without scrolling. */
const TILE_W = 92;
const TILE_GAP = 10;
const STEP = TILE_W + TILE_GAP;
/** The winning tile's place in the reel: far enough along for a proper run-up. */
const WIN_AT = 26;
const REEL_LENGTH = WIN_AT + 4;
const SPIN_S = 3.6;
/** How long the reel waits for the pack list before it gives up on spinning and simply shows the drawn pack. */
const CATALOG_WAIT_MS = 1500;

// The formation screen is remounted when the server's own state arrives; a draw already watched is not replayed.
const watched = new Set<string>();

function hashText(text: string): number {
  let h = 2166136261;
  for (let index = 0; index < text.length; index++) { h ^= text.charCodeAt(index); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

interface ReelPack { slug: string; title: string; countLabel?: string; faces?: readonly PackFace[] }

export function Auction2PackDraw({ slug, title, drawKey, drawnFrom }: {
  /** The pack the server drew. */
  slug: string;
  title: string;
  /** Identifies this match's draw, so a remount of the screen does not spin it again. */
  drawKey: string;
  /** Every pack the draw was made from (slugs), the drawn one included. Absent: a friendly table, or an older server. */
  drawnFrom?: readonly string[];
}) {
  const { t, locale } = useLocale();
  const { playSfx } = useGameSounds();
  const { soundEnabled } = useUserPreferences();
  const still = useReducedMotion();
  // The same list a friendly room's shelf is built from: each pack's name, size and cover faces.
  const { data: options } = useAuctionFriendlyOptions(true);
  const [skip] = useState(() => watched.has(drawKey));
  // A reel of wrappers with no name on them is worse than no reel. So it waits for the list, briefly; if the list is
  // slow or fails, nothing spins and the drawn pack is shown. A list that arrives after that does not start a late spin.
  const mightSpin = (drawnFrom ?? []).some((packSlug) => packSlug !== slug);
  const [gaveUp, setGaveUp] = useState(false);
  useEffect(() => {
    if (!mightSpin || options) return;
    const id = window.setTimeout(() => setGaveUp(true), CATALOG_WAIT_MS);
    return () => window.clearTimeout(id);
  }, [mightSpin, options]);

  const look = useMemo(() => {
    const bySlug = new Map((options?.packs ?? []).map((pack) => [pack.slug, pack]));
    return (packSlug: string): ReelPack => {
      const pack = bySlug.get(packSlug);
      return {
        slug: packSlug,
        title: packSlug === slug ? title : pack ? pack.title[locale] ?? pack.title.en ?? packSlug : '',
        countLabel: pack ? t('auctionPacks.cards', { count: pack.cards.toLocaleString(locale) }) : undefined,
        faces: pack?.cover,
      };
    };
  }, [locale, options?.packs, slug, t, title]);

  // Only the packs that could have come up, and never one the client cannot name (a pack newer than this list).
  const others = useMemo(() => {
    if (!options) return [];
    const known = new Set(options.packs.map((pack) => pack.slug));
    return [...new Set(drawnFrom ?? [])].filter((packSlug) => packSlug !== slug && known.has(packSlug));
  }, [drawnFrom, options, slug]);
  const spins = others.length > 0 && !gaveUp;
  /** The list is still on its way and may yet start a spin: nothing is shown, and nothing is decided. */
  const waiting = mightSpin && !options && !gaveUp && !skip && !still;

  const [landed, setLanded] = useState(skip);
  const done = !waiting && (landed || Boolean(still) || !spins);

  const reel = useMemo(() => {
    if (waiting) return [];
    if (!spins) return [slug];
    const seed = hashText(drawKey);
    const tiles: string[] = [];
    for (let index = 0; index < REEL_LENGTH; index++) {
      if (index === WIN_AT) { tiles.push(slug); continue; }
      // Never the same pack twice in a row while there is another to show.
      let at = Math.floor(noise(seed, index) * others.length) % others.length;
      if (others.length > 1 && others[at] === tiles[index - 1]) at = (at + 1) % others.length;
      tiles.push(others[at]);
    }
    return tiles;
  }, [drawKey, others, slug, spins, waiting]);
  const winAt = spins ? WIN_AT : 0;
  // It stops a little off-centre, like a real reel, but always well inside the winning tile.
  const rest = useMemo(() => (noise(hashText(drawKey), 99) - 0.5) * TILE_W * 0.4, [drawKey]);
  const centre = (index: number) => -(index * STEP + TILE_W / 2);

  useEffect(() => {
    // Not watched until there is something to have watched: the pack on screen.
    if (waiting) return;
    if (skip || still || !spins) { watched.add(drawKey); return; }
    const id = window.setTimeout(() => { watched.add(drawKey); setLanded(true); if (soundEnabled) playSfx('auctionReveal'); }, SPIN_S * 1000);
    return () => window.clearTimeout(id);
  }, [drawKey, playSfx, skip, soundEnabled, spins, still, waiting]);

  return (
    <div className="relative mx-auto flex w-full max-w-xl flex-col items-center gap-2 overflow-hidden rounded-3xl border-2 border-brand-blue bg-gradient-to-b from-brand-blue/40 via-brand-blue/15 to-black/70 pb-3 text-center shadow-[0_0_50px_rgba(22,69,255,0.35)]">
      <p className="w-full bg-brand-blue py-1.5 text-[10px] font-bold uppercase tracking-[0.3em] text-brand-yellow" style={poppins} role="status">
        {done ? t('auction2.packLabel') : t('auction2.packDrawing')}
        {/* The reel is for the eye; a screen reader is told the result. */}
        {done && <span className="sr-only">: {title}</span>}
      </p>
      {/* Room above the wrappers for the snow on their seals and for the winner's lift. */}
      <div className="relative h-[156px] w-full overflow-hidden" aria-hidden="true" data-testid="pack-reel">
        <motion.div
          className="absolute left-1/2 top-[16px] flex items-start"
          style={{ gap: TILE_GAP }}
          initial={{ x: done ? centre(winAt) : centre(1) }}
          animate={{ x: done ? centre(winAt) : centre(winAt) + rest }}
          transition={done ? { type: 'spring', stiffness: 160, damping: 20 } : { duration: SPIN_S, ease: [0.1, 0.62, 0.12, 1] }}
        >
          {reel.map((packSlug, index) => {
            const won = done && index === winAt;
            const pack = look(packSlug);
            return (
              <motion.div
                key={index}
                className="shrink-0"
                style={{ width: TILE_W, ...poppins }}
                animate={{ scale: won ? 1.08 : 1, opacity: done && !won ? 0.28 : 1, y: won ? -2 : 0 }}
                transition={{ type: 'spring', stiffness: 220, damping: 18 }}
                data-pack={packSlug}
                data-won={won || undefined}
              >
                <PackWrapper slug={pack.slug} size="md" title={pack.title} countLabel={pack.countLabel} faces={pack.faces} lit={won} className="w-full" />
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
