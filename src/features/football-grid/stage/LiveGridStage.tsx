'use client';

/** The live match on the goal wall: your own items from your locker, the rival in their own look. */

import { useMemo } from 'react';
import { DEFAULT_BALL, DEFAULT_CELEBRATIONS } from '@/features/locker-games/shuffle';
import type { StageSeat } from '@/features/stage/MatchStage';
import { useMyLoadout } from '@/features/stage/myLoadout';
import type { BallStyle } from '@/features/zone-match/zoneMatch.ballSkin';
import type { AvatarCustomization } from '@/types/game';
import { GridWallStage, type GridWallStageProps } from './GridWallStage';

export function LiveGridStage({ me, rival, ...props }: Omit<GridWallStageProps, 'seats' | 'theme'> & { me: { name: string; look: AvatarCustomization }; rival: { name: string; look: AvatarCustomization } }) {
  const loadout = useMyLoadout(me.look);
  const rivalKey = JSON.stringify(rival.look);
  const seats = useMemo<StageSeat[]>(
    () => [
      { name: me.name, look: loadout.look, items: { celebration: loadout.celebration, ball: loadout.ball, tifo: loadout.tifo } },
      // A rival's bought items are not in the match's state: they bring the default ones.
      { name: rival.name, look: JSON.parse(rivalKey) as AvatarCustomization, items: { celebration: DEFAULT_CELEBRATIONS[0] as string, ball: DEFAULT_BALL as BallStyle, tifo: null } },
    ],
    [me.name, rival.name, rivalKey, loadout.look, loadout.celebration, loadout.ball, loadout.tifo],
  );
  return <GridWallStage {...props} seats={seats} theme={loadout.theme} itemsReady={loadout.ready} />;
}
