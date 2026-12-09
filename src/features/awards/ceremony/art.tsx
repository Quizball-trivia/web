'use client';

/**
 * Flat golden items for the honours ceremony (dev prototype). Our own shapes only: no real trophy, award or brand
 * mark. Gold is a flat colour with one light and one dark panel; never a glow.
 */

import type { ReactNode } from 'react';
import type { GoatGame } from '@/features/awards/catalog';

export const GOLD = { base: '#D4AF37', light: '#F1D77A', dark: '#A8841F', ink: '#5E4710', pale: '#FFF4C2' } as const;
export const SILVER = { base: '#C7CBD1', light: '#EEF1F5', dark: '#8C939E', ink: '#3A414C', pale: '#FFFFFF' } as const;
export const BRONZE = { base: '#CD7F32', light: '#E9B98C', dark: '#8E531D', ink: '#4A2A0C', pale: '#F8D9B6' } as const;
export type Metal = typeof GOLD | typeof SILVER | typeof BRONZE;

/** The holographic look: flat bands of colour, no shine effects. */
export const HOLO = 'linear-gradient(125deg, #CE82FF 0 18%, #7FB0FF 18% 36%, #8EE5C2 36% 54%, #FFE57A 54% 72%, #FF9CC6 72% 90%, #CE82FF 90%)';

const { base: G, light: L, dark: D, ink: K } = GOLD;

function Svg({ children, className, view = '0 0 120 120' }: { children: ReactNode; className?: string; view?: string }) {
  return (
    <svg viewBox={view} className={className ?? 'size-full'} aria-hidden>
      {children}
    </svg>
  );
}

/* ── the ten games' golden items ─────────────────────────────────────── */

function Whistle() {
  return (
    <Svg>
      <path d="M22 30 C30 16 52 14 60 30" fill="none" stroke={D} strokeWidth="4" strokeLinecap="round" />
      <rect x="40" y="46" width="58" height="22" rx="6" fill={G} />
      <rect x="40" y="46" width="58" height="7" rx="3" fill={L} />
      <circle cx="44" cy="72" r="24" fill={G} />
      <path d="M26 60 A24 24 0 0 1 58 52 L52 62 A14 14 0 0 0 34 66 Z" fill={L} />
      <circle cx="44" cy="72" r="10" fill={D} />
      <rect x="88" y="52" width="16" height="10" rx="3" fill={D} />
      <circle cx="26" cy="46" r="6" fill="none" stroke={D} strokeWidth="4" />
    </Svg>
  );
}

function Grid() {
  const lines = [40, 80];
  return (
    <Svg>
      <rect x="10" y="10" width="100" height="100" rx="14" fill={G} />
      <rect x="10" y="10" width="100" height="16" rx="8" fill={L} opacity="0.7" />
      {lines.map((p) => (
        <g key={p}>
          <rect x={p - 3 + 0} y="18" width="6" height="84" rx="3" fill={D} />
          <rect x="18" y={p - 3} width="84" height="6" rx="3" fill={D} />
        </g>
      ))}
      {[[25, 25], [60, 60], [95, 95]].map(([x, y]) => (
        <path key={x} d={`M${x! - 9} ${y! - 9} L${x! + 9} ${y! + 9} M${x! + 9} ${y! - 9} L${x! - 9} ${y! + 9}`} stroke={K} strokeWidth="6" strokeLinecap="round" />
      ))}
      <circle cx="95" cy="25" r="10" fill="none" stroke={L} strokeWidth="6" />
      <circle cx="25" cy="95" r="10" fill="none" stroke={L} strokeWidth="6" />
    </Svg>
  );
}

/** One dart drawn flat along +x: point, barrel with grip rings, shaft, two fins. */
function Dart({ y }: { y: number }) {
  return (
    <g transform={`translate(0 ${y})`}>
      <path d="M2 0 L18 -2.5 L18 2.5 Z" fill={K} />
      <rect x="18" y="-6" width="38" height="12" rx="6" fill={G} />
      {[26, 34, 42].map((x) => (
        <rect key={x} x={x} y="-6" width="3" height="12" fill={D} />
      ))}
      <rect x="18" y="-6" width="38" height="4" rx="2" fill={L} />
      <rect x="56" y="-2" width="26" height="4" rx="2" fill={D} />
      <path d="M76 0 L100 -18 L112 -18 L94 0 Z" fill={L} />
      <path d="M76 0 L100 18 L112 18 L94 0 Z" fill={G} />
    </g>
  );
}
function Darts() {
  return (
    <Svg>
      <g transform="rotate(-38 60 60) translate(4 0)">
        <Dart y={34} />
        <Dart y={60} />
        <Dart y={86} />
      </g>
    </Svg>
  );
}

