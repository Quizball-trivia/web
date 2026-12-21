'use client';

/**
 * The results trophies (docs/season3/AWARDS-WHEN-AND-WHY.md §3–4), in the Golden Ball's family: flat metal, a navy
 * plinth with a metal base and an engraved plate. Our own shapes and names only: no real trophy's outline or mark.
 */

import { useId, type ComponentType, type ReactNode } from 'react';
import { BallShape, GoldenBallTrophy, METAL, type BallMetal } from './GoldenBall';

type Pal = (typeof METAL)['gold'];
const NAVY = '#14213D';

export type TrophyArtProps = {
  metal?: BallMetal;
  /** Engraved on the plate (a season, a game's name, a span of seasons). */
  plate?: string;
  className?: string;
  title?: string;
  /** Team of the Season: which of the 11 places (0 keeper, 1–4 back four, 5–7 midfield, 8–10 front three) is yours. */
  spot?: number;
};

function Svg({ w, h, title, className, children }: { w: number; h: number; title?: string; className?: string; children: ReactNode }) {
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className={className} role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      {children}
    </svg>
  );
}

/** The shared plinth: navy, flaring slightly, on a metal base, with the plate. Same proportions as the Golden Ball's. */
function Plinth({ c, y, half, h = 34, cx = 50, plate, plateW = 30 }: { c: Pal; y: number; half: number; h?: number; cx?: number; plate?: string; plateW?: number }) {
  const py = y + (h - 13) / 2 - 1.5;
  const fs = plate ? Math.min(8, (plateW - 4) / (plate.length * 0.62)) : 8;
  return (
    <>
      <path d={`M${cx - half} ${y} h${half * 2} l3 ${h} h${-(half * 2 + 6)} Z`} fill={NAVY} />
      <rect x={cx - half - 3} y={y + h} width={half * 2 + 6} height="8" rx="2" fill={c.base} />
      <rect x={cx - half - 3} y={y + h + 6} width={half * 2 + 6} height="2" fill={c.shade} />
      {plate !== undefined && (
        <>
          <rect x={cx - plateW / 2} y={py} width={plateW} height="13" rx="2" fill={c.base} />
          <text x={cx} y={py + 6.5 + fs * 0.37} textAnchor="middle" fontFamily="Poppins, sans-serif" fontWeight={900} fontSize={fs} fill={NAVY}>
            {plate}
          </text>
        </>
      )}
    </>
  );
}

/** The metal drum every trophy stands on, at the plinth's top (y 92–99 in a 100-wide box). */
function Drum({ c, half = 20, cx = 50, y = 92 }: { c: Pal; half?: number; cx?: number; y?: number }) {
  return (
    <>
      <rect x={cx - half} y={y} width={half * 2} height="7" rx="2" fill={c.base} />
      <rect x={cx - half} y={y + 5} width={half * 2} height="2" fill={c.shade} />
    </>
  );
}

