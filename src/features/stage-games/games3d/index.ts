import { ENTRIES as boards } from './boards';
import { ENTRIES as darts } from './darts';
import { ENTRIES as lists } from './lists';
import { ENTRIES as managers } from './managers';
import { ENTRIES as race } from './race';
import { ENTRIES as words } from './words';
import type { StageGameEntry } from '../types';

/** Every game played in the stadium (docs/season3/GAMES-IN-3D.md §10), one folder per group. */
export const GAMES_3D: StageGameEntry[] = [...boards, ...darts, ...race, ...managers, ...lists, ...words];
