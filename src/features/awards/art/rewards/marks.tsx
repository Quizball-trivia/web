'use client';

/**
 * Season 3 rewards v3 (proposal, docs/season3/COMPLETION-REWARDS-V3.md): the small hero rewards. Golden marks (one per
 * GOAT game, chip-sized beside the name), The Last Space frame, No. 00, Roll Call, Matchday Tape, Finish Tape and the
 * Badge End quilt. Flat colour, 2–3 tones, stitching as a dashed stroke, no glows.
 */

import { motion } from 'motion/react';
import { useId, type ReactNode } from 'react';
import type { GoatGame } from '@/features/awards/catalog';
import { cn } from '@/lib/utils';
import type { AvatarCustomization } from '@/types/game';
import { HoloSticker, WovenTitleLabel } from '../completion';
import { ALBUM_RED, At, CardSvg, CREAM, FrameBox, INK, STITCH, TEAL } from '../completion/shared';
import { WovenTag } from '../completion/WovenTag';

export const OCHRE = '#C9962E';
export const OCHRE_DEEP = '#8A6418';
const MARK_BG = '#13234F';

/* ── golden marks: ochre thread, 24 × 24 units ───────────────────────── */

const T = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };

const MARK: Record<GoatGame, ReactNode> = {
  'quiz-match': (
    <g {...T}>
      <rect x="3" y="5.5" width="18" height="13" rx="1" />
      <path d="M12 5.5 V18.5" />
      <circle cx="12" cy="12" r="2.8" />
    </g>
  ),
  'tic-tac-toe': (
    <g {...T}>
      <path d="M9 4 V20 M15 4 V20 M4 9 H20 M4 15 H20" strokeWidth="1.2" />
      <path d="M4.5 4.5 L19.5 19.5" strokeWidth="2.4" />
    </g>
  ),
  'darts-501': (
    <g {...T}>
      <circle cx="11" cy="13" r="8.5" />
      <circle cx="11" cy="13" r="6.6" strokeWidth="1" />
      <circle cx="11" cy="13" r="1.4" fill="currentColor" />
      <path d="M17 7 L22 2 M20.5 2 H22 V3.5" strokeWidth="1.6" />
    </g>
  ),
  tenable: (
    <g fill="currentColor">
      {Array.from({ length: 5 }, (_, i) => (
        <g key={i}>
          <rect x="3.5" y={3.6 + i * 3.6} width="7.5" height="2.6" rx="0.6" />
          <rect x="13" y={3.6 + i * 3.6} width="7.5" height="2.6" rx="0.6" />
        </g>
      ))}
    </g>
  ),
  'football-draft': (
    <g>
      <rect x="4.5" y="3" width="15" height="18" rx="1.2" {...T} />
      <g fill="currentColor">
        <circle cx="12" cy="6.5" r="1.1" />
        {[8, 12, 16].map((x) => <circle key={`m${x}`} cx={x} cy="11" r="1.1" />)}
        {[7.5, 10.5, 13.5, 16.5].map((x) => <circle key={`d${x}`} cx={x} cy="15.5" r="1.1" />)}
        <circle cx="12" cy="18.8" r="1.1" />
      </g>
    </g>
  ),
  'played-for-both': (
    <g {...T}>
      <path d="M2.5 8 L5 5.5 H8.5 L9.5 7 L10.5 5.5 V18 H4 V10 L2.5 10.5 Z" />
      <path d="M21.5 8 L19 5.5 H15.5 L14.5 7 L13.5 5.5 V18 H20 V10 L21.5 10.5 Z" />
      <path d="M10.5 12 H13.5" strokeWidth="2.2" />
    </g>
  ),
  minesweeper: (
    <g {...T}>
      <rect x="3.5" y="15" width="17" height="5.5" rx="1" />
      <path d="M9 15 V3.5" />
      <path d="M9 4 L17 7 L9 10 Z" fill="currentColor" />
    </g>
  ),
  'what-minute': (
    <g {...T}>
      <circle cx="12" cy="13" r="8.2" />
      <path d="M12 13 V7.5 M12 13 L15.6 15.2" />
      <path d="M10 2.6 H14" strokeWidth="2" />
    </g>
  ),
  'closest-wins': (
    <g {...T}>
      <path d="M2.5 18 H21.5" strokeWidth="1.2" />
      <path d="M9.5 6 V18 M14.5 6 V18" strokeWidth="2.4" />
      <path d="M10.6 11.5 H13.4" strokeWidth="1" strokeDasharray="1 0.9" />
    </g>
  ),
  'name-chain': (
    <g>
      <rect x="2.5" y="7" width="8.5" height="9" rx="1.4" {...T} />
      <rect x="13" y="7" width="8.5" height="9" rx="1.4" {...T} />
      <path d="M11 11.5 H13" {...T} strokeWidth="2.2" />
      <text x="6.75" y="14.3" textAnchor="middle" fontFamily="Poppins, sans-serif" fontWeight={900} fontSize="6.4" fill="currentColor">A</text>
      <text x="17.25" y="14.3" textAnchor="middle" fontFamily="Poppins, sans-serif" fontWeight={900} fontSize="6.4" fill="currentColor">Z</text>
    </g>
  ),
};

