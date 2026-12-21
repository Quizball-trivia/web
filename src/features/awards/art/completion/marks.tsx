'use client';

/**
 * Completion marks and items (COMPLETION-AWARDS-DESIGN §2): the page crest, your own No. 00 holo sticker, the
 * teal day-count band, the woven title label, the "100" seal, the locker door (and its card swing), and the Perfect
 * Season statue at your stadium gate. Cloth and paper, flat colour, stitching as dashed strokes.
 */

import { motion, useReducedMotion } from 'motion/react';
import { useId, useState, type CSSProperties, type ReactNode } from 'react';
import { CountryFlag } from '@/components/CountryFlag';
import { StickerFace } from '@/features/stickers/opening/StickerFace';
import { AvatarFullBody } from '@/features/zone-match/AvatarFullBody';
import { cn } from '@/lib/utils';
import type { AvatarCustomization } from '@/types/game';
import { ALBUM_RED, CREAM, INK, STITCH, TEAL } from './shared';

/* ── Page crest: an embroidered shield patch with the page's flag and a woven code ribbon (owner-approved). ── */

/**
 * Album page codes → the flag shown on the crest (a country code CountryFlag reads; England its own regional flag).
 * Only real pages are listed, so an invented page never gets a real flag.
 */
const PAGE_FLAG: Record<string, string> = {
  GEO: 'ge', TUR: 'tr', GRE: 'gr', RUS: 'ru', BRA: 'br', ARG: 'ar', MEX: 'mx', ESP: 'es', ENG: 'gb-eng', GER: 'de', FRA: 'fr', ITA: 'it', POR: 'pt', NED: 'nl',
};
/** The world page: a globe instead of a flag. */
const WORLD = 'WLD';

const CREST_EDGE = '#13234F';
const SHIELD = 'M5 5 H59 V38 C59 56 46 66 32 72 C18 66 5 56 5 38 Z';
const FIELD = 'M9 9 H55 V38 C55 53.5 44 62 32 67.5 C20 62 9 53.5 9 38 Z';

function shade(hex: string, k: number) {
  const n = parseInt(hex.replace('#', '').padEnd(6, '0').slice(0, 6), 16);
  const c = (s: number) => Math.round(((n >> s) & 255) * k).toString(16).padStart(2, '0');
  return `#${c(16)}${c(8)}${c(0)}`;
}

/** What sits in the crest's window when it is not a country flag (window units: x, y, w, h). */
function WindowArt({ kind, accent, x, y, w, h }: { kind: 'world' | 'invented'; accent: string; x: number; y: number; w: number; h: number }) {
  const cx = x + w / 2;
  const cy = y + h / 2;
  if (kind === 'world') {
    const r = Math.min(w, h) / 2 - 2.5;
    return (
      <g>
        <rect x={x} y={y} width={w} height={h} fill="#1B3A8C" />
        <circle cx={cx} cy={cy} r={r} fill="#3E8EDB" stroke={CREAM} strokeWidth="1.2" />
        <ellipse cx={cx} cy={cy} rx={r * 0.45} ry={r} fill="none" stroke={CREAM} strokeWidth="0.9" />
        <path d={`M${cx - r} ${cy} H${cx + r} M${cx - r * 0.86} ${cy - r * 0.5} H${cx + r * 0.86} M${cx - r * 0.86} ${cy + r * 0.5} H${cx + r * 0.86} M${cx} ${cy - r} V${cy + r}`} stroke={CREAM} strokeWidth="0.9" />
      </g>
    );
  }
  // An invented page: a made-up two-colour field with a diagonal band and a star (no country's flag).
  const s = Math.min(w, h) * 0.22;
  const star = Array.from({ length: 10 }, (_, i) => {
    const a = (Math.PI / 5) * i - Math.PI / 2;
    const rr = i % 2 ? s * 0.45 : s;
    return `${(x + w * 0.27 + Math.cos(a) * rr).toFixed(2)} ${(y + h * 0.3 + Math.sin(a) * rr).toFixed(2)}`;
  }).join(' L');
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} fill={accent} />
      <path d={`M${x} ${y + h} L${x + w} ${y + h * 0.18} V${y + h * 0.48} L${x + w * 0.36} ${y + h} Z`} fill={CREAM} />
      <path d={`M${x + w * 0.36} ${y + h} L${x + w} ${y + h * 0.48} V${y + h} Z`} fill={shade(accent, 0.6)} />
      <path d={`M${star} Z`} fill={CREAM} />
    </g>
  );
}

