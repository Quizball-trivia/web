'use client';

/**
 * The other player has answered while you still think: a big ✓ or ✗ and how long they took pop over their player, then
 * drop into their name, which keeps both until the reveal. Over the pitch, so neither the question nor its answers are
 * ever covered; which option they tapped is never said.
 */

import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { fill } from './zoneMatch.copy';
import { useZoneCopy } from './useZoneCopy';
import { answerSeconds } from './zoneMatch.points';
import type { AnswerResult } from './zoneMatch.view';

const poppins = { fontFamily: "'Poppins', sans-serif", fontWeight: 800 } as const;
/** On screen this long (ms). */
const SHOWN_MS = 1500;
/** Kept this far inside the screen's edges (px, from its middle). */
const EDGE_PX = 56;

interface Pop extends AnswerResult {
  key: number;
  x: number;
  y: number;
}

/** Where their player stands on the pitch, kept on the screen; null while there is no pitch to stand on. */
function rivalAt(): { x: number; y: number } | null {
  const box = document.querySelector('[data-pitch-avatar="opponent"]')?.getBoundingClientRect();
  if (!box) return null;
  return { x: Math.min(window.innerWidth - EDGE_PX, Math.max(EDGE_PX, box.left + box.width / 2)), y: Math.max(EDGE_PX, box.top + box.height / 2) };
}

/** `questionKey`: the question on screen. */
export function RivalResultPop({ result, questionKey }: { result: AnswerResult | null; questionKey: number | null }) {
  const { c } = useZoneCopy();
  const [pop, setPop] = useState<Pop | null>(null);
  const key = result ? questionKey : null;
  // Only an answer arriving now: a screen that opens on one (a reconnect) stays quiet.
  const seen = useRef(key);
  const right = result?.right ?? false;
  const ms = result?.ms ?? 0;
  useEffect(() => {
    if (key === null || key === seen.current) return;
    seen.current = key;
    const at = rivalAt();
    if (at) queueMicrotask(() => setPop({ key, right, ms, ...at }));
  }, [key, right, ms]);
  useEffect(() => {
    if (!pop) return;
    const timer = window.setTimeout(() => setPop(null), SHOWN_MS);
    return () => window.clearTimeout(timer);
  }, [pop]);
  // Gone with its question: at the reveal the answers themselves say it.
  const shown = pop && pop.key === key ? pop : null;
  return (
    <div className="pointer-events-none fixed inset-0 z-[60]" aria-hidden>
      <AnimatePresence>
        {shown && (
          <motion.div
            key={shown.key}
            className="absolute flex flex-col items-center"
            style={{ left: shown.x, top: shown.y }}
            initial={{ x: '-50%', y: '-30%', scale: 0, opacity: 0 }}
            animate={{ x: '-50%', y: '-50%', scale: [0, 1.25, 1], opacity: 1 }}
            exit={{ x: '-50%', y: '-90%', scale: 0.3, opacity: 0, transition: { duration: 0.2, ease: 'easeIn' } }}
            transition={{ duration: 0.38, ease: 'easeOut' }}
            data-zm-rival-pop={shown.right ? 'right' : 'wrong'}
          >
            <span className="relative grid size-[72px] place-items-center sm:size-[88px]">
              <motion.span
                className={cn('absolute inset-0 rounded-full border-4', shown.right ? 'border-brand-green' : 'border-brand-red')}
                initial={{ scale: 0.9, opacity: 0.9 }}
                animate={{ scale: 1.9, opacity: 0 }}
                transition={{ duration: 0.6, delay: 0.12, ease: 'easeOut' }}
              />
              <motion.span
                className={cn('grid size-full place-items-center rounded-full border-4 border-white shadow-2xl', shown.right ? 'bg-brand-green text-surface-page' : 'bg-brand-red text-play-ink')}
                animate={shown.right ? { rotate: [-20, 6, 0] } : { x: [0, -7, 6, -4, 2, 0] }}
                transition={{ duration: 0.45, delay: shown.right ? 0 : 0.2, ease: 'easeOut' }}
              >
                {shown.right ? <Check className="size-10 sm:size-12" strokeWidth={4.5} /> : <X className="size-10 sm:size-12" strokeWidth={4.5} />}
              </motion.span>
            </span>
            <span className="relative z-10 -mt-2 rounded-full border-2 border-white bg-surface-page px-3 py-1 text-base leading-none tabular-nums text-white shadow-lg sm:text-lg" style={poppins}>
              {fill(c.common.secondsShort, { s: answerSeconds(shown.ms) })}
            </span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
