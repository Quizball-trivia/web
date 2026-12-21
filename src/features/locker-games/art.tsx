"use client";

import { motion } from "motion/react";
import { memo, useId, useMemo, type CSSProperties } from "react";

import { ballSrc, tifoColors, tifoGrid, type TifoSignature } from "./items";

/** Horizontal runs of one colour per row: a few hundred rects instead of one per card. */
function runs(grid: number[][]) {
  const out: { r: number; c: number; w: number; v: number }[] = [];
  grid.forEach((line, r) => {
    let start = 0;
    for (let c = 1; c <= line.length; c++) {
      if (c === line.length || line[c] !== line[start]) {
        out.push({ r, c: start, w: c - start, v: line[start] });
        start = c;
      }
    }
  });
  return out;
}

/**
 * A tifo as the stand would hold it, cards in rows: the picture's final tableau, or the motif in the team colours.
 * `rows`/`cols` crop it (a pennant, a paddle face, a strip under a name). Static SVG.
 */
export const TifoPatch = memo(function TifoPatch({ sig, cols = 44, rows = 13, gap = true, className, style }: {
  sig: TifoSignature;
  cols?: number;
  rows?: number;
  /** Thin seams between the cards (they read as a card mosaic). */
  gap?: boolean;
  className?: string;
  style?: CSSProperties;
}) {
  const grid = useMemo(() => tifoGrid(sig, cols, rows), [sig, cols, rows]);
  const cells = useMemo(() => runs(grid), [grid]);
  const pal = sig.palette;
  return (
    <svg viewBox={`0 0 ${cols} ${rows}`} preserveAspectRatio="none" className={className} style={style} aria-hidden>
      <rect width={cols} height={rows} fill={pal[0] ?? "#0B1630"} />
      {cells.map((k) =>
        k.v === 0 ? null : <rect key={`${k.r}-${k.c}`} x={k.c} y={k.r} width={k.w} height={1} fill={pal[k.v % pal.length] ?? pal[1]} />,
      )}
      {gap && (
        <g stroke="rgba(0,0,0,0.28)" strokeWidth={0.08}>
          {Array.from({ length: rows - 1 }, (_, r) => (
            <line key={r} x1={0} x2={cols} y1={r + 1} y2={r + 1} />
          ))}
        </g>
      )}
    </svg>
  );
});

/**
 * The stand holds the tifo up as a card stunt: after `delay` seconds the rows flip up from the bottom, a light runs
 * across the cards, then they go down again and the stand is empty. Plays once; nothing is left on screen after.
 */
export const TifoStunt = memo(function TifoStunt({ sig, cols = 26, rows = 10, delay = 2, className }: {
  sig: TifoSignature;
  cols?: number;
  rows?: number;
  delay?: number;
  className?: string;
}) {
  const grid = useMemo(() => tifoGrid(sig, cols, rows), [sig, cols, rows]);
  const byRow = useMemo(() => {
    const out: { r: number; c: number; w: number; v: number }[][] = Array.from({ length: rows }, () => []);
    for (const k of runs(grid)) out[k.r]?.push(k);
    return out;
  }, [grid, rows]);
  const glow = useId().replace(/:/g, "");
  const pal = sig.palette;
  const RISE = 0.05;
  const SHOW = 2.3;
  return (
    <svg viewBox={`0 0 ${cols} ${rows}`} preserveAspectRatio="none" className={className} aria-hidden data-tifo-stunt>
      <defs>
        <linearGradient id={glow} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0.55" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
      </defs>
      {byRow.map((line, r) => (
        <motion.g
          key={r}
          style={{ transformBox: "fill-box", transformOrigin: "50% 100%" }}
          initial={{ scaleY: 0, opacity: 0 }}
          animate={{ scaleY: [0, 1.15, 1, 1, 0], opacity: [0, 1, 1, 1, 0] }}
          transition={{ duration: SHOW, delay: delay + (rows - 1 - r) * RISE, times: [0, 0.07, 0.11, 0.84, 0.95], ease: "easeOut" }}
        >
          <rect x={0} y={r} width={cols} height={1} fill={pal[0] ?? "#0B1630"} />
          {line.map((k) => (k.v === 0 ? null : <rect key={k.c} x={k.c} y={r} width={k.w} height={1} fill={pal[k.v % pal.length] ?? pal[1]} />))}
          <line x1={0} x2={cols} y1={r + 1} y2={r + 1} stroke="rgba(0,0,0,0.28)" strokeWidth={0.08} />
        </motion.g>
      ))}
      <motion.rect
        y={0} height={rows} width={cols * 0.35} fill={`url(#${glow})`}
        initial={{ x: -cols * 0.4, opacity: 0 }}
        animate={{ x: [-cols * 0.4, cols * 1.05], opacity: [0, 1, 1, 0] }}
        transition={{ duration: 0.8, delay: delay + rows * RISE + 0.35, ease: "easeInOut", opacity: { duration: 0.8, delay: delay + rows * RISE + 0.35, times: [0, 0.15, 0.85, 1] } }}
      />
    </svg>
  );
});

