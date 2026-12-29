'use client';

import { useEffect, useRef, useState } from 'react';
import { usePrefersReducedMotion } from '@/features/card-animations/CardFigure';
import { cn } from '@/lib/utils';
import { clipOf } from './catalog';

const saveData = () => (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;

/** Whether an element is on screen in a visible tab. */
export function useSeen<E extends Element>(margin = '0px'): [React.RefObject<E | null>, boolean] {
  const ref = useRef<E>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    let near = false;
    const tell = () => setSeen(near && !document.hidden);
    const observer = new IntersectionObserver(([entry]) => { near = entry?.isIntersecting === true; tell(); }, { rootMargin: margin, threshold: 0.25 });
    observer.observe(el);
    document.addEventListener('visibilitychange', tell);
    return () => { observer.disconnect(); document.removeEventListener('visibilitychange', tell); };
  }, [margin]);
  return [ref, seen];
}

/**
 * A celebration as it plays in a match: a short silent clip of the game, fetched and running only while it is on screen.
 * Its still stands in until then, with reduced motion or data saving on, and where a browser refuses to play it.
 */
export function ToxicClip({ id, play = true, loop = true, onEnded, className }: { id: string; play?: boolean; loop?: boolean; onEnded?: () => void; className?: string }) {
  const [box, seen] = useSeen<HTMLSpanElement>();
  const video = useRef<HTMLVideoElement>(null);
  const reduce = usePrefersReducedMotion();
  const { video: src, still } = clipOf(id);
  const on = seen && play && !reduce;
  useEffect(() => {
    const el = video.current;
    if (!el) return;
    if (!on || saveData()) { el.pause(); return; }
    // (Scrolling past a shelf does not fetch every clip on it.)
    const timer = window.setTimeout(() => {
      if (!el.getAttribute('src')) el.src = src;
      el.muted = true;
      void el.play()?.catch(() => { /* the still stays */ });
    }, 120);
    return () => window.clearTimeout(timer);
  }, [on, src]);
  return (
    <span ref={box} className={cn('relative block overflow-hidden bg-black', className)} data-toxic-clip={id} aria-hidden>
      <video key={src} ref={video} width={540} height={450} poster={still} preload="none" muted playsInline loop={loop} disablePictureInPicture onEnded={onEnded} className="absolute inset-0 size-full object-cover" />
    </span>
  );
}
