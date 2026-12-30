/* eslint-disable @next/next/no-img-element -- an avatar layer, sized by its caller. */
'use client';

import { useEffect, useRef, useState, type ImgHTMLAttributes } from 'react';

type Image = Pick<ImgHTMLAttributes<HTMLImageElement>, 'src' | 'srcSet' | 'sizes' | 'loading' | 'decoding' | 'className' | 'style'>;

const TURN: Record<string, number> = { deg: 360, rad: Math.PI * 2, turn: 1, grad: 400 };
/** Whether a turn about an upright (or level) axis shows the back. */
function showsBack(angle: string): boolean {
  const [, n, unit = 'deg'] = /^(-?[\d.e-]+)([a-z]*)$/i.exec(angle.trim()) ?? [];
  return n !== undefined && Math.cos((Number(n) / (TURN[unit || 'deg'] ?? 360)) * Math.PI * 2) < 0;
}

/** Whether a CSS transform (as written, or as computed) mirrors what it is on. */
export function mirrors(transform: string): boolean {
  let flipped = false;
  for (const [, name, inside] of transform.matchAll(/([a-z0-9]+)\(([^)]*)\)/gi)) {
    const args = inside!.split(/[\s,]+/).filter(Boolean);
    const n = args.map(Number);
    if (name === 'scaleX' || name === 'scaleY') flipped = flipped !== n[0]! < 0;
    else if (name === 'scale' || name === 'scale3d') flipped = flipped !== n[0]! * (n[1] ?? n[0]!) < 0;
    else if (name === 'rotateY' || name === 'rotateX') flipped = flipped !== showsBack(args[0] ?? '');
    else if (name === 'matrix') flipped = flipped !== n[0]! * n[3]! - n[1]! * n[2]! < 0;
    else if (name === 'matrix3d') flipped = flipped !== n[0]! * n[5]! - n[1]! * n[4]! < 0;
  }
  return flipped;
}

/** Tailwind's -scale-x-100 is the `scale` property, not a transform. */
const scaleMirrors = (scale: string) => {
  const [x = 1, y = x] = scale === 'none' || !scale ? [] : scale.split(' ').map(Number);
  return x * y < 0;
};

interface Watched {
  tell: (mirrored: boolean) => void;
  /** The ancestors a scene moves by hand (their style is read as written, which costs nothing), and what the others add up to. */
  moved: HTMLElement[];
  still: boolean;
  readAt: number;
}

/** Figures turn round in some scenes: one clock looks at the pictures on screen. */
const CHECK_MS = 100;
/** How often the ancestors are gone through again (their computed styles). */
const READ_MS = 2_000;
const watched = new Map<Element, Watched>();
let clock = 0;

function read(el: Element, entry: Watched) {
  entry.moved = [];
  entry.still = false;
  entry.readAt = performance.now();
  for (let node = el.parentElement; node; node = node.parentElement) {
    const { transform, scale } = getComputedStyle(node);
    if (scaleMirrors(scale)) entry.still = !entry.still;
    if (node.style.transform) entry.moved.push(node);
    else if (transform !== 'none' && mirrors(transform)) entry.still = !entry.still;
  }
}

const look = (entry: Watched) => entry.tell(entry.moved.reduce((flipped, node) => flipped !== mirrors(node.style.transform), entry.still));

function lookAll() {
  if (document.hidden) return;
  const now = performance.now();
  for (const [el, entry] of watched) {
    if (now - entry.readAt > READ_MS) read(el, entry);
    look(entry);
  }
}

function watch(el: Element, tell: (mirrored: boolean) => void) {
  const entry: Watched = { tell, moved: [], still: false, readAt: 0 };
  read(el, entry);
  look(entry);
  watched.set(el, entry);
  clock ||= window.setInterval(lookAll, CHECK_MS);
  return () => {
    watched.delete(el);
    if (watched.size > 0) return;
    window.clearInterval(clock);
    clock = 0;
  };
}

/** A picture with a number on it: `mirrored` is shown where the whole figure is drawn mirrored (a rival faces the other way), so the number still reads. */
export function FacingImage({ normal, mirrored, className, style }: { normal: Image; mirrored: Image } & Pick<Image, 'className' | 'style'>) {
  const ref = useRef<HTMLImageElement>(null);
  const [turned, setTurned] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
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
