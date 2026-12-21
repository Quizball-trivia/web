'use client';

import dynamic from 'next/dynamic';
import { recapKey, useMySeasonRecap, useRecapState } from '@/lib/queries/seasonRecap.queries';
import { useAuthStore } from '@/stores/auth.store';

const RecapPlayCardView = dynamic(() => import('./RecapPlayCardView'), { ssr: false });

/**
 * The Play page door to the season recap, in the slot the Season 3 trailer had: shown while the recap is unseen, plays
 * it on tap (SeasonRecapHost), gone once it is acknowledged. ✕ acknowledges it unwatched (the rewards are already
 * granted; the profile keeps "Watch again" while the window is open). The card and its copy load only for a member who has a recap waiting.
 */
export function RecapPlayCard() {
  const viewer = useAuthStore((s) => (s.status === 'authenticated' ? s.user?.id ?? null : null));
  const { data } = useMySeasonRecap();
  const dismissed = useRecapState((s) => s.dismissed);
  const recap = data?.recap ?? null;
  if (!viewer || !recap || !recap.shouldShow || dismissed[recapKey(viewer, recap.season)]) return null;
  return <RecapPlayCardView key={recapKey(viewer, recap.season)} recap={recap} viewer={viewer} />;
}
