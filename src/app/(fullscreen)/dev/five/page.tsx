'use client';

/** Dev: the games with their new 3D stages, playable against a scripted rival. `?game=ttt&demo=1|win|lose&tier=&reduced=1`. */

import dynamic from 'next/dynamic';
import { notFound, useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import type { StageTierChoice } from '@/features/stage/stageTier';

const TttDemo = dynamic(() => import('@/features/five-demo/TttDemo').then((m) => m.TttDemo), { ssr: false });

export default function DevFivePage() {
  if (process.env.NODE_ENV !== 'development') notFound();
  return <Suspense><Demo /></Suspense>;
}

function Demo() {
  const q = useSearchParams();
  const demo = q.get('demo');
  const tier = (q.get('tier') ?? 'auto') as StageTierChoice;
  return <TttDemo auto={demo === '1' ? 'auto' : demo === 'win' || demo === 'lose' ? demo : false} tier={tier} reduced={q.get('reduced') === '1'} />;
}