/**
 * The page's crest: cloth, not metal. A merrowed edge, a flat two-tone shield with a woven texture and a running
 * stitch, the page's country flag in a stitched window, and a woven ribbon with the 3-letter code. `compact` (pinned
 * badges, about 24–32 px): a bigger flag and no ribbon, so it still reads. An invented page gets an invented emblem
 * and its name (never a cryptic code) on the ribbon.
 */
export function PageCrest({ code, name, accent, compact = false, className }: {
  code: string;
  /** The page's name: the ribbon reads it for invented pages. */
  name?: string;
  accent: string;
  compact?: boolean;
  className?: string;
}) {
  const uid = useId().replace(/:/g, '');
  const up = code.toUpperCase();
  const flag = PAGE_FLAG[up] ?? null;
  const kind = flag ? 'flag' : up === WORLD ? 'world' : 'invented';
  const ribbon = compact ? null : kind === 'invented' ? (name ?? '').split(/\s+/)[0]!.toUpperCase().slice(0, 8) : up;
  const win = compact ? { x: 12, y: 12.5, w: 40, h: 30 } : { x: 15, y: 13.5, w: 34, h: 25.5 };
  const pct = (v: number, of: number) => `${((v / of) * 100).toFixed(3)}%`;
  const dark = shade(accent, 0.72);
  return (
    <div className={cn('relative aspect-[64/76]', className)} role="img" aria-label={`${kind === 'invented' && name ? name : up} page crest`} data-page-crest={up}>
      <svg viewBox="0 0 64 76" className="absolute inset-0 size-full" aria-hidden>
        <defs>
          <clipPath id={`${uid}f`}>
            <path d={FIELD} />
          </clipPath>
        </defs>
        <path d={SHIELD} fill={CREST_EDGE} />
        <g clipPath={`url(#${uid}f)`}>
          <rect x="0" y="0" width="32" height="76" fill={accent} />
          <rect x="32" y="0" width="32" height="76" fill={dark} />
          {Array.from({ length: 27 }, (_, i) => <path key={i} d={`M0 ${9 + i * 2.2} H64`} stroke="#000" strokeOpacity="0.07" strokeWidth="0.6" />)}
        </g>
        <path d={FIELD} stroke={CREAM} strokeOpacity="0.85" strokeWidth={compact ? 1.4 : 1} {...STITCH} strokeDasharray={compact ? '2.6 1.8' : '2 1.5'} transform="translate(32 38) scale(0.9) translate(-32 -38)" />
        <rect x={win.x - 1.8} y={win.y - 1.8} width={win.w + 3.6} height={win.h + 3.6} rx="1.6" fill={CREAM} />
        {kind !== 'flag' && <WindowArt kind={kind} accent={accent} {...win} />}
      </svg>
      {flag && (
        <span className="absolute overflow-hidden" style={{ left: pct(win.x, 64), top: pct(win.y, 76), width: pct(win.w, 64), height: pct(win.h, 76) }}>
          <CountryFlag code={flag} className="!block !h-full !w-full" style={{ backgroundSize: 'cover' }} />
        </span>
      )}
      <svg viewBox="0 0 64 76" className="pointer-events-none absolute inset-0 size-full" aria-hidden>
        <rect x={win.x} y={win.y} width={win.w} height={win.h} fill="none" stroke={CREST_EDGE} strokeOpacity="0.35" strokeWidth="0.8" />
        {ribbon && (
          <g>
            <path d="M8 45.5 H56 L53 51 L56 56.5 H8 L11 51 Z" fill={CREAM} stroke={CREST_EDGE} strokeWidth="0.8" strokeLinejoin="round" />
            <path d="M12 47.4 H52 M12 54.6 H52" stroke={CREST_EDGE} strokeOpacity="0.35" strokeWidth="0.5" strokeDasharray="1.4 1" />
            <text x="32" y="53.9" textAnchor="middle" fontFamily="Poppins, sans-serif" fontWeight={900} fontSize={ribbon.length > 4 ? 6.6 : 8.6} letterSpacing={ribbon.length > 4 ? 0.3 : 1} fill={CREST_EDGE} {...(ribbon.length > 5 ? { textLength: 36, lengthAdjust: 'spacingAndGlyphs' as const } : {})}>
              {ribbon}
            </text>
          </g>
        )}
      </svg>
    </div>
  );
}