/** One row of the patch (Tenable flips the tower row by row). */
export function tifoRows(sig: TifoSignature, cols: number, rows: number) {
  return tifoGrid(sig, cols, rows);
}

/** A ball skin as a fill: the ball's middle, enlarged so its panels read as a printed pattern. */
export function BallPatternDef({ id, ball, zoom = 2.2 }: { id: string; ball: string; zoom?: number }) {
  const off = (1 - zoom) / 2;
  return (
    <pattern id={id} patternContentUnits="objectBoundingBox" width="1" height="1">
      <rect width="1" height="1" fill="#F4F4F4" />
      <image href={ballSrc(ball)} x={off} y={off} width={zoom} height={zoom} preserveAspectRatio="xMidYMid slice" />
    </pattern>
  );
}

/** A dart with its flight printed in the owner's ball skin (darts players have their own flights). */
export function SkinnedDart({ ball, size = 28, angle = -40, className, style }: { ball: string; size?: number; angle?: number; className?: string; style?: CSSProperties }) {
  const pid = useId().replace(/:/g, "");
  return (
    <svg viewBox="0 0 40 40" width={size} height={size} className={className} style={{ overflow: "visible", ...style }} aria-hidden>
      <defs>
        <BallPatternDef id={pid} ball={ball} />
      </defs>
      <g transform={`rotate(${angle} 4 36)`}>
        <line x1="2" y1="36" x2="10" y2="36" stroke="#C9CED6" strokeWidth="1.8" strokeLinecap="round" />
        <rect x="9" y="34" width="9" height="4" rx="1.6" fill="#2A2F3A" />
        <path d="M17 36 L40 22 L40 50 Z" fill={`url(#${pid})`} stroke="#0B0F18" strokeWidth="1" strokeLinejoin="round" />
        <line x1="17" y1="36" x2="40" y2="36" stroke="#0B0F18" strokeWidth="0.7" />
      </g>
    </svg>
  );
}

/** The motif folded small: a pennant planted on something you own. */
export function Pennant({ sig, size = 26, className, style }: { sig: TifoSignature; size?: number; className?: string; style?: CSSProperties }) {
  return (
    <span className={`relative inline-block ${className ?? ""}`} style={{ width: size, height: size * 1.15, ...style }} aria-hidden>
      <span className="absolute left-[8%] top-0 h-full w-[7%] rounded-full bg-[#E6EAF0] shadow-[0_1px_2px_rgba(0,0,0,0.5)]" />
      <span className="absolute left-[14%] top-[5%] h-[42%] w-[84%] overflow-hidden" style={{ clipPath: "polygon(0 0, 100% 45%, 0 100%)" }}>
        <TifoPatch sig={sig} cols={sig.sprite ? 22 : 10} rows={sig.sprite ? 13 : 6} gap={false} className="block h-full w-full" />
      </span>
    </span>
  );
}

/**
 * Racing silks from the tifo: hoops are hoops, a scarf wall is stripes, a flag wave quarters, paper rain spots, a big
 * clap chevrons, a scarf twirl a sash, torches stars; a picture tifo puts its crest (the picture's middle) on the
 * cap. Drawn as an SVG pattern over the token's rim and the lane rail.
 */
export function SilksDef({ id, sig }: { id: string; sig: TifoSignature }) {
  const [a, b] = tifoColors(sig);
  const m = sig.motif;
  return (
    <pattern id={id} patternUnits="userSpaceOnUse" width="12" height="12">
      <rect width="12" height="12" fill={a} />
      {m === "hoops" && <rect y="6" width="12" height="6" fill={b} />}
      {m === "stripes" && <rect x="6" width="6" height="12" fill={b} />}
      {m === "flags" && (
        <>
          <rect width="6" height="6" fill={b} />
          <rect x="6" y="6" width="6" height="6" fill={b} />
        </>
      )}
      {m === "paper" && <circle cx="6" cy="6" r="2.4" fill={b} />}
      {m === "clap" && <path d="M0 8 L6 3 L12 8 L12 11 L6 6 L0 11 Z" fill={b} />}
      {m === "scarf" && <path d="M0 9 L9 0 L12 0 L12 3 L3 12 L0 12 Z" fill={b} />}
      {m === "torches" && <path d="M6 2 L7.3 5 L10.5 5.2 L8 7.2 L8.9 10.4 L6 8.6 L3.1 10.4 L4 7.2 L1.5 5.2 L4.7 5 Z" fill={b} />}
      {m === "picture" && (
        <>
          <rect width="12" height="12" fill={sig.palette[0]} />
          <rect y="4" width="12" height="4" fill={a} />
          <rect y="5.3" width="12" height="1.4" fill={b} />
        </>
      )}
    </pattern>
  );
}
