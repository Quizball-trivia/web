'use client';

/**
 * Dev prototype: Tic-Tac-Toe on the 3D match stage (docs/season3/GAMES-IN-3D.md): the real 2D game in front of the
 * stage. The real board lies on the pitch (`?v=flat`: flat in front of the stage; `?v=board`: the earlier drawn 3D board). Presets for screenshots and frame-rate runs: `?tier=auto|high|medium|low|2d`, `&demo=1` (autopilot plays both seats; `win` / `lose`: scripted), `&reduced=1`, `&panel=1`,
 * items `&c=<celebration>&b=<ball>&t=<tifo>&look=<kit>`. Guarded by NODE_ENV.
 */

import dynamic from 'next/dynamic';
import { notFound, useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import type { StageTierChoice } from '@/features/stage/stageTier';
import type { BallStyle } from '@/features/zone-match/zoneMatch.ballSkin';
import type { TttDemo } from '@/features/ttt-3d/useTttGame';

// Client only: the mock match runs on the page's clock from its first frame.
const Ttt3DLab = dynamic(() => import('@/features/ttt-3d/Ttt3DLab').then((m) => m.Ttt3DLab), { ssr: false });
const TttStagedLab = dynamic(() => import('@/features/ttt-3d/TttStagedLab').then((m) => m.TttStagedLab), { ssr: false });

const TIERS: StageTierChoice[] = ['auto', 'high', 'medium', 'low', '2d'];

export default function DevTtt3DPage() {
  if (process.env.NODE_ENV !== 'development') notFound();
  return (
    <Suspense>
      <Lab />
    </Suspense>
  );
}

function Lab() {
  const q = useSearchParams();
  const tier = q.get('tier') as StageTierChoice | null;
  const items = {
    ...(q.get('c') ? { celebration: q.get('c')! } : {}),
    ...(q.get('b') ? { ball: q.get('b') as BallStyle } : {}),
    ...(q.get('t') ? { tifo: q.get('t')! } : {}),
    ...(q.get('look') ? { look: q.get('look')! } : {}),
  };
  const props = {
    tier: tier && TIERS.includes(tier) ? tier : ('auto' as const),
    demo: (q.get('demo') === '1' ? 'auto' : q.get('demo') === 'win' || q.get('demo') === 'lose' ? q.get('demo') : false) as TttDemo,
    reduced: q.get('reduced') === '1',
    panel: q.get('panel') === '1',
    playground: q.get('play') === '1',
    items,
  };
  if (q.get('v') === 'flat') return <TttStagedLab {...props} flat />;
  const { playground, ...boardProps } = props;
  return q.get('v') === 'board' ? <Ttt3DLab {...boardProps} /> : <TttStagedLab {...props} playground={playground} />;
}
