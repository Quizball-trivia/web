'use client';

/**
 * Completion art, shared parts (docs/season3/COMPLETION-AWARDS-DESIGN.md §1): cloth and paper, never metal. Flat
 * colour; stitching is a dashed stroke. Every frame is drawn in card units (200 × 320) and fills its box.
 */

import type { ReactNode } from 'react';
import type { GoatGame } from '@/features/awards/catalog';
import { AvatarFullBody } from '@/features/zone-match/AvatarFullBody';
import { FULL_H, FULL_W } from '@/features/zone-match/zoneMatch.fullBody';
import { cn } from '@/lib/utils';
import type { AvatarCustomization } from '@/types/game';

export const CARD_W = 200;
export const CARD_H = 320;

export const INK = '#0B1220';
export const CREAM = '#F3EBD6';
/** The album's red (Shmanini). */
export const ALBUM_RED = '#D7262E';
export const TEAL = '#0E9A97';

/**
 * Where things stand on every completion frame, in card units. The same as HonourCard's `tier` layout (figure box
 * 28–184, tier name from 190, RP under it), so a frame passed as `frameOverride` lines up with the figure and rank
 * text. `window`: the art box the figure stands in (its feet on the bottom edge); `plate`: the nameplate behind the
 * tier name and RP; `tag`: the woven family tag at the bottom-left.
 */
export const COMPLETION_LAYOUT = {
  top: 28,
  h: 156,
  text: 190,
  name: 12,
  rp: 9,
  window: { x: 14, y: 14, w: 172, h: 174 },
  plate: { x: 28, y: 188, w: 144, h: 53 },
  tag: { x: 12, y: 256, w: 48 },
} as const;

export type CompletionFrameId = 'album' | 'sash' | 'ten' | 'cabinet' | 'white' | 'finisher';

/** Each frame's sewn tag, in card units (the unlock's flying tag lands exactly there). */
export const FRAME_TAG: Record<CompletionFrameId, { x: number; y: number; w: number }> = {
  album: { x: 15, y: 254, w: 48 },
  sash: { x: 12, y: 256, w: 48 },
  ten: { x: 12, y: 256, w: 48 },
  cabinet: { x: 11, y: 252, w: 48 },
  white: { x: 13.6, y: 257.2, w: 22.4 },
  finisher: { x: 12, y: 256, w: 48 },
};

/** A stitch: a dashed stroke on a path. */
export const STITCH = { strokeDasharray: '3.2 2.4', strokeLinecap: 'round' as const, fill: 'none' };

/** The frame's own box: fills the card, never draws outside it. */
export function FrameBox({ children, label, data, className }: { children: ReactNode; label: string; data: string; className?: string }) {
  return (
    <div className={cn('pointer-events-none absolute inset-0 @container', className)} role="img" aria-label={label} {...{ [`data-completion-frame`]: data }}>
      {children}
    </div>
  );
}

/** Card-unit SVG that fills the frame box. */
export function CardSvg({ children }: { children: ReactNode }) {
  return (
    <svg viewBox={`0 0 ${CARD_W} ${CARD_H}`} preserveAspectRatio="none" className="absolute inset-0 size-full" aria-hidden>
      {children}
    </svg>
  );
}

/** Something positioned in card units (HTML over the SVG: badges, the tag). */
export function At({ x, y, w, h, children, className }: { x: number; y: number; w: number; h?: number; children: ReactNode; className?: string }) {
  return (
    <div
      className={cn('absolute', className)}
      style={{ left: `${(x / CARD_W) * 100}%`, top: `${(y / CARD_H) * 100}%`, width: `${(w / CARD_W) * 100}%`, height: h === undefined ? undefined : `${(h / CARD_H) * 100}%` }}
    >
      {children}
    </div>
  );
}

/**
 * The ten golden items as flat glyphs (24 × 24, currentColor): one per GOAT game. Simple shapes that read at 10 px.
 */