/* ── Page pennant pin (replaced by the page crest; kept for reference): a die-cut felt pennant with its 3-letter code. ── */

export function PennantPin({ code, color, hem, className }: {
  /** The page's 3-letter code ("GEO"). */
  code: string;
  color: string;
  /** The hem strip's colour (the page's second colour); default a darker cut of `color`. */
  hem?: string;
  className?: string;
}) {
  const shape = 'M6 5 H15 L67 24 L15 43 H6 Z';
  return (
    <svg viewBox="0 0 72 48" className={className} role="img" aria-label={`${code} page pennant`} data-pennant={code}>
      <path d={shape} fill="#fff" stroke="#fff" strokeWidth="5" strokeLinejoin="round" />
      <path d={shape} fill={color} />
      <path d="M6 5 H15 V43 H6 Z" fill={hem ?? INK} opacity={hem ? 1 : 0.35} />
      <path d="M15 8 V40" stroke="#fff" strokeWidth="0.9" opacity="0.8" {...STITCH} strokeDasharray="2 1.6" />
      <path d="M19 9.5 L59 24 L19 38.5" stroke="#fff" strokeWidth="0.8" opacity="0.55" {...STITCH} strokeDasharray="2 1.6" />
      <text x="35" y="28" textAnchor="middle" fontFamily="Poppins, sans-serif" fontWeight={900} fontSize="10.5" letterSpacing="0.5" fill="#fff">
        {code}
      </text>
    </svg>
  );
}

/* ── Holo Me: your own sticker, No. 00, with flat holo bands that shift on tilt. ── */

const HOLO = ['#7FE3F0', '#B79CFF', '#FF9EC7', '#FFE27A', '#8FF0B5'];
const holoBands = (from: number) =>
  `repeating-linear-gradient(115deg, ${HOLO.map((c, i) => `${c} ${from + i * 9}% ${from + (i + 1) * 9}%`).join(', ')})`;

