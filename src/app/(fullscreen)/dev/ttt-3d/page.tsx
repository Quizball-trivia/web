'use client';

/**
 * Dev prototype: Tic-Tac-Toe on the 3D match stage (docs/season3/GAMES-IN-3D.md): the real 2D game in front of the
 * stage. The real board lies on the pitch (`?v=flat`: flat in front of the stage; `?v=board`: the earlier drawn 3D board). Presets for screenshots and frame-rate runs: `?tier=auto|high|medium|low|2d`, `&demo=1` (autopilot plays both seats; `win` / `lose`: scripted), `&reduced=1`, `&panel=1`,
 * items `&c=<celebration>&b=<ball>&t=<tifo>&look=<kit>`. Plays real boards and player photos when the local pack
 * `.dev-data/ttt-real.json` exists (gitignored; `&data=invented` for the invented ones). Guarded by NODE_ENV.
 */

import dynamic from 'next/dynamic';
import { notFound, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { fetchRealPack, setTttContent } from '@/features/ttt-3d/ttt3d.fixtures';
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
  const data = q.get('data') === 'invented' ? 'invented' : 'real';
  // The content is chosen before the lab mounts, by the effect still current (a late pack never swaps a live match).
  const [ready, setReady] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    void (data === 'invented' ? Promise.resolve(null) : fetchRealPack()).then((content) => {
      if (!live) return;
      setTttContent(content);
      setReady(data);
    });
    return () => {
      live = false;
    };
  }, [data]);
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
  // Variants (owner 12-08): `&arena=futsal` (indoor futsal hall), `&moves=street` (claims are street tricks).
  const variant = { street: q.get('moves') === 'street', arena: q.get('arena') === 'futsal' ? ('futsal' as const) : ('stadium' as const) };
  if (ready !== data) return null;
  if (q.get('v') === 'flat') return <TttStagedLab {...props} {...variant} flat />;
  const { playground, ...boardProps } = props;
  return q.get('v') === 'board' ? <Ttt3DLab {...boardProps} /> : <TttStagedLab {...props} {...variant} playground={playground} />;
}
