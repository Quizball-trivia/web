import type { CSSProperties } from 'react';

/**
 * For an uppercase black title with `text-[length:min(<size>,var(--fit))]`: the largest size at which its longest word
 * still fits a phone's width, so "UNENTSCHIEDEN" gets smaller instead of breaking in the middle.
 */
export function fitTitle(text: string, sideSpace = '3rem'): CSSProperties {
  const longest = Math.max(1, ...text.split(/\s+/).map((word) => word.length));
  return { '--fit': `calc((100vw - ${sideSpace}) / ${(longest * 0.78).toFixed(2)})` } as CSSProperties;
}