export function HoloSticker({ look, name, tilt = 0, className }: {
  look: AvatarCustomization;
  /** The name on the strip (your nick). */
  name: string;
  /** -1 … 1: the bands slide and the sticker turns with it. */
  tilt?: number;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const t = Math.max(-1, Math.min(1, tilt));
  const pic: CSSProperties = { left: '3.2cqw', right: '3.2cqw', top: '3.2cqw', height: 'calc((100% - 6.4cqw) * 0.72)', borderRadius: '3.5cqw 3.5cqw 0 0' };
  return (
    <div className={cn('relative aspect-[3/4] w-40', className)} style={{ perspective: 700 }} role="img" aria-label={`${name}, sticker No. 00`} data-holo-sticker>
      <div className="relative size-full" style={{ containerType: 'inline-size', transform: `rotateY(${(t * 16).toFixed(1)}deg)`, transition: reduce ? undefined : 'transform 120ms linear' }}>
        <StickerFace s={{ code: '00', name, page: 'Page 13 · Holo', art: 'legend', accent: HOLO[1]!, finish: 'base', isNew: false }} />
        <div className="absolute overflow-hidden" style={pic}>
          <div className="absolute inset-0" style={{ backgroundImage: holoBands(0), backgroundSize: '220% 100%', backgroundPosition: `${50 + t * 45}% 0` }} />
          <div className="absolute left-[8%] top-[7%] w-[84%]">
            <AvatarFullBody customization={look} className="w-full" />
          </div>
          <div className="absolute inset-0 opacity-25" style={{ backgroundImage: holoBands(4), backgroundSize: '160% 100%', backgroundPosition: `${50 - t * 70}% 0` }} />
          <span className="absolute left-[4cqw] top-[4cqw] rounded-[2cqw] bg-[#F4F1EA] px-[2.6cqw] py-[0.9cqw] font-poppins text-[8.4cqw] font-extrabold leading-none tracking-[0.04em] text-[#111]">
            No. 00
          </span>
        </div>
      </div>
    </div>
  );
}

/** HoloSticker that turns with the pointer (the demo of tilt). */
export function HoloStickerLive(props: Omit<Parameters<typeof HoloSticker>[0], 'tilt'>) {
  const [tilt, setTilt] = useState(0);
  return (
    <div
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        setTilt(((e.clientX - r.left) / r.width) * 2 - 1);
      }}
      onPointerLeave={() => setTilt(0)}
    >
      <HoloSticker {...props} tilt={tilt} />
    </div>
  );
}

/* ── Ever-present: a teal striped sleeve band printed with the day count. Never the gold captain armband. ── */

function DayBandArt({ days }: { days: number }) {
  return (
    <>
      <rect x="2" y="2" width="80" height="32" rx="5" fill={TEAL} />
      <rect x="68" y="2" width="14" height="32" rx="5" fill="#0B7F7C" />
      <path d="M2 6.5 H82 M2 29.5 H82" stroke="#fff" strokeWidth="2.6" />
      <path d="M2 10.5 H82 M2 25.5 H82" stroke="#fff" strokeWidth="1" opacity="0.8" />
      <path d="M7 4 V32 M69 4 V32" stroke="#fff" strokeWidth="0.9" opacity="0.75" {...STITCH} strokeDasharray="2 1.6" />
      <text x="37.5" y="23.4" textAnchor="middle" fontFamily="Poppins, sans-serif" fontWeight={900} fontSize="14" letterSpacing="0.3" fill="#fff">
        {days}
      </text>
    </>
  );
}

export function DayBand({ days, className }: { days: number; className?: string }) {
  return (
    <svg viewBox="0 0 84 36" className={className} role="img" aria-label={`Ever-present, ${days} days`} data-day-band={days}>
      <DayBandArt days={days} />
    </svg>
  );
}

/**
 * The band on the figure's upper arm, just above the sleeve: an overlay in AvatarFullBody's upper-canvas units
 * (496 × 543), for the art's own raised arms. Put it over the figure in the same box.
 */
export function DayBandOnSleeve({ days }: { days: number }) {
  return (
    <svg viewBox="0 0 496 543" className="pointer-events-none absolute inset-x-0 top-0 w-full" aria-hidden data-day-band-sleeve>
      <g transform="rotate(-17 428 336)">
        <svg x={428 - 40} y={336 - 17} width="80" height="34" viewBox="0 0 84 36" preserveAspectRatio="none">
          <DayBandArt days={days} />
        </svg>
      </g>
    </svg>
  );
}

/* ── Every Title: "Name on the Shirt", a title on a folded woven label. ── */

const LABEL_WEAVE = 'repeating-linear-gradient(0deg, rgba(120,98,60,0.13) 0 1px, transparent 1px 3px)';

