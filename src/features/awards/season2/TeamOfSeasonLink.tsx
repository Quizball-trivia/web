'use client';

import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { useSeasonTeam } from '@/lib/queries/seasonRecap.queries';
import { Emblem } from './emblems';
import { NAVY } from './art';
import { useSeasonText } from './copy';

/** The latest season with a published Team of the Season. */
export const LATEST_AWARDED_SEASON = 2;

/** Leaderboard: a way into the latest Team of the Season, once it is out (nothing before). */
export function TeamOfSeasonLink() {
  const { data } = useSeasonTeam(LATEST_AWARDED_SEASON);
  const T = useSeasonText();
  if (!data || data.spots.length === 0) return null;
  return (
    <div className="mx-auto my-3 max-w-7xl px-4 xl:px-0">
      <Link href={`/season/${LATEST_AWARDED_SEASON}/team`} className="flex items-center gap-3 rounded-2xl border border-brand-yellow/30 bg-line/30 px-4 py-3 font-poppins text-white hover:bg-line/50" data-tots-link>
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full" style={{ background: NAVY }}><Emblem id="crown" className="size-[80%]" /></span>
        <span className="min-w-0 flex-1">
          <span className="block text-base font-extrabold">{T.f(T.c.team.linkTitle, { season: LATEST_AWARDED_SEASON })}</span>
          <span className="block text-xs text-white/70">{T.c.team.linkLine}</span>
        </span>
        <ChevronRight className="size-5 text-white/70" />
      </Link>
    </div>
  );
}
