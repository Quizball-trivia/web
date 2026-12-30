'use client';

/** Dev: the opponent versions of the games that moved onto the show set. */

import { useEffect, useMemo, useState } from 'react';
import { AproximadoBoard, AproximadoFrame, AproximadoPodium } from '@/features/aproximado/AproximadoRoom';
import { closestStage } from '@/features/aproximado/closest.stage';
import { roomClosestView } from '@/features/aproximado/closest.view';
import { buscaminasRankedScreens } from '@/features/buscaminas/BuscaminasRanked';
import { careerDuelScreens } from '@/features/claim-duel/CareerDuelRoom';
import { countdownDuelScreens } from '@/features/claim-duel/CountdownDuelRoom';
import { datoFalsoScreens } from '@/features/dato-falso/DatoFalsoRoom';
import { minutoRankedScreens } from '@/features/minuto/MinutoRanked';
import { nameChainScreens } from '@/features/name-chain/NameChainRoom';
import { useSecondsLeft } from '@/features/duel/useDuel';
import { tenableScreens } from '@/features/tenable/TenableRoom';
import type { DemoProps } from './demo';
import { RivalDemo, RivalStage, useRivalGame } from './RivalDemo';
import { careerGame, chainGame, closestGame, countdownGame, mineGame, minuteGame, oddGame, tenableGame } from './rivalGames';

export const ChainDemo = (p: DemoProps) => <RivalDemo {...p} game={chainGame} screens={nameChainScreens} />;
export const OddDemo = (p: DemoProps) => <RivalDemo {...p} game={oddGame} screens={datoFalsoScreens} />;
export const TenableDemo = (p: DemoProps) => <RivalDemo {...p} game={tenableGame} screens={tenableScreens} />;
export const MineDemo = (p: DemoProps) => <RivalDemo {...p} game={mineGame} screens={buscaminasRankedScreens} />;
export const MinuteDemo = (p: DemoProps) => <RivalDemo {...p} game={minuteGame} screens={minutoRankedScreens} wide />;

export const CountdownDuelDemo = (p: DemoProps) => <RivalDemo {...p} game={countdownGame} screens={countdownDuelScreens} />;
export const CareerDuelDemo = (p: DemoProps) => <RivalDemo {...p} game={careerGame} screens={careerDuelScreens} />;

/** `game` (keep it stable): the questions it is played with. `loop`: a new game follows the podium by itself. */
export function ClosestDemo({ auto, tier, locale, game = closestGame, loop = false }: DemoProps & { game?: typeof closestGame; loop?: boolean }) {
  const { view, setView, snapshot, send } = useRivalGame(game, auto);
  const [run, setRun] = useState(0);
  const onStage = useMemo(() => roomClosestView(view, view.deadline), [view]);
  const secondsLeft = useSecondsLeft(view.deadline, Date.now);
  const again = () => { setView(game.start()); setRun((r) => r + 1); };
  const over = view.phase === 'over';
  useEffect(() => {
    if (!loop || !over) return;
    const id = window.setTimeout(() => { setView(game.start()); setRun((r) => r + 1); }, 6_000);
    return () => window.clearTimeout(id);
  }, [loop, over, game, setView]);
  return (
    <RivalStage key={run} spec={closestStage} snapshot={snapshot} view={onStage} locale={locale} tier={tier}>
      <AproximadoFrame>
        {view.phase === 'over' ? <AproximadoPodium view={view} locale={locale} onRoom={again} onExit={again} />
          : <AproximadoBoard view={view} locale={locale} secondsLeft={secondsLeft} busy={false} onGuess={(value) => send({ type: 'guess', value })} layout="stage" />}
      </AproximadoFrame>
    </RivalStage>
  );
}
