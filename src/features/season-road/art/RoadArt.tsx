"use client";

/**
 * The Season 3 Road set's flat art (owner 12-01: no road motif): a night-match palette (navy, floodlight gold, white),
 * the badge in the cabinet's flat style, and the two earned frames on the shared card silhouette. Plus the Road's
 * small UI icons (custom, no icon library).
 */

import { useId } from "react";


import { BADGE_INK, BADGE_METAL, type MetalGrade } from "@/features/flair/art/BadgeIcons";
import { insetTransform, stations } from "@/features/flair/art/band";
import { CARD_PATH } from "@/features/flair/cardShape";
import { cn } from "@/lib/utils";
import s from "./roadArt.module.css";

export const NIGHT = {
  navy: "#14275E",
  navyDeep: "#0A1433",
  gold: "#FFD23F",
  goldDeep: "#B8860B",
  goldHi: "#FFF4C2",
  white: "#F7F9F8",
} as const;
const INK = BADGE_INK;

/* ── icons ─────────────────────────────────────────────────────────────── */

export function LockIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" className={className} aria-hidden>
      <path d="M5 7V5.2a3 3 0 0 1 6 0V7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <rect x="3" y="7" width="10" height="7.5" rx="2" fill="currentColor" />
      <rect x="7.25" y="9.4" width="1.5" height="2.8" rx="0.75" fill="#0B1619" />
    </svg>
  );
}

export function TickIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" className={className} aria-hidden>
      <path d="M3.2 8.6 6.4 11.6 12.8 4.8" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function ChevronIcon({ dir, className }: { dir: "left" | "right"; className?: string }) {
  return (
    <svg viewBox="0 0 16 16" className={className} aria-hidden>
      <path d={dir === "left" ? "M10 3.5 5.5 8l4.5 4.5" : "M6 3.5 10.5 8 6 12.5"} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function InfoIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" className={className} aria-hidden>
      <circle cx="8" cy="8" r="6.6" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <path d="M8 7.2V11.2" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
      <circle cx="8" cy="4.9" r="1" fill="currentColor" />
    </svg>
  );
}

/** The centre circle and spot: the Road's start. */
export function KickOffIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <path d="M16 2V30" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="16" cy="16" r="9" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="16" cy="16" r="2.2" fill="currentColor" />
    </svg>
  );
}

export function StarIcon({ filled, className }: { filled: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 16 16" className={className} aria-hidden>
      <path d={starPath(8, 8.4, 6.6)} fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
    </svg>
  );
}

const r1 = (n: number) => Math.round(n * 100) / 100;
export function starPath(cx: number, cy: number, r: number, inner = 0.45) {
  return (
    "M" +
    Array.from({ length: 10 }, (_, i) => {
      const a = ((-90 + i * 36) * Math.PI) / 180;
      const rr = i % 2 ? r * inner : r;
      return `${r1(cx + rr * Math.cos(a))} ${r1(cy + rr * Math.sin(a))}`;
    }).join("L") +
    "Z"
  );
}

/** The calm night behind the hero: a dark field with one soft glow where the item stands. */
export function NightBackdrop({ className }: { className?: string }) {
  return (
    <div
      className={cn("pointer-events-none", className)}
      style={{ background: "radial-gradient(34% 38% at 50% 32%, rgba(56,92,170,0.22), rgba(56,92,170,0) 100%)" }}
      aria-hidden
    />
  );
}

/* ── badge (the cabinet's flat style) ───────────────────────────────────── */

const OCTA =
  "M" +
  Array.from({ length: 16 }, (_, i) => {
    const a = ((-90 + i * 22.5) * Math.PI) / 180;
    const r = i % 2 ? 25 : 30.5;
    return `${r1(32 + r * Math.cos(a))} ${r1(33 + r * Math.sin(a))}`;
  }).join("L") +
  "Z";

/**
 * The Season Road badge: an eight-point floodlight star in the grade's metal, a night-blue field, the ball under the
 * season's star, and 1–3 studs for the grade. Same ink, weights and metals as the badge cabinet.
 */
