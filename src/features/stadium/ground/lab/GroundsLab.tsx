'use client';

/**
 * Dev: stand inside any of the home stadiums, as the store shows them and the match draws them. The store's pictures are
 * taken here too (scripts/stadium-shots.mjs): `?shot=1` leaves only the ground, seen from the pictures' own seat.
 */

import { useEffect, useMemo, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import type * as THREE from 'three';
import { cn } from '@/lib/utils';
import { STADIUMS } from '@/features/stadiums/catalog';
import { GroundTour, type TourView } from '../GroundTour';
import { GROUNDS } from '../grounds';
import { kitOf } from '../kit';

const VIEWS: [TourView, string][] = [['match', 'From the match'], ['tunnel', 'Tunnel'], ['centre', 'Centre circle'], ['seat', 'From the stands']];
const SCORE: [number, number] = [2, 1];

/** Where a script puts the camera (window.__cam), or the pictures' seat: high behind a corner flag, the ground in full. */
interface Shot { p: [number, number, number]; t: [number, number, number]; fov: number }
const PICTURE: Shot = { p: [27, 15.5, 25], t: [-17, 5.4, -16], fov: 66 };

function ShotCamera() {
  useFrame(({ camera }) => {
    const lens = camera as THREE.PerspectiveCamera;
    const shot = (window as unknown as { __cam?: Shot }).__cam ?? PICTURE;
    lens.position.set(...shot.p);
    lens.lookAt(...shot.t);
    lens.fov = shot.fov;
    lens.updateProjectionMatrix();
  });
  return null;
}

export function GroundsLab() {
  const params = useMemo(() => new URLSearchParams(window.location.search), []);
  const shot = params.has('shot');
  const [id, setId] = useState(() => (GROUNDS[params.get('ground') ?? ''] ? params.get('ground')! : 'madrid'));
  const [view, setView] = useState<TourView>(() => (params.get('view') as TourView) || 'match');
  const [wear, setWear] = useState(() => Number(params.get('wear') ?? 0));
  const [partyAt, setPartyAt] = useState(0);
  const [painted, setPainted] = useState(false);
  useEffect(() => { document.documentElement.toggleAttribute('data-ground-painted', painted); }, [painted]);
  const kit = kitOf(id)!;
  if (shot) {
    return (
      <div className="h-dvh w-full">
        <GroundTour kit={kit} view="centre" homeOnly score={SCORE} camera={false} onPainted={() => setPainted(true)}><ShotCamera /></GroundTour>
      </div>
    );
  }
  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-surface-page font-poppins text-white lg:flex-row">
      <main className="relative h-[60dvh] shrink-0 lg:h-auto lg:flex-1">
        <GroundTour kit={kit} view={view} wear={wear} partyAt={partyAt} score={SCORE} />
        <p className="pointer-events-none absolute start-3 top-3 rounded-[12px] bg-surface-page/85 px-3.5 py-2 text-[17px] font-bold sm:text-[20px]">{STADIUMS.find((s) => s.id === id)?.name}</p>
        <div className="absolute inset-x-0 bottom-0 flex justify-center gap-1.5 p-3">
          {VIEWS.map(([v, label]) => <button key={v} type="button" aria-pressed={view === v} onClick={() => setView(v)} className={cn('min-h-10 rounded-full px-3.5 text-[13px] font-semibold', view === v ? 'bg-white text-black' : 'bg-surface-page/85 hover:bg-surface-card')}>{label}</button>)}
        </div>
      </main>
      <aside className="min-h-0 flex-1 overflow-y-auto p-4 lg:w-[360px] lg:flex-none">
        <button type="button" onClick={() => setPartyAt(performance.now())} className="min-h-12 w-full rounded-[14px] bg-brand-yellow text-[17px] font-bold text-black hover:bg-brand-yellow/90">Score a goal</button>
        <label className="mt-4 flex items-center justify-between gap-3 text-[15px] font-semibold">
          Worn grass
          <input type="range" min={0} max={1} step={0.25} value={wear} onChange={(e) => setWear(Number(e.target.value))} className="h-10 w-44 accent-brand-yellow" />
        </label>
        <div className="mt-3 grid grid-cols-2 gap-2">
          {STADIUMS.map((s) => (
            <button key={s.id} type="button" aria-pressed={s.id === id} onClick={() => setId(s.id)} className={cn('min-h-12 rounded-[12px] px-3 text-start text-[13px] font-bold leading-tight', s.id === id ? 'bg-white text-black' : 'bg-surface-card-deeper hover:bg-surface-card')}>{s.name.replace(' Stadium', '')}</button>
          ))}
        </div>
      </aside>
    </div>
  );
}
