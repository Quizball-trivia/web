'use client';

/**
 * A seat as a small card, for the spots a FutCard is too big for (the match and penalty HUDs, the categories reveal,
 * the shootout's end beat): the same tier card art and the same full-body figure (AvatarFullBody, same boots seed) as
 * the seat's FutCard, standing, with no text on it.
 */

import type { ReactNode } from 'react';
import { SEASON_3_ENABLED } from '@/lib/config';
import { cn } from '@/lib/utils';
import { tierFromRp, type RankedTier } from '@/utils/rankedTier';
import { getTierAccent, getTierFrameSrc } from '@/utils/tierVisuals';
import { CardRig } from '../card-animations/CardFigure';
import { POSTER } from '../card-animations/moves';
import { FRAME_ASPECT, type FutSeat } from './ZoneMatchFutCard';

type Side = 'player' | 'opponent';

/** The HUD badge's width: about the old tier shield's (44 × 62). */
export const HUD_MINI_W = 40;

export function FutMini({ seat, width, mirror = false, className }: { seat: Pick<FutSeat, 'avatarCustomization' | 'rankPoints' | 'tier' | 'flair' | 'ballId'>; width: number; mirror?: boolean; className?: string }) {
  const tier = (seat.tier as RankedTier | undefined) ?? tierFromRp(seat.rankPoints ?? 0);
  return (
    <div className={cn('relative shrink-0', className)} style={{ width, height: Math.round(width * FRAME_ASPECT) }} data-zm-fut-mini>
      <div className="absolute inset-[6%] rounded-[30%] blur-md" style={{ background: getTierAccent(tier), opacity: 0.35 }} />
      <div className="absolute inset-0" style={{ backgroundImage: `url(${getTierFrameSrc(tier)})`, backgroundSize: '100% 100%' }} />
      {/* Feet on the frame's lower band, the head clear of its shoulders; the opponent faces the other way. */}
      <div className="absolute inset-x-0 flex justify-center" style={{ top: '13%', height: '72%' }}>
        <CardRig frame={POSTER} ballId={seat.flair?.ball ?? seat.ballId ?? null} customization={seat.avatarCustomization ?? {}} style={{ height: '100%', transform: mirror ? 'scaleX(-1)' : undefined }} />
      </div>
    </div>
  );
}

/** Season 3: the HUD's seat badges as mini cards (off Season 3, undefined: the HUD keeps its tier shields). */
export function hudSeatAvatars(seats: Record<Side, Pick<FutSeat, 'avatarCustomization' | 'rankPoints' | 'tier' | 'flair' | 'ballId'>>, width = HUD_MINI_W): ((side: Side) => ReactNode) | undefined {
  if (!SEASON_3_ENABLED) return undefined;
  return function renderSeat(side: Side) {
    return <FutMini seat={seats[side]} width={width} mirror={side === 'opponent'} className="drop-shadow-[0_6px_12px_rgba(0,0,0,0.35)]" />;
  };
}
