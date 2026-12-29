'use client';

/** The marks your matches leave on your pitch, kept in this browser (a prototype: nothing is sent anywhere). */

import { useCallback, useRef, useState } from 'react';
import type { DirectorInput } from '@/features/zone-match/zoneMatch3d.director';
import { duelSpots } from '@/features/zone-match/zoneMatch3d.layout';
import type { Mark } from './Grass';

const KEY = 'quizball:dev-pitch-marks:v1';
const MOST = 70;
type Saved = Record<string, Mark[]>;

export function readMarks(id: string): Mark[] {
  try {
    const all = JSON.parse(window.localStorage.getItem(KEY) ?? '{}') as Saved;
    return Array.isArray(all[id]) ? all[id] : [];
  } catch {
    return [];
  }
}
export function saveMarks(id: string, marks: Mark[]) {
  try {
    const all = JSON.parse(window.localStorage.getItem(KEY) ?? '{}') as Saved;
    window.localStorage.setItem(KEY, JSON.stringify({ ...all, [id]: marks.slice(-MOST) }));
  } catch {
    // Storage blocked: the marks last as long as the page.
  }
}

/** What one result does to the grass: a shot digs in where it was struck, a goal adds the scorer's knee slide, a duel
 * in midfield leaves a tackle. */
export function marksOf(input: Pick<DirectorInput, 'from' | 'outcome' | 'seed'>, seed: number): Mark[] {
  if (!input.from || !input.outcome) return [];
  const s = duelSpots(input.from);
  const spread = (k: number) => (((seed * 37 + k * 101) % 100) / 100 - 0.5) * 2.4;
  const toGoal = s.dir > 0 ? 0 : Math.PI;
  if (input.from.zone === 'opponent' || input.outcome.kind === 'goal') {
    const marks: Mark[] = [{ kind: 'shot', x: s.ball.x + spread(1) * 0.4, z: s.ball.z + spread(2), dir: toGoal, len: 0.9, seed }];
    if (input.outcome.kind === 'goal') marks.push({ kind: 'slide', x: s.ball.x - s.dir * (2 + spread(3)), z: 4 + spread(4) * 1.6, dir: toGoal + 0.9 * s.dir + spread(5) * 0.2, len: 3.6, seed: seed + 5, goal: input.outcome.scorer === 'player' });
    return marks;
  }
  return [{ kind: 'slide', x: s.defender.x + spread(6), z: s.ball.z + spread(7) * 1.4, dir: toGoal + Math.PI + spread(8) * 0.3, len: 1.9, seed }];
}

/** Seconds into a result before its marks show. */
const AFTER = 1.6;

export function useMatchMarks(id: string) {
  const [marks, setMarks] = useState<Mark[]>(() => readMarks(id));
  const seen = useRef<{ key: string; at: number; done: boolean }>({ key: '', at: 0, done: true });
  const watch = useCallback((input: DirectorInput, now: number) => {
    if (input.mode !== 'outcome' || input.replay) return;
    const s = seen.current;
    if (s.key !== input.key) seen.current = { key: input.key, at: now, done: false };
    else if (!s.done && now - s.at > AFTER) {
      s.done = true;
      const made = marksOf(input, Math.floor(Date.now() / 1000) % 9973);
      saveMarks(id, [...readMarks(id), ...made]);
      setMarks((before) => [...before, ...made]);
    }
  }, [id]);
  return { marks, watch };
}