function Board() {
  return (
    <Svg>
      <rect x="26" y="6" width="68" height="108" rx="10" fill={G} />
      <rect x="26" y="6" width="68" height="14" rx="7" fill={L} />
      {Array.from({ length: 10 }, (_, i) => (
        <g key={i}>
          <rect x="34" y={24 + i * 8.6} width="12" height="6" rx="2" fill={D} />
          <rect x="50" y={24 + i * 8.6} width={36 - (i % 3) * 6} height="6" rx="2" fill={i < 3 ? K : D} />
        </g>
      ))}
    </Svg>
  );
}

function Notebook() {
  return (
    <Svg>
      <rect x="22" y="12" width="78" height="98" rx="8" fill={G} />
      <rect x="22" y="12" width="14" height="98" rx="6" fill={D} />
      {Array.from({ length: 7 }, (_, i) => (
        <circle key={i} cx="29" cy={22 + i * 13} r="3.5" fill={L} />
      ))}
      <rect x="44" y="24" width="48" height="74" rx="4" fill={L} />
      <path d="M44 61 H92 M68 24 V98" stroke={D} strokeWidth="1.6" />
      <circle cx="68" cy="61" r="8" fill="none" stroke={D} strokeWidth="1.6" />
      {[[56, 36], [80, 36], [52, 52], [84, 52], [60, 72], [76, 72], [68, 88]].map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="3.6" fill={K} />
      ))}
    </Svg>
  );
}

function Crest({ x, light }: { x: number; light?: boolean }) {
  return (
    <g transform={`translate(${x} 0)`}>
      <path d="M0 22 L28 14 L56 22 L56 56 C56 80 38 94 28 100 C18 94 0 80 0 56 Z" fill={light ? L : G} />
      <path d="M8 28 L28 22 L48 28 L48 56 C48 74 36 85 28 90 C20 85 8 74 8 56 Z" fill={light ? G : D} />
      <path d="M28 38 L32 50 L44 50 L34 57 L38 69 L28 62 L18 69 L22 57 L12 50 L24 50 Z" fill={light ? L : G} />
    </g>
  );
}
function Crests() {
  return (
    <Svg>
      <Crest x={10} />
      <Crest x={54} light />
    </Svg>
  );
}

function Flag() {
  return (
    <Svg>
      <rect x="40" y="12" width="6" height="88" rx="3" fill={D} />
      <path d="M46 14 L96 32 L46 52 Z" fill={G} />
      <path d="M46 14 L96 32 L46 26 Z" fill={L} />
      <rect x="22" y="96" width="44" height="10" rx="5" fill={G} />
      <rect x="14" y="104" width="60" height="8" rx="4" fill={D} />
    </Svg>
  );
}

function Stopwatch() {
  return (
    <Svg>
      <rect x="52" y="6" width="16" height="12" rx="3" fill={D} />
      <rect x="86" y="22" width="12" height="8" rx="3" fill={D} transform="rotate(40 92 26)" />
      <circle cx="60" cy="66" r="44" fill={G} />
      <circle cx="60" cy="66" r="34" fill={L} />
      {Array.from({ length: 12 }, (_, i) => (
        <rect key={i} x="58.5" y="35" width="3" height={i % 3 ? 5 : 9} rx="1.5" fill={D} transform={`rotate(${i * 30} 60 66)`} />
      ))}
      <rect x="58" y="42" width="4" height="26" rx="2" fill={K} transform="rotate(35 60 66)" />
      <circle cx="60" cy="66" r="5" fill={K} />
    </Svg>
  );
}

function Tape() {
  return (
    <Svg>
      <path d="M60 70 H112 V84 H60 Z" fill={L} />
      {Array.from({ length: 9 }, (_, i) => (
        <rect key={i} x={66 + i * 5.5} y="70" width="1.6" height={i % 2 ? 5 : 8} fill={D} />
      ))}
      <rect x="108" y="66" width="6" height="22" rx="2" fill={D} />
      <rect x="10" y="30" width="62" height="62" rx="18" fill={G} />
      <circle cx="41" cy="61" r="20" fill={D} />
      <circle cx="41" cy="61" r="12" fill={L} />
      <rect x="10" y="30" width="62" height="12" rx="6" fill={L} opacity="0.6" />
    </Svg>
  );
}