function starPoints(cx: number, cy: number, R: number, r: number, rot = 0): [number, number][] {
  return Array.from({ length: 10 }, (_, i) => {
    const a = ((i * 36 + rot) * Math.PI) / 180;
    const d = i % 2 ? r : R;
    return [cx + d * Math.sin(a), cy - d * Math.cos(a)];
  });
}
const pts = (p: [number, number][]) => p.map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`).join(' ');

/** A faceted flat star: each point split into a light and a darker half. */
function FacetStar({ cx, cy, R, r, light, dark, rot = 0 }: { cx: number; cy: number; R: number; r: number; light: string; dark: string; rot?: number }) {
  const p = starPoints(cx, cy, R, r, rot);
  return (
    <g>
      {p.map((pt, i) => {
        const next = p[(i + 1) % 10];
        return <polygon key={i} points={pts([[cx, cy], pt, next])} fill={i % 2 ? light : dark} />;
      })}
    </g>
  );
}

/* ── 1. Season Cup ─────────────────────────────────────────────────── */

/** A big cup with square loop handles; the game's name on a wide plate. 100 × 150. */
export function SeasonCupTrophy({ metal = 'gold', plate = 'S3', className, title }: TrophyArtProps) {
  const c = METAL[metal];
  const clip = useId();
  const bowl = 'M16 10 H84 C84 46 70 66 50 70 C30 66 16 46 16 10 Z';
  const handle = (d: string) => (
    <>
      <path d={d} fill="none" stroke={c.deep} strokeWidth="8" strokeLinejoin="round" />
      <path d={d} fill="none" stroke={c.base} strokeWidth="4.5" strokeLinejoin="round" />
    </>
  );
  return (
    <Svg w={100} h={150} title={title} className={className}>
      {handle('M18 17 H9 Q5 17 5 21 V39 Q5 43 9 43 H24')}
      {handle('M82 17 H91 Q95 17 95 21 V39 Q95 43 91 43 H76')}
      <defs>
        <clipPath id={clip}>
          <path d={bowl} />
        </clipPath>
      </defs>
      <path d={bowl} fill={c.base} />
      <g clipPath={`url(#${clip})`}>
        <path d="M84 10 C84 46 70 66 50 70 C62 60 72 44 73 10 Z" fill={c.shade} />
        <path d="M23 14 C23 34 28 48 37 58 C33 46 30 32 30 14 Z" fill={c.light} />
        <rect x="10" y="20" width="80" height="4" fill={c.deep} />
        <rect x="10" y="57" width="80" height="3" fill={c.deep} />
      </g>
      <FacetStar cx={50} cy={39} R={11} r={4.6} light={c.light} dark={c.shade} />
      <rect x="12" y="5" width="76" height="7" rx="3.5" fill={c.base} />
      <rect x="12" y="10" width="76" height="2" fill={c.shade} />
      <ellipse cx="50" cy="7.6" rx="33" ry="1.7" fill={c.deep} />
      <path d="M44 69 h12 l-1 6 h-10 Z" fill={c.shade} />
      <rect x="39" y="74" width="22" height="5" rx="2.5" fill={c.base} />
      <path d="M45 79 h10 l7 13 h-24 Z" fill={c.shade} />
      <path d="M45 79 h4 l-3 13 h-8 Z" fill={c.base} />
      <Drum c={c} half={24} />
      <Plinth c={c} y={99} half={26} plate={plate} plateW={46} />
    </Svg>
  );
}

/* ── 2. Challenger Cup ─────────────────────────────────────────────── */

/** A tall slim cup with no handles and climbing chevrons. 100 × 150. */
export function ChallengerCupTrophy({ metal = 'silver', plate = 'S3', className, title }: TrophyArtProps) {
  const c = METAL[metal];
  const clip = useId();
  const body = 'M31 7 H69 C68 32 63 52 56 62 L50 68 L44 62 C37 52 32 32 31 7 Z';
  return (
    <Svg w={100} h={150} title={title} className={className}>
      <defs>
        <clipPath id={clip}>
          <path d={body} />
        </clipPath>
      </defs>
      <path d={body} fill={c.base} />
      <g clipPath={`url(#${clip})`}>
        <path d="M69 7 C68 32 63 52 56 62 L50 68 C55 56 60 36 60 7 Z" fill={c.shade} />
        <path d="M37 10 C37 28 40 42 45 52 C43 40 42 26 42 10 Z" fill={c.light} />
      </g>
      <path d="M41 33 L50 24 L59 33 M41 45 L50 36 L59 45" fill="none" stroke={c.deep} strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="28" y="3" width="44" height="6" rx="3" fill={c.base} />
      <rect x="28" y="7" width="44" height="2" fill={c.shade} />
      <rect x="47" y="66" width="6" height="18" fill={c.shade} />
      <rect x="42" y="74" width="16" height="4" rx="2" fill={c.base} />
      <path d="M46 84 h8 l8 8 h-24 Z" fill={c.shade} />
      <Drum c={c} half={20} />
      <Plinth c={c} y={99} half={22} plate={plate} />
    </Svg>
  );
}

