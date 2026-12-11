/**
 * The badge icon set (round 3): flat, bold, a little witty. 64×64 view box, one ink outline weight, 2–3 flat colours
 * and an accent per badge. Classics are round stickers, each in its own colour. Graded families carry the grade as
 * a flat metal rim (bronze / silver / gold) plus 1–3 small stars, and each family has its own silhouette: rosette
 * (Weekend League), star-topped disc (World Cup), shield (season board), burst (Perfect Match), diamond (Comeback),
 * hexagon (Specialist), flame (On Fire). `detail` off (≤ 30 px) drops the stars and hairlines.
 */

import type { ReactNode } from "react";

export const BADGE_INK = "#0A1620";
const INK = BADGE_INK;

export type MetalGrade = "bronze" | "silver" | "gold";
export const BADGE_METAL: Record<MetalGrade, { face: string; shade: string; hi: string }> = {
  gold: { face: "#FFD23F", shade: "#C98606", hi: "#FFF0A8" },
  silver: { face: "#C9D3DE", shade: "#7F8DA0", hi: "#F4F7FB" },
  bronze: { face: "#A85E2A", shade: "#6E3A14", hi: "#E9A877" },
};

export type ClassicId = "debut_match" | "hat_trick_hero" | "lightning_counter" | "clean_sheet" | "winning_streak" | "multiplayer_master" | "trophy_collector";
export type GlyphId =
  | "wl" | "worldcup" | "board" | "perfect" | "comeback" | "specialist" | "onfire"
  | "everpresent" | "mastery" | "allrounder" | "promoted" | "contender" | "cabinet" | "utility" | "professor";

const r1 = (n: number) => Math.round(n * 100) / 100;

function polar(n: number, r: (i: number) => number, rot = -90) {
  return (
    "M" +
    Array.from({ length: n }, (_, i) => {
      const a = ((rot + (i * 360) / n) * Math.PI) / 180;
      return `${r1(32 + r(i) * Math.cos(a))} ${r1(32 + r(i) * Math.sin(a))}`;
    }).join("L") +
    "Z"
  );
}

const star = (cx: number, cy: number, r: number) =>
  "M" +
  Array.from({ length: 10 }, (_, i) => {
    const a = ((-90 + i * 36) * Math.PI) / 180;
    const rr = i % 2 ? r * 0.45 : r;
    return `${r1(cx + rr * Math.cos(a))} ${r1(cy + rr * Math.sin(a))}`;
  }).join("L") +
  "Z";

function Ball({ cx, cy, r, sw = 2.2 }: { cx: number; cy: number; r: number; sw?: number }) {
  const p = (x: number, y: number) => `${r1(cx + x * r)} ${r1(cy + y * r)}`;
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} fill="#fff" stroke={INK} strokeWidth={sw} />
      <path d={`M${p(0, -0.42)}L${p(0.4, -0.13)}L${p(0.25, 0.34)}L${p(-0.25, 0.34)}L${p(-0.4, -0.13)}Z`} fill={INK} />
      <path
        d={`M${p(0, -0.42)}L${p(0, -0.96)}M${p(0.4, -0.13)}L${p(0.92, -0.3)}M${p(0.25, 0.34)}L${p(0.56, 0.78)}M${p(-0.25, 0.34)}L${p(-0.56, 0.78)}M${p(-0.4, -0.13)}L${p(-0.92, -0.3)}`}
        stroke={INK}
        strokeWidth={sw * 0.6}
      />
    </g>
  );
}

/** 1–3 grade stars in a row. */
function Pips({ grade, y, gap = 7.5, r = 3.6 }: { grade: MetalGrade; y: number; gap?: number; r?: number }) {
  const n = grade === "gold" ? 3 : grade === "silver" ? 2 : 1;
  const m = BADGE_METAL[grade];
  return (
    <g data-pips={n}>
      {Array.from({ length: n }, (_, i) => (
        <path key={i} d={star(32 + (i - (n - 1) / 2) * gap, y, r)} fill={m.hi} stroke={INK} strokeWidth={1.1} strokeLinejoin="round" />
      ))}
    </g>
  );
}

