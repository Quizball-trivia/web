'use client';

/** Dev harness: every Dark Arts celebration, by the moment it belongs to. Guarded by NODE_ENV. */

import { DarkArtsLab } from '@/features/zone-match/dark-arts/DarkArtsLab';

export default function DevDarkArtsPage() {
  if (process.env.NODE_ENV !== 'development') return <div className="grid min-h-dvh place-items-center bg-surface-page font-poppins text-white">Dev only</div>;
  return <DarkArtsLab />;
}