/* ── 3. Nations Globe ──────────────────────────────────────────────── */

/** A banded globe in a half ring, on a fluted column. No figures. 100 × 150. */
export function NationsGlobeTrophy({ metal = 'gold', plate = 'S3', className, title }: TrophyArtProps) {
  const c = METAL[metal];
  const clip = useId();
  return (
    <Svg w={100} h={150} title={title} className={className}>
      <defs>
        <clipPath id={clip}>
          <circle cx="50" cy="38" r="30" />
        </clipPath>
      </defs>
      <circle cx="50" cy="38" r="30" fill={c.base} />
      <g clipPath={`url(#${clip})`}>
        <circle cx="50" cy="38" r="34" fill="none" stroke={c.shade} strokeWidth="12" transform="translate(12 12)" />
        <ellipse cx="38" cy="22" rx="10" ry="6" fill={c.light} transform="rotate(-30 38 22)" />
        <g transform="rotate(-20 50 38)" fill="none" stroke={c.line} strokeWidth="2.2">
          <line x1="50" y1="4" x2="50" y2="72" />
          <ellipse cx="50" cy="38" rx="12" ry="31" />
          <ellipse cx="50" cy="38" rx="23" ry="31" />
          <line x1="14" y1="38" x2="86" y2="38" />
          <line x1="16" y1="23" x2="84" y2="23" />
          <line x1="16" y1="53" x2="84" y2="53" />
        </g>
      </g>
      <circle cx="50" cy="38" r="30" fill="none" stroke={c.deep} strokeWidth="2.5" />
      <path d="M50 2.5 A35.5 35.5 0 0 1 50 73.5" fill="none" stroke={c.deep} strokeWidth="5" transform="rotate(-20 50 38)" />
      <path d="M50 2.5 A35.5 35.5 0 0 1 50 73.5" fill="none" stroke={c.base} strokeWidth="2.4" transform="rotate(-20 50 38)" />
      <path d="M41 68 h18 l-3 7 h-12 Z" fill={c.shade} />
      <rect x="37" y="74" width="26" height="5" rx="2" fill={c.base} />
      <rect x="41" y="79" width="18" height="13" fill={c.base} />
      <path d="M45 80 V91 M50 80 V91 M55 80 V91" stroke={c.deep} strokeWidth="1.6" />
      <rect x="53" y="79" width="6" height="13" fill={c.shade} opacity="0.7" />
      <Drum c={c} half={22} />
      <Plinth c={c} y={99} half={24} plate={plate} />
    </Svg>
  );
}

/* ── 4. Boot ───────────────────────────────────────────────────────── */

/** A football boot standing on its studs. 100 × 150. */
export function BootTrophy({ metal = 'gold', plate = 'S3', className, title }: TrophyArtProps) {
  const c = METAL[metal];
  return (
    <Svg w={100} h={150} title={title} className={className}>
      <rect x="45" y="80" width="10" height="12" fill={c.shade} />
      <g transform="translate(-2 4) rotate(-7 50 82)">
        <path d="M14 81 h7 v5 h-7 Z M25 81 h7 v5 h-7 Z M60 81 h7 v5 h-7 Z M71 81 h7 v5 h-7 Z M82 80 h6 l-1 5 h-5 Z" fill={c.deep} />
        <path d="M15 34 Q22 31 28 36 L36 44 Q39 36 46 37 L51 44 L70 55 Q87 60 93 68 Q96 75 89 77 H14 Q10 77 10 72 L11 42 Q12 35 15 34 Z" fill={c.base} />
        <path d="M10 72 L11 42 Q12 35 15 34 Q19 54 22 77 H14 Q10 77 10 72 Z" fill={c.shade} />
        <path d="M10 70 H95 Q94 75 89 77 H14 Q10 77 10 70 Z" fill={c.shade} />
        <path d="M66 58 Q83 61 91 68 Q79 66 66 62 Z" fill={c.light} />
        <path d="M52 46 l-2.2 4.4 M57.5 49 l-2.2 4.4 M63 52 l-2.2 4.4 M68.5 55 l-2.2 4.4" stroke={c.light} strokeWidth="2.6" strokeLinecap="round" />
        <path d="M10 76 H91 Q89 81 84 81 H15 Q10 81 10 76 Z" fill={c.deep} />
        <FacetStar cx={27} cy={58} R={7} r={3} light={c.light} dark={c.shade} rot={7} />
      </g>
      <Drum c={c} half={20} />
      <Plinth c={c} y={99} half={24} plate={plate} />
    </Svg>
  );
}

