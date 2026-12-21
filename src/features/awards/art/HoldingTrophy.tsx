'use client';

/**
 * The full-body avatar holding any results trophy, generalised from `HoldingGoldenBall`: palms flat on the plinth's
 * sides, at the chest (profile, cards) or lifted overhead (the award moment).
 */

import { useMemo, type ComponentProps, type ReactNode } from 'react';
import { AvatarFullBody } from '@/features/zone-match/AvatarFullBody';
import { STAND, reachArm, type FullBodyPose } from '@/features/zone-match/zoneMatch.fullBody';
import type { AvatarCustomization } from '@/types/game';
import type { BallMetal } from './GoldenBall';

export type HoldMode = 'chest' | 'lift';
import { TROPHIES, type TrophyId } from './trophies';

/** Upper-body art: 496 wide, the figure's centre line at 248. Wrists sit at these heights. */
const CENTRE = 248;
const HAND_Y: Record<HoldMode, number> = { chest: 410, lift: 36 };

/**
 * Per trophy, in its own viewBox units: the box, the plinth's top and half-width (the hands grip just outside it), and
 * the drawing scale (art units per trophy unit) in each hold.
 */
type HoldSpec = { w: number; h: number; plinthTop: number; plinthHalf: number; plinthH: number; scale: Record<HoldMode, number> };

const STD = { w: 100, h: 150, plinthTop: 99, plinthHalf: 24, plinthH: 34 };
const SPECS: Record<TrophyId, HoldSpec> = {
  'golden-ball': { ...STD, plinthTop: 92, plinthHalf: 30, plinthH: 50, scale: { chest: 1.6, lift: 2.4 } },
  'season-cup': { ...STD, plinthHalf: 26, scale: { chest: 1.8, lift: 3 } },
  'challenger-cup': { ...STD, plinthHalf: 22, scale: { chest: 1.7, lift: 2.7 } },
  'nations-globe': { ...STD, scale: { chest: 1.7, lift: 2.9 } },
  boot: { ...STD, scale: { chest: 1.7, lift: 2.4 } },
  glove: { ...STD, scale: { chest: 1.7, lift: 2.4 } },
  playmaker: { ...STD, scale: { chest: 1.7, lift: 2.4 } },
  'the-wall': { ...STD, scale: { chest: 1.7, lift: 2.4 } },
  breakthrough: { ...STD, scale: { chest: 1.7, lift: 2.4 } },
  'team-of-season': { ...STD, scale: { chest: 1.7, lift: 2.4 } },
  'super-golden-ball': { w: 120, h: 190, plinthTop: 140, plinthHalf: 44, plinthH: 40, scale: { chest: 1.2, lift: 2.0 } },
};

/** Where the trophy box sits in the upper-body art, and where the wrists go. */
function placement(id: TrophyId, mode: HoldMode) {
  const s = SPECS[id];
  const k = s.scale[mode];
  // Chest: wrists just under the plinth's top edge. Overhead: wrists at its base, palms up its sides, so the trophy
  // stands clear above the head.
  const gripY = mode === 'chest' ? s.plinthTop + 3.5 : s.plinthTop + s.plinthH + 6;
  const handY = HAND_Y[mode];
  const spread = (s.plinthHalf + 4) * k;
  return {
    left: CENTRE - (s.w / 2) * k,
    top: handY - gripY * k,
    width: s.w * k,
    grip: { L: [CENTRE - spread, handY] as const, R: [CENTRE + spread, handY] as const },
  };
}

function trophyPose(id: TrophyId, mode: HoldMode): FullBodyPose {
  const { grip } = placement(id, mode);
  return {
    ...STAND,
    arms: {
      L: reachArm('L', grip.L[0], grip.L[1], 180, 'flat'),
      R: reachArm('R', grip.R[0], grip.R[1], -180, 'flat'),
    },
  };
}

export function HoldingTrophy({ look, trophy, metal, plate, spot, mode = 'chest', className, bootColors, wear }: {
  look: AvatarCustomization | null;
  trophy: TrophyId;
  metal?: BallMetal;
  plate?: string;
  /** Team of the Season: your place in the XI. */
  spot?: number;
  mode?: HoldMode;
  className?: string;
  bootColors?: ComponentProps<typeof AvatarFullBody>['bootColors'];
  /** Worn on the upper body under the trophy (an armband). */
  wear?: ReactNode;
}) {
  const pose = useMemo(() => trophyPose(trophy, mode), [trophy, mode]);
  const p = placement(trophy, mode);
  const { Component } = TROPHIES[trophy];
  const held = (
    <div className="pointer-events-none absolute" style={{ left: `${(p.left / 496) * 100}%`, top: `${(p.top / 543) * 100}%`, width: `${(p.width / 496) * 100}%` }} aria-hidden>
      <Component metal={metal ?? TROPHIES[trophy].metals[0]} plate={plate} spot={spot} className="block w-full" />
    </div>
  );
  // Room above the figure's box for a lifted trophy (the head's own top ~50 units down absorbs the rest).
  const headroom = Math.max(0, -p.top - 50) / 496;
  return (
    <div className={className} style={{ paddingTop: mode === 'lift' ? `${(headroom * 100).toFixed(1)}%` : undefined }}>
      <AvatarFullBody
        customization={look}
        pose={pose}
        movingArms
        className="w-full"
        bootColors={bootColors}
        upperOverlay={
          <>
            {wear}
            {held}
          </>
        }
      />
    </div>
  );
}

/** The full-body avatar holding the Golden Ball (or its silver / bronze) at the chest or overhead. */
export function HoldingGoldenBall({ metal = 'gold', ...rest }: Omit<ComponentProps<typeof HoldingTrophy>, 'trophy'>) {
  return <HoldingTrophy trophy="golden-ball" metal={metal} {...rest} />;
}

