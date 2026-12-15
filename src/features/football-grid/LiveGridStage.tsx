'use client';

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { DEFAULT_BALL, DEFAULT_CELEBRATIONS } from '@/features/locker-games/shuffle';
import { groundTarget, MatchStage, type GroundUpright, type StageSeat } from '@/features/stage/MatchStage';
import { useMyLoadout } from '@/features/stage/myLoadout';
import { useStageCue } from '@/features/stage/stageCue';
import { useMediaQuery } from '@/features/zone-match/ZoneMatchCards';
import type { BallStyle } from '@/features/zone-match/zoneMatch.ballSkin';
import type { FootballGridState } from '@/lib/realtime/socket.types';
import { GroundFelt } from './GridPitch';
import { gridStageCues } from './gridStageCues';

type Participant = Pick<StageSeat, 'name' | 'look'>;

export function LiveGridStage({ state, me, self, rival, header, board, uprights, children }: {
  state: FootballGridState;
  me: string;
  self: Participant;
  rival: Participant;
  header: ReactNode;
  board: ReactNode;
  uprights: GroundUpright[];
  children: ReactNode;
}) {
  const loadout = useMyLoadout(self.look);
  const cue = useStageCue();
  const [ready, setReady] = useState(false);
  const previous = useRef<FootballGridState | null>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const phone = useMediaQuery('(max-width: 640px)');
  const flat = useMediaQuery('(prefers-reduced-motion: reduce), (max-width: 340px), (max-height: 640px)');
  // Keep the scene stable through HUD clock updates and equivalent socket snapshots.
  const seatKey = JSON.stringify([
    { name: self.name, look: loadout.look, items: { celebration: loadout.celebration, ball: loadout.ball, tifo: loadout.tifo } },
    { ...rival, items: { celebration: DEFAULT_CELEBRATIONS[0], ball: DEFAULT_BALL as BallStyle, tifo: null } },
  ]);
  const seats = useMemo(() => JSON.parse(seatKey) as StageSeat[], [seatKey]);

  useEffect(() => {
    if (!ready) return;
    gridStageCues(previous.current, state, me, cue, (cell) =>
      groundTarget(boardRef.current?.querySelector(`[data-grid-anchor="cell-${cell}"]`) ?? null));
    previous.current = state;
  }, [cue, me, ready, state]);

  return (
    <MatchStage
      seats={seats}
      cue={cue}
      theme={loadout.theme}
      tier={flat ? '2d' : 'auto'}
      onReady={setReady}
      header={<div className="mx-auto max-w-md px-2 pt-[calc(env(safe-area-inset-top)+3rem)] sm:pt-2 bg-black/50">{header}</div>}
      ground={{
        width: phone ? 350 : 460,
        uprights,
        board: <div ref={boardRef}><GroundFelt>{board}</GroundFelt></div>,
      }}
    >
      <div className="px-3 pb-[calc(env(safe-area-inset-bottom)+0.5rem)]">{children}</div>
    </MatchStage>
  );
}
