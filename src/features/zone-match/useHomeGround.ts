import { useMemo } from 'react';
import { useMyStadium } from '@/features/stage/myLoadout';
import { initialTier } from '@/features/stage/stageTier';
import type { GroundKit } from '@/features/stadium/ground/kit';
import { useGroundKit } from '@/features/stadium/ground/load';
import { detailForTier } from '@/features/stadiums/themes';
import { SEASON_3_ENABLED } from '@/lib/config';
import { useWebGL } from './zoneMatch3d.webgl';

/** Your home stadium as a real-looking ground, if this device draws it (null: the plain bowl, which the weakest devices
 * keep; undefined: on its way). */
export function useHomeGround(): GroundKit | null | undefined {
  const id = useMyStadium().theme?.id ?? null;
  const webgl = useWebGL();
  const drawn = useMemo(() => (SEASON_3_ENABLED && id && webgl !== false && detailForTier(initialTier()) !== 'colors' ? id : null), [id, webgl]);
  return useGroundKit(drawn);
}
