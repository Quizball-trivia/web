'use client';

/** Dev: ranked Darts 501 on the show set against a scripted rival (the playground's engine and categories), no server. */

import { useEffect, useMemo, useRef, useState } from 'react';
import { D501Board, D501Results, type D501RoomLink } from '@/features/darts501/D501Room';
import { d501Stage } from '@/features/darts501/d501.cues';
import { botMove, newRoom, roomAnswer, roomTick, simLookup, type RoomSim, type SimCategory } from '@/features/darts501/d501.sim';
import { stat501Categories } from '@/features/game-mode-lab/data/stat501';
import { d501Snapshot } from '@/features/playground/fixtures/darts501';
import { RoomStage } from '@/features/wordgames/RoomStage';
import { Frame } from '@/features/wordgames/ui';
import type { DemoProps } from './demo';

const CATEGORIES: SimCategory[] = stat501Categories.map((c) => ({ id: c.id, title: c.title, unit: c.statLabel, asOf: null, players: c.players }));
const lookup = simLookup(CATEGORIES);

export function DartsDemo({ auto, tier, locale }: DemoProps) {
  const [sim, setSim] = useState<RoomSim>(() => newRoom(CATEGORIES, 2, Date.now()));
  const [game, setGame] = useState(0);
  const now = useRef(sim);
  useEffect(() => { now.current = sim; }, [sim]);
  const think = useRef<{ epoch: number; at: number } | null>(null);
  useEffect(() => {
    const id = window.setInterval(() => {
      const t = Date.now();
      let s = roomTick(now.current, t);
      const { phase, turn, epoch } = s.view;
      if (phase === 'turn' && turn !== null && (turn !== 0 || auto)) {
        if (think.current?.epoch !== epoch) think.current = { epoch, at: t + 2_400 + Math.random() * 1_800 };
        else if (t >= think.current.at) {
          s = roomAnswer(s, turn, botMove(s, turn === 0 ? 0.85 : 0.65));
          think.current = null;
        }
      }
      if (s !== now.current) setSim(s);
    }, 120);
    return () => window.clearInterval(id);
  }, [auto]);
  const room = useMemo<D501RoomLink>(() => ({
    send: (command) => { setSim((s) => roomAnswer({ ...s, now: Date.now() }, 0, command.text)); return true; },
    nowMs: () => Date.now(), inFlight: 0, retained: null, connected: true, resendRetained: () => undefined, leave: () => undefined,
  }), []);
  const snapshot = d501Snapshot(2, sim.view);
  const again = () => { setSim(newRoom(CATEGORIES, 2, Date.now())); setGame((g) => g + 1); };
  return (
    <RoomStage key={game} spec={d501Stage} snapshot={snapshot} view={sim.view} wide={false} locale={locale} nowMs={room.nowMs} tier={tier}>
      {sim.view.phase === 'over'
        ? <D501Results view={sim.view} snapshot={snapshot} locale={locale} onRoom={again} onExit={again} />
        : <Frame lang={locale} clear><D501Board view={sim.view} snapshot={snapshot} room={room} locale={locale} error={null} lookup={lookup} /></Frame>}
    </RoomStage>
  );
}