/** A game's golden mark in an SVG (24 units at x, y, scaled by s), in `color`. */
export function MarkGlyph({ game, x = 0, y = 0, s = 1, color = OCHRE }: { game: GoatGame; x?: number; y?: number; s?: number; color?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} style={{ color }}>
      {MARK[game]}
    </g>
  );
}

/** The golden mark as a chip beside your name: ochre thread on a navy patch with a stitched edge. */
export function GoldenMark({ game, className }: { game: GoatGame; className?: string }) {
  return (
    <svg viewBox="0 0 28 28" className={cn('inline-block size-6', className)} role="img" aria-label={`GOAT mark · ${game}`} data-golden-mark={game}>
      <rect x="1" y="1" width="26" height="26" rx="6" fill={MARK_BG} />
      <rect x="2.6" y="2.6" width="22.8" height="22.8" rx="4.6" stroke={OCHRE_DEEP} strokeWidth="0.8" {...STITCH} strokeDasharray="1.6 1.2" />
      <MarkGlyph game={game} x={4} y={4} s={0.833} />
    </svg>
  );
}

/* ── The Last Space: the only completion frame ───────────────────────── */

/** Its art box and woven tag, in card units (the same shape as FRAME_WINDOW / FRAME_TAG). */
export const LAST_SPACE_WINDOW = { x: 14, y: 14, w: 172, h: 174 } as const;
export const LAST_SPACE_TAG = { x: 12, y: 258, w: 44 } as const;

const MOUNT = '#F3EBD6';
const MOUNT_EDGE = '#DCCFAE';
const CORNER_RED = '#C9202B';
const CORNER_FOLD = '#8E1119';

/** A photo corner at a window corner (dx, dy: which way the legs run). */
function PhotoCorner({ x, y, dx, dy }: { x: number; y: number; dx: 1 | -1; dy: 1 | -1 }) {
  const s = 36;
  return (
    <g>
      <path d={`M${x - dx * 6} ${y - dy * 6} h${dx * s} L${x - dx * 6} ${y - dy * 6 + dy * s} Z`} fill={CORNER_RED} />
      <path d={`M${x - dx * 6 + dx * s * 0.72} ${y - dy * 6} L${x - dx * 6} ${y - dy * 6 + dy * s * 0.72}`} stroke={CORNER_FOLD} strokeWidth="1.4" />
    </g>
  );
}

