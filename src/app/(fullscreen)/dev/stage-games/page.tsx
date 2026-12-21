'use client';

/**
 * Dev gallery: every game's real 2D screen in front of the 3D match stage (docs/season3/GAMES-IN-3D.md).
 * `?game=<id>` (tic-tac-toe, auction, football-draft, …), `&tier=auto|high|medium|low|2d`, items `&c=&b=&t=`.
 * Guarded by NODE_ENV.
 */

import dynamic from 'next/dynamic';
import { notFound, useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import type { StageTierChoice } from '@/features/stage/stageTier';
import type { BallStyle } from '@/features/zone-match/zoneMatch.ballSkin';

const StageGamesGallery = dynamic(() => import('@/features/stage-games/StageGamesGallery').then((m) => m.StageGamesGallery), { ssr: false });

const TIERS: StageTierChoice[] = ['auto', 'high', 'medium', 'low', '2d'];

export default function DevStageGamesPage() {
  if (process.env.NODE_ENV !== 'development') notFound();
  return (
    <Suspense>
      <Gallery />
    </Suspense>
  );
}

function Gallery() {
  const q = useSearchParams();
  const tier = q.get('tier') as StageTierChoice | null;
  const items = {
    ...(q.get('c') ? { celebration: q.get('c')! } : {}),
    ...(q.get('b') ? { ball: q.get('b') as BallStyle } : {}),
    ...(q.get('t') ? { tifo: q.get('t')! } : {}),
  };
  return <StageGamesGallery game={q.get('game')} tier={tier && TIERS.includes(tier) ? tier : 'auto'} items={items} />;
}
