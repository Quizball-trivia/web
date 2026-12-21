'use client';

import { useState, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

/** Draws a fixed-size screen (w × h) scaled down to the width it gets, at most `maxH` tall. */
export function Scaled({ w, h, maxH, className, children }: { w: number; h: number; maxH: number; className?: string; children: ReactNode }) {
  const [avail, setAvail] = useState(0);
  const scale = avail ? Math.min(1, avail / w, maxH / h) : 0;
  return (
    <div
      className="w-full"
      ref={(el) => {
        if (!el) return;
        const ro = new ResizeObserver(([e]) => setAvail(Math.floor(e!.contentRect.width)));
        ro.observe(el);
        return () => ro.disconnect();
      }}
    >
      {scale > 0 && (
        <div className={cn('relative overflow-hidden', className)} style={{ width: w * scale, height: h * scale }}>
          <div className="absolute left-0 top-0 origin-top-left" style={{ width: w, height: h, transform: `scale(${scale})` }}>
            {children}
          </div>
        </div>
      )}
    </div>
  );
}
