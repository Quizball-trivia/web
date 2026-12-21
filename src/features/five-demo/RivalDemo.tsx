'use client';

/** Dev: any room game on the show set against a scripted rival, no server. The game is a pure step function. */

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { stageSnapshot, stubRoom } from '@/features/stage-games/games/StagedRoomGames';
import type { RoomGameScreens } from '@/features/wordgames/RoomGameShell';
import { RoomStage, type RoomStageSpec } from '@/features/wordgames/RoomStage';
import { Frame } from '@/features/wordgames/ui';
import { DEMO_NAMES, demoLooks, type DemoProps } from './demo';

export interface RivalGame<V, C> {
  start: () => V;
  /** The server's clock and the rival (and you, with `auto`): called five times a second. `age` = ms this view has been up. */
  tick: (view: V, age: number, auto: boolean) => V;
  send: (view: V, command: C) => V;
  over: (view: V) => boolean;
}

export function useRivalGame<V, C>(game: RivalGame<V, C>, auto: boolean) {
  const [view, setView] = useState(game.start);
  const now = useRef({ view, at: 0 });
  useEffect(() => { now.current = { view, at: Date.now() }; }, [view]);
  useEffect(() => {
    const id = window.setInterval(() => {
      const next = game.tick(now.current.view, Date.now() - now.current.at, auto);
      if (next !== now.current.view) setView(next);
    }, 200);
    return () => window.clearInterval(id);
  }, [game, auto]);
  const looks = useMemo(() => demoLooks(), []);
  const snapshot = useMemo(() => stageSnapshot('darts501', DEMO_NAMES, looks, view), [looks, view]);
  return { view, setView, snapshot, send: (c: C) => setView((v) => game.send(v, c)) };
}

/** Over a game with its own room screens. */
export function RivalDemo<V, C>({ game, screens, auto, tier, locale, wide = false }: DemoProps & { game: RivalGame<V, C>; screens: RoomGameScreens<V, C>; wide?: boolean }) {
  const { view, setView, snapshot, send } = useRivalGame(game, auto);
  const [run, setRun] = useState(0);
  const room = { ...stubRoom<C>(), send: (c: C) => { send(c); return true; } };
  const again = () => { setView(game.start()); setRun((r) => r + 1); };
  const { Board, Results, stage } = screens;
  return (
    <RivalStage key={run} spec={stage!} snapshot={snapshot} view={view} locale={locale} tier={tier} wide={wide}>
      {game.over(view) ? <Results view={view} snapshot={snapshot} locale={locale} onRoom={again} onExit={again} /> : <Frame lang={locale} clear wide={wide}><Board view={view} snapshot={snapshot} room={room} locale={locale} error={null} /></Frame>}
    </RivalStage>
  );
}

export function RivalStage<V>({ spec, snapshot, view, locale, tier, wide = false, children }: { spec: RoomStageSpec<V>; snapshot: ReturnType<typeof stageSnapshot>; view: V; locale: string; tier: DemoProps['tier']; wide?: boolean; children: ReactNode }) {
  return <RoomStage spec={spec} snapshot={snapshot} view={view} wide={wide} locale={locale} tier={tier}>{children}</RoomStage>;
}

/** First and second by points; level is shared. */
export const demoStandings = (scores: readonly number[]) => scores.map((points, seat) => ({ seat, points, roundWins: 0, place: scores.some((s) => s > points) ? 2 : 1 }));
