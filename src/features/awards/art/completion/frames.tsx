'use client';

/**
 * The completion frames (COMPLETION-AWARDS-DESIGN §2), drawn like finished trading cards in cloth and paper: each has
 * its own outline and material, an art box the figure stands in (a stitched or printed edge), a nameplate in the
 * frame's material behind the tier name and RP, a printed award name, and the woven family tag at the bottom-left.
 * No metal medallion, no stars. Flat colour in 2–3 tones; stitching is a dashed stroke.
 *
 * Layout: COMPLETION_LAYOUT (the tier card's), so each plugs into HonourCard as `frameOverride={<AlbumFrame />}`.
 * `backdrop={false}` leaves the art box clear for a scene drawn behind the frame (CompletionCard `scene`, or
 * `frameOverride={<>{scene}<AlbumFrame backdrop={false} /></>}`).
 */

import { motion } from 'motion/react';
import { useId, type ReactNode } from 'react';
import { GOAT_GAMES, type GoatGame } from '@/features/awards/catalog';
import { At, CardSvg, CREAM, FRAME_TAG, FrameBox, ItemGlyph, STITCH, type CompletionFrameId } from './shared';
import { TAG_FAMILIES, WovenTag, type TagFamily } from './WovenTag';

export interface CompletionFrameProps {
  /** The woven tag's draw-on (0–1) for the unlock beat; undefined: sewn. */
  tagProgress?: number;
  /** false: the art box is left clear, for a scene drawn behind the frame. Default true (the frame's own backdrop). */
  backdrop?: boolean;
  className?: string;
}

/** Each frame's art box (its bounding box, card units): where a scene shows through with `backdrop={false}`. */
export const FRAME_WINDOW: Record<CompletionFrameId, { x: number; y: number; w: number; h: number }> = {
  album: { x: 14, y: 14, w: 172, h: 174 },
  sash: { x: 14, y: 14, w: 172, h: 174 },
  ten: { x: 40, y: 14, w: 120, h: 174 },
  cabinet: { x: 18, y: 22, w: 164, h: 159 },
  white: { x: 14, y: 14, w: 172, h: 174 },
  finisher: { x: 14, y: 24, w: 172, h: 164 },
};

const FONT = 'Poppins, sans-serif';

function Tag({ frame, family = 'season', progress }: { frame: CompletionFrameId; family?: TagFamily; progress?: number }) {
  const t = FRAME_TAG[frame];
  return (
    <At x={t.x} y={t.y} w={t.w} h={(t.w * 26) / 40}>
      <WovenTag family={family} progress={progress} className="block size-full" />
    </At>
  );
}

/** A mask that keeps everything but the art box (the frame's body when `backdrop` is off). */
function CutMask({ id, children }: { id: string; children: ReactNode }) {
  return (
    <mask id={id} maskUnits="userSpaceOnUse">
      <rect x="-10" y="-10" width="220" height="340" fill="#fff" />
      <g fill="#000">{children}</g>
    </mask>
  );
}

/** The printed award name: a bold line and a small line under it. */
function Printed({ x, y, anchor = 'end', title, sub, color, size = 9 }: { x: number; y: number; anchor?: 'start' | 'middle' | 'end'; title: string; sub: string; color: string; size?: number }) {
  return (
    <g fill={color} fontFamily={FONT} textAnchor={anchor}>
      <text x={x} y={y} fontWeight={900} fontSize={size} letterSpacing="0.6">
        {title}
      </text>
      <text x={x} y={y + 7.6} fontWeight={700} fontSize="4.4" letterSpacing="0.7" opacity="0.72">
        {sub}
      </text>
    </g>
  );
}

/* ── Album (Collector): a perforated stamp of cream paper, a red album page full of stickers, a woven label. ── */

const PAPER = '#F4ECD8';
const PAPER_DOT = '#E2D4B2';
const PAGE = '#C9202B';
const PAGE_DEEP = '#9E141E';
const PAGE_INK = '#4E0A0F';
const LABEL = '#7A1018';
const LABEL_DEEP = '#560A10';
const CORNER = '#FBF4E2';
const CORNER_SHADE = '#D6C49B';
const STICKER_EDGE = '#F7ECD8';
const STICKER_PALE = '#F6DCD2';

/** Flat sticker pictures (a 40 × 36 box), one colour on the picture. */
const SILHOUETTES: ((bg: string) => ReactNode)[] = [
  () => (
    <>
      <circle cx="20" cy="11" r="5.4" />
      <path d="M9 36 Q10 19 20 18 Q30 19 31 36 Z" />
    </>
  ),
  (bg) => (
    <>
      <circle cx="20" cy="19" r="11.5" />
      <path d="M20 13 L25.5 17 L23.4 23.4 L16.6 23.4 L14.5 17 Z" fill={bg} />
    </>
  ),
  () => <path d="M5 27 V13 Q5 10 8 10 H17 L19.5 19.5 L31.5 21.5 Q36 22.4 36 27 V29.5 H5 Z M8 29.5 h3 v3 h-3 Z M27 29.5 h3 v3 h-3 Z" />,
  (bg) => (
    <>
      <path d="M20 4 L32.5 8.5 V18.5 Q32.5 28 20 33 Q7.5 28 7.5 18.5 V8.5 Z" />
      <path d="M20 9 V28 M12 17 H28" stroke={bg} strokeWidth="2.2" />
    </>
  ),
  () => (
    <>
      <path d="M3 31 Q3 17 20 15 Q37 17 37 31 Z" />
      <path d="M8 15 V5 M32 15 V5" stroke="currentColor" strokeWidth="1.6" />
      <rect x="5.5" y="3" width="5" height="3" />
      <rect x="29.5" y="3" width="5" height="3" />
    </>
  ),
  () => <path d="M12.5 7 L17 5 Q20 8.5 23 5 L27.5 7 L34.5 13 L30.5 17.5 L28 15.5 V32 H12 V15.5 L9.5 17.5 L5.5 13 Z" />,
  () => (
    <>
      <rect x="11" y="4" width="2.4" height="29" />
      <path d="M13.4 5 L31 10.5 L13.4 16 Z" />
    </>
  ),
  () => <path d="M5 31 V9 H35 V31 H32 V12 H8 V31 Z M10 14 H30 M10 19 H30 M10 24 H30 M14 12 V31 M20 12 V31 M26 12 V31" stroke="currentColor" strokeWidth="1" />,
  () => (
    <text x="20" y="28" textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize="22">
      10
    </text>
  ),
];

