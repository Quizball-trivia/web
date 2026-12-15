'use client';

/** A piece of DOM pinned to a point of the set's 3D scene. */

import { useEffect, useRef, type ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { useStageSet, type SetAnchor } from './stageSet';

export function SetPin({ at, width, className, children }: { at: SetAnchor['at']; width: number; className?: string; children: ReactNode }) {
  const link = useStageSet();
  const ref = useRef<HTMLDivElement>(null);
  const place = useRef(at);
  useEffect(() => {
    place.current = at;
  });
  useEffect(() => {
    const el = ref.current;
    if (!link || !el) return;
    const anchor: SetAnchor = { el, width, at: (now, out) => place.current(now, out) };
    link.anchors.add(anchor);
    return () => void link.anchors.delete(anchor);
  }, [link, width]);
  return (
    <div ref={ref} className={cn('pointer-events-none absolute left-0 top-0 origin-center', className)} style={{ visibility: 'hidden', willChange: 'transform' }}>
      {children}
    </div>
  );
}
