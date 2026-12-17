'use client';

import type { CSSProperties, ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { SIDE_COLOR } from '../stageApi';

/**
 * The board a scene plays on: deep navy glass lit from above, faint mown stripes, each player's colour glowing up from
 * his own bottom corner. Decoration sits in its own clipped layer, so what the scene draws may still fly outside.
 */
export function ScenePanel({ className, style, children }: { className?: string; style?: CSSProperties; children?: ReactNode }) {
  return (
    <div className={cn('relative w-full', className)} style={style}>
      <div
        className="pointer-events-none absolute inset-0 overflow-hidden rounded-[min(3cqw,1.1rem)]"
        style={{
          background: 'radial-gradient(130% 95% at 50% 0%, #1B2542 0%, #0E1528 52%, #080C18 100%)',
          boxShadow: 'inset 0 1px 0 rgba(255,255,255,.12), inset 0 0 0 1px rgba(255,255,255,.07), 0 18px 44px rgba(0,0,0,.55)',
        }}
        aria-hidden
      >
        <div className="absolute inset-0" style={{ background: 'repeating-linear-gradient(90deg, rgba(255,255,255,.022) 0 10%, transparent 10% 20%)' }} />
        <div
          className="absolute inset-0"
          style={{
            background: `radial-gradient(60% 55% at 0% 100%, ${SIDE_COLOR.me}24, transparent 70%), radial-gradient(60% 55% at 100% 100%, ${SIDE_COLOR.rival}24, transparent 70%)`,
          }}
        />
        <div className="absolute inset-x-[6%] top-0 h-px bg-gradient-to-r from-transparent via-white/35 to-transparent" />
      </div>
      {children}
    </div>
  );
}