function MiniSticker({ x, y, w, h, k }: { x: number; y: number; w: number; h: number; k: number }) {
  const pic = k % 2 === 0 ? '#E3434E' : PAGE_DEEP;
  const ph = h * 0.7;
  return (
    <g>
      <rect x={x + 0.7} y={y + 0.9} width={w} height={h} rx="2.4" fill={PAGE_INK} opacity="0.35" />
      <rect x={x} y={y} width={w} height={h} rx="2.4" fill={STICKER_EDGE} />
      <rect x={x + 2} y={y + 2} width={w - 4} height={ph} rx="1.2" fill={pic} />
      <g transform={`translate(${x + 2} ${y + 2 + (ph - 36 * ((w - 4) / 40)) / 2}) scale(${(w - 4) / 40})`} fill={STICKER_PALE} color={STICKER_PALE} opacity="0.92">
        {SILHOUETTES[k % SILHOUETTES.length]!(pic)}
      </g>
      <rect x={x + 3.3} y={y + 3.3} width="8" height="3.6" rx="0.8" fill={STICKER_EDGE} />
      <rect x={x + 2} y={y + 3 + ph} width={w - 4} height={h - ph - 5} rx="1" fill={PAGE_INK} />
      <rect x={x + 4.5} y={y + 3 + ph + (h - ph - 5) / 2 - 0.9} width={(w - 4) * 0.5} height="1.8" rx="0.9" fill={STICKER_EDGE} opacity="0.75" />
    </g>
  );
}

export function AlbumFrame({ tagProgress, backdrop = true, className }: CompletionFrameProps) {
  const id = useId();
  const W = FRAME_WINDOW.album;
  const holes: ReactNode[] = [];
  for (let x = 4; x <= 196; x += 8) holes.push(<circle key={`t${x}`} cx={x} cy={0} r="2.7" />, <circle key={`b${x}`} cx={x} cy={320} r="2.7" />);
  for (let y = 4; y <= 316; y += 8) holes.push(<circle key={`l${y}`} cx={0} cy={y} r="2.7" />, <circle key={`r${y}`} cx={200} cy={y} r="2.7" />);
  const [gx, gy, gw, gh, gap] = [W.x + 4, W.y + 4, W.w - 8, W.h - 8, 5];
  const cw = (gw - 2 * gap) / 3;
  const ch = (gh - 2 * gap) / 3;
  const sw = cw * 0.8;
  const corner = (cx: number, cy: number, dx: number, dy: number) => (
    <g key={`${cx}-${cy}`}>
      <path d={`M${cx} ${cy} h${dx * 17} L${cx} ${cy + dy * 17} Z`} fill={CORNER} />
      <path d={`M${cx + dx * 17} ${cy} L${cx} ${cy + dy * 17}`} stroke={CORNER_SHADE} strokeWidth="1.5" />
      <path d={`M${cx + dx * 3} ${cy + dy * 3} h${dx * 9} M${cx + dx * 3} ${cy + dy * 3} v${dy * 9}`} stroke={CORNER_SHADE} strokeWidth="0.6" />
    </g>
  );
  return (
    <FrameBox label="Album frame" data="album" className={className}>
      <CardSvg>
        <defs>
          <pattern id={`${id}d`} width="4" height="4" patternUnits="userSpaceOnUse">
            <circle cx="1" cy="1" r="0.42" fill={PAPER_DOT} />
            <circle cx="3" cy="3" r="0.3" fill={PAPER_DOT} />
          </pattern>
          <mask id={`${id}p`} maskUnits="userSpaceOnUse">
            <rect width="200" height="320" fill="#fff" />
            <g fill="#000">
              {holes}
              {!backdrop && <rect x={W.x} y={W.y} width={W.w} height={W.h} />}
            </g>
          </mask>
        </defs>
        <g mask={`url(#${id}p)`}>
          <rect width="200" height="320" fill={PAPER} />
          <rect width="200" height="320" fill={`url(#${id}d)`} />
          <rect x="7.4" y="7.4" width="185.2" height="305.2" fill="none" stroke="#D3BF92" strokeWidth="0.7" />
          <rect x="9.6" y="9.6" width="180.8" height="300.8" fill="none" stroke={PAGE} strokeWidth="0.55" />
          <rect x="12" y="12" width="176" height="296" rx="1.5" fill={PAGE} />
          <path d="M12 244 H188 V308 H12 Z" fill={PAGE_DEEP} opacity="0.35" />
          <path d="M18 247.5 H182" stroke={CREAM} strokeWidth="0.6" opacity="0.45" {...STITCH} strokeDasharray="1.6 1.4" />
          {backdrop &&
            [0, 1, 2].flatMap((r) =>
              [0, 1, 2].map((c) => <MiniSticker key={`${r}${c}`} x={gx + c * (cw + gap) + (cw - sw) / 2} y={gy + r * (ch + gap)} w={sw} h={ch} k={r * 3 + c} />),
            )}
        </g>
        <rect x={W.x} y={W.y} width={W.w} height="1.8" fill="#000" opacity="0.2" />
        <rect x={W.x} y={W.y} width="1.6" height={W.h} fill="#000" opacity="0.14" />
        <rect x={W.x} y={W.y} width={W.w} height={W.h} fill="none" stroke={CREAM} strokeWidth="0.9" opacity="0.9" />
        {corner(W.x, W.y, 1, 1)}
        {corner(W.x + W.w, W.y, -1, 1)}
        {corner(W.x, W.y + W.h, 1, -1)}
        {corner(W.x + W.w, W.y + W.h, -1, -1)}
        <g>
          <path d="M24 191.5 L28 188 V241 L24 237.5 Z M176 191.5 L172 188 V241 L176 237.5 Z" fill={LABEL_DEEP} />
          <rect x="29.2" y="189.6" width="144" height="53" fill="#000" opacity="0.25" />
          <rect x="28" y="188" width="144" height="53" rx="0.8" fill={LABEL} />
          {Array.from({ length: 24 }, (_, i) => (
            <path key={i} d={`M28 ${192 + i * 1.9}H172`} stroke="#000" strokeWidth="0.4" opacity="0.13" />
          ))}
          <rect x="28" y="188" width="144" height="3" fill={LABEL_DEEP} />
          <rect x="28" y="238" width="144" height="3" fill={LABEL_DEEP} />
          <path d="M28 189.5H172M28 239.5H172" stroke={CREAM} strokeWidth="0.45" opacity="0.5" />
          <path d="M32 192 V237 M168 192 V237" stroke={CREAM} strokeWidth="0.95" opacity="0.85" {...STITCH} strokeDasharray="1.8 1.4" />
          <path d="M35 194 H165 M35 235 H165" stroke={CREAM} strokeWidth="0.6" opacity="0.4" {...STITCH} strokeDasharray="1.6 1.4" />
        </g>
        <Printed x={183} y={268} title="COLLECTOR" sub="SHMANINI ALBUM · 108/108" color={CREAM} />
        {Array.from({ length: 12 }, (_, i) => (
          <rect key={i} x={110.6 + i * 6.2} y="282" width="4.4" height="5.4" rx="0.7" fill={CREAM} opacity="0.9" />
        ))}
      </CardSvg>
      <Tag frame="album" progress={tagProgress} />
    </FrameBox>
  );
}

