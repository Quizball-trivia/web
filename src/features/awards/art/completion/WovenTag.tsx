'use client';

/**
 * The completion family mark: a small woven shirt tag with a tick and "S3", sewn at a card's bottom-left
 * (COMPLETION-AWARDS-DESIGN §1). Each family has its own tag colour and sign (the Perfect Season card sews them all in
 * a row). `progress` (0–1) is the unlock beat's draw-on: the tag lays down, the stitch line runs round it, then the
 * tick is drawn.
 */

import { useId, type ReactNode } from 'react';
import { ALBUM_RED, CREAM, INK, TEAL } from './shared';

export type TagFamily = 'season' | 'album' | 'games' | 'cabinet' | 'everyday' | 'locker' | 'road';
export const TAG_FAMILIES: Exclude<TagFamily, 'season'>[] = ['album', 'games', 'cabinet', 'everyday', 'locker', 'road'];

const FABRIC: Record<TagFamily, { cloth: string; ink: string; tick: string; weave: string; thread?: string }> = {
  season: { cloth: CREAM, ink: INK, tick: '#2D950B', weave: '#D6C8A6', thread: ALBUM_RED },
  album: { cloth: ALBUM_RED, ink: '#FFF3E6', tick: '#FFF3E6', weave: '#B51C23' },
  games: { cloth: '#13234F', ink: '#F1CB70', tick: '#F1CB70', weave: '#0C1838' },
  cabinet: { cloth: '#6B3E22', ink: '#F4E3C8', tick: '#F4E3C8', weave: '#55301A' },
  everyday: { cloth: TEAL, ink: '#FFFFFF', tick: '#FFFFFF', weave: '#0B7F7C' },
  locker: { cloth: '#2F5FD0', ink: '#FFFFFF', tick: '#FFFFFF', weave: '#2550B5' },
  road: { cloth: '#2B7A3D', ink: '#FFFFFF', tick: '#FFE500', weave: '#22652F' },
};

/** Each family's sign (in the tag's 40 × 26 box, right of the tick). */
const SIGN: Record<Exclude<TagFamily, 'season'>, (ink: string) => ReactNode> = {
  album: (ink) => (
    <g fill={ink}>
      <rect x="22" y="7.5" width="5" height="5" rx="0.6" /><rect x="28.5" y="7.5" width="5" height="5" rx="0.6" />
      <rect x="22" y="14" width="5" height="5" rx="0.6" /><rect x="28.5" y="14" width="5" height="5" rx="0.6" />
    </g>
  ),
  games: (ink) => (
    <g fill="none" stroke={ink} strokeWidth="1.8">
      <circle cx="28" cy="13" r="5.8" />
      <path d="M28 10.2 L30.6 12 L29.6 15 L26.4 15 L25.4 12 Z" fill={ink} stroke="none" />
    </g>
  ),
  cabinet: (ink) => (
    <g fill="none" stroke={ink} strokeWidth="1.7" strokeLinejoin="round">
      <rect x="22.5" y="6.5" width="11" height="13" rx="1" />
      <path d="M22.5 13h11" />
      <circle cx="28" cy="10.4" r="1.4" fill={ink} stroke="none" />
    </g>
  ),
  everyday: (ink) => (
    <g fill={ink}>
      <rect x="22" y="7" width="12" height="3" rx="0.8" />
      <g opacity="0.95">{[0, 1, 2].flatMap((c) => [0, 1].map((r) => <rect key={`${c}${r}`} x={22 + c * 4.3} y={11.5 + r * 4} width="3.3" height="3" rx="0.5" />))}</g>
    </g>
  ),
  locker: (ink) => (
    <g fill="none" stroke={ink} strokeWidth="1.6">
      <rect x="23" y="5.5" width="10" height="15" rx="1" />
      <path d="M25.5 8.5h5M25.5 10.8h5" strokeLinecap="round" />
      <path d="M31 14v3" strokeLinecap="round" strokeWidth="1.9" />
    </g>
  ),
  road: (ink) => (
    <g fill={ink}>
      {[0, 1, 2].flatMap((c) => [0, 1, 2].map((r) => ((c + r) % 2 === 0 ? <rect key={`${c}${r}`} x={22.5 + c * 3.8} y={7 + r * 3.8} width="3.8" height="3.8" /> : null)))}
      <rect x="22.5" y="7" width="11.4" height="11.4" fill="none" stroke={ink} strokeWidth="0.8" />
    </g>
  ),
};

