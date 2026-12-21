'use client';

/** What a real seat wears, as the showdown draws it: from the server's flair and items (nothing invented for a seat that has none). */

import { useMemo } from 'react';
import type { Flair } from '@/features/flair/api';
import { useFlairCopy } from '@/features/flair/copy';
import { badgeView, titleView } from '@/features/flair/display';
import { useFrameResolver } from '@/features/flair/useCardFrame';
import { SCENES, type StadiumId } from '@/features/stadiums/art/scenes';
import { BALL_STYLES } from '@/features/zone-match/zoneMatch.ballSkin';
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

export function useSeatLoadout({ customization, flair, tier, ball }: SeatWear): ShowdownLoadout {
  const frameOf = useFrameResolver();
  const { copy, locale } = useFlairCopy();
  return useMemo(() => {
    const worn = ball ?? flair?.ball;
    return {
      frame: frameOf(customization, flair, tier),
      title: flair?.title ? titleView(flair.title, copy, locale) : null,
      badges: (flair?.pins ?? []).flatMap((p) => { const b = badgeView(p, copy, locale); return b.art ? [{ art: b.art, grade: b.grade, name: b.name }] : []; }),
      stadium: flair?.stadium && flair.stadium in SCENES ? (flair.stadium as StadiumId) : null,
      ball: BALL_STYLES.find((b) => b.id === worn)?.id ?? null,
    };
  }, [frameOf, copy, locale, customization, flair, tier, ball]);
}
