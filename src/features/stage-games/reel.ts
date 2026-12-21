'use client';

import { useEffect } from 'react';
import type { StageCue } from '@/features/stage/stageCue';

/** One beat of a scripted reel: wait `ms` after the previous beat, then play it on the stage. */
export type ReelStep = [ms: number, play: (cue: StageCue) => void];

/**
 * For a game shown as a still screen (its playground scenario, or a mock): its typical moments, played on the stage in
 * a loop so the gallery shows what the stage does for it. A live game drives the cue from its own events instead.
 */
export function useReel(cue: StageCue, steps: ReelStep[], pauseMs = 3500) {
  useEffect(() => {
    let i = 0;
    let timer = 0;
    const next = () => {
      const [ms, play] = steps[i];
      timer = window.setTimeout(() => {
        play(cue);
        i += 1;
        if (i >= steps.length) {
          i = 0;
          timer = window.setTimeout(() => {
            cue.onReset();
            cue.setBoard(null);
            next();
          }, pauseMs);
          return;
        }
        next();
      }, ms);
    };
    if (steps.length) next();
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- one reel per mounted game
  }, [cue]);
}
