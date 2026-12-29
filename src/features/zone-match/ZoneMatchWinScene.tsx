'use client';

/**
 * Full time, before the result: the winner's celebration at the loser's expense (dark-arts moments), the same one on both
 * screens. A tap goes on to the result; without WebGL, with reduced motion, or for a winner who has none, it shows at once.
 */

import { useCallback, useEffect, useState, type ReactNode } from 'react';
import type { DuelSide } from '@/features/numeric-question/numericDuel';
import type { ZoneMatch3DSeat } from './ZoneMatch3D';
import { useStandTeams } from './ZoneMatch3D';
import { MOMENT_TIMING, pickMoment } from './dark-arts/moments';
import { MomentTheatre } from './dark-arts/host/MomentTheatre';
import { useSceneKit } from './dark-arts/host/useSceneKit';
import { useWebGL } from './zoneMatch3d.webgl';
import { useZoneLoadouts, useZoneMatchSeed } from './zoneMatch.loadouts';

/** The stage has not arrived by now (ms): on to the result. */
const KIT_TIMEOUT_MS = 2500;
const COLORS = { you: ['#1CB0F6', '#FFFFFF'], them: ['#FF4B4B', '#FFFFFF'] } as const;
const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;

export function WinSceneGate({ winner, player, opponent, children }: { winner: DuelSide | null; player: ZoneMatch3DSeat; opponent: ZoneMatch3DSeat; children: ReactNode }) {
  const loadouts = useZoneLoadouts();
  const seed = useZoneMatchSeed();
  const webgl = useWebGL();
  const teams = useStandTeams(player, opponent);
  const [still] = useState(reducedMotion);
  const [done, setDone] = useState(false);
  const finish = useCallback(() => setDone(true), []);
  const art = winner === null || still ? null : pickMoment(loadouts?.[winner === 'player' ? 'you' : 'them'].moments, 'kickoffWon', `${seed}:won`);
  const wanted = !!art && !done && webgl !== false;
  const kit = useSceneKit(wanted);
  useEffect(() => {
    if (!wanted || kit) return;
    const id = window.setTimeout(finish, KIT_TIMEOUT_MS);
    return () => window.clearTimeout(id);
  }, [wanted, kit, finish]);
  if (!art || done || webgl === false) return <>{children}</>;
  const seat = (side: DuelSide) => ({ name: (side === 'player' ? player : opponent).name, look: (side === 'player' ? player : opponent).avatarCustomization, color: (side === 'player' ? COLORS.you : COLORS.them)[0] });
  const loser: DuelSide = winner === 'player' ? 'opponent' : 'player';
  return (
    <div className="fixed inset-0 z-[80] overflow-hidden bg-black" onClick={finish} data-zm-win-scene={art}>
      {kit && (
        <MomentTheatre
          kit={kit}
          className="absolute inset-0"
          colors={teams?.colors ?? { you: [...COLORS.you], them: [...COLORS.them] }}
          play={{ key: `${seed}:won`, art, scorer: seat(winner!), victim: seat(loser), dir: winner === 'player' ? 1 : -1, ...MOMENT_TIMING.kickoffWon }}
          onDone={finish}
        />
      )}
    </div>
  );
}