/* ───────────── Classics (round stickers) ───────────── */

function Sticker({ color, children }: { color: string; children: ReactNode }) {
  return (
    <>
      <circle cx="32" cy="32" r="28.5" fill={color} stroke={INK} strokeWidth={3} />
      <circle cx="32" cy="32" r="24" fill="none" stroke="#fff" strokeWidth={1.6} opacity={0.35} />
      {children}
    </>
  );
}

const CLASSICS: Record<ClassicId, { color: string; draw: (detail: boolean) => ReactNode }> = {
  /* A boot stepping out, still shiny, a "1" on the heel. */
  debut_match: {
    color: "#38B60E",
    draw: (d) => (
      <>
        <path d="M14 40 C14 33 18 30 23 30 L29 22 L37 22 C38 27 41 30 47 32 C51 33 52 36 52 40 L52 43 H14Z" fill="#fff" stroke={INK} strokeWidth={2.6} strokeLinejoin="round" />
        <path d="M14 43 H52 V46 H14Z" fill="#FFE500" stroke={INK} strokeWidth={2.4} strokeLinejoin="round" />
        <path d="M18 46 v3 M26 46 v3 M42 46 v3 M48 46 v3" stroke={INK} strokeWidth={2.4} strokeLinecap="round" />
        {d && <path d="M30 26 l4 3 M33 24 l4 3 M36 23 l3 3" stroke={INK} strokeWidth={1.6} strokeLinecap="round" />}
        <text x="21" y="40.5" fontFamily="Poppins, sans-serif" fontWeight={900} fontSize={9} fill={INK} textAnchor="middle">1</text>
        {d && <path d={star(48, 18, 4.5)} fill="#FFE500" stroke={INK} strokeWidth={1.2} strokeLinejoin="round" />}
      </>
    ),
  },
  /* A hat-trick, literally: a top hat with three balls. */
  hat_trick_hero: {
    color: "#8E4BEA",
    draw: () => (
      <>
        <path d="M20 40 V20 C20 17 44 17 44 20 V40Z" fill={INK} />
        <path d="M20 33 H44 V37 H20Z" fill="#FF4B4B" />
        <path d="M11 41 C11 37 53 37 53 41 C53 45 11 45 11 41Z" fill={INK} />
        <Ball cx={18} cy={49} r={6.2} sw={2} />
        <Ball cx={32} cy={51} r={6.2} sw={2} />
        <Ball cx={46} cy={49} r={6.2} sw={2} />
      </>
    ),
  },
  /* A stopwatch whose face is a ball, struck by lightning. */
  lightning_counter: {
    color: "#1645FF",
    draw: () => (
      <>
        <rect x="28.5" y="9" width="7" height="6" rx="1.5" fill="#fff" stroke={INK} strokeWidth={2.2} />
        <path d="M44 15 l4 -4" stroke={INK} strokeWidth={3} strokeLinecap="round" />
        <Ball cx={30} cy={35} r={15} sw={2.6} />
        <path d="M44 22 L36 36 H43 L37 52 L53 32 H45 L50 22Z" fill="#FFE500" stroke={INK} strokeWidth={2.4} strokeLinejoin="round" />
      </>
    ),
  },
  /* A keeper's glove, spotless, with a sparkle. */
  clean_sheet: {
    color: "#1CB0F6",
    draw: (d) => (
      <>
        <path
          d="M20 50 V31 C20 28 24 28 24 31 V22 C24 19 28.5 19 28.5 22 V19 C28.5 16 33 16 33 19 V21 C33 18 37.5 18 37.5 21 V26 C37.5 23 42 23 42 26 V38 C42 44 38 50 32 50Z"
          fill="#fff"
          stroke={INK}
          strokeWidth={2.6}
          strokeLinejoin="round"
        />
        <path d="M19 49 H34 V56 H19Z" fill="#FFE500" stroke={INK} strokeWidth={2.4} strokeLinejoin="round" />
        {d && <path d="M24 34 h13" stroke={INK} strokeWidth={1.4} opacity={0.4} />}
        <path d="M48 14 l1.8 5 l5 1.8 l-5 1.8 l-1.8 5 l-1.8 -5 l-5 -1.8 l5 -1.8Z" fill="#FFE500" stroke={INK} strokeWidth={1.4} strokeLinejoin="round" />
        {d && <path d="M50 34 l1 2.8 l2.8 1 l-2.8 1 l-1 2.8 l-1 -2.8 l-2.8 -1 l2.8 -1Z" fill="#fff" />}
      </>
    ),
  },
  /* A ball on a run: speed lines and a trail. */
  winning_streak: {
    color: "#FF9600",
    draw: () => (
      <>
        <path d="M9 27 H24 M7 34 H22 M11 41 H24" stroke={INK} strokeWidth={3.4} strokeLinecap="round" />
        <path d="M9 27 H24 M7 34 H22 M11 41 H24" stroke="#fff" strokeWidth={1.4} strokeLinecap="round" />
        <Ball cx={38} cy={34} r={14} sw={2.6} />
      </>
    ),
  },
  /* Two shirts side by side: the online crowd. */
  multiplayer_master: {
    color: "#FF4B4B",
    draw: () => {
      const shirt = (x: number, c: string, n: string) => (
        <g transform={`translate(${x} 0)`}>
          <path d="M-12 22 L-5 17 Q0 21 5 17 L12 22 L15 30 L10 32 V48 H-10 V32 L-15 30Z" fill={c} stroke={INK} strokeWidth={2.4} strokeLinejoin="round" />
          <text x="0" y="42" fontFamily="Poppins, sans-serif" fontWeight={900} fontSize={11} fill={INK} textAnchor="middle">{n}</text>
        </g>
      );
      return (
        <>
          {shirt(23, "#FFE500", "7")}
          {shirt(41, "#fff", "10")}
        </>
      );
    },
  },
  /* A shelf with a gold, a silver and a bronze cup. */
  trophy_collector: {
    color: "#1E7BA6",
    draw: () => {
      const cup = (x: number, h: number, c: string) => (
        <g transform={`translate(${x} ${44 - h})`}>
          <path d={`M-6 0 H6 C6 ${h * 0.45} 3 ${h * 0.6} 1.6 ${h * 0.66} V${h - 3} H4 V${h} H-4 V${h - 3} H-1.6 V${h * 0.66} C-3 ${h * 0.6} -6 ${h * 0.45} -6 0Z`} fill={c} stroke={INK} strokeWidth={2} strokeLinejoin="round" />
        </g>
      );
      return (
        <>
          {cup(19, 15, BADGE_METAL.silver.face)}
          {cup(45, 13, BADGE_METAL.bronze.face)}
          {cup(32, 21, BADGE_METAL.gold.face)}
          <path d="M11 44 H53 V49 H11Z" fill="#C98B4E" stroke={INK} strokeWidth={2.4} strokeLinejoin="round" />
        </>
      );
    },
  },
};

