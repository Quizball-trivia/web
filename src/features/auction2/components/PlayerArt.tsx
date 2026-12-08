'use client';

import { useId } from 'react';

/**
 * A player's picture without his photograph: a shirt in his national colours
 * with the flag on the chest. Drawn, never downloaded, so every card in every
 * pack has one and they all belong to the same set.
 *
 * [flag code, shirt, trim]
 */
const KITS: Record<string, readonly [string, string, string]> = {
  algeria: ['dz', '#f5f5f5', '#0a7d3b'], argentina: ['ar', '#75aadb', '#ffffff'], austria: ['at', '#d81e2c', '#ffffff'],
  belgium: ['be', '#c8102e', '#f6c500'], brazil: ['br', '#f7d417', '#1c8f43'], bulgaria: ['bg', '#f5f5f5', '#0e8a5f'],
  'burkina faso': ['bf', '#1b9c4b', '#e2231a'], cameroon: ['cm', '#0f8a4a', '#f2c400'], canada: ['ca', '#d52b1e', '#ffffff'],
  chile: ['cl', '#d52b1e', '#1f3f94'], colombia: ['co', '#f6cf1a', '#1f3f94'], 'costa rica': ['cr', '#d81e2c', '#1f3f94'],
  "cote d'ivoire": ['ci', '#f47c1f', '#0f8a4a'], croatia: ['hr', '#f5f5f5', '#e2231a'], 'czech republic': ['cz', '#d7141a', '#11457e'],
  denmark: ['dk', '#c8102e', '#ffffff'], 'kingdom of denmark': ['dk', '#c8102e', '#ffffff'], 'dr congo': ['cd', '#1d7fd6', '#e2231a'],
  ecuador: ['ec', '#f6cf1a', '#1f3f94'], egypt: ['eg', '#c8102e', '#111111'], england: ['gb-eng', '#f5f5f5', '#1c2f6b'],
  finland: ['fi', '#f5f5f5', '#1f4fa3'], france: ['fr', '#22398f', '#ffffff'], georgia: ['ge', '#f5f5f5', '#e2231a'],
  germany: ['de', '#f5f5f5', '#111111'], ghana: ['gh', '#f5f5f5', '#111111'], hungary: ['hu', '#c8102e', '#0f8a4a'],
  ireland: ['ie', '#12915a', '#ffffff'], italy: ['it', '#1f5fbf', '#ffffff'], japan: ['jp', '#1c2f8f', '#ffffff'],
  'korea, south': ['kr', '#d81e2c', '#1f3f94'], liberia: ['lr', '#c8102e', '#ffffff'], mali: ['ml', '#f6cf1a', '#0f8a4a'],
  mexico: ['mx', '#0f7a45', '#ffffff'], morocco: ['ma', '#c1272d', '#0f7a45'], netherlands: ['nl', '#f36c21', '#ffffff'],
  'kingdom of the netherlands': ['nl', '#f36c21', '#ffffff'], nigeria: ['ng', '#12915a', '#ffffff'], norway: ['no', '#c8102e', '#1c2f6b'],
  paraguay: ['py', '#d81e2c', '#ffffff'], poland: ['pl', '#f5f5f5', '#d81e2c'], portugal: ['pt', '#b1121f', '#0f7a45'],
  romania: ['ro', '#f6cf1a', '#1f3f94'], scotland: ['gb-sct', '#1c2f6b', '#ffffff'], senegal: ['sn', '#f5f5f5', '#0f8a4a'],
  serbia: ['rs', '#c8102e', '#1c2f6b'], slovakia: ['sk', '#1f4fa3', '#ffffff'], slovenia: ['si', '#f5f5f5', '#1f6fd0'],
  spain: ['es', '#c8102e', '#f6c500'], sweden: ['se', '#f6cf1a', '#1f4fa3'], switzerland: ['ch', '#d81e2c', '#ffffff'],
  turkey: ['tr', '#e2231a', '#ffffff'], 'türkiye': ['tr', '#e2231a', '#ffffff'], ukraine: ['ua', '#f6cf1a', '#1f5fbf'],
  'united kingdom': ['gb', '#f5f5f5', '#1c2f6b'], 'united states': ['us', '#f5f5f5', '#1c2f6b'], uruguay: ['uy', '#6cace4', '#111111'],
  uzbekistan: ['uz', '#f5f5f5', '#1f6fd0'], wales: ['gb-wls', '#c8102e', '#0f7a45'],
};
/** A player with no country on file: the house colours. */
const HOUSE: readonly [string | null, string, string] = [null, '#2a3550', '#ffd500'];

/** Fills its box; give the box the size and the rounding. */
export function PlayerArt({ nationality, keeper = false }: { nationality?: string | null; keeper?: boolean }) {
  const id = useId();
  const [flag, shirt, trim] = (nationality && KITS[nationality.trim().toLowerCase()]) || HOUSE;
  // Keepers wear their own colour, as they do on the pitch.
  const body = keeper ? '#1f2937' : shirt;
  const edge = keeper ? '#9be15d' : trim;
  return (
    <svg viewBox="0 0 100 100" className="block size-full" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <radialGradient id={`${id}-bg`} cx="50%" cy="30%" r="80%">
          <stop offset="0" stopColor="#24324f" />
          <stop offset="1" stopColor="#0b1220" />
        </radialGradient>
        <linearGradient id={`${id}-shade`} x1="0" x2="1">
          <stop offset="0" stopColor="#000" stopOpacity="0.22" />
          <stop offset="0.35" stopColor="#000" stopOpacity="0" />
          <stop offset="0.65" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.28" />
        </linearGradient>
        <clipPath id={`${id}-flag`}><rect x="56" y="45" width="15" height="10" rx="1.5" /></clipPath>
      </defs>
      <rect width="100" height="100" fill={`url(#${id}-bg)`} />
      {/* Sleeves, then the body over them. */}
      <path d="M30 26 L8 40 L16 58 L32 50 Z M70 26 L92 40 L84 58 L68 50 Z" fill={body} />
      <path d="M8 40 L16 58 L21 55.5 L13 37 Z M92 40 L84 58 L79 55.5 L87 37 Z" fill={edge} />
      <path d="M30 26 Q40 20 42 18 Q50 27 58 18 Q60 20 70 26 L68 52 L70 104 L30 104 L32 52 Z" fill={body} />
      <path d="M30 26 Q40 20 42 18 Q50 27 58 18 Q60 20 70 26 L68 52 L70 104 L30 104 L32 52 Z" fill={`url(#${id}-shade)`} />
      {/* Collar. */}
      <path d="M42 18 Q50 27 58 18 L60.5 20 Q50 32 39.5 20 Z" fill={edge} />
      {flag && (
        <image
          href={`/assets/football-grid/flags/${flag}.svg`}
          x="56" y="45" width="15" height="10"
          preserveAspectRatio="xMidYMid slice"
          clipPath={`url(#${id}-flag)`}
        />
      )}
      {flag && <rect x="56" y="45" width="15" height="10" rx="1.5" fill="none" stroke="#000" strokeOpacity="0.25" strokeWidth="0.6" />}
    </svg>
  );
}
