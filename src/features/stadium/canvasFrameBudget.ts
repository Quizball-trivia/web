import { useEffect, useRef, useSyncExternalStore } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { crawlWatch, giveUp3D } from '@/lib/graphics/support3d';
import { sceneLowered } from '@/lib/graphics/graphicsView';
import { lowEndDevice } from '@/lib/lowEndDevice';

/** Frames this slow on average (ms), for this long, while drawing continuously: the device can't hold the scene. */
const SLOW_FRAME_MS = 24;
const SLOW_FOR_MS = 1000;
/** The pixel ratios a 3D canvas uses: up to 1.5× normally, 1× once the device is found slow. */
export const CANVAS_DPR: [number, number] = [1, 1.5];
export const SLOW_CANVAS_DPR = 1;

/**
 * Adaptive quality for the 3D scenes, for the page's life: once a scene falls behind (or on a weak device from the
 * start) every canvas drops to 1× pixels (a phone's 2–3× screen at 1.5× is most of the GPU's work) and heavy per-frame
 * work (the crowd) runs at ~30 fps. A device too slow for one stadium is too slow for the next.
 */
let slow3D: boolean | null = null;
const listeners = new Set<() => void>();
const isSlow3D = () => (slow3D ??= lowEndDevice());

function markSlow3D() {
  if (slow3D) return;
  slow3D = true;
  listeners.forEach((l) => l());
  // (Not in the frame that found it.)
  window.setTimeout(sceneLowered, 0);
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};

/** For the component that renders the Canvas: pass `dpr={useCanvasDpr()}` (a reduced DPR it sets itself survives its re-renders). */
export function useCanvasDpr(): [number, number] | number {
  return useSyncExternalStore(subscribe, isSlow3D, () => false) ? SLOW_CANVAS_DPR : CANVAS_DPR;
}

/**
 * Inside a Canvas: watches its frame time while it draws continuously ('always' loop, so an idle scene's on-demand
 * ~30 fps never counts as slow) and reports whether heavy per-frame work should run at half rate.
 */
export function useCanvasFrameBudget(): { readonly current: boolean } {
  const slow = useRef(false);
  const frameloop = useThree((state) => state.frameloop);
  const watch = useRef({ avg: 1000 / 60, over: 0 });
  const crawl = useRef(crawlWatch());
  useEffect(() => {
    slow.current = isSlow3D();
    return subscribe(() => {
      slow.current = true;
    });
  }, []);
  useEffect(() => {
    watch.current = { avg: 1000 / 60, over: 0 };
    crawl.current = crawlWatch();
  }, [frameloop]);
  useFrame((_, delta) => {
    if (frameloop !== 'always') return;
    const ms = delta * 1000;
    // Already in the cheap mode and still crawling: this device gets the 2D version.
    if (crawl.current(ms)) giveUp3D("crawl");
    if (slow.current) return;
    const w = watch.current;
    // A gap this long is a pause (hidden tab, first frame), not a slow frame: start the window over.
    if (ms > 1000) {
      w.over = 0;
      return;
    }
    w.avg += (ms - w.avg) * 0.1;
    w.over = w.avg > SLOW_FRAME_MS ? w.over + ms : 0;
    if (w.over > SLOW_FOR_MS) markSlow3D();
  });
  return slow;
}
