'use client';

/** What a real seat wears, as the showdown draws it: from the server's flair and items (nothing invented for a seat that has none). */

import { useReducedMotion } from 'motion/react';
import { useMemo } from 'react';
import type { Flair } from '@/features/flair/api';
import { useFlairCopy } from '@/features/flair/copy';
import { badgeView, titleView } from '@/features/flair/display';
import { useFrameResolver } from '@/features/flair/useCardFrame';
import { TifoStunt } from '@/features/locker-games/art';
import { tifoSignature } from '@/features/locker-games/items';
import { SCENES, type StadiumId } from '@/features/stadiums/art/scenes';
import { BALL_STYLES } from '@/features/zone-match/zoneMatch.ballSkin';
import { MATCHDAY_MIX, tifoScene } from '@/features/zone-match/zoneMatch.tifos';
import type { AvatarCustomization } from '@/types/game';
import type { ShowdownLoadout } from './loadout';

export interface SeatWear {
  customization: AvatarCustomization | null | undefined;
  flair?: Flair | null;
  /** This game's tier: the card of somebody who wears no frame. */
  tier?: string | null;
  ball?: string | null;
  tifo?: string | null;
}

/** The free kick-off scene is everybody's: only a tifo somebody chose is hung. */
const shownTifo = (id: string | null | undefined) => (id && id !== MATCHDAY_MIX && tifoScene(id) ? id : null);

/** The stand starts empty: two seconds in, the tifo goes up as a card stunt and comes down again. Reduced motion: none. */
function StandTifo({ id }: { id: string }) {
  const sig = useMemo(() => tifoSignature(id, ['#1645FF', '#FFE500']), [id]);
  if (useReducedMotion()) return null;
  return (
    <div className="absolute left-1/2 top-[46%] h-[21%] w-[40%] -translate-x-1/2">
      <TifoStunt sig={sig} cols={sig.sprite ? 40 : 26} rows={sig.sprite ? 13 : 10} className="size-full" />
    </div>
  );
}

export function useSeatLoadout({ customization, flair, tier, ball, tifo }: SeatWear): ShowdownLoadout {
  const frameOf = useFrameResolver();
  const { copy, locale } = useFlairCopy();
  return useMemo(() => {
    const hung = shownTifo(tifo);
    const worn = ball ?? flair?.ball;
    return {
      frame: frameOf(customization, flair, tier),
      title: flair?.title ? titleView(flair.title, copy, locale) : null,
      badges: (flair?.pins ?? []).flatMap((p) => { const b = badgeView(p, copy, locale); return b.art ? [{ art: b.art, grade: b.grade, name: b.name }] : []; }),
      stadium: flair?.stadium && flair.stadium in SCENES ? (flair.stadium as StadiumId) : null,
      ball: BALL_STYLES.find((b) => b.id === worn)?.id ?? null,
      ...(hung ? { tifo: <StandTifo id={hung} /> } : {}),
    };
  }, [frameOf, copy, locale, customization, flair, tier, ball, tifo]);
}
