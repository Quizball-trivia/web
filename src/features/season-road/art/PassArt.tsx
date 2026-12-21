"use client";

/**
 * The Season Pass as a matchday accreditation (the store's Road strip is a matchday ticket; the pass is the all-access
 * card): lanyard slot, "Season Pass", a big S3 under the season's star, an ALL ACCESS bar and a foil edge. Locked it is
 * night-blue with a gold edge and a seal; owned it turns floodlight gold. Same palette as the Road set (art/RoadArt).
 */

import { useId } from "react";

import { cn } from "@/lib/utils";
import { NIGHT, starPath } from "./RoadArt";

export const PASS_W = 120;
export const PASS_H = 168;

export function PassArt({ owned, seal = !owned, label = "SEASON PASS", access = "ALL ACCESS", className }: {
  owned: boolean;
  /** The lock seal on the card's face (the unlock moment draws its own, to break it). */
  seal?: boolean;
  label?: string;
  access?: string;
  className?: string;
}) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const ink = owned ? NIGHT.navyDeep : NIGHT.white;
  const accent = owned ? NIGHT.navyDeep : NIGHT.gold;
  return (
    <svg viewBox={`0 0 ${PASS_W} ${PASS_H}`} className={cn("aspect-[120/168]", className)} aria-hidden data-pass-art={owned ? "owned" : "locked"}>
      <defs>
        <linearGradient id={`pf-${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={NIGHT.goldHi} />
          <stop offset="0.38" stopColor={NIGHT.gold} />
          <stop offset="0.72" stopColor="#E0A92A" />
          <stop offset="1" stopColor={NIGHT.goldDeep} />
        </linearGradient>
        <linearGradient id={`pn-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1B3270" />
          <stop offset="1" stopColor={NIGHT.navyDeep} />
        </linearGradient>
        <pattern id={`pl-${id}`} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <path d="M0 0V6" stroke={owned ? "#fff" : NIGHT.gold} strokeOpacity={owned ? 0.18 : 0.08} strokeWidth="1" />
        </pattern>
        <clipPath id={`pc-${id}`}>
          <rect x="1" y="1" width={PASS_W - 2} height={PASS_H - 2} rx="12" />
        </clipPath>
      </defs>
      <g clipPath={`url(#pc-${id})`}>
        <rect width={PASS_W} height={PASS_H} fill={owned ? `url(#pf-${id})` : `url(#pn-${id})`} />
        <rect width={PASS_W} height={PASS_H} fill={`url(#pl-${id})`} />
        {/* foil edge: a thin bright band down the right side */}
        <rect x={PASS_W - 13} width="5" height={PASS_H} fill={owned ? "#fff" : NIGHT.gold} opacity={owned ? 0.35 : 0.5} />
        <rect x={PASS_W - 6} width="2" height={PASS_H} fill={owned ? "#fff" : NIGHT.gold} opacity={owned ? 0.25 : 0.3} />
        {/* ALL ACCESS bar */}
        <rect y="128" width={PASS_W} height="22" fill={owned ? NIGHT.navyDeep : NIGHT.gold} />
        <text x={(PASS_W - 13) / 2} y="143" textAnchor="middle" fontFamily="Poppins, sans-serif" fontWeight="800" fontSize="9.5" letterSpacing="1.6" fill={owned ? NIGHT.gold : NIGHT.navyDeep}>
          {access}
        </text>
      </g>
      <rect x="1" y="1" width={PASS_W - 2} height={PASS_H - 2} rx="12" fill="none" stroke={owned ? NIGHT.goldDeep : NIGHT.gold} strokeWidth="2" />
      {/* lanyard slot */}
      <rect x={(PASS_W - 13) / 2 - 15} y="10" width="30" height="7" rx="3.5" fill={owned ? NIGHT.goldDeep : "#050B1F"} stroke={owned ? NIGHT.navyDeep : NIGHT.gold} strokeOpacity="0.5" strokeWidth="1" />
      <text x={(PASS_W - 13) / 2} y="34" textAnchor="middle" fontFamily="Poppins, sans-serif" fontWeight="700" fontSize="8" letterSpacing="1.8" fill={ink} opacity="0.85">
        {label}
      </text>
      <path d={starPath((PASS_W - 13) / 2, 50, 7)} fill={accent} />
      <text x={(PASS_W - 13) / 2} y="104" textAnchor="middle" fontFamily="Poppins, sans-serif" fontWeight="800" fontSize="44" letterSpacing="-1" fill={ink} opacity={owned ? 1 : 0.28} data-pass-s3>
        S3
      </text>
      {seal && <PassSeal />}
    </svg>
  );
}

/** The lock seal on the locked card (centred on the S3), in the card's own units. */
export function PassSeal({ part = "both" }: { part?: "both" | "left" | "right" | "shackle" }) {
  const cx = (PASS_W - 13) / 2;
  const cy = 92;
  return (
    <g data-pass-seal={part}>
      {part === "both" && <circle cx={cx} cy={cy} r="19" fill={NIGHT.navyDeep} opacity="0.55" />}
      {(part === "both" || part === "shackle") && (
        <path d={`M${cx - 8} ${cy - 6}V${cy - 12}a8 8 0 0 1 16 0V${cy - 6}`} fill="none" stroke={NIGHT.gold} strokeWidth="3.2" strokeLinecap="round" />
      )}
      {(part === "both" || part === "left") && (
        <path d={`M${cx} ${cy - 7}H${cx - 10}a3 3 0 0 0 -3 3V${cy + 9}a3 3 0 0 0 3 3H${cx}Z`} fill={NIGHT.gold} stroke={NIGHT.navyDeep} strokeWidth="1.2" />
      )}
      {(part === "both" || part === "right") && (
        <path d={`M${cx} ${cy - 7}H${cx + 10}a3 3 0 0 1 3 3V${cy + 9}a3 3 0 0 1 -3 3H${cx}Z`} fill={NIGHT.gold} stroke={NIGHT.navyDeep} strokeWidth="1.2" />
      )}
      {(part === "both" || part === "left") && <circle cx={cx} cy={cy + 2} r="2.2" fill={NIGHT.navyDeep} />}
    </g>
  );
}

/** The pass as a small glyph (tiles, the banner): a card with a star; `lock` adds a tiny padlock. */
export function PassGlyph({ lock = false, className }: { lock?: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 16 16" className={className} aria-hidden>
      <rect x="2.5" y="1.5" width="9" height="13" rx="2" fill="currentColor" />
      <path d={starPath(7, 7.6, 2.6)} fill="#0A1433" />
      {lock && (
        <g>
          <path d="M11 9.2V8.2a2 2 0 0 1 4 0v1" fill="none" stroke="currentColor" strokeWidth="1.3" />
          <rect x="10" y="9" width="6" height="5.5" rx="1.2" fill="currentColor" stroke="#0A1433" strokeWidth="0.9" />
        </g>
      )}
    </svg>
  );
}