function Chain() {
  const link = (x: number, y: number, r: number, fill: string) => (
    <rect key={`${x}`} x={x} y={y} width="40" height="22" rx="11" fill="none" stroke={fill} strokeWidth="8" transform={`rotate(${r} ${x + 20} ${y + 11})`} />
  );
  return (
    <Svg>
      {link(6, 72, -30, D)}
      {link(30, 56, -30, G)}
      {link(54, 40, -30, D)}
      {link(78, 24, -30, G)}
    </Svg>
  );
}

const GAME_ITEM: Record<GoatGame, () => ReactNode> = {
  'quiz-match': Whistle,
  'tic-tac-toe': Grid,
  'darts-501': Darts,
  tenable: Board,
  'football-draft': Notebook,
  'played-for-both': Crests,
  minesweeper: Flag,
  'what-minute': Stopwatch,
  'closest-wins': Tape,
  'name-chain': Chain,
};

export function GameItem({ game, className }: { game: GoatGame; className?: string }) {
  const Art = GAME_ITEM[game];
  return (
    <div className={className ?? 'size-full'} data-game-item={game}>
      <Art />
    </div>
  );
}

/* ── stamps, trophies, cabinet ───────────────────────────────────────── */

/** A round rubber stamp in gold ink: "S3 · GOAT" over the game. */
export function GoatStamp({ top = 'S3 · GOAT', bottom, className, ink = G }: { top?: string; bottom: string; className?: string; ink?: string }) {
  return (
    <div className={className} style={{ color: ink }} data-goat-stamp>
      <div className="grid size-full place-items-center rounded-full border-[3px] border-current p-[6%]">
        <div className="grid size-full place-items-center rounded-full border border-current text-center font-poppins leading-none">
          <div>
            <div className="text-[0.55em] font-extrabold tracking-[0.18em]">{top}</div>
            <div className="mt-[0.2em] max-w-[7em] text-[0.62em] font-extrabold uppercase leading-[1.05]">{bottom}</div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** A crest (a shield) with one star per GOAT: the Treble's crest. Worn, not lifted, so never a cup. */
export function TrebleCrest({ stars, className }: { stars: number; className?: string }) {
  const spread = 16;
  const x0 = 60 - ((stars - 1) * spread) / 2;
  return (
    <Svg className={className}>
      <path d="M60 6 L104 18 L104 58 C104 86 82 104 60 114 C38 104 16 86 16 58 L16 18 Z" fill={G} />
      <path d="M60 6 L104 18 L104 58 C104 86 82 104 60 114 Z" fill={D} />
      <path d="M60 18 L92 27 L92 58 C92 78 77 92 60 100 C43 92 28 78 28 58 L28 27 Z" fill="#1B1405" />
      {Array.from({ length: stars }, (_, i) => (
        <path key={i} transform={`translate(${x0 + i * spread - 8} 38) scale(0.66)`} d="M12 0 L15 8 L24 8 L17 13 L20 22 L12 17 L4 22 L7 13 L0 8 L9 8 Z" fill={L} />
      ))}
      <text x="60" y="80" textAnchor="middle" fontFamily="Poppins, sans-serif" fontWeight="800" fontSize="11" letterSpacing="1.4" fill={G}>
        GOAT ×{stars}
      </text>
    </Svg>
  );
}

export function Cabinet({ className }: { className?: string }) {
  return (
    <Svg className={className}>
      <rect x="14" y="8" width="92" height="104" rx="8" fill={D} />
      <rect x="20" y="14" width="80" height="92" rx="4" fill="#1B1405" />
      {[0, 1, 2].map((row) => (
        <g key={row}>
          <rect x="20" y={40 + row * 30} width="80" height="4" fill={G} />
          {[0, 1, 2, 3].map((c) => (
            <g key={c}>
              <circle cx={32 + c * 19} cy={28 + row * 30} r="7.5" fill={G} />
              <circle cx={32 + c * 19} cy={28 + row * 30} r="4" fill={L} />
            </g>
          ))}
        </g>
      ))}
      <rect x="14" y="8" width="92" height="8" rx="4" fill={L} />
    </Svg>
  );
}

/* ── the season's top honours ────────────────────────────────────────── */

function Boot({ m }: { m: Metal }) {
  return (
    <g>
      <path d="M18 34 C18 26 26 22 36 22 L46 22 C50 30 54 38 62 42 L96 50 C108 53 112 62 108 70 L20 70 C14 70 12 64 14 58 Z" fill={m.base} />
      <path d="M36 22 L46 22 C50 30 54 38 62 42 L60 48 C50 44 42 34 36 22 Z" fill={m.light} />
      <path d="M48 38 L54 44 M54 32 L60 38 M60 28" stroke={m.ink} strokeWidth="3" strokeLinecap="round" />
      <rect x="12" y="68" width="98" height="8" rx="4" fill={m.dark} />
      {[24, 42, 66, 90].map((x) => (
        <rect key={x} x={x} y="74" width="6" height="7" rx="2" fill={m.ink} />
      ))}
    </g>
  );
}
/** A pair of boots in a metal (the Boots results). */
export function GoldBoots({ className, metal = GOLD }: { className?: string; metal?: Metal }) {
  return (
    <Svg className={className} view="0 0 120 130">
      <g transform="translate(-6 4)">
        <Boot m={metal} />
      </g>
      <g transform="translate(8 46)">
        <Boot m={metal} />
      </g>
    </Svg>
  );
}

function Glove({ x, flip }: { x: number; flip?: boolean }) {
  return (
    <g transform={`translate(${x} 0)${flip ? ' translate(52 0) scale(-1 1)' : ''}`}>
      <rect x="4" y="22" width="11" height="40" rx="5.5" fill={G} transform="rotate(-24 9 52)" />
      {[0, 1, 2, 3].map((i) => (
        <rect key={i} x={14 + i * 9} y={10 - (i === 1 || i === 2 ? 6 : 0)} width="9" height="44" rx="4.5" fill={i % 2 ? L : G} />
      ))}
      <rect x="10" y="40" width="42" height="40" rx="12" fill={G} />
      <rect x="10" y="80" width="42" height="18" rx="5" fill={D} />
      <rect x="10" y="84" width="42" height="5" fill={K} opacity="0.5" />
    </g>
  );
}
export function GoldGloves({ className }: { className?: string }) {
  return (
    <Svg className={className} view="0 0 120 110">
      <g transform="translate(2 6) rotate(-8 30 50)">
        <Glove x={0} />
      </g>
      <g transform="translate(64 6) rotate(8 30 50)">
        <Glove x={0} flip />
      </g>
    </Svg>
  );
}

/** The Ever-present armband: a gold band seen round an arm, "EVER-PRESENT" and the season. */
export function Armband({ className, label = 'EVER-PRESENT · S3' }: { className?: string; label?: string }) {
  return (
    <Svg className={className} view="0 0 120 80">
      <ellipse cx="60" cy="58" rx="54" ry="14" fill={D} />
      <rect x="6" y="20" width="108" height="38" fill={G} />
      <ellipse cx="60" cy="20" rx="54" ry="14" fill={L} />
      <ellipse cx="60" cy="20" rx="44" ry="9" fill="#2A2108" />
      <rect x="6" y="30" width="108" height="4" fill={D} />
      <rect x="6" y="48" width="108" height="4" fill={D} />
      <text x="60" y="45.5" textAnchor="middle" fontFamily="Poppins, sans-serif" fontWeight="800" fontSize="9" letterSpacing="1.2" fill={K}>
        {label}
      </text>
    </Svg>
  );
}

/** The gold album cover (Shmanini, the season's sticker album). */
export function AlbumCover({ className, owner }: { className?: string; owner?: string }) {
  return (
    <div className={className} data-album-cover>
      <div className="relative size-full overflow-hidden rounded-[10px]" style={{ backgroundColor: G }}>
        <div className="absolute inset-y-0 left-0 w-[11%]" style={{ backgroundColor: D }} />
        <div className="absolute -right-[30%] top-0 h-full w-[38%] rotate-[18deg]" style={{ backgroundColor: L, opacity: 0.45 }} />
        <div className="absolute inset-[7%] left-[16%] rounded-[6px] border-2" style={{ borderColor: K }} />
        <div className="absolute inset-x-0 top-[18%] pl-[11%] text-center font-poppins font-extrabold uppercase" style={{ color: K }}>
          <div className="text-[11px] tracking-[0.24em]">Shmanini</div>
          <div className="mt-1 text-[34px] leading-none">S3</div>
          <div className="mx-auto mt-2 h-[2px] w-1/3" style={{ backgroundColor: K }} />
          <div className="mt-2 text-[10px] tracking-[0.16em]">Sticker album</div>
        </div>
        <div className="absolute inset-x-0 bottom-[10%] pl-[11%] text-center font-poppins font-extrabold" style={{ color: K }}>
          <div className="text-[13px]">108 / 108</div>
          {owner && <div className="mx-auto mt-0.5 max-w-[80%] truncate text-[11px] uppercase tracking-[0.08em]">{owner}</div>}
        </div>
      </div>
    </div>
  );
}