/** The last sticker, crooked across the bottom-right window corner (card units); `count`: "108/108" printed. */
export function LastSticker({ count = true, only }: { count?: boolean; only?: 'count' }) {
  const w = LAST_SPACE_WINDOW;
  if (only === 'count') {
    return (
      <g transform={`rotate(-13 ${w.x + w.w - 6} ${w.y + w.h - 8})`}>
        <text x={w.x + w.w - 13} y={w.y + w.h + 12} textAnchor="middle" fontFamily="Poppins, sans-serif" fontWeight={900} fontSize="9.5" fill={INK}>
          108/108
        </text>
      </g>
    );
  }
  return (
    <g transform={`rotate(-13 ${w.x + w.w - 6} ${w.y + w.h - 8})`}>
      <rect x={w.x + w.w - 38} y={w.y + w.h - 46} width="50" height="64" rx="3" fill="#FFFFFF" stroke={INK} strokeOpacity="0.2" />
      <rect x={w.x + w.w - 34} y={w.y + w.h - 42} width="42" height="40" rx="1.5" fill={ALBUM_RED} />
      <circle cx={w.x + w.w - 13} cy={w.y + w.h - 28} r="7" fill="#F6DCD2" />
      <path d={`M${w.x + w.w - 25} ${w.y + w.h - 2} q12 -16 24 0 Z`} fill="#F6DCD2" />
      {count && (
        <text x={w.x + w.w - 13} y={w.y + w.h + 12} textAnchor="middle" fontFamily="Poppins, sans-serif" fontWeight={900} fontSize="9.5" fill={INK}>
          108/108
        </text>
      )}
    </g>
  );
}

export function LastSpaceFrame({ backdrop = true, tagProgress, sticker = true, className }: { backdrop?: boolean; tagProgress?: number; sticker?: boolean; className?: string }) {
  const w = LAST_SPACE_WINDOW;
  const t = LAST_SPACE_TAG;
  const mount = `M10 0 H190 Q200 0 200 10 V310 Q200 320 190 320 H10 Q0 320 0 310 V10 Q0 0 10 0 Z M${w.x} ${w.y} V${w.y + w.h} H${w.x + w.w} V${w.y} Z`;
  return (
    <FrameBox label="The Last Space frame" data="last-space" className={className}>
      <CardSvg>
        {backdrop && <rect x={w.x} y={w.y} width={w.w} height={w.h} fill="#1A2D52" />}
        <path d={mount} fill={MOUNT} fillRule="evenodd" />
        <rect x={w.x - 1.5} y={w.y - 1.5} width={w.w + 3} height={w.h + 3} fill="none" stroke={MOUNT_EDGE} strokeWidth="3" />
        <rect x="6" y="6" width="188" height="308" rx="6" stroke={MOUNT_EDGE} strokeWidth="1" {...STITCH} />
        <PhotoCorner x={w.x} y={w.y} dx={1} dy={1} />
        <PhotoCorner x={w.x + w.w} y={w.y} dx={-1} dy={1} />
        <PhotoCorner x={w.x} y={w.y + w.h} dx={1} dy={-1} />
        {sticker && <LastSticker />}
        <text x="188" y="306" textAnchor="end" fontFamily="Poppins, sans-serif" fontWeight={900} fontSize="8.5" letterSpacing="0.8" fill={ALBUM_RED}>
          THE LAST SPACE
        </text>
        <text x="188" y="313" textAnchor="end" fontFamily="Poppins, sans-serif" fontWeight={700} fontSize="4.4" letterSpacing="0.8" fill={INK} opacity="0.6">
          SHMANINI · S3
        </text>
      </CardSvg>
      <At x={t.x} y={t.y} w={t.w} h={(t.w * 26) / 40}>
        <WovenTag family="album" progress={tagProgress} className="block size-full" />
      </At>
    </FrameBox>
  );
}

/* ── No. 00: your holo sticker, a huge "00" and a peeling corner ─────── */

