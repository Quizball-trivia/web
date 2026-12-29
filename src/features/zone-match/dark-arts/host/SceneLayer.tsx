'use client';

/** The players of a Dark Art outside Kickoff, with their props and names: DOM over the game's canvas, placed by SceneDriver. */

import { useSyncExternalStore } from 'react';
import { CutoutLayer } from '../../ZoneMatch3DCutouts';
import { scorerSide } from './play';
import type { SceneHost } from './sceneHost';

const SIDES = ['player', 'opponent'] as const;
const BURST = 'M0 -100 L22 -40 L82 -64 L48 -14 L100 16 L40 26 L46 90 L0 46 L-46 90 L-40 26 L-100 16 L-48 -14 L-82 -64 L-22 -40 Z';

export function SceneLayer({ host, className = '' }: { host: SceneHost; className?: string }) {
  const play = useSyncExternalStore(host.subscribe, () => host.current, () => null);
  if (!play) return null;
  const scorer = scorerSide(play);
  const who = (side: (typeof SIDES)[number]) => (side === scorer ? play.scorer : play.victim);
  return (
    <div className={`pointer-events-none absolute inset-0 isolate overflow-hidden font-poppins ${className}`} aria-hidden data-dark-art={play.art}>
      <CutoutLayer key={play.key} registry={host.registry} customizations={{ player: who('player').look, opponent: who('opponent').look }} names={{ player: who('player').name, opponent: who('opponent').name }} />
      <div ref={(el) => host.hold('burst', el)} className="absolute left-0 top-0 z-[4] opacity-0" style={{ width: 200, height: 200 }}>
        <svg viewBox="-100 -100 200 200" className="size-full"><path d={BURST} fill="#FFE500" /><path d={BURST} fill="#FFFFFF" transform="scale(.62)" /></svg>
      </div>
      {SIDES.filter((side) => who(side).name).map((side) => (
        <div key={side} ref={(el) => host.hold(side, el)} className="absolute left-0 top-0 z-[5] max-w-[40%] rounded-full bg-black/70 px-2.5 py-0.5 text-center text-[11px] font-black uppercase leading-tight text-white opacity-0 sm:text-sm" style={{ borderBottom: `3px solid ${who(side).color}` }}>
          <span dir="auto" className="block truncate">{who(side).name}</span>
        </div>
      ))}
    </div>
  );
}