/* ───────────── Graded families ───────────── */

const ROSETTE = polar(96, (i) => 26 + 2.2 * Math.cos((i / 96) * 16 * 2 * Math.PI));
const BURST = polar(16, (i) => (i % 2 ? 22 : 30), -90);
const BURST_IN = polar(16, (i) => (i % 2 ? 16.5 : 23), -90);
const HEX = polar(6, () => 29, -90);
const HEX_IN = polar(6, () => 22.5, -90);
const SHIELD = "M8 9 H56 V31 C56 46 45 54 32 60 C19 54 8 46 8 31Z";
const SHIELD_IN = "M14 15 H50 V31 C50 42 42 48.5 32 53 C22 48.5 14 42 14 31Z";
const DIAMOND = "M32 3 C34 3 35 4 36.5 5.5 L58.5 27.5 C61 30 61 34 58.5 36.5 L36.5 58.5 C34 61 30 61 27.5 58.5 L5.5 36.5 C3 34 3 30 5.5 27.5 L27.5 5.5 C29 4 30 3 32 3Z";
const DIAMOND_IN = "M32 11 L53 32 L32 53 L11 32Z";
const FLAME = "M32 61 C17 61 9 52 9 40 C9 30 15 24 18 17 C21 22 22 26 25 27 C24 18 29 8 37 3 C36 12 42 17 47 23 C52 29 55 34 55 41 C55 53 47 61 32 61Z";
const FLAME_IN = "M32 55 C21 55 15 49 15 41 C15 34 19 30 21 26 C23 30 26 32 29 32 C28 24 31 17 36 12 C36 19 40 23 44 28 C47 32 49 36 49 41 C49 50 43 55 32 55Z";

