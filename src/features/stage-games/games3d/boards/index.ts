import type { StageGameEntry } from '../../types';
import { TicTacToe3D } from './TicTacToe3D';

/** This group's 3D variants (each entry: variant3d: true, id ending in -3d). */
export const ENTRIES: StageGameEntry[] = [
  {
    id: 'tic-tac-toe-3d',
    name: 'Tic Tac Toe · in the stadium',
    source: 'real',
    seats: 2,
    variant3d: true,
    // A band on every screen (no wings): the board is the stage, the HUD and the answer sheet under it.
    column: 4000,
    band: 0.58,
    stage: [
      'The real board lies on the centre of the pitch; the row and column headers stand upright beside and above it at a fixed, readable size.',
      'Walk-on: the camera starts on the far stand while your tifo forms, then drops to the board as both players run out.',
      'Claim: your figure runs to the board and kicks your bought ball into the square (pass, drive, chip, volley, header, now and then a backheel); the ball stays there as your mark, with your name chip. Your half of the stands applauds as it lands.',
      'The line-winning square is an overhead kick. Three in a row: the scorer’s tifo flashes across the line and goes up in the stands; the scorer celebrates in front of the board, the camera leans in, the other figure groans.',
      'Squares and the line wear each seat’s kit colour; the winner’s card (frame, title, card animation) comes up with the result.',
      'Your turn: a ring in your colour at your feet. 2D tier: the same board, flat, in the body.',
    ],
    Body: TicTacToe3D,
  },
];