/* ── Sash (Treble): a shirt with a ribbed V-neck tipped in your 3 GOAT colours, piping round the art box in them, and
   a sash across the bottom corner carrying the three games. ── */

export interface SashBand {
  /** The game's colour. */
  color: string;
  game: GoatGame;
}

const SHIRT = '#2A2F38';
const SHIRT_SIDE = '#22262D';
const SHIRT_RIB = '#313742';
const SHIRT_INSIDE = '#1C2027';
const COLLAR = '#EFE9DB';
const COLLAR_RIB = '#D2C8B1';
const SHIRT_PATH = 'M10 0 H70 L100 28 L130 0 H190 Q200 0 200 10 V310 Q200 320 190 320 H10 Q0 320 0 310 V10 Q0 0 10 0 Z';

/** A point on the collar's left arm: `f` 0 = inner edge … 1 = the V cut, `s` 0 = shoulder … 1 = the V's point. */
const collarAt = (f: number, s: number): [number, number] => {
  const inner = [60 + 40 * s, 38 * s];
  const outer = [70 + 30 * s, 28 * s];
  return [inner[0]! + f * (outer[0]! - inner[0]!), inner[1]! + f * (outer[1]! - inner[1]!)];
};
const vLine = (f: number) => {
  const [a, b] = [collarAt(f, 0), collarAt(f, 1)];
  return `M${a[0].toFixed(2)} ${a[1].toFixed(2)} L${b[0].toFixed(2)} ${b[1].toFixed(2)} L${(200 - a[0]).toFixed(2)} ${a[1].toFixed(2)}`;
};
/** The sash's bands lie between the lines x + y = c (the bottom-right corner). */
export const SASH_C: readonly number[] = [402, 426, 450, 474];
const diag = (a: number, b: number) => `M${a - 400} 400 L${a + 400} -400 L${b + 400} -400 L${b - 400} 400 Z`;

export function SashFrame({ bands, tagProgress, backdrop = true, className }: CompletionFrameProps & { bands: readonly [SashBand, SashBand, SashBand] }) {
  const id = useId();
  const W = FRAME_WINDOW.sash;
  const ribs: string[] = [];
  for (let s = 0.03; s < 1; s += 0.055) {
    const [a, b] = [collarAt(0.42, s), collarAt(1, s)];
    ribs.push(`M${a[0].toFixed(2)} ${a[1].toFixed(2)} L${b[0].toFixed(2)} ${b[1].toFixed(2)}`, `M${(200 - a[0]).toFixed(2)} ${a[1].toFixed(2)} L${(200 - b[0]).toFixed(2)} ${b[1].toFixed(2)}`);
  }
  return (
    <FrameBox label={`Sash frame: ${bands.map((b) => GOAT_GAMES.find((g) => g.id === b.game)?.name ?? b.game).join(', ')}`} data="sash" className={className}>
      <CardSvg>
        <defs>
          <clipPath id={`${id}c`}>
            <path d={SHIRT_PATH} />
          </clipPath>
          <pattern id={`${id}k`} width="3" height="6" patternUnits="userSpaceOnUse">
            <rect width="1.1" height="6" fill={SHIRT_RIB} />
          </pattern>
          <pattern id={`${id}j`} width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="3.2" height="7" fill="#20252C" />
          </pattern>
          <CutMask id={`${id}m`}>{!backdrop && <rect x={W.x} y={W.y} width={W.w} height={W.h} rx="3" />}</CutMask>
        </defs>
        <g clipPath={`url(#${id}c)`}>
          <g mask={`url(#${id}m)`}>
            <rect width="200" height="320" fill={SHIRT} />
            <rect width="200" height="320" fill={`url(#${id}k)`} />
            <rect width="9" height="320" fill={SHIRT_SIDE} />
            <rect x="191" width="9" height="320" fill={SHIRT_SIDE} />
            <path d="M9.5 46 V312 M190.5 46 V312" stroke="#4A5160" strokeWidth="0.8" {...STITCH} strokeDasharray="2 1.6" />
            {bands.map((b, i) => (
              <path key={i} d={diag(SASH_C[i]!, SASH_C[i + 1]!)} fill={b.color} />
            ))}
            <path d={diag(SASH_C[0]! - 3, SASH_C[0]!)} fill="#000" opacity="0.28" />
            <path d={`M${SASH_C[0]! + 1.6 - 400} 400 L${SASH_C[0]! + 1.6 + 400} -400 M${SASH_C[3]! - 1.6 - 400} 400 L${SASH_C[3]! - 1.6 + 400} -400`} stroke="#fff" strokeWidth="0.8" opacity="0.6" {...STITCH} strokeDasharray="2 1.6" />
            <path d="M6 313.5 H194" stroke="#4A5160" strokeWidth="0.8" {...STITCH} strokeDasharray="2 1.6" />
          </g>
          {backdrop && (
            <>
              <rect x={W.x} y={W.y} width={W.w} height={W.h} rx="3" fill={SHIRT_INSIDE} />
              <rect x={W.x} y={W.y} width={W.w} height={W.h} rx="3" fill={`url(#${id}j)`} />
            </>
          )}
          <rect x={W.x} y={W.y} width={W.w} height="2" fill="#000" opacity="0.25" />
          {bands
            .map((b, i) => ({ b, o: 5.6 - i * 2.1 }))
            .map(({ b, o }) => (
              <rect key={o} x={W.x - o} y={W.y - o} width={W.w + 2 * o} height={W.h + 2 * o} rx={3 + o} fill="none" stroke={b.color} strokeWidth="2.2" />
            ))}
          <rect x={W.x - 8} y={W.y - 8} width={W.w + 16} height={W.h + 16} rx="10" stroke={COLLAR} strokeWidth="0.7" opacity="0.5" {...STITCH} strokeDasharray="2 1.6" />
          <path d={vLine(-0.25)} stroke="#000" strokeWidth="2.4" opacity="0.3" fill="none" />
          <path d="M70 0 L100 28 L130 0 H140 L100 38 L60 0 Z" fill={COLLAR} />
          <path d={ribs.join(' ')} stroke={COLLAR_RIB} strokeWidth="0.7" />
          {bands.map((b, i) => (
            <path key={i} d={vLine(0.1 + i * 0.11)} stroke={b.color} strokeWidth="1.05" fill="none" />
          ))}
          <path d={vLine(-0.32)} stroke={COLLAR} strokeWidth="0.75" opacity="0.6" {...STITCH} strokeDasharray="1.8 1.4" />
        </g>
        <g>
          <path d="M24 191.5 L28 188 V241 L24 237.5 Z M176 191.5 L172 188 V241 L176 237.5 Z" fill="#0E1013" />
          <rect x="29.2" y="189.6" width="144" height="53" fill="#000" opacity="0.3" />
          <rect x="28" y="188" width="144" height="53" rx="0.8" fill="#17191E" />
          {Array.from({ length: 24 }, (_, i) => (
            <path key={i} d={`M28 ${192 + i * 1.9}H172`} stroke="#fff" strokeWidth="0.35" opacity="0.04" />
          ))}
          {bands.map((b, i) => (
            <path key={i} d={`M28 ${189.4 + i * 1.5}H172 M28 ${239.6 - i * 1.5}H172`} stroke={b.color} strokeWidth="1.1" />
          ))}
          <path d="M32 194 V235 M168 194 V235" stroke={COLLAR} strokeWidth="0.9" opacity="0.75" {...STITCH} strokeDasharray="1.8 1.4" />
        </g>
        {bands.map((b, i) => {
          const c = (SASH_C[i]! + SASH_C[i + 1]!) / 2;
          const [cx, cy] = [(c - 100) / 2, (c + 100) / 2];
          return (
            <g key={i}>
              <circle cx={cx + 0.6} cy={cy + 0.8} r="7.8" fill="#000" opacity="0.25" />
              <circle cx={cx} cy={cy} r="7.8" fill={COLLAR} />
              <ItemGlyph game={b.game} x={cx - 6.6} y={cy - 6.6} s={0.55} color={b.color} bg={COLLAR} />
            </g>
          );
        })}
        <Printed x={66} y={270} anchor="start" title="TREBLE" sub="3 × GOAT · SEASON 3" color={COLLAR} />
      </CardSvg>
      <Tag frame="sash" progress={tagProgress} />
    </FrameBox>
  );
}

