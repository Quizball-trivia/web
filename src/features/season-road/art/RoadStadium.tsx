"use client";

import { useId, useMemo } from "react";

import { Bowl, CX, FOOT, Footprint, Haze, INK, LampHead, Lights, Mast, RoofRing, WallGrad, facade, nearLine, pick, ribs, type Mode } from "@/features/stadiums/art/kit";
import styles from "@/features/stadiums/art/stadiumArt.module.css";
import { cn } from "@/lib/utils";

/*
 * Season 3 Stadium (L45): a stadium of our own in the store's flat stadium style (features/stadiums kit), at night: a
 * closed navy bowl with a gold ring of seats, a light roof ring and four corner floodlight masts. No lettering.
 */

const NAVY = "#14275E";
const NAVY_DEEP = "#0C1A40";
const GOLD = "#E3B23C";

const stadium = (m: Mode) => {
  const top = 128;
  const rx = 148;
  const ry = 32;
  const n = 3;
  const b = FOOT - ry;
  const wall = m.id("s3w");
  const mast = (x: number, y2: number, lean: number) => (
    <g key={x}>
      <Mast x={x} y1={FOOT - 4} y2={y2} b={3.6} t={1.6} fill={pick(m, "#C3CAD1", "#3A4560")} />
      <g transform={`rotate(${lean} ${x} ${y2 - 6})`}>
        <LampHead m={m} x={x} y={y2 - 6} w={22} h={12} />
      </g>
    </g>
  );
  return (
    <g>
      {mast(CX - rx * 1.06, 40, -10)}
      {mast(CX + rx * 1.06, 40, 10)}
      <Footprint m={m} rx={rx} ry={ry} n={n} />
      <defs>
        <WallGrad id={wall} base={pick(m, "#2A4590", NAVY)} edge={pick(m, "#1A2E66", NAVY_DEEP)} />
      </defs>
      <path d={facade(CX, top, b, rx, ry, n)} fill={`url(#${wall})`} stroke={INK} strokeWidth={1.6} />
      <path d={ribs(CX, top + 4, b - 4, rx, ry, n, 26)} stroke={INK} strokeOpacity={0.35} strokeWidth={0.8} />
      <path d={nearLine(CX, top + 14, rx, ry, n)} fill="none" stroke={GOLD} strokeWidth={3} />
      <Lights m={m} d={nearLine(CX, top + 26, rx * 0.99, ry, n)} color="#FFE9A6" width={1.4} dash="1 5" />
      <g transform={`translate(${CX} ${FOOT - 12})`}>
        <circle r={9} fill={NAVY_DEEP} stroke={GOLD} strokeWidth={1.6} />
        <path d="M0 -5.6 1.6 -1.8 5.6 -1.6 2.5 1 3.5 5 0 2.8 -3.5 5 -2.5 1 -5.6 -1.6 -1.6 -1.8Z" fill={GOLD} />
      </g>
      <Bowl m={m} top={top} rx={rx} ry={ry} n={n} tiers={[NAVY, "#1E3577", GOLD, NAVY, "#1E3577"]} />
      <RoofRing y={top - 3} rx={rx * 1.01} ry={ry * 1.02} n={n} inner={0.82} fill={pick(m, "#DDE3E8", "#3C4A63")} />
      {mast(CX - rx * 0.78, 52, -6)}
      {mast(CX + rx * 0.78, 52, 6)}
    </g>
  );
};

/** The stadium alone on a transparent ground (400×240 view box), so it sits on whatever page it is drawn on. */
export function RoadStadiumArt({ night = true, animate = true, className }: { night?: boolean; animate?: boolean; className?: string }) {
  const uid = useId().replace(/:/g, "");
  const m: Mode = useMemo(() => ({ night, id: (k: string) => `${uid}${k}` }), [night, uid]);
  return (
    <svg viewBox="0 0 400 240" preserveAspectRatio="xMidYMax meet" className={cn("absolute inset-0 h-full w-full", className)} aria-hidden data-road-stadium>
      <ellipse cx={200} cy={FOOT + 2} rx={190} ry={18} fill="#000" opacity={0.28} />
      {stadium(m)}
      <Haze m={m} cy={110} rx={150} ry={60} className={animate ? styles.shimmer : ""} />
    </svg>
  );
}