export function NoZeroZero({ look, name, className }: { look: AvatarCustomization; name: string; className?: string }) {
  return (
    <div className={cn('relative w-40', className)} style={{ containerType: 'inline-size' }} data-no-00>
      <HoloSticker look={look} name={name} tilt={-0.25} className="!w-full" />
      <span className="pointer-events-none absolute bottom-[19%] right-[4%] font-poppins text-[34cqw] font-black leading-none tracking-[-0.04em] text-white" style={{ WebkitTextStroke: '1.6cqw #111' }} aria-hidden>
        00
      </span>
      <svg viewBox="0 0 40 40" className="pointer-events-none absolute right-0 top-0 w-[30%]" aria-hidden>
        <path d="M40 0 V40 L0 0 Z" fill="#0B1220" opacity="0.001" />
        <path d="M0 0 H40 V40 Z" fill="#E9E4D8" />
        <path d="M0 0 L40 40 L6 34 Z" fill="#FFFFFF" stroke="#C9C2B0" strokeWidth="1" />
      </svg>
    </div>
  );
}

/* ── Roll Call: the woven name tape with a stack of coloured tapes stitched into each end ── */

const TAPES = ['#D7262E', '#0E9A97', '#E4B43C', '#2F5FD0', '#2B7A3D'];

function TapeStack({ side, animate }: { side: 'l' | 'r'; animate?: number }) {
  return (
    <span className="relative w-[1.5em] self-stretch" aria-hidden>
      {TAPES.map((c, i) => (
        <motion.span
          key={c}
          initial={animate === undefined ? false : { opacity: 0, y: '-1.4em' }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: (animate ?? 0) + i * 0.16 + (side === 'r' ? 0.08 : 0), type: 'spring', stiffness: 260, damping: 18 }}
          className="absolute h-[0.42em] w-[1.9em] rounded-[0.08em]"
          style={{
            backgroundColor: c,
            top: `${8 + i * 17}%`,
            ...(side === 'l' ? { right: `${-0.3 + (i % 2) * 0.2}em` } : { left: `${-0.3 + (i % 2) * 0.2}em` }),
            transform: `rotate(${(side === 'l' ? -1 : 1) * (i - 2) * 6}deg)`,
            boxShadow: 'inset 0 0 0 0.05em rgba(0,0,0,0.18)',
          }}
        />
      ))}
    </span>
  );
}

/** `animate`: the tapes stack in from above one by one, starting after that many seconds. */
export function RollCallLabel({ text, animate, className }: { text: string; animate?: number; className?: string }) {
  return (
    <span className={cn('inline-flex items-stretch font-poppins text-sm', className)} data-roll-call>
      <TapeStack side="l" animate={animate} />
      <span className="relative z-[1]">
        <WovenTitleLabel text={text} className="!text-[1em]" />
      </span>
      <TapeStack side="r" animate={animate} />
    </span>
  );
}

/* ── Matchday Tape: a broad teal band, one continuous white stitch, the seam closed ── */

function TapeArt() {
  return (
    <>
      <rect x="1" y="1" width="98" height="38" rx="5" fill={TEAL} />
      <rect x="82" y="1" width="17" height="38" rx="5" fill="#0B7F7C" />
      <path d="M1 7 H99 M1 33 H99" stroke="#0B7F7C" strokeWidth="2.4" />
      <path d="M5 20 H82" stroke="#FFFFFF" strokeWidth="2.4" strokeDasharray="3.2 1.6" strokeLinecap="round" />
      <path d="M86 6 V34" stroke="#FFFFFF" strokeWidth="2" strokeDasharray="2.4 1.6" strokeLinecap="round" />
    </>
  );
}

/** `animate`: a stitch runs round the band, then the seam end folds over and closes. */
export function MatchdayTape({ animate = false, className }: { animate?: boolean; className?: string }) {
  if (!animate) {
    return (
      <svg viewBox="0 0 100 40" className={className} role="img" aria-label="Matchday Tape" data-matchday-tape>
        <TapeArt />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 100 40" className={cn('overflow-visible', className)} role="img" aria-label="Matchday Tape" data-matchday-tape="sewing">
      <rect x="1" y="1" width="98" height="38" rx="5" fill={TEAL} />
      <path d="M1 7 H99 M1 33 H99" stroke="#0B7F7C" strokeWidth="2.4" />
      <motion.path d="M5 4.5 H95 V35.5 H5 Z" fill="none" stroke="#FFFFFF" strokeWidth="1.4" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.3, ease: 'linear', delay: 0.15 }} />
      <motion.path d="M5 20 H82" stroke="#FFFFFF" strokeWidth="2.4" strokeDasharray="3.2 1.6" strokeLinecap="round" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.45, duration: 0.2 }} />
      <motion.g initial={{ x: 30, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: 1.7, type: 'spring', stiffness: 300, damping: 22 }}>
        <rect x="82" y="1" width="17" height="38" rx="5" fill="#0B7F7C" />
        <motion.path d="M86 6 V34" stroke="#FFFFFF" strokeWidth="2" strokeDasharray="2.4 1.6" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 2.0, duration: 0.4 }} />
      </motion.g>
    </svg>
  );
}