/* ── Ten (Grand Slam): navy twill, ten embroidered golden patches flanking the art box, an embroidered nameplate and a
   postmark with the completion date. ── */

const NAVY = '#0E1C40';
const NAVY_DEEP = '#0A1533';
const NAVY_TWILL = '#13244E';
const NAVY_LIGHT = '#22376A';
const GOLD = '#E2B13C';
const GOLD_DEEP = '#A57816';
const GOLD_LIGHT = '#F3D27A';
const GOLD_INK = '#F1CB70';
const PATCH = 26;
const PATCH_YS = [14, 51, 88, 125, 162];

function Patch({ x, y, game, thread }: { x: number; y: number; game: GoatGame; thread: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x="0.8" y="1.1" width={PATCH} height={PATCH} rx="5.5" fill="#000" opacity="0.35" />
      <rect width={PATCH} height={PATCH} rx="5.5" fill={GOLD_DEEP} />
      <rect x="1.3" y="1.3" width={PATCH - 2.6} height={PATCH - 2.6} rx="4.4" fill="none" stroke={GOLD_LIGHT} strokeWidth="1.1" strokeDasharray="0.7 0.7" opacity="0.85" />
      <rect x="3" y="3" width={PATCH - 6} height={PATCH - 6} rx="3" fill={GOLD} />
      <rect x="3" y="3" width={PATCH - 6} height={PATCH - 6} rx="3" fill={`url(#${thread})`} />
      <ItemGlyph game={game} x={5.6 + 0.8} y={5.6 + 0.8} s={0.62} color={GOLD_DEEP} bg={GOLD} />
      <ItemGlyph game={game} x={5.6} y={5.6} s={0.62} color={NAVY} bg={GOLD} />
    </g>
  );
}

