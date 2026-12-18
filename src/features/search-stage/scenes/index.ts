import type { SearchScene } from '../SearchStage';
import { careerPathScene } from './careerPath';
import { closestScene } from './closest';
import { cluesScene } from './clues';
import { connectionsScene } from './connections';
import { countdownScene } from './countdown';
import { dartsScene } from './darts';
import { draftScene } from './draft';
import { horseraceScene } from './horserace';
import { minesweeperScene } from './minesweeper';
import { minuteScene } from './minute';
import { nameChainScene } from './nameChain';
import { oddOneOutScene } from './oddOneOut';
import { passScene } from './pass';
import { sharedPlayerScene } from './sharedPlayer';
import { tenableScene } from './tenable';
import { tttScene } from './ttt';
import { ultimoScene } from './ultimo';

/** Each game's own search scene; a game without one gets the two of them passing the ball. */
const SCENES: Record<string, SearchScene> = {
  football_grid: tttScene,
  tenable: tenableScene,
  shared_player: sharedPlayerScene,
  draft: draftScene,
  aproximado: closestScene,
  dato_falso: oddOneOutScene,
  name_chain: nameChainScene,
  conexiones: connectionsScene,
  football_race: horseraceScene,
  pistas: cluesScene,
  ultimo: ultimoScene,
  buscaminas: minesweeperScene,
  minuto: minuteScene,
  countdown: countdownScene,
  career_path: careerPathScene,
  darts501: dartsScene,
  football_treble: passScene,
};

export const searchSceneFor = (gameId: string): SearchScene =>
  Object.prototype.hasOwnProperty.call(SCENES, gameId) ? SCENES[gameId]! : passScene;
