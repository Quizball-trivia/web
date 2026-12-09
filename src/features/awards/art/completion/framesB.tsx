'use client';

/**
 * Variant B of the six cloth completion frames (an iteration for the owner to pick from, per frame): a distinct outline
 * instead of a plain rectangle, one big motif that reads at 40 px, the woven tag kept. Same card units (200 × 320) and
 * figure box as variant A, so they drop into the same places; each draws its own art-box backdrop.
 */

import { useId, type ReactNode } from 'react';
import { GOAT_GAMES, type GoatGame } from '@/features/awards/catalog';
import { At, CardSvg, FrameBox, ItemGlyph, STITCH, type CompletionFrameId } from './shared';
import { TAG_FAMILIES, WovenTag, type TagFamily } from './WovenTag';

const FONT = 'Poppins, sans-serif';

function Tag({ x, y, w, family = 'season' }: { x: number; y: number; w: number; family?: TagFamily }) {
  return (
    <At x={x} y={y} w={w} h={(w * 26) / 40}>
      <WovenTag family={family} className="block size-full" />
    </At>
  );
}

function Frame({ id, label, children, tags }: { id: CompletionFrameId; label: string; children: ReactNode; tags: ReactNode }) {
  return (
    <FrameBox label={label} data={`${id}-b`}>
      <CardSvg>{children}</CardSvg>
      {tags}
    </FrameBox>
  );
}

/* ── Album B: a tilted perforated stamp, a postmark struck over its corner ── */

export function AlbumFrameB() {
  const id = useId();
  const holes: ReactNode[] = [];
  for (let x = 6; x <= 194; x += 13.4) holes.push(<circle key={`t${x}`} cx={x} cy={6} r={5} />, <circle key={`b${x}`} cx={x} cy={314} r={5} />);
  for (let y = 19.4; y <= 302; y += 13.4) holes.push(<circle key={`l${y}`} cx={6} cy={y} r={5} />, <circle key={`r${y}`} cx={194} cy={y} r={5} />);
  return (
    <Frame id="album" label="Album frame (B)" tags={<Tag x={22} y={256} w={44} family="album" />}>
      <defs>
        <mask id={`${id}p`} maskUnits="userSpaceOnUse">
          <rect x="-10" y="-10" width="220" height="340" fill="#fff" />
          <g fill="#000">{holes}</g>
        </mask>
      </defs>
      <g transform="translate(100 160) rotate(-2.6) scale(0.95) translate(-100 -160)">
        <rect x="1" y="1" width="198" height="318" fill="#F4ECD8" mask={`url(#${id}p)`} />
        <rect x="14" y="14" width="172" height="176" rx="3" fill="#C9202B" />
        {Array.from({ length: 5 }, (_, r) => Array.from({ length: 5 }, (_, c) => <rect key={`${r}${c}`} x={20 + c * 33} y={20 + r * 34} width="27" height="29" rx="2" fill="#B51C23" />))}
        <rect x="14" y="196" width="172" height="104" rx="3" fill="#9E141E" />
        <text x="178" y="292" textAnchor="end" fontFamily={FONT} fontWeight={900} fontSize="30" fill="#F4ECD8">
          108
        </text>
        <text x="178" y="252" textAnchor="end" fontFamily={FONT} fontWeight={800} fontSize="6.4" letterSpacing="1.2" fill="#F4ECD8" opacity="0.8">
          SHMANINI · COLLECTOR
        </text>
      </g>
      <g fill="none" stroke="#1C1010" strokeOpacity="0.82">
        <circle cx="164" cy="36" r="31" strokeWidth="3.4" />
        <circle cx="164" cy="36" r="22" strokeWidth="1.6" />
        {[22, 30, 38, 46].map((y) => <path key={y} d={`M64 ${y} q8 -5 16 0 t16 0 t16 0 t16 0`} strokeWidth="2.6" strokeLinecap="round" />)}
      </g>
      <g fill="#1C1010" fillOpacity="0.85" fontFamily={FONT} textAnchor="middle">
        <text x="164" y="35" fontWeight={900} fontSize="11">S3</text>
        <text x="164" y="45" fontWeight={800} fontSize="5.4" letterSpacing="0.8">2027</text>
      </g>
    </Frame>
  );
}

/* ── Sash B: a shirt-shaped card, your 3 games' sash running across it behind the figure ── */

const SHIRT = 'M70 8 Q100 30 130 8 L168 16 L198 62 L174 80 L166 68 V310 Q166 316 160 316 H40 Q34 316 34 310 V68 L26 80 L2 62 L32 16 Z';

