/** Every Dark Art there is, by id: the goal celebrations (scenes) and those of the other moments. */

import type { DarkArt } from './kit';
import { DARK_ARTS } from './scenes';
import { AUCTION_ARTS } from './scenes.auction';
import { GRID_ARTS } from './scenes.grid';
import { KICKOFF_ARTS } from './scenes.kickoff';

export const ALL_ARTS: Record<string, DarkArt> = { ...DARK_ARTS, ...Object.fromEntries([...KICKOFF_ARTS, ...AUCTION_ARTS, ...GRID_ARTS].map((art) => [art.id, art])) };