/* ── 5. Glove ──────────────────────────────────────────────────────── */

/** A goalkeeper glove, palm out, fingers up, on its wrist strap. 100 × 150. */
export function GloveTrophy({ metal = 'gold', plate = 'S3', className, title }: TrophyArtProps) {
  const c = METAL[metal];
  const finger = (x: number, y: number, w: number, h: number) => <rect x={x} y={y} width={w} height={h} rx={w / 2} fill={c.base} stroke={c.deep} strokeWidth="1.6" />;
  return (
    <Svg w={100} h={150} title={title} className={className}>
      <rect x="20" y="40" width="13" height="32" rx="6.5" fill={c.base} stroke={c.deep} strokeWidth="1.6" transform="rotate(-32 27 68)" />
      {finger(30, 15, 11, 40)}
      {finger(41, 8, 11.5, 46)}
      {finger(52.5, 11, 11, 44)}
      {finger(63.5, 20, 10, 36)}
      <path d="M30 42 H74 V66 Q74 76 64 76 H38 Q30 76 30 66 Z" fill={c.base} />
      <path d="M66 42 H74 V66 Q74 76 64 76 H62 Q67 70 66 60 Z" fill={c.shade} />
      <rect x="36" y="47" width="30" height="22" rx="5" fill={c.shade} />
      <path d="M41 53 H61 M41 58 H61 M41 63 H61" stroke={c.base} strokeWidth="1.8" />
      <path d="M33 18 v18 M44 12 v20" stroke={c.light} strokeWidth="2.4" strokeLinecap="round" />
      <rect x="31" y="74" width="42" height="18" rx="3" fill={c.shade} />
      <rect x="28" y="77" width="48" height="9" rx="3" fill={c.deep} />
      <rect x="58" y="78.5" width="15" height="6" rx="2" fill={c.light} />
      <Drum c={c} half={22} />
      <Plinth c={c} y={99} half={24} plate={plate} />
    </Svg>
  );
}

/* ── 6. Playmaker ──────────────────────────────────────────────────── */

/** A No. 10 shirt on a stand. 100 × 150. */
export function PlaymakerTrophy({ metal = 'gold', plate = 'S3', className, title }: TrophyArtProps) {
  const c = METAL[metal];
  const shirt = 'M35 14 Q50 22 65 14 L85 22 L96 44 L81 51 L76 42 V84 H24 V42 L19 51 L4 44 L15 22 Z';
  return (
    <Svg w={100} h={150} title={title} className={className}>
      <rect x="45" y="83" width="10" height="9" fill={c.shade} />
      <path d={shirt} fill={c.base} stroke={c.deep} strokeWidth="2" strokeLinejoin="round" />
      <path d="M66 15 L84 22.5 L95 44 L81 50.5 L76 42 V83 H68 Q72 50 66 15 Z" fill={c.shade} />
      <path d="M8 42 L18 37 M92 42 L82 37" stroke={c.deep} strokeWidth="2.4" />
      <path d="M35 14 Q50 22 65 14 Q58 28 50 28 Q42 28 35 14 Z" fill={c.deep} />
      <path d="M38 16 Q50 22 62 16 Q56 24 50 24 Q44 24 38 16 Z" fill={c.light} />
      <text x="50" y="72" textAnchor="middle" fontFamily="Poppins, sans-serif" fontWeight={900} fontSize="32" letterSpacing="-1.5" fill={NAVY}>
        10
      </text>
      <Drum c={c} half={20} />
      <Plinth c={c} y={99} half={24} plate={plate} />
    </Svg>
  );
}