export function TenFrame({ date, filled, stamped, tagProgress, backdrop = true, className }: CompletionFrameProps & {
  /** "14 FEB 2027" */
  date: string;
  /** How many patches are in (0–10), for the unlock beat: the rest are empty slots, and each new one drops in. Default all. */
  filled?: number;
  /** false: the postmark is not struck yet; set true, it slams on. Default struck. */
  stamped?: boolean;
}) {
  const id = useId();
  const n = filled ?? GOAT_GAMES.length;
  const W = FRAME_WINDOW.ten;
  const [px, py] = [148, 276];
  return (
    <FrameBox label={`Ten frame, Grand Slam, ${date}`} data="ten" className={className}>
      <CardSvg>
        <defs>
          <pattern id={`${id}t`} width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(-35)">
            <rect width="1.2" height="3" fill={NAVY_TWILL} />
          </pattern>
          <pattern id={`${id}g`} width="1.6" height="1.6" patternUnits="userSpaceOnUse" patternTransform="rotate(40)">
            <rect width="0.5" height="1.6" fill={GOLD_LIGHT} opacity="0.55" />
          </pattern>
          <pattern id={`${id}n`} width="1.8" height="1.8" patternUnits="userSpaceOnUse" patternTransform="rotate(40)">
            <rect width="0.6" height="1.8" fill="#132552" />
          </pattern>
          <CutMask id={`${id}m`}>{!backdrop && <rect x={W.x} y={W.y} width={W.w} height={W.h} rx="3" />}</CutMask>
          <path id={`${id}a`} d={`M${px - 18.6} ${py} A18.6 18.6 0 0 1 ${px + 18.6} ${py}`} />
          <path id={`${id}b`} d={`M${px - 22.4} ${py} A22.4 22.4 0 0 0 ${px + 22.4} ${py}`} />
        </defs>
        <g mask={`url(#${id}m)`}>
          <rect width="200" height="320" rx="10" fill={NAVY} />
          <rect width="200" height="320" rx="10" fill={`url(#${id}t)`} />
        </g>
        <rect x="1.2" y="1.2" width="197.6" height="317.6" rx="9" fill="none" stroke={NAVY_DEEP} strokeWidth="2.4" />
        <rect x="2.8" y="2.8" width="194.4" height="314.4" rx="8" fill="none" stroke={NAVY_LIGHT} strokeWidth="0.7" />
        <rect x="4.8" y="4.8" width="190.4" height="310.4" rx="7" stroke={GOLD} strokeWidth="0.8" opacity="0.6" {...STITCH} strokeDasharray="2 1.6" />
        {backdrop && (
          <g>
            <rect x={W.x} y={W.y} width={W.w} height={W.h} rx="3" fill={NAVY_DEEP} />
            <text x="100" y="158" textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize="118" letterSpacing="-8" fill="#0F1E45">
              10
            </text>
          </g>
        )}
        <rect x={W.x} y={W.y} width={W.w} height="1.8" fill="#000" opacity="0.3" />
        <rect x={W.x} y={W.y} width={W.w} height={W.h} rx="3" fill="none" stroke={GOLD_DEEP} strokeWidth="1.2" />
        <rect x={W.x - 2.6} y={W.y - 2.6} width={W.w + 5.2} height={W.h + 5.2} rx="5" stroke={GOLD} strokeWidth="0.9" {...STITCH} strokeDasharray="1.8 1.4" />
        {GOAT_GAMES.map((g, i) => {
          const [x, y] = [i < 5 ? 8 : 200 - 8 - PATCH, PATCH_YS[i % 5]!];
          if (i >= n) {
            return <rect key={g.id} x={x + 1.5} y={y + 1.5} width={PATCH - 3} height={PATCH - 3} rx="4" fill="none" stroke={GOLD} strokeOpacity="0.35" strokeWidth="0.9" strokeDasharray="2 1.6" data-ten-slot={g.id} />;
          }
          return (
            <motion.g key={g.id} initial={filled === undefined ? false : { y: -40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 520, damping: 26, opacity: { duration: 0.05 } }} data-ten-patch={g.id}>
              <Patch x={x} y={y} game={g.id} thread={`${id}g`} />
            </motion.g>
          );
        })}
        <g>
          <rect x="34.8" y="190" width="132" height="52" rx="9" fill="#000" opacity="0.35" />
          <rect x="34" y="188.5" width="132" height="52" rx="9" fill={GOLD_DEEP} />
          <rect x="35.4" y="189.9" width="129.2" height="49.2" rx="7.8" fill="none" stroke={GOLD_LIGHT} strokeWidth="1.1" strokeDasharray="0.7 0.7" opacity="0.8" />
          <rect x="37.4" y="191.9" width="125.2" height="45.2" rx="6.2" fill={NAVY_DEEP} />
          <rect x="37.4" y="191.9" width="125.2" height="45.2" rx="6.2" fill={`url(#${id}n)`} />
          <rect x="40" y="194.5" width="120" height="40" rx="4.6" stroke={GOLD} strokeWidth="0.75" opacity="0.8" {...STITCH} strokeDasharray="1.6 1.2" />
        </g>
        {stamped !== false && (
          <motion.g style={{ transformBox: 'view-box', transformOrigin: `${px}px ${py}px` }} initial={stamped === undefined ? false : { scale: 1.9, rotate: -14, opacity: 0 }} animate={{ scale: 1, rotate: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 520, damping: 26, opacity: { duration: 0.06 } }} data-date-stamp={date}>
            <g transform={`rotate(-8 ${px} ${py})`} stroke={GOLD_INK} fill="none" opacity="0.95">
              <circle cx={px} cy={py} r="25.6" strokeWidth="1.5" />
              <circle cx={px} cy={py} r="17.4" strokeWidth="0.7" />
              <path d={`M${px - 17.4} ${py - 5.4} H${px + 17.4} M${px - 17.4} ${py + 5.4} H${px + 17.4}`} strokeWidth="0.7" />
              {[-6, 0, 6].map((dy) => (
                <path key={dy} d={`M66 ${py + dy} q4.4 -3 8.8 0 t8.8 0 t8.8 0 t8.8 0 t8.8 0 t8.8 0`} strokeWidth="1.1" />
              ))}
              <g fill={GOLD_INK} stroke="none" fontFamily={FONT} fontWeight={800} letterSpacing="1">
                <text fontSize="4.6">
                  <textPath href={`#${id}a`} startOffset="50%" textAnchor="middle">
                    GRAND SLAM
                  </textPath>
                </text>
                <text fontSize="4">
                  <textPath href={`#${id}b`} startOffset="50%" textAnchor="middle">
                    ALL 10 · GOAT · S3
                  </textPath>
                </text>
                <text x={px} y={py + 2} textAnchor="middle" fontSize="5.3" fontWeight={900} letterSpacing="0.2">
                  {date}
                </text>
              </g>
            </g>
          </motion.g>
        )}
      </CardSvg>
      <Tag frame="ten" progress={tagProgress} />
    </FrameBox>
  );
}

/* ── Cabinet (Full Cabinet): a walnut display cabinet, lit inside, brass hinges and pull, a brass-rimmed nameplate, and a
   lower glass shelf where your 3 pinned badges stand. ── */

const WAL = '#6A4127';
const WAL_DARK = '#47291A';
const WAL_LIGHT = '#87573A';
const WAL_DOOR = '#7B4C2F';
const GRAIN = '#573320';
const BACK = '#E8D6B4';
const BACK_PLANK = '#D7C199';
const BACK_LIGHT = '#F3E6CC';
const SHELF_TOP = '#B98654';
const SHELF_FRONT = '#8E5D38';
const SHELF_UNDER = '#3A2214';
const BRASS = '#C9A04A';
const BRASS_LIGHT = '#EBCB7A';
const BRASS_DARK = '#8E6B25';
const EBONY = '#22150D';
const SHELF_XS = [88, 127, 166];

function LitBack({ x, y, w, h }: { x: number; y: number; w: number; h: number }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} fill={BACK} />
      {Array.from({ length: Math.floor(w / 20.5) }, (_, i) => (
        <path key={i} d={`M${x + (i + 1) * 20.5} ${y} V${y + h}`} stroke={BACK_PLANK} strokeWidth="1" />
      ))}
      <rect x={x} y={y} width={w} height={Math.min(16, h * 0.18)} fill={BACK_LIGHT} />
      <rect x={x} y={y} width="5" height={h} fill={BACK_PLANK} opacity="0.8" />
      <rect x={x} y={y} width={w} height="2" fill="#000" opacity="0.18" />
    </g>
  );
}