/** The tape on the figure's upper arm (AvatarFullBody's upper-canvas units, the art's own raised arms). */
export function MatchdayTapeOnSleeve() {
  return (
    <svg viewBox="0 0 496 543" className="pointer-events-none absolute inset-x-0 top-0 w-full" aria-hidden data-matchday-sleeve>
      <g transform="rotate(-17 428 336)">
        <svg x={428 - 46} y={336 - 22} width="92" height="44" viewBox="0 0 100 40" preserveAspectRatio="none">
          <TapeArt />
        </svg>
      </g>
    </svg>
  );
}

/* ── Finish Tape: the ball with one broad checker stripe and a big 50; a short finish line on the turf ── */

function FinishBallArt() {
  const id = useId();
  return (
    <g>
      <defs>
        <clipPath id={id}>
          <circle cx="50" cy="50" r="46" />
        </clipPath>
      </defs>
      <circle cx="50" cy="50" r="46" fill={CREAM} />
      <g clipPath={`url(#${id})`}>
        <g transform="rotate(-24 50 50)">
          <rect x="-10" y="36" width="120" height="28" fill={CREAM} />
          {Array.from({ length: 2 }, (_, r) => Array.from({ length: 9 }, (_, c) => ((r + c) % 2 === 0 ? <rect key={`${r}${c}`} x={-10 + c * 14} y={36 + r * 14} width="14" height="14" fill={INK} /> : null)))}
        </g>
        <text x="50" y="35" textAnchor="middle" fontFamily="Poppins, sans-serif" fontWeight={900} fontSize="24" fill={INK} transform="rotate(-24 50 50)">50</text>
        <path d="M50 4 A46 46 0 0 1 50 96 A40 46 0 0 0 50 4 Z" fill={INK} opacity="0.1" />
      </g>
      <circle cx="50" cy="50" r="46" fill="none" stroke={INK} strokeWidth="2.6" />
    </g>
  );
}

/** The ball alone (100 × 100). */
export function FinishTapeBall({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} role="img" aria-label="Finish Tape ball" data-finish-tape>
      <FinishBallArt />
    </svg>
  );
}

/** The ball on the turf with its short checker line (160 × 110). */
export function FinishTapeOnTurf({ ball = true, className }: { ball?: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 160 110" className={className} role="img" aria-label="Finish Tape ball on the turf" data-finish-turf>
      <rect x="0" y="76" width="160" height="34" rx="6" fill="#3F9A4E" />
      <g transform="translate(18 92) skewX(-30)">
        {Array.from({ length: 2 }, (_, r) => Array.from({ length: 14 }, (_, c) => ((r + c) % 2 === 0 ? <rect key={`${r}${c}`} x={c * 9} y={r * 7} width="9" height="7" fill={INK} /> : <rect key={`${r}${c}`} x={c * 9} y={r * 7} width="9" height="7" fill={CREAM} />)))}
      </g>
      {ball && (
        <svg x="38" y="0" width="84" height="84" viewBox="0 0 100 100">
          <FinishBallArt />
        </svg>
      )}
    </svg>
  );
}

/* ── The Badge End: the lower stand lifts one quilt of the season's badge set, your 3 pins big at the centre ── */