export function SashFrameB({ colors = ['#2E9E5B', '#D93A3A', '#F2B705'] }: { colors?: readonly [string, string, string] }) {
  const id = useId();
  return (
    <Frame id="sash" label="Sash frame (B)" tags={<Tag x={44} y={266} w={40} family="games" />}>
      <defs>
        <clipPath id={`${id}s`}>
          <path d={SHIRT} />
        </clipPath>
      </defs>
      <path d={SHIRT} fill="#13234F" />
      <g clipPath={`url(#${id}s)`}>
        {colors.map((c, i) => (
          <path key={c} d={`M${-40 + i * 26} 30 L${0 + i * 26} 30 L${240 + i * 26} 250 L${200 + i * 26} 250 Z`} fill={c} />
        ))}
        <path d="M2 62 L32 16 L44 22 L16 72 Z M198 62 L168 16 L156 22 L184 72 Z" fill="#0C1838" />
        <rect x="34" y="232" width="132" height="90" fill="#0C1838" />
      </g>
      <path d="M70 8 Q100 30 130 8 L122 6 Q100 22 78 6 Z" fill="#F3EBD6" />
      <path d={SHIRT} stroke="#F1CB70" strokeWidth="1.4" {...STITCH} transform="translate(100 160) scale(0.955) translate(-100 -160)" />
      <text x="156" y="300" textAnchor="end" fontFamily={FONT} fontWeight={900} fontSize="22" fill="#F1CB70">
        ×3
      </text>
    </Frame>
  );
}

/* ── Ten B: a crest-shaped patch board, the ten golden patches round its point ── */

const CREST = 'M14 6 H186 Q194 6 194 14 V196 Q194 266 100 316 Q6 266 6 196 V14 Q6 6 14 6 Z';
const PATCHES: [number, number][] = [
  [40, 252], [70, 252], [100, 252], [130, 252], [160, 252],
  [55, 278], [85, 278], [115, 278], [145, 278],
  [100, 302],
];

export function TenFrameB({ filled = 10 }: { filled?: number }) {
  return (
    <Frame id="ten" label="Ten frame (B)" tags={<Tag x={14} y={198} w={30} family="games" />}>
      <path d={CREST} fill="#0F1E36" />
      <rect x="16" y="16" width="168" height="174" rx="8" fill="#1A2D52" />
      <path d={CREST} stroke="#E4B43C" strokeWidth="2" {...STITCH} transform="translate(100 160) scale(0.95) translate(-100 -160)" />
      {PATCHES.map(([x, y], i) => {
        const g = GOAT_GAMES[i]!.id as GoatGame;
        return i < filled ? (
          <g key={g}>
            <circle cx={x} cy={y} r="11.5" fill="#E4B43C" stroke="#F7E3A1" strokeWidth="1.4" />
            <ItemGlyph game={g} x={x - 7.2} y={y - 7.2} s={0.6} color="#5E4710" />
          </g>
        ) : (
          <circle key={g} cx={x} cy={y} r="11" fill="none" stroke="#E4B43C" strokeWidth="1.2" strokeDasharray="2.4 2" />
        );
      })}
    </Frame>
  );
}

/* ── Cabinet B: a wooden display door with an arched glass top, your pins below ── */

const DOOR = 'M6 314 V100 A94 94 0 0 1 194 100 V314 Z';
const GLASS = 'M20 192 V102 A80 80 0 0 1 180 102 V192 Z';

export function CabinetFrameB({ badges = ['#E4B43C', '#0E9A97', '#D93A3A'] }: { badges?: readonly string[] }) {
  return (
    <Frame id="cabinet" label="Cabinet frame (B)" tags={<Tag x={18} y={286} w={34} family="cabinet" />}>
      <path d={DOOR} fill="#7A4A2A" />
      <path d={DOOR} fill="none" stroke="#55301A" strokeWidth="5" />
      <path d={GLASS} fill="#1D3357" />
      <path d="M40 120 L84 46 M56 128 L100 42" stroke="#FFFFFF" strokeOpacity="0.1" strokeWidth="7" strokeLinecap="round" />
      <path d={GLASS} fill="none" stroke="#4A2A16" strokeWidth="4" />
      <path d="M100 22 V30" stroke="#4A2A16" strokeWidth="4" />
      <rect x="26" y="200" width="148" height="50" rx="4" fill="#5E3820" />
      <circle cx="184" cy="222" r="4.6" fill="#3B2010" />
      <rect x="20" y="258" width="160" height="5" rx="2" fill="#4A2A16" />
      {badges.map((c, i) => (
        <g key={c}>
          <circle cx={78 + i * 36} cy={282} r={12} fill={c} stroke="#F4E3C8" strokeWidth="2" />
          <circle cx={78 + i * 36} cy={282} r={5} fill="#F4E3C8" opacity="0.85" />
        </g>
      ))}
    </Frame>
  );
}

