'use client';

/**
 * A Dark Art on a stage of its own, over whatever the game was showing. It gets ready unseen as soon as it is mounted,
 * plays once `go` is true, then tells `onDone`. A device that cannot get it ready in time goes on without it.
 */

import { useEffect, useEffectEvent, useState } from 'react';
import type { StandTeams } from '@/features/stadium/Stadium3D';
import type { ScenePlay } from './play';
import type { ScenePlace } from './SceneDriver';
import type { SceneKit } from './useSceneKit';

/** Not ready by now (s after `go`): the moment has passed. */
const PATIENCE = 1.6;

export function MomentTheatre({ kit, play, go = true, colors, open, zoom, className = '', onDone }: {
  kit: SceneKit;
  play: Omit<ScenePlay, 'at'>;
  go?: boolean;
  colors: StandTeams['colors'];
  open?: ScenePlace['open'];
  zoom?: number;
  className?: string;
  onDone: () => void;
}) {
  const [ready, setReady] = useState(false);
  const [shown, setShown] = useState(false);
  const { host } = kit;
  const done = useEffectEvent(onDone);
  // (It holds its last picture until the theatre is taken down: never an empty pitch.)
  const start = useEffectEvent(() => host.play({ ...play, at: host.clock(), length: play.length + 1 }));
  useEffect(() => {
    if (!go || ready) return;
    const late = window.setTimeout(() => done(), PATIENCE * 1000);
    return () => window.clearTimeout(late);
  }, [go, ready]);
  useEffect(() => {
    if (!go || !ready) return;
    if (!start()) { done(); return; }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the curtain goes up with the first picture
    setShown(true);
    const over = window.setTimeout(() => done(), play.length * 1000);
    return () => { window.clearTimeout(over); host.stop(); };
    // One play per mount of its key.
  }, [go, ready, play.key, play.length, host]);
  const { SceneTheatre } = kit;
  return (
    <div className={`${shown ? '' : 'opacity-0'} pointer-events-none ${className}`} aria-hidden data-moment-theatre={play.art}>
      <SceneTheatre host={host} colors={colors} open={open} zoom={zoom} onReady={() => setReady(true)} />
    </div>
  );
}
