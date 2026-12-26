'use client';

/* eslint-disable @next/next/no-img-element -- Flags are first-party files from the Grid asset store. */
import Link from 'next/link';
import { Globe2, GraduationCap } from 'lucide-react';
import { useLocale } from '@/contexts/LocaleContext';
import { cn } from '@/lib/utils';
import { GRID_FEEDBACK_COPY } from '../gridFeedback.copy';
import { GRID_PACKS, GRID_PACK_COUNTRY, setGridPack, useGridPack } from '../gridPacks';
import { nationFlag } from '../nationFlag';

/**
 * Tic Tac Toe's own corner of its game page: which pack "Play online" asks for (the European mix unless the player
 * picks a league), and the way into the guided tutorial that otherwise only the public page offers.
 */
export function GridGamePageExtras() {
  const { locale } = useLocale();
  const copy = GRID_FEEDBACK_COPY[locale];
  const pack = useGridPack();
  return (
    <div className="mt-4" data-grid-anchor="game-page-extras">
      <p id="grid-pack-label" className="font-poppins text-[12px] font-semibold uppercase tracking-wide text-white/50">{copy.packLabel}</p>
      <div role="radiogroup" aria-labelledby="grid-pack-label" className="-mx-1 mt-2 flex gap-1.5 overflow-x-auto px-1 pb-1 [scrollbar-width:none]">
        {GRID_PACKS.map((id) => {
          const flag = id === 'european' ? null : nationFlag({ nat: GRID_PACK_COUNTRY[id] }, locale);
          const selected = id === pack;
          return (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={selected}
              data-grid-pack={id}
              onClick={() => setGridPack(id)}
              className={cn(
                'inline-flex h-10 shrink-0 items-center gap-2 rounded-full px-3.5 font-poppins text-[13px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70',
                selected ? 'bg-brand-yellow text-black' : 'bg-white/[0.06] text-white/80 ring-1 ring-inset ring-white/15 hover:bg-white/[0.1]',
              )}
            >
              {flag?.src ? <img src={flag.src} alt="" className="h-3.5 w-5 rounded-[2px] object-cover ring-1 ring-black/15" /> : <Globe2 className="size-4" aria-hidden="true" />}
              {flag ? flag.label : copy.packEuropean}
            </button>
          );
        })}
      </div>
      <Link href="/tic-tac-toe/training" data-grid-anchor="tutorial-link"
        className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-full pr-3 font-poppins text-[14px] font-semibold text-white/75 underline decoration-white/25 underline-offset-4 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50">
        <GraduationCap className="size-4 shrink-0" aria-hidden="true" />{copy.tutorial}
      </Link>
    </div>
  );
}