/* ── White card B: chamfered white card with an embossed laurel border, every family's tag in a row ── */

const CHAMFER = 'M24 4 H176 L196 24 V296 L176 316 H24 L4 296 V24 Z';

function Leaves({ side }: { side: 'L' | 'R' }) {
  const x = side === 'L' ? 15 : 185;
  const out = side === 'L' ? -1 : 1;
  return (
    <g>
      <path d={`M${x} 268 Q${x - out * 2} 150 ${x} 34`} fill="none" stroke="currentColor" strokeWidth="1.6" />
      {Array.from({ length: 13 }, (_, i) => {
        const y = 262 - i * 18;
        return (
          <g key={i}>
            <ellipse cx={x + out * 4.6} cy={y} rx="6.4" ry="2.6" transform={`rotate(${out * -38} ${x + out * 4.6} ${y})`} />
            <ellipse cx={x - out * 4.6} cy={y - 9} rx="6.4" ry="2.6" transform={`rotate(${out * 38} ${x - out * 4.6} ${y - 9})`} />
          </g>
        );
      })}
    </g>
  );
}

export function WhiteCardFrameB() {
  return (
    <Frame
      id="white"
      label="White card (B)"
      tags={TAG_FAMILIES.map((f, i) => <Tag key={f} x={31 + i * 23.4} y={284} w={20} family={f} />)}
    >
      <path d={CHAMFER} fill="#F7F5EF" />
      <path d={CHAMFER} fill="none" stroke="#D9D4C6" strokeWidth="2" />
      <rect x="28" y="22" width="144" height="168" rx="4" fill="#DCE3EA" />
      <g fill="#D3CDBD" color="#D3CDBD" transform="translate(1.1 1.3)">
        <Leaves side="L" />
        <Leaves side="R" />
      </g>
      <g fill="#FFFFFF" color="#FFFFFF">
        <Leaves side="L" />
        <Leaves side="R" />
      </g>
      <path d="M40 272 Q100 262 160 272" stroke="#D3CDBD" strokeWidth="1.4" {...STITCH} />
      <text x="100" y="312" textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize="5.4" letterSpacing="1.6" fill="#9AA0A8">
        PERFECT SEASON · S3
      </text>
    </Frame>
  );
}

/* ── Finisher B: a swallowtail flag top, the finish-line checker under your feet ── */

const FLAG = 'M4 4 L100 26 L196 4 V310 Q196 316 190 316 H10 Q4 316 4 310 Z';

export function FinisherFrameB() {
  const id = useId();
  return (
    <Frame id="finisher" label="Finisher frame (B)" tags={<Tag x={14} y={262} w={40} family="road" />}>
      <defs>
        <clipPath id={`${id}f`}>
          <path d={FLAG} />
        </clipPath>
      </defs>
      <path d={FLAG} fill="#14532D" />
      <g clipPath={`url(#${id}f)`}>
        <rect x="14" y="20" width="172" height="168" fill="#1F6B45" />
        {Array.from({ length: 2 }, (_, r) => Array.from({ length: 25 }, (_, c) => <rect key={`${r}${c}`} x={c * 8} y={188 + r * 8} width="8" height="8" fill={(r + c) % 2 ? '#FFFFFF' : '#0B1220'} />))}
        {Array.from({ length: 2 }, (_, r) => Array.from({ length: 25 }, (_, c) => <rect key={`t${r}${c}`} x={c * 8} y={r * 8} width="8" height="8" fill={(r + c) % 2 ? '#FFFFFF' : '#0B1220'} transform={`translate(0 ${c <= 12 ? c * 1.85 : (24 - c) * 1.85})`} />))}
      </g>
      <path d={FLAG} stroke="#FFE500" strokeWidth="1.4" {...STITCH} transform="translate(100 160) scale(0.955) translate(-100 -160)" />
      <text x="184" y="300" textAnchor="end" fontFamily={FONT} fontWeight={900} fontSize="26" fill="#FFE500">
        50
      </text>
      <text x="184" y="270" textAnchor="end" fontFamily={FONT} fontWeight={800} fontSize="5.6" letterSpacing="1.2" fill="#FFFFFF" opacity="0.8">
        ROAD LEVEL
      </text>
    </Frame>
  );
}

/** Variant B of a cloth completion frame, by its award id. */
export function completionFrameB(award: string): ReactNode {
  switch (award) {
    case 'collector': return <AlbumFrameB />;
    case 'treble': return <SashFrameB />;
    case 'grand-slam': return <TenFrameB />;
    case 'complete-cabinet': return <CabinetFrameB />;
    case 'perfect-season': return <WhiteCardFrameB />;
    case 'road-complete': return <FinisherFrameB />;
    default: return null;
  }
}