/* ── 7. The Wall ───────────────────────────────────────────────────── */

/** A shield built of bricks, with battlements. 100 × 150. */
export function WallTrophy({ metal = 'gold', plate = 'S3', className, title }: TrophyArtProps) {
  const c = METAL[metal];
  const clip = useId();
  const shield = 'M14 16 H86 V46 C86 66 70 80 50 90 C30 80 14 66 14 46 Z';
  const bricks: ReactNode[] = [];
  for (let r = 0; r < 8; r++) {
    const y = 16 + r * 9.5;
    const off = r % 2 ? 0 : -9;
    for (let x = 14 + off; x < 86; x += 18) {
      const k = (r * 3 + Math.round(x)) % 5;
      bricks.push(<rect key={`${r}-${x}`} x={x + 0.9} y={y + 0.9} width="16.2" height="7.7" rx="1" fill={k === 0 ? c.light : x > 58 ? c.shade : c.base} />);
    }
  }
  return (
    <Svg w={100} h={150} title={title} className={className}>
      <path d="M45 86 h10 l3 6 h-16 Z" fill={c.shade} />
      <path d="M14 6 h14 v10 h-14 Z M43 6 h14 v10 h-14 Z M72 6 h14 v10 h-14 Z" fill={c.base} stroke={c.deep} strokeWidth="2" />
      <defs>
        <clipPath id={clip}>
          <path d={shield} />
        </clipPath>
      </defs>
      <path d={shield} fill={c.deep} />
      <g clipPath={`url(#${clip})`}>{bricks}</g>
      <path d={shield} fill="none" stroke={c.deep} strokeWidth="3" strokeLinejoin="round" />
      <Drum c={c} half={20} />
      <Plinth c={c} y={99} half={24} plate={plate} />
    </Svg>
  );
}

/* ── 8. Breakthrough ───────────────────────────────────────────────── */

/** A star rising on its own trail. 100 × 150. */
export function BreakthroughTrophy({ metal = 'gold', plate = 'S3', className, title }: TrophyArtProps) {
  const c = METAL[metal];
  return (
    <Svg w={100} h={150} title={title} className={className}>
      <path d="M46 92 L52 54 h5 L56 92 Z" fill={c.shade} />
      <path d="M46 92 L52 54 h2 L50 92 Z" fill={c.base} />
      {/* Streaks trailing down-left from the star: it is rising up and to the right. */}
      {[
        { o: -9, len: 44, fill: c.shade },
        { o: 0, len: 56, fill: c.base },
        { o: 9, len: 38, fill: c.shade },
      ].map(({ o, len, fill }) => {
        const [sx, sy] = [58 + o * 0.8, 32 + o * 0.6];
        const tail: [number, number] = [sx - len * 0.6, sy + len * 0.8];
        return <polygon key={o} points={pts([[sx + 2.7, sy + 2], [sx - 2.7, sy - 2], tail])} fill={fill} />;
      })}
      <FacetStar cx={58} cy={32} R={28} r={12} light={c.light} dark={c.base} rot={14} />
      <polygon points={pts(starPoints(58, 32, 28, 12, 14))} fill="none" stroke={c.deep} strokeWidth="2" strokeLinejoin="round" />
      <Drum c={c} half={20} />
      <Plinth c={c} y={99} half={24} plate={plate} />
    </Svg>
  );
}

/* ── 9. Ball of the Era ────────────────────────────────────────────── */

