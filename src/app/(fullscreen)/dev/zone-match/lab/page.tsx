/** Dev harness: the zone match's animations one at a time (ZoneMatchAnimationLab); `?entry=` opens on one. Guarded by NODE_ENV. */

import { ZoneMatchAnimationLab } from '@/features/zone-match/ZoneMatchAnimationLab';

export default async function DevZoneMatchLabPage({ searchParams }: { searchParams: Promise<{ entry?: string }> }) {
  if (process.env.NODE_ENV !== 'development') {
    return <div className="flex min-h-dvh items-center justify-center bg-surface-page font-poppins text-white">Dev only</div>;
  }
  return <ZoneMatchAnimationLab initialEntry={(await searchParams).entry} />;
}