const BADGE_TONES = ['#D7262E', '#0E9A97', '#E4B43C', '#2F5FD0', '#7D5BD6', '#2B7A3D', '#E46A2E', '#C2407A', '#F3EBD6'];
const rand = (i: number) => {
  const s = Math.sin(i * 12.9898) * 43758.5453;
  return s - Math.floor(s);
};

/**
 * A strip shaped like a lower stand (400 × 80, the near edge wider): lay it over a stadium's lower stand. Each tile is
 * a badge (a round or shield patch); the three in the middle are your pinned badges, enlarged.
 */
export function BadgeEndQuilt({ pins = ['#E4B43C', '#0E9A97', '#D7262E'], rows = 4, animate = false, className }: {
  pins?: readonly string[];
  /** Rows of seats (4: 400 × 80; 2: a thin strip, 400 × 44, for a lowest tier). */
  rows?: number;
  /** Each seat flips into its badge, left to right, then the three pins land. */
  animate?: boolean;
  className?: string;
}) {
  const tiles: ReactNode[] = [];
  const cols = 26;
  const H = 8 + rows * 18;
  const R = Math.min(22, H / 2 - 2) / 22;
  const edge = `M${rows * 9} 2 H${400 - rows * 9} L400 ${H - 2} H0 Z`;
  const flip = (c: number, r: number) => (animate ? { initial: { scaleY: 0 }, animate: { scaleY: 1 }, transition: { delay: 0.1 + c * 0.045 + r * 0.03, duration: 0.18 }, style: { transformBox: 'fill-box' as const, transformOrigin: 'center' } } : {});
  for (let r = 0; r < rows; r++) {
    const y = 6 + r * 18;
    const inset = (rows - r) * 9;
    const w = (400 - 2 * inset) / cols;
    for (let c = 0; c < cols; c++) {
      const x = inset + c * w;
      const k = r * cols + c;
      const tone = BADGE_TONES[Math.floor(rand(k) * BADGE_TONES.length)]!;
      const ink = tone === '#F3EBD6' ? INK : '#FFFFFF';
      tiles.push(
        <g key={k}>
          <rect x={x + 0.6} y={y} width={w - 1.2} height="16.4" rx="1.6" fill="#1B2B55" />
          <motion.g {...flip(c, r)}>
            {k % 3 === 0 ? (
              <path d={`M${x + w / 2} ${y + 2.4} l5 2 v4.4 q0 4.2 -5 6.2 q-5 -2 -5 -6.2 v-4.4 Z`} fill={tone} />
            ) : (
              <circle cx={x + w / 2} cy={y + 8.2} r="5.6" fill={tone} />
            )}
            <circle cx={x + w / 2} cy={y + 8.2} r="1.6" fill={ink} opacity="0.8" />
          </motion.g>
        </g>,
      );
    }
  }
  return (
    <svg viewBox={`0 0 400 ${H}`} className={cn('block', className)} role="img" aria-label="The Badge End quilt" data-badge-end>
      <path d={edge} fill="#0A1430" />
      {tiles}
      <path d={edge} stroke={CREAM} strokeOpacity="0.5" strokeWidth="1" {...STITCH} />
      {pins.map((c, i) => {
        const cx = 200 + (i - 1) * 42 * R;
        const cy = H / 2;
        return (
          <motion.g key={c} {...(animate ? { initial: { scale: 0, opacity: 0 }, animate: { scale: 1, opacity: 1 }, transition: { delay: 1.55 + i * 0.22, type: 'spring' as const, stiffness: 320, damping: 16 }, style: { transformBox: 'fill-box' as const, transformOrigin: 'center' } } : {})}>
            <circle cx={cx} cy={cy} r={22 * R} fill="#0A1430" />
            <circle cx={cx} cy={cy} r={19 * R} fill={c} stroke={CREAM} strokeWidth={3 * R} />
            <circle cx={cx} cy={cy} r={15.6 * R} stroke={CREAM} strokeWidth="1" {...STITCH} strokeDasharray="2 1.6" />
            <circle cx={cx} cy={cy} r={5 * R} fill={CREAM} />
          </motion.g>
        );
      })}
    </svg>
  );
}