const STITCH_PATH = 'M7.4 5.2 H31.6 V20.8 H7.4 Z';
const TICK_PATH = 'M10.2 13.4 L13.2 16.4 L18.8 9.6';
/** The face (x 1.6–35), the right end folded under (35–38.6). */
const FACE = 'M2.6 1.6 H35 V24.4 H2.6 Q1.6 24.4 1.6 23.4 V2.6 Q1.6 1.6 2.6 1.6 Z';
const FOLD = 'M35 1.6 L38.4 3.4 V22.6 L35 24.4 Z';

export function WovenTag({ family = 'season', progress, className, title }: {
  family?: TagFamily;
  /** The draw-on (0 → 1): undefined is sewn. */
  progress?: number;
  className?: string;
  title?: string;
}) {
  const f = FABRIC[family];
  const id = useId();
  const p = progress === undefined ? 1 : Math.min(1, Math.max(0, progress));
  // 0–0.15 the tag lays down, 0.1–0.8 the stitch line runs round, 0.75–1 the tick.
  const lay = Math.min(1, p / 0.15);
  const sew = Math.min(1, Math.max(0, (p - 0.1) / 0.7));
  const tick = Math.min(1, Math.max(0, (p - 0.75) / 0.25));
  const thread = f.thread ?? f.ink;
  return (
    <svg viewBox="0 0 40 26" className={className} role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true} data-woven-tag={family}>
      <defs>
        <mask id={`${id}s`} maskUnits="userSpaceOnUse">
          <path d={STITCH_PATH} pathLength={1} fill="none" stroke="#fff" strokeWidth="3" strokeDasharray="1 1" strokeDashoffset={1 - sew} />
        </mask>
        <clipPath id={`${id}f`}>
          <path d={FACE} />
        </clipPath>
      </defs>
      <g opacity={lay} transform={`translate(20 13) scale(${0.7 + 0.3 * lay}) translate(-20 -13)`}>
        <path d={FACE} fill="#000" opacity="0.28" transform="translate(0.9 1.1)" />
        <path d={FOLD} fill={f.weave} />
        <path d="M35 1.6 L38.4 3.4 V5 L35 3.4 Z" fill="#000" opacity="0.18" />
        <path d={FACE} fill={f.cloth} />
        <g clipPath={`url(#${id}f)`}>
          {Array.from({ length: 14 }, (_, i) => (
            <path key={i} d={`M1 ${4.6 + i * 1.3}H36`} stroke={f.weave} strokeWidth="0.32" opacity="0.75" />
          ))}
          {Array.from({ length: 17 }, (_, i) => (
            <path key={`v${i}`} d={`M${2.2 + i * 2} 1V25`} stroke={f.weave} strokeWidth="0.25" opacity="0.35" />
          ))}
          <rect x="1" y="1.6" width="35" height="2" fill={f.weave} />
          <rect x="1" y="22.4" width="35" height="2" fill={f.weave} />
          <path d="M1 2.6H36M1 23.4H36" stroke={f.cloth} strokeWidth="0.35" opacity="0.7" />
          <rect x="33.6" y="1.6" width="1.4" height="22.8" fill="#000" opacity="0.12" />
        </g>
        <path d="M4.4 3.6 V22.4" stroke={thread} strokeWidth="1.15" strokeDasharray="1.5 1.05" strokeLinecap="round" opacity={Math.min(1, sew * 6)} />
        <path d={STITCH_PATH} stroke={f.ink} strokeWidth="0.75" opacity="0.7" mask={`url(#${id}s)`} strokeDasharray="1.8 1.3" fill="none" strokeLinecap="round" />
        <path d={TICK_PATH} fill="none" stroke={f.tick} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - tick} />
        {family === 'season' ? (
          <text x="25.6" y="16.6" textAnchor="middle" fontFamily="Poppins, sans-serif" fontWeight={900} fontSize="9.6" letterSpacing="-0.2" fill={f.ink}>
            S3
          </text>
        ) : (
          <g transform="translate(-1.6 0)">{SIGN[family](f.ink)}</g>
        )}
      </g>
    </svg>
  );
}
