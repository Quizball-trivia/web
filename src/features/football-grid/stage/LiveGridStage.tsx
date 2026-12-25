'use client';

/** The live match on the goal wall: your own items from your locker, the rival in their own look. */

import { useMemo } from 'react';
import { seedOf } from '@/features/locker-games/shuffle';
import type { StageSeat } from '@/features/stage/MatchStage';
import { rivalItems, useMyLoadout } from '@/features/stage/myLoadout';
import type { SeatMoments } from '@/features/zone-match/dark-arts/moments';
import type { StageItemsPayload } from '@/lib/realtime/socket.types';
import type { AvatarCustomization } from '@/types/game';
import { GridWallStage, type GridWallStageProps } from './GridWallStage';

export function LiveGridStage({ me, rival, ...props }: Omit<GridWallStageProps, 'seats' | 'theme'> & { me: { name: string; look: AvatarCustomization; moments?: SeatMoments | null }; rival: { name: string; look: AvatarCustomization; items?: StageItemsPayload } }) {
  const loadout = useMyLoadout(me.look);
  const rivalKey = JSON.stringify(rival.look);
  const itemsKey = JSON.stringify(rival.items ?? null);
  const momentsKey = JSON.stringify(me.moments ?? null);
  const seats = useMemo<StageSeat[]>(
    () => [
      { name: me.name, look: loadout.look, items: { celebration: loadout.celebration, ball: loadout.ball, tifo: loadout.tifo, ...(momentsKey === 'null' ? {} : { moments: JSON.parse(momentsKey) as SeatMoments }) } },
      // The items the rival equipped (sent with the match), the free ones for any slot that wasn't.
      { name: rival.name, look: JSON.parse(rivalKey) as AvatarCustomization, items: rivalItems(JSON.parse(itemsKey) as StageItemsPayload | null, seedOf(rival.name)) },
    ],
    [me.name, rival.name, rivalKey, itemsKey, momentsKey, loadout.look, loadout.celebration, loadout.ball, loadout.tifo],
  );
  return <GridWallStage {...props} seats={seats} theme={loadout.theme} itemsReady={loadout.ready} />;
}
