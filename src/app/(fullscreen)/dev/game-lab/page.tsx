'use client';

/** Dev: every game's 3D stage with tools to set off its moves by hand. `?game=<a /dev/five id>&auto=1&tier=&lang=`. */

import dynamic from 'next/dynamic';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';

const GameLab = dynamic(() => import('@/features/five-demo/GameLab').then((m) => m.GameLab), { ssr: false });

export default function DevGameLabPage() {
  if (process.env.NODE_ENV !== 'development') notFound();
  return <Suspense><GameLab /></Suspense>;
}