export function WovenTitleLabel({ text, className }: { text: string; className?: string }) {
  const fold = (side: 'l' | 'r') => (
    <svg viewBox="0 0 6 20" preserveAspectRatio="none" className="h-auto w-[0.5em] self-stretch" aria-hidden>
      <path d={side === 'l' ? 'M6 0 L0 3 L0 17 L6 20 Z' : 'M0 0 L6 3 L6 17 L0 20 Z'} fill="#C9B78F" />
    </svg>
  );
  return (
    <span className={cn('inline-flex items-stretch font-poppins text-sm', className)} data-woven-title>
      {fold('l')}
      <span className="relative flex items-center whitespace-nowrap px-[1em] py-[0.42em] text-[0.78em] font-extrabold uppercase leading-none tracking-[0.14em]" style={{ background: CREAM, backgroundImage: LABEL_WEAVE, color: '#13234F', boxShadow: `inset 0 0.16em 0 ${ALBUM_RED}, inset 0 -0.16em 0 ${ALBUM_RED}` }}>
        <span className="absolute inset-y-[0.3em] left-[0.38em] border-l border-dashed border-[#13234F]/45" aria-hidden />
        <span className="absolute inset-y-[0.3em] right-[0.38em] border-r border-dashed border-[#13234F]/45" aria-hidden />
        {text}
      </span>
      {fold('r')}
    </span>
  );
}

/* ── 100 badges: a round punched paper seal, stamped in red on the badge checklist. ── */

/** Disc r30 with 22 punched holes on r25.6, as one even-odd path: no ids, so no server/client id mismatch. */
const SEAL_PATH = (() => {
  const ring = 'M2 32a30 30 0 1 0 60 0a30 30 0 1 0 -60 0Z';
  const holes = Array.from({ length: 22 }, (_, i) => {
    const a = (i / 22) * Math.PI * 2;
    const x = (32 + Math.cos(a) * 25.6 - 1.6).toFixed(2);
    const y = (32 + Math.sin(a) * 25.6).toFixed(2);
    return `M${x} ${y}a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0 -3.2 0Z`;
  });
  return ring + holes.join('');
})();

export function Seal100({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} role="img" aria-label="100 badges" data-seal-100>
      <g transform="rotate(-9 32 32)">
        <path d={SEAL_PATH} fill={CREAM} fillRule="evenodd" />
        <circle cx="32" cy="32" r="21.5" fill="none" stroke={ALBUM_RED} strokeWidth="1.4" />
        <circle cx="32" cy="32" r="18.6" stroke={ALBUM_RED} strokeWidth="0.7" {...STITCH} strokeDasharray="1.6 1.4" />
        <text x="32" y="37.5" textAnchor="middle" fontFamily="Poppins, sans-serif" fontWeight={900} fontSize="16" letterSpacing="-0.6" fill={ALBUM_RED}>
          100
        </text>
        <text x="32" y="45.2" textAnchor="middle" fontFamily="Poppins, sans-serif" fontWeight={800} fontSize="4.6" letterSpacing="1.2" fill={ALBUM_RED}>
          BADGES
        </text>
        <text x="32" y="24.6" textAnchor="middle" fontFamily="Poppins, sans-serif" fontWeight={800} fontSize="4.6" letterSpacing="1.2" fill={ALBUM_RED}>
          S3
        </text>
      </g>
    </svg>
  );
}

/* ── Perfect Season: its title on a flat marble seal (never the metal gold-star seal of the other titles). ── */

export function MarbleSeal({ text = 'Perfect Season S3', className }: { text?: string; className?: string }) {
  return (
    <span className={cn('inline-flex items-center rounded-full border border-[#B9C0C6] bg-[#E9E6DF] px-3 py-1 font-poppins text-[12px] font-extrabold uppercase tracking-[0.12em] text-[#3E4650]', className)} data-marble-seal>
      {text}
    </span>
  );
}

/* ── Full Locker: the locker door, and the "Locker door" card animation. ── */

const LOCKER = '#2F5FD0';
const LOCKER_DARK = '#1F3F96';

