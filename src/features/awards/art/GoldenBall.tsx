'use client';

/**
 * The Golden Ball trophy. Owner 12-07: make it very close to the famous one so players recognise it: an all-gold ball
 * straight on a dark faceted rock, on a thin plate. Flat colour only; our name, no third-party name, logo or text.
 */

import { useId } from 'react';

export type BallMetal = 'gold' | 'silver' | 'bronze';

export const METAL: Record<BallMetal, { base: string; shade: string; deep: string; light: string; line: string }> = {
  gold: { base: '#E4B43C', shade: '#C4921F', deep: '#8F6510', light: '#F7DD84', line: '#9C7012' },
  silver: { base: '#C9CED6', shade: '#A3AAB5', deep: '#6E7682', light: '#ECEFF3', line: '#7D8592' },
  bronze: { base: '#C98B4E', shade: '#A86C34', deep: '#74461C', light: '#E6B585', line: '#7E4F22' },
};

/**
 * Pyrite-style rock under the ball (owner 12-07: "very similar, so players get it"): dark faceted stone, flat facets.
 * Silver and bronze balls sit on the same rock; only the ball and the plate change metal.
 */
const ROCK = { dark: '#2E2B25', mid: '#4D483C', light: '#7A715A', glint: '#A89B74' };

/** The trophy in a 100 × 150 box: the ball (centre 50,46, r 40) straight on a dark faceted rock, on a thin plate. */
export function GoldenBallTrophy({ metal = 'gold', plate = 'S3', className, title }: { metal?: BallMetal; plate?: string; className?: string; title?: string }) {
  const c = METAL[metal];
  const clip = useId();
  return (
    <svg viewBox="0 0 100 150" className={className} role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      <path d="M22 136 L19 112 L27 95 L40 87 L60 87 L73 94 L81 110 L78 136 Z" fill={ROCK.dark} />
      <path d="M27 95 L40 87 L50 96 L36 106 Z" fill={ROCK.light} />
      <path d="M50 96 L60 87 L73 94 L64 105 Z" fill={ROCK.mid} />
      <path d="M19 112 L27 95 L36 106 L30 122 Z" fill={ROCK.mid} />
      <path d="M36 106 L50 96 L64 105 L58 121 L42 121 Z" fill={ROCK.glint} opacity="0.55" />
      <path d="M64 105 L73 94 L81 110 L70 120 Z" fill={ROCK.light} opacity="0.8" />
      <path d="M30 122 L42 121 L46 136 L22 136 Z" fill={ROCK.light} opacity="0.45" />
      <path d="M58 121 L70 120 L78 136 L54 136 Z" fill={ROCK.mid} />
      <path d="M42 121 L58 121 L54 136 L46 136 Z" fill={ROCK.dark} />
      <path d="M22 136 L19 112 L27 95 L40 87 L60 87 L73 94 L81 110 L78 136 Z" fill="none" stroke="#1C1A16" strokeWidth="1.4" strokeLinejoin="round" />
      <BallShape c={c} clip={clip} />
      <rect x="16" y="136" width="68" height="7" rx="1.5" fill={c.base} />
      <rect x="16" y="141" width="68" height="2" fill={c.shade} />
      <text x="50" y="141.2" textAnchor="middle" fontFamily="Poppins, sans-serif" fontWeight={900} fontSize="5" letterSpacing="0.6" fill={c.deep}>
        {plate}
      </text>
    </svg>
  );
}

/** The ball: one metal all over, stitched panel seams (no dark centre panel), flat light and shade. */
export function BallShape({ c, clip }: { c: (typeof METAL)['gold']; clip: string }) {
  return (
    <>
      <defs>
        <clipPath id={clip}>
          <circle cx="50" cy="46" r="40" />
        </clipPath>
      </defs>
      <circle cx="50" cy="46" r="40" fill={c.base} />
      <g clipPath={`url(#${clip})`}>
        <circle cx="38" cy="34" r="44" fill="none" stroke={c.shade} strokeWidth="14" opacity="0.9" transform="translate(18 18)" />
        <ellipse cx="34" cy="26" rx="13" ry="8" fill={c.light} transform="rotate(-30 34 26)" />
        <path d="M50.0 35.5 L60.0 42.8 L56.2 54.5 L43.8 54.5 L40.0 42.8 Z M50.0 35.5 L50.0 26.0 M50.0 26.0 L61.2 18.2 L73.0 26.7 L69.0 39.8 M61.2 18.2 L64.2 2.3 M73.0 26.7 L87.2 19.0 M60.0 42.8 L69.0 39.8 M69.0 39.8 L79.9 48.1 L75.4 61.9 L61.8 62.2 M79.9 48.1 L96.0 46.0 M75.4 61.9 L87.2 73.0 M56.2 54.5 L61.8 62.2 M61.8 62.2 L57.3 75.1 L42.7 75.1 L38.2 62.2 M57.3 75.1 L64.2 89.7 M42.7 75.1 L35.8 89.7 M43.8 54.5 L38.2 62.2 M38.2 62.2 L24.6 61.9 L20.1 48.1 L31.0 39.8 M24.6 61.9 L12.8 73.0 M20.1 48.1 L4.0 46.0 M40.0 42.8 L31.0 39.8 M31.0 39.8 L27.0 26.7 L38.8 18.2 L50.0 26.0 M27.0 26.7 L12.8 19.0 M38.8 18.2 L35.8 2.3" fill="none" stroke={c.line} strokeWidth="1.9" strokeLinejoin="round" strokeLinecap="round" />
        <path d="M50.0 35.5 L60.0 42.8 L56.2 54.5 L43.8 54.5 L40.0 42.8 Z M50.0 35.5 L50.0 26.0 M50.0 26.0 L61.2 18.2 L73.0 26.7 L69.0 39.8 M61.2 18.2 L64.2 2.3 M73.0 26.7 L87.2 19.0 M60.0 42.8 L69.0 39.8 M69.0 39.8 L79.9 48.1 L75.4 61.9 L61.8 62.2 M79.9 48.1 L96.0 46.0 M75.4 61.9 L87.2 73.0 M56.2 54.5 L61.8 62.2 M61.8 62.2 L57.3 75.1 L42.7 75.1 L38.2 62.2 M57.3 75.1 L64.2 89.7 M42.7 75.1 L35.8 89.7 M43.8 54.5 L38.2 62.2 M38.2 62.2 L24.6 61.9 L20.1 48.1 L31.0 39.8 M24.6 61.9 L12.8 73.0 M20.1 48.1 L4.0 46.0 M40.0 42.8 L31.0 39.8 M31.0 39.8 L27.0 26.7 L38.8 18.2 L50.0 26.0 M27.0 26.7 L12.8 19.0 M38.8 18.2 L35.8 2.3" fill="none" stroke={c.light} strokeWidth="0.7" opacity="0.55" transform="translate(-0.6 -0.6)" />
      </g>
      <circle cx="50" cy="46" r="40" fill="none" stroke={c.deep} strokeWidth="2.5" />
    </>
  );
}

/** Just the ball (a match ball, an icon): the trophy's top in a 100 × 100 box. */
export function GoldenBallIcon({ metal = 'gold', className }: { metal?: BallMetal; className?: string }) {
  const clip = useId();
  return (
    <svg viewBox="4 0 92 92" className={className} aria-hidden>
      <BallShape c={METAL[metal]} clip={clip} />
    </svg>
  );
}
