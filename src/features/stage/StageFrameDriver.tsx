'use client';

/**
 * The stage's frame budget (as Quiz Match's FrameDriver): the full loop while something scripted moves, the tier's
 * idle rate otherwise, nothing while the view is scrolled away or the tab is hidden. (Invalidating every frame in
 * demand mode only reaches every other frame, so 60 fps switches the Canvas to its 'always' loop.)
 */

import { useEffect, type RefObject } from 'react';
import { useThree } from '@react-three/fiber';

export type Frameloop = 'always' | 'demand';

export function StageFrameDriver({ wantFps, visible, onFrameloop }: { wantFps: () => number; visible?: RefObject<boolean>; onFrameloop: (mode: Frameloop) => void }) {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    let raf = 0;
    let last = 0;
    let mode: Frameloop = 'demand';
    const loop = (ms: number) => {
      raf = requestAnimationFrame(loop);
      const shown = (visible?.current ?? true) && document.visibilityState !== 'hidden';
      const fps = shown ? wantFps() : 0;
      const next: Frameloop = fps >= 60 ? 'always' : 'demand';
      if (next !== mode) {
        mode = next;
        onFrameloop(next);
      }
      if (fps >= 60) invalidate();
      else if (fps > 0 && ms - last >= 1000 / fps - 4) {
        last = ms;
        invalidate();
      }
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [invalidate, onFrameloop, visible, wantFps]);
  return null;
}
