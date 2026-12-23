'use client';

/** The big word over the picture when something big happens ("MATCH POINT", "180", "+7"): slams in, holds, leaves. */

import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';

export interface CalloutWord {
  key: string;
  text: string;
  tone: 'gold' | 'you' | 'rival' | 'bad';
  /** Wait this long first (the ball is still in the air). */
  delayMs?: number;
}

const TONE = {
  gold: 'from-yellow-200 to-brand-yellow text-black',
  you: 'from-brand-green-light to-brand-green text-white',
  rival: 'from-blue-400 to-brand-blue text-white',
  bad: 'from-brand-red-light to-brand-red text-white',
} as const;

export function Callout({ word, className, holdMs = 1500 }: { word: CalloutWord | null; className?: string; holdMs?: number }) {
  const still = useReducedMotion();
  const [shown, setShown] = useState<CalloutWord | null>(null);
  const key = word?.key ?? null;
  useEffect(() => {
    if (!word) {
      setShown(null);
      return;
    }
    const on = window.setTimeout(() => setShown(word), word.delayMs ?? 0);
    const off = window.setTimeout(() => setShown(null), (word.delayMs ?? 0) + holdMs);
    return () => {
      window.clearTimeout(on);
      window.clearTimeout(off);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- one showing per key
  }, [key, holdMs]);
  return (
    <div className={cn('pointer-events-none flex justify-center', className)} role="status" aria-live="polite">
      <AnimatePresence>
        {shown && (
          <motion.span
            key={shown.key}
            initial={still ? { opacity: 0 } : { opacity: 0, scale: 2.6, rotate: -7 }}
            animate={still ? { opacity: 1 } : { opacity: 1, scale: 1, rotate: -3 }}
            exit={still ? { opacity: 0 } : { opacity: 0, scale: 0.7, y: -20 }}
            transition={{ type: 'spring', stiffness: 520, damping: 24 }}
            className={cn('whitespace-pre-line rounded-2xl bg-gradient-to-b px-5 py-1.5 text-center font-poppins text-2xl font-black uppercase leading-tight shadow-[0_10px_40px_rgba(0,0,0,0.55)] ring-4 ring-white/25 sm:text-4xl', TONE[shown.tone])}
            data-stage-callout
          >
            {/* Its wording may fill in while it is up (who it was arrives a moment later). */}
            {word?.key === shown.key ? word.text : shown.text}
          </motion.span>
        )}
      </AnimatePresence>
    </div>
  );
}
