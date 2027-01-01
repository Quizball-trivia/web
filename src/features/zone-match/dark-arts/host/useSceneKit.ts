'use client';

/** The Dark Art stage, fetched when a table first needs it: null until it is here, and at every table without one. */

import { useEffect, useState } from 'react';
import { supports3D } from '@/lib/graphics/support3d';
import type { SceneHost } from './sceneHost';

type Parts = typeof import('./sceneKit');
export interface SceneKit extends Pick<Parts, 'SceneDriver' | 'SceneLayer' | 'SceneTheatre'> { host: SceneHost }

/** Fetches it ahead of the moment, where the stage goes up only when it is needed. */
export const preloadSceneKit = () => { void import('./sceneKit').catch(() => {}); };

export function useSceneKit(wanted: boolean): SceneKit | null {
  const [kit, setKit] = useState<SceneKit | null>(null);
  useEffect(() => {
    if (!wanted || kit || !supports3D()) return;
    let live = true;
    // (Without it the game goes on as it does for everyone else.)
    import('./sceneKit').then((parts) => { if (live) setKit({ ...parts, host: parts.createSceneHost() }); }).catch(() => {});
    return () => { live = false; };
  }, [wanted, kit]);
  useEffect(() => () => kit?.host.stop(), [kit]);
  return kit;
}
