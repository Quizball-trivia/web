'use client';

import { useMemo, useSyncExternalStore } from 'react';
import { boardView, PHONE_ASPECT, WHOLE, type BoardView } from './boardView';
import type { TacticsGoalDef, Timeline } from './tacticsEngine';

/** A phone held upright: on its side there is width enough, and no height to spare. */
const QUERY = '(max-width: 767px) and (orientation: portrait)';
const asks = () => typeof window.matchMedia === 'function';
function subscribe(onChange: () => void) {
  if (!asks()) return () => undefined;
  const list = window.matchMedia(QUERY);
  list.addEventListener('change', onChange);
  return () => list.removeEventListener('change', onChange);
}
export const useUprightPhone = () => useSyncExternalStore(subscribe, () => !asks() || window.matchMedia(QUERY).matches, () => true);

/** On a phone only the part of the pitch where the move happens, or the men are too small to see; on larger screens all of it. */
export function useBoardView(goal: TacticsGoalDef | null | undefined, timeline: Timeline | null | undefined): BoardView {
  const phone = useUprightPhone();
  return useMemo(() => (phone ? (goal && timeline ? boardView(goal, timeline) : { ...WHOLE, h: WHOLE.w / PHONE_ASPECT }) : WHOLE), [phone, goal, timeline]);
}