/** Small balls scattered on the base's top face: [x, y, r]. */
const SMALL_BALLS: [number, number, number][] = [[24, 146, 3.6], [34, 146, 3.6], [86, 146, 3.6], [96, 146, 3.6], [20, 152, 4.2], [30, 152, 4.2], [40, 152, 4.2], [80, 152, 4.2], [90, 152, 4.2], [100, 152, 4.2], [22, 158, 4.2], [32, 158, 4.2], [44, 158, 4.2], [56, 158, 4.2], [66, 158, 4.2], [76, 158, 4.2], [88, 158, 4.2], [98, 158, 4.2], [18, 164, 4.6], [28, 164, 4.6], [40, 164, 4.6], [52, 164, 4.6], [70, 164, 4.6], [82, 164, 4.6], [94, 164, 4.6], [104, 164, 4.6]];

function SmallBall({ c, x, y, r }: { c: Pal; x: number; y: number; r: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill={c.base} stroke={c.deep} strokeWidth="0.7" />
      <circle cx={x + r * 0.22} cy={y + r * 0.22} r={r * 0.72} fill="none" stroke={c.shade} strokeWidth={r * 0.3} opacity="0.8" />
      <circle cx={x - r * 0.35} cy={y - r * 0.38} r={r * 0.28} fill={c.light} />
    </g>
  );
}

/**
 * Ball of the Era (owner 12-07, from a photo of the real once-ever award): a big gold ball on a burst of dark red-brown
 * crystal shards rising from a narrow stem, on a square rough base scattered with small gold balls, gold plate in
 * front. Our name only. 120 × 190.
 */
