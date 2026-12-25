'use client';

import { useRouter } from 'next/navigation';
import { GridTrainingScreen } from '@/features/grid-training/GridTrainingScreen';

/** The guided Tic Tac Toe tutorial for a signed-in player: the same board the public page plays as its practice round. */
export default function FootballTicTacToeTrainingPage() {
  const router = useRouter();
  return <GridTrainingScreen onComplete={() => router.push('/play/game/mini-football-grid')} />;
}
