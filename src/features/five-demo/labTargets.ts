/** Dev: where /dev/game-lab can aim on each game's show set, from the sets' own measurements. */

import { CARD } from '@/features/daily/stage/CareerSetPins';
import { tilePoint as countdownTile } from '@/features/daily/stage/CountdownSetPins';
import { scalePoint } from '@/features/aproximado/ClosestSetPins';
import { tilePoint as mineTile } from '@/features/buscaminas/MineSetPins';
import { DISC_R } from '@/features/darts501/D501SetPins';
import { BOARD } from '@/features/darts501/d501.stage';
import { podPoint } from '@/features/dato-falso/OddSetPins';
import { minutePoint } from '@/features/minuto/MinutoSetPins';
import { CUBE } from '@/features/name-chain/ChainSetPins';
import { SHOW } from '@/features/stage/set/show';
import type { LabTarget } from '@/features/stage/lab/stageLab';
import { floorPoint } from '@/features/tenable/TowerSetPins';

/** A point on the darts board: `r` in board radii, `deg` anticlockwise from the right (90: the 20 at the top). */
const board = (label: string, r: number, deg: number): LabTarget => {
  const a = (deg * Math.PI) / 180;
  return { label, at: { x: SHOW.x + Math.cos(a) * r * DISC_R, y: SHOW.y + Math.sin(a) * r * DISC_R } };
};
const scale = (v: number): LabTarget => ({ label: `${v}%`, at: scalePoint(v, { lo: 0, hi: 100 }) });
const countdown = [0, 1, 2, 3, 6, 7].map((tile) => ({ label: `Tile ${tile + 1}`, at: countdownTile(tile) }));
const career = [{ label: 'Career card', at: CARD }, { label: 'Card edge', at: { x: CARD.x + CARD.w / 2, y: CARD.y } }];

const CENTRE: LabTarget[] = [
  { label: 'Centre', at: SHOW },
  { label: 'High', at: { x: SHOW.x, y: SHOW.y + 1.4 } },
  { label: 'Left', at: { x: SHOW.x - 1.6, y: SHOW.y } },
  { label: 'Right', at: { x: SHOW.x + 1.6, y: SHOW.y } },
];

export const LAB_TARGETS: Record<string, readonly LabTarget[]> = {
  darts: [
    board('Bull', 0, 0),
    board('Treble 20', (BOARD.treble + BOARD.trebleIn) / 2, 90),
    board('Single 20', 0.6, 90),
    board('Double 20', (BOARD.double + BOARD.doubleIn) / 2, 90),
    board('Treble 11', (BOARD.treble + BOARD.trebleIn) / 2, 180),
    board('Low single', 0.3, 270),
    board('Surround', 1.2, -40),
  ],
  tenable: [1, 3, 5, 8, 10].map((rank) => ({ label: `Floor ${rank}`, at: floorPoint(rank) })),
  mines: [0, 3, 5, 10, 12, 15].map((i) => ({ label: `Tile ${i + 1}`, at: mineTile(i, 16) })),
  minute: [1, 15, 30, 45, 60, 75, 90].map((m) => ({ label: `${m}'`, at: minutePoint(m, 1.9) })),
  chain: [{ label: 'Cube', at: CUBE }, { label: 'Cube top', at: { x: CUBE.x, y: CUBE.y + CUBE.size / 2 } }],
  odd: [0, 1, 2, 3, 4].map((i) => ({ label: `Pod ${i + 1}`, at: podPoint(i) })),
  closest: [0, 25, 50, 75, 100].map(scale),
  'closest-daily': [0, 25, 50, 75, 100].map(scale),
  'countdown-duel': countdown,
  countdown,
  'career-duel': career,
  career,
  clues: [{ label: 'Clue card', at: { x: SHOW.x, y: SHOW.y + 0.4 } }, ...CENTRE.slice(2)],
  both: [{ label: 'Player', at: { x: SHOW.x, y: SHOW.y + 0.3 } }, ...CENTRE.slice(1)],
};

export const labTargets = (game: string): readonly LabTarget[] => LAB_TARGETS[game] ?? CENTRE;