export function SuperGoldenBallTrophy({ metal = 'gold', plate = 'S3–S6', className, title }: TrophyArtProps) {
  const c = METAL[metal];
  const clip = useId();
  return (
    <Svg w={120} h={190} title={title} className={className}>
      <path d="M14 162 L26 140 H94 L106 162 Z" fill="#4A1A11" />
      <path d="M14 162 H106 V180 H14 Z" fill="#331009" />
      <path d="M14 162 L18 158 L24 161 L30 157 L38 160 L46 156 L54 159 L62 156 L70 160 L80 157 L88 160 L96 157 L106 162 Z" fill="#5E2316" />
      <path d="M14 180 H106" stroke="#1E0905" strokeWidth="1.5" />
      <path d="M52.5 138 L57.5 138 L43.7 114.0 L24.0 78 L31.7 114.0 Z" fill="#5A1E14" stroke="#2A0D08" strokeWidth="0.8" strokeLinejoin="round" />
      <path d="M37.7 114.0 L24.0 78" stroke="#B5523A" strokeWidth="1.2" opacity="0.75" strokeLinecap="round" />
      <path d="M53.7 138 L58.7 138 L48.8 108.0 L33.0 66 L37.8 108.0 Z" fill="#7A2A1C" stroke="#2A0D08" strokeWidth="0.8" strokeLinejoin="round" />
      <path d="M55.1 138 L60.1 138 L54.5 118.0 L43.0 86 L44.5 118.0 Z" fill="#3E140D" stroke="#2A0D08" strokeWidth="0.8" strokeLinejoin="round" />
      <path d="M49.5 118.0 L43.0 86" stroke="#B5523A" strokeWidth="1.2" opacity="0.75" strokeLinecap="round" />
      <path d="M56.4 138 L61.4 138 L60.0 111.0 L52.0 72 L50.0 111.0 Z" fill="#6B2418" stroke="#2A0D08" strokeWidth="0.8" strokeLinejoin="round" />
      <path d="M57.6 138 L62.6 138 L65.1 122.0 L61.0 94 L56.1 122.0 Z" fill="#8E3622" stroke="#2A0D08" strokeWidth="0.8" strokeLinejoin="round" />
      <path d="M60.6 122.0 L61.0 94" stroke="#B5523A" strokeWidth="1.2" opacity="0.75" strokeLinecap="round" />
      <path d="M58.8 138 L63.8 138 L70.6 118.0 L69.0 86 L60.6 118.0 Z" fill="#4A170F" stroke="#2A0D08" strokeWidth="0.8" strokeLinejoin="round" />
      <path d="M59.9 138 L64.9 138 L76.0 110.0 L77.0 70 L65.0 110.0 Z" fill="#5A1E14" stroke="#2A0D08" strokeWidth="0.8" strokeLinejoin="round" />
      <path d="M70.5 110.0 L77.0 70" stroke="#B5523A" strokeWidth="1.2" opacity="0.75" strokeLinecap="round" />
      <path d="M61.1 138 L66.1 138 L81.6 117.0 L86.0 84 L70.6 117.0 Z" fill="#7A2A1C" stroke="#2A0D08" strokeWidth="0.8" strokeLinejoin="round" />
      <path d="M62.4 138 L67.4 138 L87.7 108.0 L95.0 66 L75.7 108.0 Z" fill="#3E140D" stroke="#2A0D08" strokeWidth="0.8" strokeLinejoin="round" />
      <path d="M81.7 108.0 L95.0 66" stroke="#B5523A" strokeWidth="1.2" opacity="0.75" strokeLinecap="round" />
      <path d="M51.3 138 L56.3 138 L37.2 124.0 L16.0 98 L28.2 124.0 Z" fill="#6B2418" stroke="#2A0D08" strokeWidth="0.8" strokeLinejoin="round" />
      <path d="M63.7 138 L68.7 138 L91.8 123.0 L104.0 96 L82.8 123.0 Z" fill="#8E3622" stroke="#2A0D08" strokeWidth="0.8" strokeLinejoin="round" />
      <path d="M87.3 123.0 L104.0 96" stroke="#B5523A" strokeWidth="1.2" opacity="0.75" strokeLinecap="round" />
      <path d="M54.4 138 L59.4 138 L50.4 127.0 L38.0 104 L42.4 127.0 Z" fill="#4A170F" stroke="#2A0D08" strokeWidth="0.8" strokeLinejoin="round" />
      <path d="M60.6 138 L65.6 138 L77.6 127.0 L82.0 104 L69.6 127.0 Z" fill="#5A1E14" stroke="#2A0D08" strokeWidth="0.8" strokeLinejoin="round" />
      <path d="M73.6 127.0 L82.0 104" stroke="#B5523A" strokeWidth="1.2" opacity="0.75" strokeLinecap="round" />
      <path d="M56.9 138 L61.9 138 L61.5 130.0 L56.0 110 L53.5 130.0 Z" fill="#7A2A1C" stroke="#2A0D08" strokeWidth="0.8" strokeLinejoin="round" />
      <path d="M54 136 h12 l2 6 h-16 Z" fill="#3E140D" />
      <g transform="translate(60 46) scale(0.95) translate(-50 -46)">
        <BallShape c={c} clip={clip} />
      </g>
      {SMALL_BALLS.map(([x, y, r]) => (
        <SmallBall key={`${x}-${y}`} c={c} x={x} y={y} r={r} />
      ))}
      <rect x="36" y="166" width="48" height="10" rx="1.5" fill={c.base} />
      <rect x="36" y="174.5" width="48" height="1.5" fill={c.shade} />
      <text x="60" y="173.4" textAnchor="middle" fontFamily="Poppins, sans-serif" fontWeight={900} fontSize="6.5" fill={c.deep}>
        {plate}
      </text>
    </Svg>
  );
}

/* ── 10. Team of the Season ────────────────────────────────────────── */

/** The 4-3-3, keeper at the bottom; index matches `spot`. */
export const XI_SPOTS: [number, number][] = [
  [50, 77],
  [27, 64], [42, 66], [58, 66], [73, 64],
  [32, 46], [50, 49], [68, 46],
  [30, 27], [50, 23], [70, 27],
];