const GLYPH: Record<GoatGame, ReactNode> = {
  'quiz-match': (
    <>
      <circle cx="10" cy="14" r="6" fill="currentColor" />
      <rect x="10" y="8" width="11" height="5" rx="1.5" fill="currentColor" />
      <circle cx="10" cy="14" r="2" fill="var(--glyph-bg, transparent)" />
    </>
  ),
  'tic-tac-toe': <path d="M9 3v18M15 3v18M3 9h18M3 15h18" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" fill="none" />,
  'darts-501': (
    <>
      <path d="M5 19 L15 9" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M14 10 L19 3 L21 5 Z M14 10 L21 5 L22 8 Z" fill="currentColor" />
      <path d="M14 10 L16 2 L19 3 Z" fill="currentColor" />
      <path d="M3 21 L6 18" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </>
  ),
  tenable: (
    <>
      <rect x="4" y="3" width="16" height="18" rx="2" fill="currentColor" />
      <path d="M7 8h10M7 12h10M7 16h10" stroke="var(--glyph-bg, #fff)" strokeWidth="1.8" strokeLinecap="round" />
    </>
  ),
  'football-draft': (
    <>
      <rect x="6" y="3" width="14" height="18" rx="1.5" fill="currentColor" />
      <path d="M3.5 7h4M3.5 12h4M3.5 17h4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path d="M10 9h7M10 13h7" stroke="var(--glyph-bg, #fff)" strokeWidth="1.6" strokeLinecap="round" />
    </>
  ),
  'played-for-both': (
    <>
      <path d="M3 5 L10 3 L17 5 V11 C17 15 14 18 10 20 C6 18 3 15 3 11 Z" fill="currentColor" opacity="0.55" />
      <path d="M8 7 L15 5 L22 7 V13 C22 17 19 20 15 22 C11 20 8 17 8 13 Z" fill="currentColor" />
    </>
  ),
  minesweeper: (
    <>
      <path d="M7 3 V21" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M8 3.5 L20 8 L8 12.5 Z" fill="currentColor" />
      <path d="M4 21h8" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
    </>
  ),
  'what-minute': (
    <>
      <circle cx="12" cy="14" r="8" fill="none" stroke="currentColor" strokeWidth="2.6" />
      <rect x="10" y="2" width="4" height="3.5" rx="1" fill="currentColor" />
      <path d="M12 14 L12 9.5 M12 14 L15 15.5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    </>
  ),
  'closest-wins': (
    <>
      <path d="M2 16 H22 V21 H2 Z" fill="currentColor" />
      <path d="M6 16v2.6M10 16v1.6M14 16v2.6M18 16v1.6" stroke="var(--glyph-bg, #fff)" strokeWidth="1.2" />
      <path d="M8 3 L8 12 M16 3 L16 12" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M8.5 7.5 H15.5 M8.5 7.5 L11 5.4 M8.5 7.5 L11 9.6 M15.5 7.5 L13 5.4 M15.5 7.5 L13 9.6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" fill="none" />
    </>
  ),
  'name-chain': (
    <>
      <rect x="2.5" y="8" width="11" height="8" rx="4" fill="none" stroke="currentColor" strokeWidth="2.6" transform="rotate(-30 8 12)" />
      <rect x="10.5" y="8" width="11" height="8" rx="4" fill="none" stroke="currentColor" strokeWidth="2.6" transform="rotate(-30 16 12)" />
    </>
  ),
};

/** A golden item's glyph inside an SVG (24 units square at x, y, scaled by s). */
export function ItemGlyph({ game, x = 0, y = 0, s = 1, color, bg }: { game: GoatGame; x?: number; y?: number; s?: number; color: string; bg?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} style={{ color, ['--glyph-bg' as string]: bg ?? 'transparent' }}>
      {GLYPH[game]}
    </g>
  );
}

/** The glyph on its own (an icon). */
export function ItemIcon({ game, color = 'currentColor', bg, className }: { game: GoatGame; color?: string; bg?: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <ItemGlyph game={game} color={color} bg={bg} />
    </svg>
  );
}

/** Long tier names step down so they stay on one line (as HonourCard does). */
function nameSize(label: string, base: number) {
  const k = label.length <= 7 ? 1 : label.length <= 10 ? 0.86 : label.length <= 12 ? 0.76 : 0.66;
  return `${(base * k).toFixed(2)}cqw`;
}

/**
 * A completion card for previews and for callers that cannot use HonourCard's `frameOverride` yet: the frame, the
 * full-body figure in the frame's window, the tier name and RP. HonourCard with `frameOverride={<AlbumFrame />}` is
 * the same picture plus flag, crest and held trophy.
 */
export function CompletionCard({ frame, look, tierLabel, rpLabel, figure, scene, className }: {
  frame: ReactNode;
  /**
   * A scene behind the frame (a stadium): it shows through the window when the frame has `backdrop={false}`. HonourCard
   * callers do the same with `frameOverride={<>{scene}<AlbumFrame backdrop={false} /></>}`.
   */
  scene?: ReactNode;
  look: AvatarCustomization;
  tierLabel: string;
  rpLabel?: string;
  /** Replaces the default standing figure (a statue, a figure in a band). */
  figure?: ReactNode;
  className?: string;
}) {
  const L = COMPLETION_LAYOUT;
  const w = (L.h * FULL_W) / FULL_H;
  return (
    <div className={cn('@container relative aspect-[200/320] w-[150px] shrink-0 select-none', className)} data-completion-card>
      {scene && <div className="absolute inset-0 overflow-hidden rounded-[5cqw]">{scene}</div>}
      {frame}
      <div className="absolute" style={{ left: `${((100 - w / 2) / 2).toFixed(3)}%`, width: `${((w / 200) * 100).toFixed(3)}%`, top: `${((L.top / 320) * 100).toFixed(3)}%` }} data-card-figure>
        {figure ?? <AvatarFullBody customization={look} className="w-full" />}
      </div>
      <div className="absolute inset-x-0 flex flex-col items-center text-center" style={{ top: `${((L.text / 320) * 100).toFixed(3)}%` }}>
        <div className="max-w-[78%] whitespace-nowrap font-poppins font-semibold uppercase leading-none text-white [text-shadow:0_1.2cqw_0_rgba(0,0,0,0.3)]" style={{ fontSize: nameSize(tierLabel, L.name) }}>
          {tierLabel}
        </div>
        {rpLabel && (
          <div className="mt-[1.6cqw] font-poppins font-semibold uppercase tabular-nums leading-none text-brand-yellow [text-shadow:0_1.2cqw_0_rgba(0,0,0,0.3)]" style={{ fontSize: `${L.rp}cqw` }}>
            {rpLabel}
          </div>
        )}
      </div>
    </div>
  );
}
