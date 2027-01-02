'use client';

/** The quality ladder's in-canvas pieces (the watchdog, the frame counter); the rest is stageTier, re-exported. */

import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { crawlWatch, giveUp3D } from '@/lib/graphics/support3d';
import { pageSlowFrameMs, type FpsMeter } from './stageTier';

export * from './stageTier';

/** Late frames (stageTier's pageSlowFrameMs) for this long of continuous drawing: step down. */
const SLOW_FOR_MS = 1000;

/**
 * Inside the Canvas: watches frame times while the scene draws continuously (an idle scene's deliberate 20–30 fps
 * never counts) and calls `onSlow` once if the device can't keep up.
 */
export function StageWatchdog({ onSlow }: { onSlow: () => void }) {
  const frameloop = useThree((s) => s.frameloop);
  const w = useRef({ avg: 1000 / 60, over: 0, fired: false, warm: 0 });
  const crawl = useRef(crawlWatch());
  useEffect(() => {
    const cur = w.current;
    cur.avg = 1000 / 60;
    cur.over = 0;
    cur.warm = 0;
    crawl.current = crawlWatch();
  }, [frameloop]);
  useFrame((_, delta) => {
    if (frameloop === 'always' && crawl.current(delta * 1000)) giveUp3D('crawl');
    const cur = w.current;
    if (cur.fired || frameloop !== 'always') return;
    const ms = delta * 1000;
    // The first frames after a switch compile shaders: not a verdict.
    if (cur.warm < 10 || ms > 1000) {
      cur.warm += 1;
      return;
    }
    cur.avg += (ms - cur.avg) * 0.1;
    cur.over = cur.avg > pageSlowFrameMs() ? cur.over + ms : 0;
    if (cur.over > SLOW_FOR_MS) {
      cur.fired = true;
      onSlow();
    }
  });
  return null;
}

function count(meter: FpsMeter, delta: number) {
  meter.drawn += 1;
  if (delta < 1) meter.frameMs += (delta * 1000 - meter.frameMs) * 0.1;
}

/** Inside the Canvas: counts drawn frames and their spacing. */
export function StageMeter({ meter }: { meter: FpsMeter }) {
  useFrame((_, delta) => count(meter, delta));
  return null;
}