function Shelf({ x, y, w, front = 4.5 }: { x: number; y: number; w: number; front?: number }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height="2.5" fill={SHELF_TOP} />
      <rect x={x} y={y + 2.5} width={w} height={front} fill={SHELF_FRONT} />
      <rect x={x} y={y + 2.5 + front} width={w} height="1.2" fill={SHELF_UNDER} />
    </g>
  );
}

export function CabinetFrame({ badges = [], tagProgress, backdrop = true, className }: CompletionFrameProps & { /** Your 3 pinned badges, standing on the shelf. */ badges?: readonly ReactNode[] }) {
  const id = useId();
  const W = FRAME_WINDOW.cabinet;
  const brassBar = (x: number, y: number, w: number, h: number) => (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={Math.min(w, h) / 2.2} fill={BRASS} />
      <rect x={x + w * 0.2} y={y + 0.8} width={Math.max(0.8, w * 0.25)} height={h - 1.6} rx="0.4" fill={BRASS_LIGHT} />
      <rect x={x} y={y + h - 1} width={w} height="1" fill={BRASS_DARK} opacity="0.8" />
    </g>
  );
  return (
    <FrameBox label="Cabinet frame" data="cabinet" className={className}>
      <CardSvg>
        <defs>
          <pattern id={`${id}g`} width="40" height="110" patternUnits="userSpaceOnUse">
            <path d="M6 0 C9 30 3 60 7 110 M19 0 C16 35 22 70 18 110 M31 0 C34 25 29 75 33 110" stroke={GRAIN} strokeWidth="0.9" fill="none" opacity="0.75" />
            <path d="M12 0 C14 40 10 70 13 110 M26 0 C24 30 28 80 25 110" stroke={WAL_LIGHT} strokeWidth="0.6" fill="none" opacity="0.6" />
          </pattern>
          <CutMask id={`${id}m`}>{!backdrop && <rect x={W.x} y={W.y} width={W.w} height={W.h} />}</CutMask>
        </defs>
        <g mask={`url(#${id}m)`}>
          <rect x="4" y="10" width="192" height="298" fill={WAL} />
          <rect x="4" y="10" width="192" height="298" fill={`url(#${id}g)`} />
          <rect x="4" y="10" width="3" height="298" fill={WAL_LIGHT} />
          <rect x="193" y="10" width="3" height="298" fill={WAL_DARK} />
          <rect x="12" y="16" width="176" height="171" rx="1.5" fill={WAL_DOOR} />
          <rect x="12" y="16" width="176" height="171" rx="1.5" fill={`url(#${id}g)`} opacity="0.7" />
          <rect x="12" y="16" width="176" height="1.4" fill={WAL_LIGHT} />
          <rect x="12" y="185.6" width="176" height="1.4" fill={WAL_DARK} />
        </g>
        {backdrop && <LitBack x={W.x} y={W.y} w={W.w} h={W.h} />}
        <rect x={W.x} y={W.y} width={W.w} height={W.h} fill="none" stroke={WAL_DARK} strokeWidth="1.4" />
        <g stroke="#fff" strokeLinecap="round" opacity="0.45">
          <path d="M26 62 L58 30" strokeWidth="2.2" />
          <path d="M26 76 L72 30" strokeWidth="1.2" />
          <path d="M174 62 L142 30" strokeWidth="2.6" />
          <path d="M174 76 L128 30" strokeWidth="1.2" />
        </g>
        <rect x="0" y="0" width="200" height="7" rx="2" fill={WAL_DARK} />
        <rect x="1" y="6" width="198" height="4" fill={WAL_LIGHT} />
        <rect x="3" y="10" width="194" height="2.6" fill={WAL_DARK} opacity="0.75" />
        {[38, 152].map((y) => (
          <g key={y}>
            {brassBar(9.6, y, 5, 13)}
            <path d={`M9.6 ${y + 6.5} H14.6`} stroke={BRASS_DARK} strokeWidth="0.6" />
          </g>
        ))}
        {brassBar(183, 84, 4.6, 30)}
        <circle cx="185.3" cy="122" r="1.6" fill={BRASS_DARK} />
        <Shelf x={14} y={180.6} w={172} front={3.4} />
        <g>
          <rect x="31" y="189.3" width="140" height="53" rx="2.6" fill="#000" opacity="0.3" />
          <rect x="30" y="187.8" width="140" height="53" rx="2.6" fill={BRASS} />
          <rect x="30" y="187.8" width="140" height="1.6" rx="0.8" fill={BRASS_LIGHT} />
          <rect x="30" y="239" width="140" height="1.8" rx="0.9" fill={BRASS_DARK} />
          <rect x="33.4" y="190" width="133.2" height="48.4" rx="1.3" fill={EBONY} />
          <rect x="35.4" y="192" width="129.2" height="44.4" rx="0.8" fill="none" stroke={BRASS} strokeWidth="0.45" opacity="0.6" />
          {[31.8, 168.2].map((x) => (
            <g key={x}>
              <circle cx={x} cy="214.3" r="1.15" fill={BRASS_DARK} />
              <path d={`M${x - 0.8} 214.3 H${x + 0.8}`} stroke={BRASS_LIGHT} strokeWidth="0.4" />
            </g>
          ))}
        </g>
        <g>
          <rect x="64" y="246" width="126" height="46" rx="1.2" fill={WAL_DOOR} />
          <rect x="64" y="246" width="126" height="1.2" fill={WAL_LIGHT} />
          <LitBack x={68} y={250} w={118} h={34} />
          <Shelf x={66} y={283} w={122} />
          <path d="M74 266 L88 252 M74 274 L96 252" stroke="#fff" strokeWidth="1" opacity="0.55" strokeLinecap="round" />
        </g>
        <rect x="2" y="295" width="196" height="15" rx="2" fill={WAL_DARK} />
        <rect x="2" y="295" width="196" height="1.6" fill={WAL_LIGHT} />
        <text x="100" y="305.2" textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize="5" letterSpacing="1.2" fill="#C99B6B">
          FULL CABINET · SEASON 3
        </text>
        <rect x="10" y="309" width="22" height="11" rx="1.5" fill={WAL_DARK} />
        <rect x="168" y="309" width="22" height="11" rx="1.5" fill={WAL_DARK} />
      </CardSvg>
      {badges.slice(0, 3).map((b, i) => (
        <At key={i} x={SHELF_XS[i]! - 13} y={256.5} w={26} h={26.5} className="flex items-end justify-center">
          {b}
        </At>
      ))}
      <Tag frame="cabinet" progress={tagProgress} />
    </FrameBox>
  );
}

