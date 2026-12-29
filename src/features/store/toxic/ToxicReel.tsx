'use client';

import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { usePrefersReducedMotion } from '@/features/card-animations/CardFigure';
import { EmoteBubble } from '@/features/emotes/EmoteBubble';
import { cn } from '@/lib/utils';
import { TOXIC_REEL, clipOf } from './catalog';
import { ToxicClip, useSeen } from './ToxicClip';

/** A clip that will not play (data saving, a browser that refuses) is moved on from after this. */
const NEXT_MS = 4_400;

/** The pack showing itself off: one celebration after another as they play in a match, each with an emote over it. */
export function ToxicReel({ emote = 120, still = false, className }: { /** The emote's size; 0: none. */ emote?: number; still?: boolean; className?: string }) {
  const [box, seen] = useSeen<HTMLSpanElement>();
  const reduce = usePrefersReducedMotion();
  const moving = seen && !still && !reduce;
  const [at, setAt] = useState(0);
  const next = useCallback(() => setAt((n) => (n + 1) % TOXIC_REEL.length), []);
  useEffect(() => {
    if (!moving) return;
    const timer = window.setTimeout(next, NEXT_MS);
    // The one after it is fetched meanwhile, so nothing flashes in between.
    const ahead = new Image();
    ahead.src = clipOf(TOXIC_REEL[(at + 1) % TOXIC_REEL.length]!.art).still;
    return () => window.clearTimeout(timer);
  }, [at, moving, next]);
  const { art, emote: kind } = TOXIC_REEL[at]!;
  return (
    <span ref={box} className={cn('relative block overflow-hidden bg-black', className)} data-toxic-reel={art} aria-hidden>
      <AnimatePresence initial={false}>
        <motion.span key={art} className="absolute inset-0 block" initial={{ opacity: 0, scale: 1.12 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, transition: { duration: 0.12, delay: 0.1 } }} transition={{ duration: 0.22, ease: 'easeOut' }}>
          <ToxicClip id={art} play={moving} loop={false} onEnded={next} className="size-full" />
        </motion.span>
      </AnimatePresence>
      {emote > 0 && (
        <span className="absolute left-[4%] top-[5%] z-10 block">
          <AnimatePresence mode="popLayout">
            <motion.span key={kind} className="block origin-bottom" initial={reduce ? false : { scale: 0, y: 14, rotate: -8 }} animate={{ scale: 1, y: 0, rotate: -3 }} exit={{ scale: 0.4, opacity: 0, transition: { duration: 0.12 } }} transition={{ type: 'spring', stiffness: 430, damping: 17, delay: reduce ? 0 : 0.55 }}>
              <EmoteBubble kind={kind} size={emote} compact />
            </motion.span>
          </AnimatePresence>
        </span>
      )}
    </span>
  );
}