export function LockerDoor({ name = 'YOU', color = LOCKER, shade = LOCKER_DARK, className }: { name?: string; color?: string; shade?: string; className?: string }) {
  return (
    <svg viewBox="0 0 100 180" className={className} role="img" aria-label={`Locker, ${name}`} data-locker-door>
      <rect x="4" y="3" width="92" height="174" rx="4" fill={color} />
      <rect x="86" y="3" width="10" height="174" rx="3" fill={shade} />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <rect key={i} x="20" y={14 + i * 6} width="52" height="3" rx="1.5" fill={shade} />
      ))}
      <rect x="25" y="54" width="42" height="14" rx="1.5" fill={CREAM} stroke={shade} strokeWidth="1.5" />
      <text x="46" y="64" textAnchor="middle" fontFamily="Poppins, sans-serif" fontWeight={800} fontSize="7.6" letterSpacing="0.6" fill={INK}>
        {name}
      </text>
      <rect x="12" y="78" width="66" height="88" rx="2" fill="none" stroke={shade} strokeWidth="1.6" />
      <rect x="76" y="94" width="6" height="28" rx="3" fill={INK} opacity="0.75" />
      <circle cx="79" cy="130" r="2.6" fill={INK} opacity="0.75" />
      <rect x="1" y="22" width="5" height="14" rx="1" fill={INK} opacity="0.6" />
      <rect x="1" y="144" width="5" height="14" rx="1" fill={INK} opacity="0.6" />
    </svg>
  );
}

/**
 * The "Locker door" card animation: the locker door swings open on its hinge, then your card swings out the same way
 * and settles with a latch bounce. Reduced motion: a crossfade. `children`: the card (any 200:320 card fills it).
 * The locker fills the component's width (170px unless `className` sets one); `replay={false}` drops the Replay button.
 */
export function LockerSwing({ children, name, replay = true, className }: { children: ReactNode; name?: string; replay?: boolean; className?: string }) {
  const [run, setRun] = useState(0);
  const reduce = useReducedMotion();
  return (
    <div className={cn('flex w-[170px] flex-col items-center gap-3', className)} data-locker-swing>
      <div className="relative aspect-[100/180] w-full" style={{ perspective: 760 }}>
        <div className="absolute inset-[2%] rounded-md bg-[#0D1524]" />
        <motion.div
          key={`card${run}`}
          className="absolute inset-x-[7%] top-[8%] [&>*]:!w-full"
          style={{ transformOrigin: 'left center' }}
          initial={reduce ? { opacity: 0 } : { rotateY: -86, opacity: 1 }}
          animate={reduce ? { opacity: 1 } : { rotateY: [-86, 12, -4, 0] }}
          transition={reduce ? { duration: 0.2 } : { delay: 0.5, duration: 0.95, times: [0, 0.55, 0.8, 1], ease: 'easeOut' }}
        >
          {children}
        </motion.div>
        <motion.div
          key={`door${run}`}
          className="absolute inset-0"
          style={{ transformOrigin: 'left center' }}
          initial={reduce ? { opacity: 1 } : { rotateY: 0 }}
          animate={reduce ? { opacity: 0 } : { rotateY: -118, opacity: [1, 1, 0] }}
          transition={reduce ? { duration: 0.2 } : { duration: 0.6, ease: [0.3, 0, 0.2, 1], opacity: { duration: 0.75, times: [0, 0.8, 1] } }}
        >
          <LockerDoor name={name} className="size-full" />
        </motion.div>
      </div>
      {replay && (
        <button type="button" onClick={() => setRun((r) => r + 1)} className="rounded-full bg-white/10 px-4 py-1.5 text-xs font-extrabold uppercase text-white/80 hover:bg-white/15">
          Replay
        </button>
      )}
    </div>
  );
}

/* ── Perfect Season: your statue at your stadium's gate. ── */

const STONE = 'grayscale(1) brightness(1.18) contrast(0.78)';