/* ── White card (Perfect Season): embossed card stock, a stone pitch in a printed frame, a printed ink band, and every
   family's woven tag sewn on a ribbon. ── */

const STOCK = '#F8F6EF';
const EMBOSS_D = '#E6E1D2';
const PRINT = '#1D2530';
const STONE_A = '#CFD3D1';
const STONE_B = '#C4C9C7';

/** Where each family tag flies in from (px), when `sewn` drives the row. */
const FLY_FROM = [
  { x: -260, y: -340, r: -30 },
  { x: 220, y: -380, r: 24 },
  { x: -320, y: -60, r: -18 },
  { x: 320, y: -120, r: 30 },
  { x: -200, y: 260, r: 20 },
  { x: 240, y: 300, r: -24 },
];

export function WhiteCardFrame({ sewn, tagProgress, backdrop = true, className }: CompletionFrameProps & {
  /** How many of the six family tags are sewn on (0–6), for the unlock beat: each new one flies in. Default all. */
  sewn?: number;
}) {
  const id = useId();
  const W = FRAME_WINDOW.white;
  const row: TagFamily[] = ['season', ...TAG_FAMILIES];
  const t = FRAME_TAG.white;
  const step = (172.8 - t.w) / (row.length - 1);
  const bracket = (x: number, y: number, dx: number, dy: number) => <path key={`${x}-${y}`} d={`M${x} ${y + dy * 11} V${y} H${x + dx * 11}`} stroke={PRINT} strokeWidth="1.1" fill="none" />;
  return (
    <FrameBox label="White card, Perfect Season" data="white" className={className}>
      <CardSvg>
        <defs>
          <pattern id={`${id}e`} width="12" height="12" patternUnits="userSpaceOnUse">
            <path d="M0 6 L6 0 L12 6 L6 12 Z" fill="none" stroke={EMBOSS_D} strokeWidth="0.7" />
            <path d="M0 6.7 L6 0.7 L12 6.7 L6 12.7 Z" fill="none" stroke="#fff" strokeWidth="0.6" />
          </pattern>
          <CutMask id={`${id}m`}>{!backdrop && <rect x={W.x} y={W.y} width={W.w} height={W.h} rx="3" />}</CutMask>
          <clipPath id={`${id}w`}>
            <rect x={W.x} y={W.y} width={W.w} height={W.h} rx="3" />
          </clipPath>
        </defs>
        <g mask={`url(#${id}m)`}>
          <rect width="200" height="320" rx="10" fill={STOCK} />
          <rect width="200" height="320" rx="10" fill={`url(#${id}e)`} />
        </g>
        <rect x="0.6" y="0.6" width="198.8" height="318.8" rx="9.6" fill="none" stroke="#DCD7C8" strokeWidth="1.2" />
        <rect x="5" y="5" width="190" height="310" rx="6.5" fill="none" stroke="#D9D3C2" strokeWidth="1.1" />
        <rect x="5.9" y="5.9" width="188.2" height="308.2" rx="6" fill="none" stroke="#fff" strokeWidth="0.9" />
        {backdrop && (
          <g clipPath={`url(#${id}w)`}>
            {Array.from({ length: 12 }, (_, i) => (
              <rect key={i} x={W.x} y={W.y + i * 14.5} width={W.w} height="14.5" fill={i % 2 === 0 ? STONE_A : STONE_B} />
            ))}
            <g stroke="#F4F5F1" strokeWidth="1" opacity="0.75" fill="none">
              <path d={`M${W.x} 152 H${W.x + W.w}`} />
              <ellipse cx="100" cy="152" rx="44" ry="13" />
            </g>
          </g>
        )}
        <rect x={W.x} y={W.y} width={W.w} height="1.8" fill="#000" opacity="0.14" clipPath={`url(#${id}w)`} />
        <rect x={W.x} y={W.y} width={W.w} height={W.h} rx="3" fill="none" stroke={PRINT} strokeWidth="1.3" />
        <rect x={W.x + 2.6} y={W.y + 2.6} width={W.w - 5.2} height={W.h - 5.2} rx="1.5" fill="none" stroke={PRINT} strokeWidth="0.45" opacity="0.7" />
        {bracket(W.x + 5.5, W.y + 5.5, 1, 1)}
        {bracket(W.x + W.w - 5.5, W.y + 5.5, -1, 1)}
        <g>
          <rect x={W.x} y="188" width={W.w} height="53" fill={PRINT} />
          <path d={`M${W.x + 4} 191.4 H${W.x + W.w - 4} M${W.x + 4} 237.6 H${W.x + W.w - 4}`} stroke="#fff" strokeWidth="0.5" opacity="0.8" />
          <path d={`M${W.x + 4} 192.8 H${W.x + W.w - 4} M${W.x + 4} 236.2 H${W.x + W.w - 4}`} stroke="#fff" strokeWidth="0.25" opacity="0.5" />
          {[W.x + 8, W.x + W.w - 8].map((x) => (
            <path key={x} d={`M${x} 211.5 L${x + 3} 214.5 L${x} 217.5 L${x - 3} 214.5 Z`} fill="#fff" opacity="0.85" />
          ))}
        </g>
        <g>
          <path d="M0 250 H200 V280 H0 Z" fill="#EDE6D2" />
          <path d="M0 250 L5 265 L0 280 Z M200 250 L195 265 L200 280 Z" fill="#D8CEB4" />
          <rect x="0" y="279" width="200" height="1.4" fill="#000" opacity="0.1" />
          <path d="M6 252.8 H194 M6 277.2 H194" stroke="#B8AD91" strokeWidth="0.7" {...STITCH} strokeDasharray="1.8 1.4" />
        </g>
        <Printed x={100} y={295} anchor="middle" title="PERFECT SEASON" sub="EVERY AWARD · SEASON 3" color={PRINT} size={7.4} />
      </CardSvg>
      {row.map((f, i) => {
        if (i > 0 && sewn !== undefined && i > sewn) return null;
        const from = FLY_FROM[i - 1];
        const fly = i > 0 && sewn !== undefined && from;
        return (
          <At key={f} x={t.x + i * step} y={t.y} w={t.w} h={(t.w * 26) / 40}>
            <motion.div className="size-full" initial={fly ? { x: from.x, y: from.y, rotate: from.r, scale: 2.4, opacity: 0 } : false} animate={{ x: 0, y: 0, rotate: 0, scale: 1, opacity: 1 }} transition={{ duration: 0.42, ease: [0.3, 0.6, 0.3, 1], opacity: { duration: 0.05 } }} data-white-tag={f}>
              <WovenTag family={f} progress={i === 0 ? tagProgress : undefined} className="block size-full" />
            </motion.div>
          </At>
        );
      })}
    </FrameBox>
  );
}

