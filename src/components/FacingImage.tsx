/* eslint-disable @next/next/no-img-element -- an avatar layer, sized by its caller. */
'use client';

import { useEffect, useRef, useState, type ImgHTMLAttributes } from 'react';

type Image = Pick<ImgHTMLAttributes<HTMLImageElement>, 'src' | 'srcSet' | 'sizes' | 'loading' | 'decoding' | 'className' | 'style'>;

/** Whether an element ends up drawn mirrored (a rival faces the other way: some ancestor is flipped, in 2D or 3D). */
export function drawnMirrored(el: Element): boolean {
  let all = new DOMMatrix();
  for (let node: Element | null = el; node; node = node.parentElement) {
    const { transform, scale } = getComputedStyle(node);
    if (transform && transform !== 'none') all = new DOMMatrix(transform).multiply(all);
    // Tailwind's -scale-x-100 is the `scale` property, not a transform.
    if (scale && scale !== 'none') {
      const [x = 1, y = x] = scale.split(' ').map(Number);
      all = new DOMMatrix().scale(x, y).multiply(all);
    }
  }
  return all.m11 * all.m22 - all.m12 * all.m21 < 0;
}

/**
 * Figures turn round in some scenes: one slow clock looks at the pictures on screen. A side counts once it is seen twice
 * running, so a spin (faster than two looks) never leaves the wrong one behind.
 */
const CHECK_MS = 700;
const watched = new Map<Element, { last: boolean; tell: (mirrored: boolean) => void }>();
let clock = 0;
const lookAll = () => {
  if (document.hidden) return;
  for (const [el, seen] of watched) {
    const now = drawnMirrored(el);
    if (now === seen.last) seen.tell(now);
    seen.last = now;
  }
};
function watch(el: Element, tell: (mirrored: boolean) => void) {
  const last = drawnMirrored(el);
  tell(last);
  watched.set(el, { last, tell });
  clock ||= window.setInterval(lookAll, CHECK_MS);
  return () => {
    watched.delete(el);
    if (watched.size > 0) return;
    window.clearInterval(clock);
    clock = 0;
  };
}

/** A picture with a number on it: `mirrored` is shown where the whole figure is drawn mirrored, so the number still reads. */
export function FacingImage({ normal, mirrored, className, style }: { normal: Image; mirrored: Image } & Pick<Image, 'className' | 'style'>) {
  const ref = useRef<HTMLImageElement>(null);
  const [turned, setTurned] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof DOMMatrix === 'undefined' || typeof IntersectionObserver === 'undefined') return;
    let stop: (() => void) | undefined;
    let gone = false;
    const observer = new IntersectionObserver((entries) => {
      stop?.();
      stop = !gone && entries.at(-1)?.isIntersecting ? watch(el, setTurned) : undefined;
    });
    observer.observe(el);
    return () => {
      gone = true;
      observer.disconnect();
      stop?.();
    };
  }, []);
  return <img ref={ref} {...(turned ? mirrored : normal)} alt="" className={className} style={style} data-facing={turned ? 'mirrored' : 'normal'} />;
}
