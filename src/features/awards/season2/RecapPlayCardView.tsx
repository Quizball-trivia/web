'use client';

import { Play, X } from 'lucide-react';
import { recapKey, useRecapState } from '@/lib/queries/seasonRecap.queries';
import type { SeasonRecapResponse } from '@/lib/repositories/seasonRecap.repo';
import { useSeasonText } from './copy';

type SeasonRecap = NonNullable<SeasonRecapResponse['recap']>;

/** The card itself (RecapPlayCard decides whether it shows; this module carries the season copy). */
export default function RecapPlayCardView({ recap, viewer }: { recap: SeasonRecap; viewer: string }) {
  const play = useRecapState((s) => s.play);
  const dismiss = useRecapState((s) => s.dismiss);
  const T = useSeasonText();
  const key = recapKey(viewer, recap.season);
  // ✕ counts as seen, like skipping the recap: SeasonRecapHost sends the acknowledgement for a dismissal the server
  // has not heard of yet, so nothing keeps waiting behind it.
  const hide = () => dismiss(key, recap.boardTrophies.map((t) => t.id));

  const C = T.c.card;
  const story = !!recap.story;
  const season = recap.season;
  const title = story ? T.f(T.c.wrapped.introTitle, { season }) : T.f(T.c.moment.overTitle, { season });

  return (
    <div className="relative my-3 overflow-hidden rounded-xl bg-brand-blue text-white shadow-sm" data-recap-card={season}>
      <button
        type="button"
        onClick={() => play(key)}
        aria-haspopup="dialog"
        className="flex w-full items-center gap-4 px-4 py-3 pe-12 text-start hover:brightness-110 focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-brand-yellow md:gap-6 md:px-6"
      >
        <span aria-hidden className="-my-2 -rotate-6 font-poppins text-7xl font-black italic leading-none text-brand-yellow drop-shadow-md">
          {season}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-poppins text-base font-extrabold uppercase leading-tight md:text-xl">{title}</span>
          <span className="mt-0.5 block text-sm leading-snug text-white/85">
            {story ? C.watchLine : C.claimLine}
          </span>
          <span className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-brand-yellow px-3 py-1.5 text-sm font-bold text-black">
            <Play aria-hidden className="size-3.5 shrink-0 fill-current" />
            {story ? C.watch : C.claim}
          </span>
        </span>
      </button>
      <button
        type="button"
        onClick={hide}
        aria-label={C.hide}
        className="absolute end-2 top-2 grid size-9 place-items-center rounded-full bg-black/20 text-white hover:bg-black/30 focus-visible:outline-2 focus-visible:outline-brand-yellow"
      >
        <X aria-hidden className="size-4" />
      </button>
    </div>
  );
}
