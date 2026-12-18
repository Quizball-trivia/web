'use client';

/**
 * Ranked 2.0 (zone match) beta queue, flag-gated: search for a human, the server seats its bot after a random
 * 10–20 s. No RP, no tickets — the beta never touches live ranked.
 */

import { RANKED_V2_ENABLED, SEASON_3_ENABLED, ZONE_BOT_ENABLED } from '@/lib/config';
import { ZoneMatchQueueScreen as Season3QueueScreen } from '@/features/zone-match/ZoneMatchQueueScreen';
import { useZoneCopy as useSeason3ZoneCopy } from '@/features/zone-match/useZoneCopy';
// Season 3 off: the Quiz Match exactly as before Season 3 (a frozen copy of main's).
import { ZoneMatchQueueScreen as LegacyQueueScreen } from '@/features/zone-match-legacy/ZoneMatchQueueScreen';
import { useZoneCopy as useLegacyZoneCopy } from '@/features/zone-match-legacy/useZoneCopy';

const ZoneMatchQueueScreen = SEASON_3_ENABLED ? Season3QueueScreen : LegacyQueueScreen;
const useZoneCopy = SEASON_3_ENABLED ? useSeason3ZoneCopy : useLegacyZoneCopy;

export default function Ranked2Page() {
  const { c } = useZoneCopy();
  if ((!RANKED_V2_ENABLED && process.env.NEXT_PUBLIC_NATIVE_ZONE_QUEUE !== "1") || !ZONE_BOT_ENABLED) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-surface-page font-poppins text-white">
        {c.room.notAvailable}
      </div>
    );
  }
  return <ZoneMatchQueueScreen />;
}