export function RoadBadge({ metal, className }: { metal: MetalGrade; className?: string }) {
  const m = BADGE_METAL[metal];
  const studs = metal === "gold" ? 3 : metal === "silver" ? 2 : 1;
  const p = (x: number, y: number, r: number) => `${r1(32 + x * r)} ${r1(38 + y * r)}`;
  const br = 9.5;
  return (
    <svg viewBox="0 0 64 64" className={cn("aspect-square overflow-visible", className)} aria-hidden data-road-badge={metal}>
      {metal === "gold" && (
        <g>
          {Array.from({ length: 12 }, (_, i) => {
            const a = ((i * 30 - 90) * Math.PI) / 180;
            const w = 0.12;
            return (
              <path
                key={i}
                d={`M32 33 L${r1(32 + 40 * Math.cos(a - w))} ${r1(33 + 40 * Math.sin(a - w))} L${r1(32 + 40 * Math.cos(a + w))} ${r1(33 + 40 * Math.sin(a + w))}Z`}
                fill="#FFE58A"
                opacity="0.55"
              />
            );
          })}
        </g>
      )}
      {metal !== "bronze" && (
        <path d="M21 50 L14 63 L21 60 L25 65 L29 53Z M43 50 L50 63 L43 60 L39 65 L35 53Z" fill={NIGHT.navy} stroke={INK} strokeWidth={2.2} strokeLinejoin="round" />
      )}
      {metal === "gold" &&
        [-1, 1].map((side) => (
          <g key={side} transform={`translate(32 33) scale(${side} 1)`}>
            <path d="M-24 14 C-34 4 -34 -12 -26 -22" fill="none" stroke={INK} strokeWidth={2.4} strokeLinecap="round" />
            {[-18, -9, 0, 8].map((y, i) => (
              <ellipse key={i} cx={-31 + Math.abs(y) * 0.08} cy={y} rx={2.6} ry={5} transform={`rotate(${-30 + i * 14} ${-31 + Math.abs(y) * 0.08} ${y})`} fill={m.face} stroke={INK} strokeWidth={1.3} />
            ))}
          </g>
        ))}
      <path d={OCTA} fill={m.face} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
      <path d={OCTA} transform="translate(32 33) scale(0.86) translate(-32 -33)" fill="none" stroke={m.hi} strokeWidth={1.4} strokeOpacity={0.7} strokeLinejoin="round" />
      <circle cx="32" cy="33" r="19" fill={NIGHT.navy} stroke={m.shade} strokeWidth={2} />
      <path d={starPath(32, 22.5, 6.2)} fill={NIGHT.gold} stroke={INK} strokeWidth={1.6} strokeLinejoin="round" />
      <g>
        <circle cx="32" cy="38" r={br} fill="#fff" stroke={INK} strokeWidth={2} />
        <path d={`M${p(0, -0.42, br)}L${p(0.4, -0.13, br)}L${p(0.25, 0.34, br)}L${p(-0.25, 0.34, br)}L${p(-0.4, -0.13, br)}Z`} fill={INK} />
        <path
          d={`M${p(0, -0.42, br)}L${p(0, -0.96, br)}M${p(0.4, -0.13, br)}L${p(0.92, -0.3, br)}M${p(0.25, 0.34, br)}L${p(0.56, 0.78, br)}M${p(-0.25, 0.34, br)}L${p(-0.56, 0.78, br)}M${p(-0.4, -0.13, br)}L${p(-0.92, -0.3, br)}`}
          stroke={INK}
          strokeWidth={1.2}
        />
      </g>
      {Array.from({ length: studs }, (_, i) => (
        <path key={i} d={starPath(32 + (i - (studs - 1) / 2) * 7.5, 58.5, 3.3)} fill={m.hi} stroke={INK} strokeWidth={1.1} strokeLinejoin="round" />
      ))}
    </svg>
  );
}

/* ── frames (200×320, the shared card silhouette) ─────────────────────── */

/** The frame band's width (view-box units): as wide as the store's patterned frames. */
const BAND = 22;