interface GlyphDef {
  field: string;
  draw: (grade: MetalGrade, detail: boolean) => ReactNode;
}

const GLYPHS: Record<GlyphId, GlyphDef> = {
  /* Rosette with ribbon tails and a cup. */
  wl: {
    field: "#1645FF",
    draw: (g, d) => {
      const m = BADGE_METAL[g];
      return (
        <>
          <path d="M20 44 L13 62 L20 58 L25 63 L30 48Z M44 44 L51 62 L44 58 L39 63 L34 48Z" fill="#0F2FB5" stroke={INK} strokeWidth={2.4} strokeLinejoin="round" />
          <path d={ROSETTE} transform="translate(0 -3) translate(32 32) scale(0.92) translate(-32 -32)" fill={m.face} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
          <circle cx="32" cy="29" r="17.5" fill="#1645FF" stroke={m.shade} strokeWidth={2} />
          <g transform={d ? "translate(32 26) scale(0.86) translate(-32 -28)" : undefined}>
            <path d="M24 17 H40 C40 26 37 30 33.5 31.5 V35 H37 V39 H27 V35 H30.5 V31.5 C27 30 24 26 24 17Z" fill="#fff" stroke={INK} strokeWidth={2.2} strokeLinejoin="round" />
            <path d="M24 19.5 C19 19.5 19 26 25 27 M40 19.5 C45 19.5 45 26 39 27" fill="none" stroke={INK} strokeWidth={2.2} strokeLinecap="round" />
          </g>
          {d && <Pips grade={g} y={40.5} gap={6.6} />}
        </>
      );
    },
  },
  /* A globe-ball under a star. */
  worldcup: {
    field: "#2E9E0B",
    draw: (g, d) => {
      const m = BADGE_METAL[g];
      return (
        <>
          <circle cx="32" cy="36" r="25" fill={m.face} stroke={INK} strokeWidth={3} />
          <circle cx="32" cy="36" r="19" fill="#2E9E0B" stroke={m.shade} strokeWidth={2} />
          <circle cx="32" cy={d ? 31.5 : 36} r={d ? 10 : 11.5} fill="#fff" stroke={INK} strokeWidth={2.4} />
          <ellipse cx="32" cy={d ? 31.5 : 36} rx={d ? 10 : 11.5} ry="4" fill="none" stroke={INK} strokeWidth={1.6} />
          <ellipse cx="32" cy={d ? 31.5 : 36} rx="4.2" ry={d ? 10 : 11.5} fill="none" stroke={INK} strokeWidth={1.6} />
          <path d={star(32, 9, 9)} fill={m.face} stroke={INK} strokeWidth={2.4} strokeLinejoin="round" />
          {d && <Pips grade={g} y={47.5} gap={6.4} r={3.3} />}
        </>
      );
    },
  },
  /* A shield with the podium. */
  board: {
    field: "#7B3FE4",
    draw: (g, d) => {
      const m = BADGE_METAL[g];
      return (
        <>
          <path d={SHIELD} fill={m.face} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
          <path d={SHIELD_IN} fill="#7B3FE4" stroke={m.shade} strokeWidth={2} strokeLinejoin="round" />
          <path d="M16 46 V36 H25 V46Z M25 46 V28 H39 V46Z M39 46 V39 H48 V46Z" fill="#fff" stroke={INK} strokeWidth={2.2} strokeLinejoin="round" />
          <text x="32" y="41" fontFamily="Poppins, sans-serif" fontWeight={900} fontSize={11} fill={INK} textAnchor="middle">1</text>
          {d && <Pips grade={g} y={22} gap={7} />}
        </>
      );
    },
  },
  /* A burst with a big tick. */
  perfect: {
    field: "#1CB0F6",
    draw: (g, d) => {
      const m = BADGE_METAL[g];
      return (
        <>
          <path d={BURST} fill={m.face} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
          <path d={BURST_IN} fill="#1CB0F6" stroke={m.shade} strokeWidth={1.8} strokeLinejoin="round" />
          <path d="M20 31 L28.5 39.5 L44 22" fill="none" stroke={INK} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" />
          <path d="M20 31 L28.5 39.5 L44 22" fill="none" stroke="#fff" strokeWidth={4.6} strokeLinecap="round" strokeLinejoin="round" />
          {d && <Pips grade={g} y={47} gap={6.6} />}
        </>
      );
    },
  },
  /* A diamond with a U-turn: down, round, and back up. */
  comeback: {
    field: "#FF4B4B",
    draw: (g, d) => {
      const m = BADGE_METAL[g];
      return (
        <>
          <path d={DIAMOND} fill={m.face} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
          <path d={DIAMOND_IN} fill="#FF4B4B" stroke={m.shade} strokeWidth={2} strokeLinejoin="round" />
          <g transform={d ? "translate(0 -3)" : undefined}>
            <path d="M24 20 V31 A8 8 0 0 0 40 31 V24" fill="none" stroke={INK} strokeWidth={7.4} strokeLinecap="round" />
            <path d="M24 20 V31 A8 8 0 0 0 40 31 V24" fill="none" stroke="#fff" strokeWidth={3.4} strokeLinecap="round" />
            <path d="M33.5 26 L40 17 L46.5 26Z" fill="#fff" stroke={INK} strokeWidth={2.2} strokeLinejoin="round" />
          </g>
          {d && <Pips grade={g} y={46.5} gap={5.4} r={3} />}
        </>
      );
    },
  },
  /* A hexagon with a bullseye and a ball in the middle. */
  specialist: {
    field: "#0FA596",
    draw: (g, d) => {
      const m = BADGE_METAL[g];
      return (
        <>
          <path d={HEX} fill={m.face} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
          <path d={HEX_IN} fill="#0FA596" stroke={m.shade} strokeWidth={2} strokeLinejoin="round" />
          <circle cx="32" cy="29" r="13" fill="#fff" stroke={INK} strokeWidth={2.4} />
          <circle cx="32" cy="29" r="8.6" fill="#FF4B4B" stroke={INK} strokeWidth={1.6} />
          <Ball cx={32} cy={29} r={5} sw={1.4} />
          {d && <Pips grade={g} y={48} gap={6.6} />}
        </>
      );
    },
  },
  /* A rounded square calendar page, every day ticked. */
  everpresent: {
    field: "#FF9600",
    draw: (g, d) => {
      const m = BADGE_METAL[g];
      return (
        <>
          <rect x="7" y="9" width="50" height="50" rx="10" fill={m.face} stroke={INK} strokeWidth={3} />
          <rect x="13" y="20" width="38" height="33" rx="4" fill="#fff" stroke={m.shade} strokeWidth={2} />
          <path d="M13 24 V20 C13 17.8 14.8 16 17 16 H47 C49.2 16 51 17.8 51 20 V24Z" fill="#FF9600" stroke={INK} strokeWidth={2} strokeLinejoin="round" />
          <path d="M22 12 V19 M42 12 V19" stroke={INK} strokeWidth={3.4} strokeLinecap="round" />
          {[0, 1, 2].flatMap((r) => [0, 1, 2, 3].map((c) => (
            <path key={`${r}${c}`} d={`M${18 + c * 8.4} ${31 + r * 7.4} l2 2 l3.6 -4`} fill="none" stroke={INK} strokeWidth={d ? 1.8 : 2.6} strokeLinecap="round" strokeLinejoin="round" />
          )))}
          {d && <Pips grade={g} y={59} gap={6.2} r={2.6} />}
        </>
      );
    },
  },
  /* A ball on a winner's plinth under a laurel. */
  mastery: {
    field: "#2B70C9",
    draw: (g, d) => {
      const m = BADGE_METAL[g];
      return (
        <>
          <circle cx="32" cy="32" r="28" fill={m.face} stroke={INK} strokeWidth={3} />
          <circle cx="32" cy="32" r="22" fill="#2B70C9" stroke={m.shade} strokeWidth={2} />
          <path d="M16 40 C13 30 16 21 23 16 M48 40 C51 30 48 21 41 16" fill="none" stroke={m.hi} strokeWidth={3.6} strokeLinecap="round" />
          <path d="M23 44 H41 L38 50 H26Z" fill="#fff" stroke={INK} strokeWidth={2.2} strokeLinejoin="round" />
          <Ball cx={32} cy={33} r={9.5} sw={2} />
          {d && <Pips grade={g} y={55} gap={6} r={2.8} />}
        </>
      );
    },
  },
  /* Four small balls round a compass point: many different games. */
  allrounder: {
    field: "#58CC02",
    draw: (g, d) => {
      const m = BADGE_METAL[g];
      return (
        <>
          <path d={polar(8, (i) => (i % 2 ? 21 : 29), -90)} fill={m.face} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
          <circle cx="32" cy="32" r="19" fill="#58CC02" stroke={m.shade} strokeWidth={2} />
          <Ball cx={32} cy={21} r={5.4} sw={1.5} />
          <Ball cx={43} cy={32} r={5.4} sw={1.5} />
          <Ball cx={32} cy={43} r={5.4} sw={1.5} />
          <Ball cx={21} cy={32} r={5.4} sw={1.5} />
          <circle cx="32" cy="32" r="2.6" fill={INK} />
          {d && <Pips grade={g} y={60} gap={6} r={2.4} />}
        </>
      );
    },
  },
  /* Two chevrons climbing out of a shield. */
  promoted: {
    field: "#00A36C",
    draw: (g) => {
      const m = BADGE_METAL[g];
      return (
        <>
          <path d={SHIELD} fill={m.face} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
          <path d={SHIELD_IN} fill="#00A36C" stroke={m.shade} strokeWidth={2} strokeLinejoin="round" />
          <path d="M20 42 L32 31 L44 42 M20 31 L32 20 L44 31" fill="none" stroke={INK} strokeWidth={7.6} strokeLinecap="round" strokeLinejoin="round" />
          <path d="M20 42 L32 31 L44 42 M20 31 L32 20 L44 31" fill="none" stroke="#fff" strokeWidth={3.6} strokeLinecap="round" strokeLinejoin="round" />
        </>
      );
    },
  },
  /* A crowned shield: in the title race. */
  contender: {
    field: "#B8860B",
    draw: (g) => {
      const m = BADGE_METAL[g];
      return (
        <>
          <path d={SHIELD} fill={m.face} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
          <path d={SHIELD_IN} fill="#3A2A00" stroke={m.shade} strokeWidth={2} strokeLinejoin="round" />
          <path d="M19 38 L21 24 L27 30 L32 21 L37 30 L43 24 L45 38Z" fill="#FFD23F" stroke={INK} strokeWidth={2.2} strokeLinejoin="round" />
          <rect x="19" y="38" width="26" height="5" rx="1.5" fill="#FFD23F" stroke={INK} strokeWidth={2} />
        </>
      );
    },
  },
  /* A trophy cabinet: shelves of cups; the grade is the tier (bronze First XI … gold Icon). */
  cabinet: {
    field: "#5B3A1E",
    draw: (g, d) => {
      const m = BADGE_METAL[g];
      const cup = (x: number, y: number, c: string) => (
        <path d={`M${x - 4} ${y - 7} H${x + 4} C${x + 4} ${y - 3} ${x + 2.5} ${y - 1.5} ${x + 1} ${y - 1} V${y + 1} H${x + 2.5} V${y + 3} H${x - 2.5} V${y + 1} H${x - 1} V${y - 1} C${x - 2.5} ${y - 1.5} ${x - 4} ${y - 3} ${x - 4} ${y - 7}Z`} fill={c} stroke={INK} strokeWidth={1.5} strokeLinejoin="round" />
      );
      return (
        <>
          <rect x="9" y="5" width="46" height="55" rx="7" fill={m.face} stroke={INK} strokeWidth={3} />
          <rect x="15" y="11" width="34" height="43" rx="3" fill="#5B3A1E" stroke={m.shade} strokeWidth={2} />
          <path d="M15 32 H49" stroke={m.face} strokeWidth={2.6} />
          {cup(23, 26, "#FFD23F")}{cup(32, 26, "#C9D3DE")}{cup(41, 26, "#E9A877")}
          {cup(27, 48, "#FFD23F")}{cup(37, 48, "#C9D3DE")}
          {d && <Pips grade={g} y={60} gap={6} r={2.4} />}
        </>
      );
    },
  },
  /* A boot over a round badge: plays every position. */
  utility: {
    field: "#7A5AF8",
    draw: (g) => {
      const m = BADGE_METAL[g];
      return (
        <>
          <circle cx="32" cy="32" r="28" fill={m.face} stroke={INK} strokeWidth={3} />
          <circle cx="32" cy="32" r="22" fill="#7A5AF8" stroke={m.shade} strokeWidth={2} />
          <path d="M18 23 H31 V31 C36 31 44 33 47 37 C48 39 47 41 45 41 H18Z" fill="#fff" stroke={INK} strokeWidth={2.4} strokeLinejoin="round" />
          <path d="M21 41 V45 M27 41 V45 M33 41 V45 M39 41 V45" stroke={INK} strokeWidth={2.4} strokeLinecap="round" />
          <path d="M22 28 H29" stroke={INK} strokeWidth={1.8} strokeLinecap="round" />
        </>
      );
    },
  },
  /* A mortarboard on a hexagon: Specialist in three categories. */
  professor: {
    field: "#0FA596",
    draw: (g) => {
      const m = BADGE_METAL[g];
      return (
        <>
          <path d={HEX} fill={m.face} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
          <path d={HEX_IN} fill="#0FA596" stroke={m.shade} strokeWidth={2} strokeLinejoin="round" />
          <Ball cx={32} cy={38} r={8} sw={1.8} />
          <path d="M14 25 L32 17 L50 25 L32 33Z" fill={INK} stroke={INK} strokeWidth={1.6} strokeLinejoin="round" />
          <path d="M46 26.5 V35" stroke="#FFD23F" strokeWidth={2} strokeLinecap="round" />
          <circle cx="46" cy="36" r="2" fill="#FFD23F" />
        </>
      );
    },
  },
  /* A flame with a ball in its heart. */
  onfire: {
    field: "#E8342A",
    draw: (g, d) => {
      const m = BADGE_METAL[g];
      return (
        <>
          <path d={FLAME} fill={m.face} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
          <path d={FLAME_IN} fill="#E8342A" stroke={m.shade} strokeWidth={2} strokeLinejoin="round" />
          <g transform={d ? "translate(0 -4)" : undefined}>
            <path d="M32 51 C25 51 22 47 22 42 C22 38 25 35 27 32 C28 35 30 36 32 36 C32 32 34 29 37 27 C37 31 42 35 42 42 C42 47 39 51 32 51Z" fill="#FFE500" />
            <Ball cx={32} cy={42} r={7.4} sw={1.8} />
          </g>
          {d && <Pips grade={g} y={50.5} gap={6.2} r={3.2} />}
        </>
      );
    },
  },
};

export function ClassicIcon({ id, detail = true }: { id: ClassicId; detail?: boolean }) {
  const c = CLASSICS[id];
  return <Sticker color={c.color}>{c.draw(detail)}</Sticker>;
}

export function GlyphIcon({ id, grade, detail = true }: { id: GlyphId; grade: MetalGrade; detail?: boolean }) {
  return <>{GLYPHS[id].draw(grade, detail)}</>;
}

export const CLASSIC_IDS = Object.keys(CLASSICS) as ClassicId[];
export const GLYPH_IDS = Object.keys(GLYPHS) as GlyphId[];
