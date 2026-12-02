'use client';

/**
 * Games shown through their playground scenario (features/playground): the real screen component with the
 * playground's invented fixtures, held at one state, while a reel plays that game's moments on the stage. The reel is
 * not the game's own events: wiring each game's socket events to the cue is the production step.
 */

import { useEffect, type ComponentType } from 'react';
import { GAMES } from '@/features/playground/registry';
import type { GameId, PlayMode } from '@/features/playground/types';
import type { Locale } from '@/lib/i18n/messages';
import { useReel, type ReelStep } from '../reel';
import type { StageGameProps } from '../types';

const noop = () => undefined;

function scenarioOf(game: GameId, mode: PlayMode, id: string) {
  const s = GAMES.find((g) => g.id === game)?.scenarios[mode]?.find((x) => x.id === id);
  if (!s) throw new Error(`No playground scenario ${game}/${mode}/${id}`);
  return s;
}

/** A gallery body: one playground scenario + its reel. */
export function playgroundGame(game: GameId, mode: PlayMode, id: string, reel: ReelStep[], names?: string[]): ComponentType<StageGameProps> {
  const scenario = scenarioOf(game, mode, id);
  function Staged({ cue, locale, setSeats }: StageGameProps) {
    useReel(cue, reel);
    useEffect(() => {
      if (names) setSeats(names.map((name) => ({ name })));
    }, [setSeats]);
    return <>{scenario.render(scenario.data, { locale: locale as Locale, log: noop })}</>;
  }
  Staged.displayName = `Staged(${game}/${id})`;
  return Staged;
}

/* ── each game's moments, in its own rhythm ─────────────────────────── */

export const TENABLE_REEL: ReelStep[] = [
  [600, (c) => c.onIntro()],
  [3200, (c) => c.onTurn(0)],
  [1800, (c) => (c.onCorrect(0), c.setBoard('#4 found · You 4'))],
  [1800, (c) => c.onTurn(1)],
  [1800, (c) => c.onMiss(1)],
  [1400, (c) => c.onTurn(0)],
  [1800, (c) => (c.onCorrect(0), c.setBoard('#10 found · You 14'))],
  [2200, (c) => (c.onTurn(null), c.setBoard('List end · You 14 · Rival 4'))],
  [1200, (c) => c.onWin(0)],
];

export const DARTS_REEL: ReelStep[] = [
  [600, (c) => (c.onIntro(), c.setBoard('Leg 1 · 501 – 501'))],
  [3200, (c) => c.onTurn(0)],
  [1600, (c) => (c.onScore(0), c.setBoard('140! · 361 – 501'))],
  [2400, (c) => c.onTurn(1)],
  [1600, (c) => (c.onCorrect(1), c.setBoard('361 – 456'))],
  [1800, (c) => c.onTurn(0)],
  [1600, (c) => (c.onMiss(0), c.setBoard('Bust · 361 – 456'))],
  [1800, (c) => c.onTurn(0)],
  [1600, (c) => (c.onScore(0), c.setBoard('Game shot · leg to You'))],
  [2000, (c) => c.onWin(0)],
];

export const CLOSEST_REEL: ReelStep[] = [
  [600, (c) => c.onIntro()],
  [3500, (c) => (c.onTurn(null), c.setBoard('Guesses in'))],
  [1800, (c) => (c.onCorrect(1), c.setBoard('Rival · 4 off'))],
  [1600, (c) => (c.onScore(0), c.setBoard('You · exact!'))],
  [1200, (c) => c.onCelebrate(0)],
  [6000, (c) => (c.setBoard('Full time · You 7 – 3'), c.onWin(0))],
];

export const MINES_REEL: ReelStep[] = [
  [800, (c) => c.onTurn(0)],
  [1500, (c) => c.onCorrect(0)],
  [1400, (c) => c.onTurn(1)],
  [1500, (c) => c.onCorrect(1)],
  [1400, (c) => c.onTurn(0)],
  [1500, (c) => c.onCorrect(0)],
  [1400, (c) => c.onTurn(1)],
  [1500, (c) => (c.onMiss(1), c.setBoard('Mine! · Rival banks nothing'))],
  [2200, (c) => (c.setBoard('Clean board · You 9 – 4'), c.onWin(0))],
];

export const ODD_REEL: ReelStep[] = [
  [800, (c) => (c.onTurn(null), c.setBoard('Card 4 of 10'))],
  [3200, (c) => (c.onCorrect(0), c.onMiss(1), c.setBoard('Fake found · You +2'))],
  [3000, (c) => c.setBoard('Card 10 of 10')],
  [2600, (c) => (c.onCorrect(0), c.setBoard('Full time · You 8 – 5'))],
  [1600, (c) => c.onWin(0)],
];

export const CONNECTIONS_REEL: ReelStep[] = [
  [800, (c) => c.onTurn(0)],
  [1800, (c) => (c.onCorrect(0), c.setBoard('Group found · You 1'))],
  [1400, (c) => c.onTurn(1)],
  [1800, (c) => c.onMiss(1)],
  [1400, (c) => c.onTurn(0)],
  [1800, (c) => (c.onCorrect(0), c.setBoard('Board done · You 4 – 1'))],
  [1800, (c) => c.onWin(0)],
];

export const RACE_REEL: ReelStep[] = [
  [600, (c) => c.onIntro()],
  [3800, (c) => (c.onTurn(null), c.setBoard('Pick 1'))],
  [3000, (c) => (c.onCorrect(0), c.onCorrect(1), c.setBoard('AUR +3 · BRI +2'))],
  [3200, (c) => (c.onCorrect(0), c.setBoard('AUR on the line'))],
  [2600, (c) => (c.onScore(0), c.setBoard('Photo finish · AUR'))],
  [1400, (c) => c.onWin(0)],
];

export const CLUES_REEL: ReelStep[] = [
  [800, (c) => (c.onTurn(null), c.setBoard('Clue 4 · 7 points'))],
  [3000, (c) => c.onMiss(1)],
  [2200, (c) => (c.onCorrect(0), c.setBoard('Solved on clue 4 · You +7'))],
  [1400, (c) => c.onCelebrate(0)],
  [6000, (c) => (c.setBoard('Full time · You 31 – 24'), c.onWin(0))],
];

export const ULTIMO_REEL: ReelStep[] = [
  [800, (c) => c.onTurn(0)],
  [1600, (c) => c.onCorrect(0)],
  [1200, (c) => c.onTurn(1)],
  [1600, (c) => c.onCorrect(1)],
  [1200, (c) => c.onTurn(0)],
  [1600, (c) => c.onCorrect(0)],
  [1200, (c) => c.onTurn(1)],
  [1600, (c) => (c.onMiss(1), c.setBoard('Rival · 3 misses'))],
  [1400, (c) => (c.onTurn(null), c.setBoard('Whistle · You stand'), c.onWin(0))],
];

export const CODENAMES_REEL: ReelStep[] = [
  [800, (c) => (c.onTurn(0), c.setBoard('Home · clue in'))],
  [2400, (c) => (c.onCorrect(0), c.onCorrect(2))],
  [2200, (c) => (c.onTurn(1), c.setBoard('Away guessing'))],
  [2200, (c) => (c.onMiss(1), c.onMiss(3))],
  [2400, (c) => (c.setBoard('Home clears the board'), c.onWin(0))],
];