/** A floodlight panel on a shoulder of the card. */
function Lamp({ x, y, rot, gold, glowClass }: { x: number; y: number; rot: number; gold: boolean; glowClass?: string }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot})`}>
      <ellipse rx="22" ry="14" fill="#FFF1C4" opacity="0.28" className={glowClass} />
      <rect x="-11" y="-7" width="22" height="14" rx="2" fill={gold ? NIGHT.goldHi : "#FFF4C2"} stroke={INK} strokeWidth="1.6" />
      <path d="M-11 0H11M-3.7 -7V7M3.7 -7V7" stroke={INK} strokeOpacity="0.5" strokeWidth="0.8" />
    </g>
  );
}

/**
 * The two Road frames, drawn over the player's card, two different designs. "road" (L40): a night-blue lattice band
 * with a gold pinstripe, a star at the crown, floodlights on the shoulders, gold studs, a hexagonal plate. "finisher"
 * (L50, Iconic): a plain gold band wreathed in laurel, a cup at the crown, sparkles on the shoulders, a red ribbon
 * banner — and alive: a light sweep now and then, a glowing crown, twinkles, sparks rising off the banner.
 */
export function RoadFrameArt({ look, stamp, animate = false, className }: { look: "road" | "finisher"; stamp?: string; animate?: boolean; className?: string }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const gold = look === "finisher";
  const band = gold ? `url(#rf-gold-${id})` : NIGHT.navy;
  const pin = gold ? NIGHT.navyDeep : NIGHT.gold;
  const studs = stations(14, BAND / 2, { skipTip: 60, skipCrown: 44 });
  const laurel = stations(30, BAND / 2, { skipTip: 70, skipCrown: 40 });
  const moving = animate && gold;
  return (
    <svg viewBox="0 0 200 320" className={cn("absolute inset-0 size-full overflow-visible", className)} aria-hidden data-road-frame={look}>
      <defs>
        <linearGradient id={`rf-gold-${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={NIGHT.goldHi} />
          <stop offset="0.4" stopColor={NIGHT.gold} />
          <stop offset="0.75" stopColor="#E0A92A" />
          <stop offset="1" stopColor={NIGHT.goldDeep} />
        </linearGradient>
        <linearGradient id={`rf-sweep-${id}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0.8" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <mask id={`rf-band-${id}`}>
          <path d={CARD_PATH} fill="#fff" />
          <path d={CARD_PATH} transform={insetTransform(BAND)} fill="#000" />
        </mask>
        <pattern id={`rf-lattice-${id}`} width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <path d="M0 0H10M0 0V10" stroke={gold ? "#FFF4C2" : NIGHT.gold} strokeOpacity={gold ? 0.55 : 0.35} strokeWidth="1.2" />
        </pattern>
      </defs>
      <g mask={`url(#rf-band-${id})`}>
        <path d={CARD_PATH} fill={band} />
        {!gold && <path d={CARD_PATH} fill={`url(#rf-lattice-${id})`} />}
        {moving && <rect className={s.sweep} x="-120" y="-20" width="70" height="360" fill={`url(#rf-sweep-${id})`} />}
      </g>
      <path d={CARD_PATH} transform={insetTransform(4.5)} fill="none" stroke={pin} strokeWidth="1.6" />
      <path d={CARD_PATH} transform={insetTransform(BAND - 3.5)} fill="none" stroke={pin} strokeWidth="1.6" />
      <path d={CARD_PATH} fill="none" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <path d={CARD_PATH} transform={insetTransform(BAND)} fill="none" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
      {gold ? (
        <>
          {laurel.map((p, i) => (
            <g key={i} transform={`translate(${p.x} ${p.y}) rotate(${p.angle + (i % 2 ? 35 : -35)})`}>
              <ellipse rx="6.2" ry="2.7" fill="#2F7D3A" stroke={INK} strokeWidth="0.9" />
              <path d="M-5 0H5" stroke="#9FD08F" strokeWidth="0.7" />
            </g>
          ))}
          {[[26, 40], [174, 40]].map(([x, y], i) => (
            <path key={i} d={`M${x} ${y - 9} L${x + 2.4} ${y - 2.4} L${x + 9} ${y} L${x + 2.4} ${y + 2.4} L${x} ${y + 9} L${x - 2.4} ${y + 2.4} L${x - 9} ${y} L${x - 2.4} ${y - 2.4}Z`} fill={NIGHT.white} stroke={INK} strokeWidth="1.2" className={moving ? s.twinkle : undefined} style={moving ? { animationDelay: `${i * 1.3}s` } : undefined} />
          ))}
          <g transform="translate(100 15)">
            <circle r="17" fill="#FFF1C4" opacity="0.35" className={moving ? s.flare : undefined} />
            <path d="M-9 -10 H9 C9 -1 4 3 1.5 4 V7 H5 V10 H-5 V7 H-1.5 V4 C-4 3 -9 -1 -9 -10Z" fill={NIGHT.white} stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
            <path d="M-9 -7 C-14 -7 -14 0 -7 0 M9 -7 C14 -7 14 0 7 0" fill="none" stroke={INK} strokeWidth="1.6" strokeLinecap="round" />
          </g>
        </>
      ) : (
        <>
          {studs.map((p, i) => (
            <path key={i} d={starPath(p.x, p.y, 2.8)} fill={NIGHT.gold} stroke={INK} strokeWidth="0.8" strokeLinejoin="round" />
          ))}
          <Lamp x={24} y={36} rot={-38} gold={false} />
          <Lamp x={176} y={36} rot={38} gold={false} />
          <g transform="translate(100 13)">
            <path d={starPath(0, 0, 9)} fill={NIGHT.gold} stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
          </g>
        </>
      )}
      <g transform="translate(100 287)">
        {gold ? (
          <>
            <path d="M-74 -6 L-86 4 L-74 12 L-62 12 L-62 -6Z M74 -6 L86 4 L74 12 L62 12 L62 -6Z" fill="#7A1E2A" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
            <path d="M-66 -14 H66 V10 H-66Z" fill="#B3263A" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
          </>
        ) : (
          <>
            <path d="M-62 -14 H62 L70 0 L62 14 H-62 L-70 0 Z" fill="#0B1619" stroke={INK} strokeWidth="2" />
            <path d="M-58 -10.5 H58 L64.5 0 L58 10.5 H-58 L-64.5 0 Z" fill="none" stroke={NIGHT.gold} strokeWidth="1.2" />
          </>
        )}
        {stamp && (
          <text y={gold ? 2 : 3.6} textAnchor="middle" fontFamily="Poppins, sans-serif" fontWeight="800" fontSize={Math.min(10.5, 180 / Math.max(1, stamp.length))} letterSpacing="0.4" fill={gold ? NIGHT.goldHi : NIGHT.white}>
            {stamp}
          </text>
        )}
      </g>
      {moving &&
        Array.from({ length: 12 }, (_, i) => (
          <circle
            key={i}
            cx={30 + ((i * 53) % 140)}
            cy={300}
            r={i % 3 ? 1.6 : 2.4}
            fill={i % 2 ? NIGHT.gold : NIGHT.goldHi}
            className={s.spark}
            style={{ animationDelay: `${(i * 0.41) % 4}s`, ["--drift" as string]: `${((i * 37) % 30) - 15}px` }}
          />
        ))}
    </svg>
  );
}

/** An earned title on a plate (the title slot's thumbnail). */
export function TitleGlyph({ gold = false, className }: { gold?: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 80 48" className={className} aria-hidden>
      <rect x="4" y="12" width="72" height="24" rx="6" fill={NIGHT.navy} stroke={INK} strokeWidth="2" />
      <rect x="6.5" y="14.5" width="67" height="19" rx="4.5" fill="none" stroke={gold ? NIGHT.gold : "#D99B64"} strokeWidth="1.2" />
      <circle cx="17" cy="24" r="6.5" fill={gold ? NIGHT.gold : "#D99B64"} stroke={INK} strokeWidth="1.2" />
      <path d={starPath(17, 24.4, 3.6)} fill={INK} />
      <rect x="28" y="21" width="40" height="6" rx="3" fill={gold ? NIGHT.gold : "#F4D9BE"} />
    </svg>
  );
}
