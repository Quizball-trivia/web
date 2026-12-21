'use client';

import { useEffect } from 'react';
import { useTttStaged } from '@/features/ttt-3d/TttStagedLab';
import { TTT_RIVAL } from '@/features/ttt-3d/ttt3d.fixtures';
import type { StageGameProps } from '../types';

/** Tic Tac Toe in the gallery: the same staged match as /dev/ttt-3d, its HUD at the top of the body. */
export function StagedTtt({ cue, seats, setSeats }: StageGameProps) {
  const you = seats[0];
  const { hud, board, body } = useTttStaged({ cue, you: { look: you.look, celebration: you.items.celebration }, rivalCelebration: seats[1]?.items.celebration ?? TTT_RIVAL.celebration });
  useEffect(() => setSeats([{ name: 'You' }, { name: TTT_RIVAL.name, look: TTT_RIVAL.look }]), [setSeats]);
  return (
    <>
      {hud}
      <div className="mx-auto w-full max-w-[28rem] px-3 pt-3">{board}</div>
      {body}
    </>
  );
}
