'use client';

/** The score plates over the two players: the number jumps when the ball that earned it lands. */

import { motion } from 'motion/react';
import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';
import { SetPin } from './SetPin';
import type { StageSetLayout } from './stageSet';
import type { StageLayout } from '../stage.director';
import type { ShowPlate } from './show';

export function ShowPlates({ plates, layout, stage }: { plates: readonly ShowPlate[]; layout: StageSetLayout; stage: StageLayout }) {
  // The names stay full size as the camera pulls back above the software keyboard.
  // Keep scores in the free corners instead of shrinking them behind those names.
  const compact = stage.width <= 640 && stage.height - stage.top - stage.bottom < 220;
  return (
    <>
      {plates.map((p, i) => {
        const spot = layout.spots[i];
        if (!spot) return null;
        const score = (
          <div data-show-plate={i} className={cn('flex w-[150px] flex-col items-center gap-1 rounded-[22px] border-4 bg-slate-950/90 px-2 pb-2 pt-1.5 shadow-[0_8px_26px_rgba(0,0,0,0.5)]', i === 0 ? 'border-brand-green' : 'border-brand-blue')}>
            <motion.span key={p.value} initial={{ scale: 1.7 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 420, damping: 16 }} className={cn('font-poppins font-black leading-none tabular-nums text-white', p.value.length > 3 ? 'text-[38px]' : 'text-[54px]')}>{p.value}</motion.span>
            {(p.dots || p.done) && (
              <span className="flex h-4 items-center gap-1.5">
                {p.dots && Array.from({ length: Math.min(6, p.dots.total) }, (_, n) => <span key={n} className={cn('size-3 rounded-full', n < p.dots!.filled ? 'bg-brand-yellow' : 'bg-white/25')} />)}
                {p.done && <Check className="size-5 text-brand-yellow" strokeWidth={4} aria-hidden />}
              </span>
            )}
          </div>
        );
        if (compact) {
          // Left and right follow the physical seats, including in RTL locales.
          return (
            <div key={i} data-corner-score={i} className={cn('absolute scale-[0.32]', i === 0 ? 'left-2 origin-top-left' : 'right-2 origin-top-right')} style={{ top: stage.top + 6 }}>
              {score}
            </div>
          );
        }
        return (
          <SetPin key={i} width={2} at={(_, out) => { out.x = spot.x; out.y = 5.15; out.z = spot.z - 0.6; return true; }}>
            {score}
          </SetPin>
        );
      })}
    </>
  );
}