/** `rise`: the statue rises out of its plinth (0.2–1.0 s), clipped at the plinth top. */
export function StatueAtGate({ look, rise = false, className }: { look: AvatarCustomization; rise?: boolean; className?: string }) {
  const reduce = useReducedMotion();
  // The statue: feet on the plinth top (y 147 of 200), 84 units tall: under the arch's keystone (the figure box is 496:840).
  const [h, foot] = [84, 147];
  const w = (h * 496) / 840;
  const top = foot - h * (830 / 840);
  const figure = <AvatarFullBody customization={look} className="w-full" />;
  return (
    <div className={cn('relative aspect-[240/200] w-[360px] overflow-hidden rounded-xl', className)} role="img" aria-label="Your statue at your stadium gate" data-statue-gate>
      <svg viewBox="0 0 240 200" className="absolute inset-0 size-full" aria-hidden>
        <rect width="240" height="200" fill="#1F3550" />
        <path d="M0 56 L30 40 H210 L240 56 V172 H0 Z" fill="#33465C" />
        <path d="M0 56 L30 40 H210 L240 56" fill="none" stroke="#4A6078" strokeWidth="3" />
        {[70, 84, 98].map((y) => (
          <path key={y} d={`M0 ${y} H240`} stroke="#2B3C50" strokeWidth="2" />
        ))}
        {[20, 220].map((x) => (
          <g key={x}>
            <rect x={x - 1.5} y="8" width="3" height="34" fill="#4A6078" />
            <rect x={x - 11} y="2" width="22" height="9" rx="1.5" fill="#4A6078" />
            {[0, 1, 2, 3].map((i) => (
              <rect key={i} x={x - 9 + i * 5} y="4" width="3.4" height="5" fill="#E9E4D6" />
            ))}
          </g>
        ))}
        <path d="M66 172 V104 A54 54 0 0 1 174 104 V172 Z" fill="#0F1824" />
        {Array.from({ length: 12 }, (_, i) => (
          <path key={i} d={`M${74 + i * 8.4} 172 V${i === 0 || i === 11 ? 100 : 66}`} stroke="#3A4C62" strokeWidth="2" />
        ))}
        <path d="M66 140 H174" stroke="#3A4C62" strokeWidth="2" />
        <path d="M66 172 V104 A54 54 0 0 1 174 104 V172" fill="none" stroke="#C7C0B0" strokeWidth="9" />
        <rect x="108" y="40" width="24" height="16" rx="1.5" fill="#C7C0B0" />
        <text x="120" y="52" textAnchor="middle" fontFamily="Poppins, sans-serif" fontWeight={900} fontSize="10" fill="#33465C">
          S3
        </text>
        <rect y="172" width="240" height="28" fill="#5C646E" />
        {[184, 194].map((y) => (
          <path key={y} d={`M0 ${y} H240`} stroke="#535B64" strokeWidth="1" />
        ))}
        <rect x="90" y="146" width="60" height="7" rx="1" fill="#B9C0C6" />
        <rect x="94" y="152" width="52" height="34" fill="#9AA3AB" />
        <rect x="90" y="184" width="60" height="6" rx="1" fill="#B9C0C6" />
        <text x="120" y="166" textAnchor="middle" fontFamily="Poppins, sans-serif" fontWeight={800} fontSize="4.8" letterSpacing="0.8" fill="#6E7882">
          PERFECT SEASON
        </text>
        <text x="120" y="177" textAnchor="middle" fontFamily="Poppins, sans-serif" fontWeight={900} fontSize="8" fill="#6E7882">
          S3
        </text>
      </svg>
      {rise && !reduce ? (
        <div className="absolute overflow-hidden" style={{ left: `${((120 - w / 2) / 240) * 100}%`, width: `${(w / 240) * 100}%`, top: `${(top / 200) * 100}%`, height: `${((foot - top) / 200) * 100}%` }} data-statue-rise>
          <motion.div initial={{ y: '102%' }} animate={{ y: '0%' }} transition={{ delay: 0.2, duration: 0.8, ease: [0.3, 0.1, 0.2, 1] }} style={{ filter: STONE }}>
            {figure}
          </motion.div>
        </div>
      ) : (
        <div className="absolute" style={{ left: `${((120 - w / 2) / 240) * 100}%`, width: `${(w / 240) * 100}%`, top: `${(top / 200) * 100}%`, filter: STONE }}>
          {figure}
        </div>
      )}
    </div>
  );
}
