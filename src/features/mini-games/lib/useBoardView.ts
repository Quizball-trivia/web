'use client';

import { useMemo } from 'react';
import { useIsDesktop } from '@/hooks/useIsDesktop';
import { boardView, WHOLE, type BoardView } from './boardView';
import type { TacticsGoalDef, Timeline } from './tacticsEngine';

/** On a phone only the part of the pitch where the move happens, or the men are too small to see; on a large screen all of it. */
export function useBoardView(goal: TacticsGoalDef | null | undefined, timeline: Timeline | null | undefined): BoardView {
  const large = useIsDesktop();
  return useMemo(() => (large || !goal || !timeline ? WHOLE : boardView(goal, timeline)), [large, goal, timeline]);
}
