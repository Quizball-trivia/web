'use client';

/**
 * Dev prototype: the Season 2 awards (owner 10 Dec). `?tab=awards|profile|login`, `&player=<nickname>`, `&play=1` (start
 * the login moment). Real winners only from the local pack (`.dev-data/season2-awards.json`). Guarded by NODE_ENV.
 */

import dynamic from 'next/dynamic';
import { notFound, useSearchParams } from 'next/navigation';
import { Suspense } from 'react';

const Season2Lab = dynamic(() => import('@/features/awards/season2/Season2Lab').then((m) => m.Season2Lab), { ssr: false });

export default function DevSeason2AwardsPage() {
  if (process.env.NODE_ENV !== 'development') notFound();
  return (
    <Suspense>
      <Lab />
    </Suspense>
  );
}

function Lab() {
  const q = useSearchParams();
  const tab = q.get('tab');
  return (
    <Season2Lab
      tab={tab === 'profile' || tab === 'login' || tab === 'emblems' || tab === 'real' ? tab : 'awards'}
      player={q.get('player') ?? undefined}
      autoplay={q.get('play') === '1'}
    />
  );
}
