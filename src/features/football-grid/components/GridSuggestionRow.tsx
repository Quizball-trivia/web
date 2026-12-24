'use client';

/* eslint-disable @next/next/no-img-element -- Flags are first-party files from the Grid asset store. */
import type { ReactNode } from 'react';
import { localizedPlayerName } from '@/lib/football-grid/playerName';
import type { GridTypeaheadPlayer } from '@/lib/football-grid/typeahead';
import type { Locale } from '@/lib/i18n/messages';
import { cn } from '@/lib/utils';
import { GRID_FEEDBACK_COPY, fillFeedback } from '../gridFeedback.copy';
import { nationFlag } from '../nationFlag';
import { FootballGridPortrait } from './FootballGridPortrait';

/**
 * One footballer in the name suggestions: his photo, his name, and what tells him from a namesake (flag, year of
 * birth, position). `facts` is false where those would give a "Prove it" quiz away: then only two footballers of the
 * very same name keep one of them, the year of birth (the country where no year is known), to be told apart by.
 */
export function GridSuggestionRow({ player, locale, active, facts, portrait }: {
  player: GridTypeaheadPlayer;
  locale: Locale;
  active: boolean;
  facts: boolean;
  /** Dev labs with invented footballers: their drawn face instead of a photo. */
  portrait?: ReactNode;
}) {
  const copy = GRID_FEEDBACK_COPY[locale];
  const name = localizedPlayerName(locale, player.nameEn, player);
  const shown = facts || Boolean(player.twin);
  const flag = facts || (shown && !player.born) ? nationFlag(player, locale) : null;
  const position = facts && player.pos ? copy[`pos${player.pos}`] : null;
  const born = shown && player.born ? fillFeedback(copy.bornIn, { n: player.born }) : null;
  const details = [born, position].filter(Boolean).join(' · ');
  return (
    <span className={cn('flex w-full items-center gap-3 px-2.5 py-2 text-start', active ? 'bg-brand-blue/45' : 'hover:bg-white/5')}>
      {portrait ?? <FootballGridPortrait source={player.img} playerId={player.id} className="size-10 shrink-0 bg-surface-input" />}
      <span className="min-w-0 flex-1">
        <span className="flex min-w-0 items-baseline gap-2">
          <span className="min-w-0 whitespace-normal font-poppins text-sm font-bold leading-tight text-white [overflow-wrap:anywhere]">{name}</span>
          {name !== player.nameEn && <span className="shrink-0 font-poppins text-[10px] font-semibold text-white/40">{player.nameEn}</span>}
        </span>
        {(flag || details) && (
          <span className="mt-0.5 flex min-w-0 items-center gap-1.5 font-poppins text-[11px] font-semibold text-white/60">
            {flag?.src && <img src={flag.src} alt="" className="h-3 w-[18px] shrink-0 rounded-[2px] object-cover ring-1 ring-white/20" />}
            {flag && <span className="min-w-0 truncate">{flag.label}</span>}
            {flag && details && <span aria-hidden className="text-white/30">·</span>}
            {details && <span className="shrink-0 tabular-nums">{details}</span>}
          </span>
        )}
      </span>
    </span>
  );
}