/* ── Finisher (Road level 50): a pitch in perspective, touchlines running up into a checkered finish line, a "50"
   banner hung from it, and a finish banner behind the name. ── */

const RIM = '#143D20';
const TURF = '#1D5C2D';
const TURF_LIGHT = '#2A7A3E';
const PITCH_A = '#2F8744';
const PITCH_B = '#287A3B';
const LINE = '#F4F1EA';
const BANNER = '#121519';
const FINISH_WINDOW = 'M34 24 H166 L186 188 H14 Z';
/** The touchline's run, extended to the card's foot. */
const RUN_X = (y: number) => 14 - (y - 188) * (20 / 164);

function Stripes({ ys, clip }: { ys: number[]; clip: string }) {
  return (
    <g clipPath={`url(#${clip})`}>
      {ys.slice(0, -1).map((y, i) => (
        <rect key={y} x="-10" y={y} width="220" height={ys[i + 1]! - y} fill={i % 2 === 0 ? PITCH_A : PITCH_B} />
      ))}
    </g>
  );
}

export function FinisherFrame({ tagProgress, backdrop = true, className }: CompletionFrameProps) {
  const id = useId();
  const foot = `M14 188 H186 L${200 - RUN_X(320)} 320 H${RUN_X(320)} Z`;
  return (
    <FrameBox label="Finisher frame, Road level 50" data="finisher" className={className}>
      <CardSvg>
        <defs>
          <clipPath id={`${id}c`}>
            <rect width="200" height="320" rx="10" />
          </clipPath>
          <clipPath id={`${id}w`}>
            <path d={FINISH_WINDOW} />
          </clipPath>
          <clipPath id={`${id}f`}>
            <path d={foot} />
          </clipPath>
          <CutMask id={`${id}m`}>{!backdrop && <path d={FINISH_WINDOW} />}</CutMask>
        </defs>
        <g clipPath={`url(#${id}c)`}>
          <g mask={`url(#${id}m)`}>
            <rect width="200" height="320" fill={TURF} />
          </g>
          <Stripes ys={[188, 200, 214, 230, 248, 268, 291, 322]} clip={`${id}f`} />
          {backdrop && <Stripes ys={[24, 32, 41, 51, 62, 75, 89, 105, 123, 143, 165, 188]} clip={`${id}w`} />}
          <g stroke={LINE} strokeWidth="0.9" opacity="0.3">
            <path d={`M27.5 24 L7.5 188 L${RUN_X(320) - 6.5} 320 M172.5 24 L192.5 188 L${200 - RUN_X(320) + 6.5} 320`} />
            <path d={`M21 24 L1 188 M179 24 L199 188`} />
          </g>
          <path d={`M34 24 L14 188 L${RUN_X(320)} 320 M166 24 L186 188 L${200 - RUN_X(320)} 320`} stroke={LINE} strokeWidth="4.2" fill="none" />
          <rect x="0" y="0" width="200" height="4" fill={RIM} />
          {Array.from({ length: 25 }, (_, c) =>
            [0, 1].map((r) => <rect key={`${c}${r}`} x={c * 8} y={4 + r * 8} width="8" height="8" fill={(c + r) % 2 === 0 ? BANNER : LINE} />),
          )}
          <rect y="20" width="200" height="4" fill={LINE} />
          <rect y="24" width="200" height="1.6" fill="#000" opacity="0.2" />
          <rect x="1.5" y="1.5" width="197" height="317" rx="8.5" fill="none" stroke={RIM} strokeWidth="3" />
          <rect x="3.6" y="3.6" width="192.8" height="312.8" rx="7" fill="none" stroke={TURF_LIGHT} strokeWidth="0.8" />
        </g>
        <g>
          <rect x="81" y="1.4" width="40" height="25" rx="1.5" fill="#000" opacity="0.3" />
          <rect x="80" y="0" width="40" height="25" rx="1.5" fill={BANNER} />
          {Array.from({ length: 10 }, (_, c) => (
            <rect key={c} x={80 + c * 4} y="22.4" width="4" height="2.6" fill={c % 2 === 0 ? LINE : BANNER} />
          ))}
          <path d="M82.6 2 V20.5 M117.4 2 V20.5" stroke={LINE} strokeWidth="0.6" opacity="0.6" {...STITCH} strokeDasharray="1.4 1.1" />
          <text x="100" y="7.8" textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize="4" letterSpacing="1.4" fill={LINE}>
            LEVEL
          </text>
          <text x="100" y="20.4" textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize="13.4" letterSpacing="-0.4" fill="#FFE500">
            50
          </text>
        </g>
        <g>
          <rect x="23.2" y="189.6" width="156" height="53" rx="1" fill="#000" opacity="0.3" />
          <rect x="22" y="188" width="156" height="53" rx="1" fill={BANNER} />
          {[22, 28, 166, 172].flatMap((x) =>
            Array.from({ length: 8 }, (_, r) => (
              <rect key={`${x}-${r}`} x={x} y={188 + r * 6.625} width="6" height="6.625" fill={(Math.round((x - 22) / 6) + r) % 2 === 0 ? LINE : BANNER} />
            )),
          )}
          <path d="M37 191.6 H163 M37 237.4 H163" stroke={LINE} strokeWidth="0.7" opacity="0.5" {...STITCH} strokeDasharray="1.8 1.4" />
        </g>
        <Printed x={184} y={268} title="FINISHER" sub="SEASON ROAD · LEVEL 50" color={LINE} />
        {Array.from({ length: 9 }, (_, i) => (
          <rect key={i} x={122 + i * 5.6} y="283.6" width="3.4" height="1.6" rx="0.8" fill={LINE} opacity="0.55" />
        ))}
        {[0, 1, 2, 3].map((i) => (
          <rect key={i} x={174 + (i % 2) * 2.6} y={281.8 + Math.floor(i / 2) * 2.6} width="2.6" height="2.6" fill={(i === 0 || i === 3) ? LINE : BANNER} />
        ))}
      </CardSvg>
      <Tag frame="finisher" progress={tagProgress} />
    </FrameBox>
  );
}
