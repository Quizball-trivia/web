'use client';

/** Dev: every online game's search → found → Showdown v2, on a desktop and a phone (MatchIntroLab). Guarded by NODE_ENV. */

import dynamic from 'next/dynamic';
import { Suspense } from 'react';

const MatchIntroLab = dynamic(() => import('@/features/match-intro/MatchIntroLab').then((m) => m.MatchIntroLab), { ssr: false });

export default function DevMatchIntroPage() {
  if (process.env.NODE_ENV !== 'development') {
    return <div className="flex min-h-dvh items-center justify-center bg-surface-page font-poppins text-white">Dev only</div>;
  }
  return <Suspense><MatchIntroLab /></Suspense>;
}