/** A plaque with the 4-3-3 on a pitch, your place lit. 100 × 150. */
export function TeamOfSeasonTrophy({ metal = 'gold', plate = 'S3', className, title, spot = 9 }: TrophyArtProps) {
  const c = METAL[metal];
  return (
    <Svg w={100} h={150} title={title} className={className}>
      <rect x="44" y="86" width="12" height="6" fill={c.shade} />
      <path d="M14 14 Q14 6 22 6 H78 Q86 6 86 14 V82 Q86 90 78 90 H22 Q14 90 14 82 Z" fill={c.base} />
      <path d="M80 7 Q86 8 86 14 V82 Q86 90 78 90 H74 Q80 88 80 80 Z" fill={c.shade} />
      <rect x="20" y="12" width="60" height="72" rx="3" fill={NAVY} />
      <g fill="none" stroke={c.shade} strokeWidth="1.3">
        <rect x="23" y="15" width="54" height="66" rx="1" />
        <line x1="23" y1="48" x2="77" y2="48" />
        <circle cx="50" cy="48" r="7" />
        <rect x="38" y="15" width="24" height="8" />
        <rect x="38" y="73" width="24" height="8" />
      </g>
      {XI_SPOTS.map(([x, y], i) =>
        i === spot ? (
          <g key={i}>
            <circle cx={x} cy={y} r="6.2" fill={c.light} />
            <circle cx={x} cy={y} r="4.2" fill="#FFFFFF" />
          </g>
        ) : (
          <circle key={i} cx={x} cy={y} r="3.6" fill={c.base} />
        ),
      )}
      <Drum c={c} half={20} />
      <Plinth c={c} y={99} half={24} plate={plate} />
    </Svg>
  );
}

/* ── Registry ──────────────────────────────────────────────────────── */

export type TrophyId =
  | 'season-cup'
  | 'golden-ball'
  | 'team-of-season'
  | 'boot'
  | 'glove'
  | 'playmaker'
  | 'the-wall'
  | 'challenger-cup'
  | 'nations-globe'
  | 'breakthrough'
  | 'super-golden-ball';

/** `name` is the trophy's shape; metal-led awards add the metal in front: "Silver" + "Boot". */
export type TrophyEntry = { name: string; Component: ComponentType<TrophyArtProps>; metals: readonly BallMetal[] };

/** Keyed by the catalog's `trophy` ids. `metals[0]` is the default. */
export const TROPHIES: Record<TrophyId, TrophyEntry> = {
  'season-cup': { name: 'Season Cup', Component: SeasonCupTrophy, metals: ['gold'] },
  'golden-ball': { name: 'Ball', Component: GoldenBallTrophy, metals: ['gold', 'silver', 'bronze'] },
  'team-of-season': { name: 'Team of the Season', Component: TeamOfSeasonTrophy, metals: ['gold'] },
  boot: { name: 'Boot', Component: BootTrophy, metals: ['gold', 'silver', 'bronze'] },
  glove: { name: 'Glove', Component: GloveTrophy, metals: ['gold'] },
  playmaker: { name: 'Playmaker', Component: PlaymakerTrophy, metals: ['gold'] },
  'the-wall': { name: 'The Wall', Component: WallTrophy, metals: ['gold'] },
  'challenger-cup': { name: 'Challenger Cup', Component: ChallengerCupTrophy, metals: ['silver'] },
  'nations-globe': { name: 'Nations Globe', Component: NationsGlobeTrophy, metals: ['gold'] },
  breakthrough: { name: 'Breakthrough', Component: BreakthroughTrophy, metals: ['gold'] },
  'super-golden-ball': { name: 'Ball of the Era', Component: SuperGoldenBallTrophy, metals: ['gold'] },
};

export const TROPHY_IDS = Object.keys(TROPHIES) as TrophyId[];

const METAL_WORD: Record<BallMetal, string> = { gold: 'Golden', silver: 'Silver', bronze: 'Bronze' };
const BY_METAL = new Set<TrophyId>(['golden-ball', 'boot', 'glove']);

/** The trophy's display name in a metal: "Silver Boot", "Golden Ball", "Season Cup". */
export function trophyName(id: TrophyId, metal?: BallMetal): string {
  const t = TROPHIES[id];
  return BY_METAL.has(id) ? `${METAL_WORD[metal ?? t.metals[0]]} ${t.name}` : t.name;
}

