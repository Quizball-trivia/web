"use client";

import { useContext, type CSSProperties, type ReactNode } from "react";
import { motion } from "motion/react";

import type { ArtKind, Finish, PackSticker } from "./fixtures";
import { PackLabelsContext } from "./labels";

const INK = "#0B1220";
const SKY = "#13213A";
const GRASS = "#2B7A3D";
const GRASS_LIGHT = "#33894A";

const EDGE: Record<Finish, string> = {
  base: "#F4F1EA",
  shiny: "linear-gradient(135deg,#F2F4F7 0%,#C9D0D7 35%,#F7F8FA 55%,#B7C0C8 100%)",
  extra: "linear-gradient(135deg,#F4D77C 0%,#C99A1E 40%,#F2D06A 60%,#A87A12 100%)",
};

const FOIL: Partial<Record<Finish, string>> = {
  shiny: "linear-gradient(115deg,transparent 30%,rgba(255,255,255,0.16) 44%,rgba(150,215,255,0.14) 56%,transparent 70%)",
  extra: "linear-gradient(115deg,transparent 30%,rgba(255,236,170,0.22) 46%,transparent 66%)",
};

const SUB: Record<Finish, (s: PackSticker, l: { shiny: string; extra: string }) => string> = {
  base: (s) => s.page,
  shiny: (s, l) => `${l.shiny} · ${s.page}`,
  extra: (_s, l) => l.extra,
};

const fill = { containerType: "inline-size" } as CSSProperties;

/** The front of a sticker: edge in its finish, the code top-left, a flat picture, a name strip. */
export function StickerFace({ s, sweepDelay, shine = false }: { s: PackSticker; sweepDelay?: number; shine?: boolean }) {
  const labels = useContext(PackLabelsContext);
  const foil = FOIL[s.finish];
  return (
    <div className="relative size-full" style={fill}>
    <div className="relative size-full select-none rounded-[6cqw] p-[3.2cqw]" style={{ background: EDGE[s.finish] }}>
      <div className="relative size-full overflow-hidden rounded-[3.5cqw] bg-[#0F1420]">
        <div className="absolute inset-x-0 top-0 h-[72%]">
          {s.img ? (
            // eslint-disable-next-line @next/next/no-img-element -- generated sticker art, fixed small sizes
            <img src={s.img} alt="" draggable={false} decoding="async" className="absolute inset-0 size-full object-cover" />
          ) : (
            <StickerArt kind={s.art} accent={s.accent} />
          )}
          {foil && <div className="absolute inset-0" style={{ background: foil }} />}
        </div>
        <span
          className="absolute left-[4cqw] top-[4cqw] rounded-[2cqw] px-[2.6cqw] py-[0.9cqw] font-poppins text-[8.4cqw] font-extrabold leading-none tracking-[0.04em]"
          style={{ background: s.finish === "extra" ? "#F4D77C" : "#F4F1EA", color: s.finish === "extra" ? "#2A1D00" : "#111" }}
        >
          {s.code}
        </span>
        {s.finish === "extra" && (
          <div className="absolute right-[-15cqw] top-[10cqw] w-[56cqw] rotate-45 bg-[#E2B53A] py-[1cqw] text-center font-poppins text-[5.4cqw] font-extrabold uppercase leading-none tracking-[0.2em] text-[#2A1D00]">
            Extra
          </div>
        )}
        <div className="absolute inset-x-0 bottom-0 flex h-[28%] flex-col justify-center gap-[1.8cqw] border-t-[1.1cqw] px-[5cqw]" style={{ borderColor: s.accent }}>
          <div className={`line-clamp-2 font-poppins font-extrabold leading-[1.08] text-white ${s.name.length > 18 ? "text-[7.6cqw]" : "text-[9.2cqw]"}`}>{s.name}</div>
          <div className="truncate font-poppins text-[6.6cqw] font-semibold uppercase leading-none tracking-[0.08em]" style={{ color: s.finish === "base" ? "rgba(255,255,255,0.5)" : s.finish === "extra" ? "#F4D77C" : "#C9D6E2" }}>
            {SUB[s.finish](s, labels)}
          </div>
        </div>
        {(foil || shine) && sweepDelay !== undefined && (
          <motion.div
            className="pointer-events-none absolute inset-y-0 left-0 w-[70%]"
            style={{ background: "linear-gradient(105deg,transparent 0%,rgba(255,255,255,0.5) 50%,transparent 100%)" }}
            initial={{ x: "-110%" }}
            animate={{ x: "160%" }}
            transition={{ duration: 0.7, delay: sweepDelay, ease: [0.4, 0, 0.2, 1] }}
          />
        )}
      </div>
    </div>
    </div>
  );
}

/** The back of every sticker in a pack: no information, just the album's mark. */
export function StickerBack() {
  return (
    <div className="relative size-full" style={fill}>
    <div className="relative size-full select-none rounded-[6cqw] bg-[#F4F1EA] p-[3.2cqw]">
      <div className="relative flex size-full flex-col items-center justify-center gap-[3cqw] overflow-hidden rounded-[3.5cqw] bg-[#14224A]">
        <div className="absolute inset-0" style={{ background: "repeating-linear-gradient(135deg,rgba(255,229,0,0.09) 0 5cqw,transparent 5cqw 10cqw)" }} />
        <div className="relative flex size-[32cqw] items-center justify-center rounded-full border-[1.8cqw] border-brand-yellow bg-[#0B1430] font-poppins text-[12cqw] font-extrabold text-brand-yellow">S3</div>
        <div className="relative font-poppins text-[6.6cqw] font-extrabold uppercase tracking-[0.22em] text-white/75">Shmanini</div>
      </div>
    </div>
    </div>
  );
}

/** A flat, faceless figure standing with its feet at (x, y). */
function Figure({ x, y, shirt, arms = "down", s = 1 }: { x: number; y: number; shirt: string; arms?: "up" | "down" | "one"; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x="-5.5" y="-16" width="4.5" height="16" rx="2" fill={INK} />
      <rect x="1" y="-16" width="4.5" height="16" rx="2" fill={INK} />
      <rect x="-7" y="-21" width="14" height="7" rx="2" fill="#F4F1EA" />
      <rect x="-8" y="-38" width="16" height="19" rx="4" fill={shirt} />
      <g fill={shirt}>
        <rect x="-12" y="-37" width="4.5" height="15" rx="2.2" transform={arms === "down" ? "rotate(10 -10 -36)" : "rotate(160 -10 -36)"} />
        <rect x="7.5" y="-37" width="4.5" height="15" rx="2.2" transform={arms === "up" ? "rotate(-160 10 -36)" : "rotate(-10 10 -36)"} />
      </g>
      <circle cy="-44" r="6.5" fill={INK} />
    </g>
  );
}

function Lamp({ x }: { x: number }) {
  return (
    <g>
      <rect x={x - 0.8} y="14" width="1.6" height="42" fill="#3A4A62" />
      <rect x={x - 6} y="8" width="12" height="7" rx="1" fill="#3A4A62" />
      <rect x={x - 4.5} y="9.5" width="3.5" height="4" fill="#F4F1EA" />
      <rect x={x + 1} y="9.5" width="3.5" height="4" fill="#F4F1EA" />
    </g>
  );
}

const ART: Record<ArtKind, (accent: string) => ReactNode> = {
  moment: (accent) => (
    <>
      <rect width="100" height="104" fill={SKY} />
      <Lamp x={14} />
      <Lamp x={86} />
      <rect y="56" width="100" height="48" fill={GRASS} />
      <rect y="68" width="100" height="10" fill={GRASS_LIGHT} />
      <rect y="88" width="100" height="10" fill={GRASS_LIGHT} />
      <Figure x={38} y={92} shirt={accent} arms="up" s={1.05} />
      <Figure x={63} y={86} shirt={accent} arms="one" />
      <circle cx="84" cy="95" r="4" fill="#F4F1EA" />
    </>
  ),
  stadium: (accent) => (
    <>
      <rect width="100" height="104" fill={SKY} />
      <path d="M4 34 L96 34 L100 66 L0 66 Z" fill="#22344F" />
      <rect x="4" y="30" width="92" height="5" fill={accent} />
      {[42, 48, 54, 60].map((y) => <rect key={y} x="4" y={y} width="92" height="1.4" fill="#2E4566" />)}
      <path d="M0 66 L100 66 L100 104 L0 104 Z" fill={GRASS} />
      <path d="M14 104 L30 70 L70 70 L86 104" fill="none" stroke="#F4F1EA" strokeOpacity="0.55" strokeWidth="1.2" />
      <ellipse cx="50" cy="84" rx="12" ry="4" fill="none" stroke="#F4F1EA" strokeOpacity="0.55" strokeWidth="1.2" />
      <Lamp x={10} />
      <Lamp x={90} />
    </>
  ),
  legend: (accent) => (
    <>
      <rect width="100" height="104" fill={accent} />
      <rect width="100" height="104" fill={INK} opacity="0.55" />
      <circle cx="50" cy="40" r="16" fill={INK} />
      <path d="M14 104 C14 78 28 66 50 66 C72 66 86 78 86 104 Z" fill={accent} />
      <path d="M42 66 L50 76 L58 66 Z" fill="#F4F1EA" />
      <text x="50" y="96" textAnchor="middle" fontFamily="Poppins, sans-serif" fontWeight="800" fontSize="16" fill="#F4F1EA">10</text>
    </>
  ),
  crowd: (accent) => (
    <>
      <rect width="100" height="104" fill={SKY} />
      {[46, 60, 74, 88].map((y, r) =>
        Array.from({ length: 9 }, (_, i) => <circle key={`${y}-${i}`} cx={6 + i * 11 + (r % 2) * 5.5} cy={y} r="4.6" fill={r % 2 ? "#23324A" : INK} />),
      )}
      <rect x="16" y="18" width="1.4" height="30" fill="#F4F1EA" />
      <rect x="17.4" y="18" width="18" height="12" fill={accent} />
      <rect x="66" y="14" width="1.4" height="34" fill="#F4F1EA" />
      <rect x="67.4" y="14" width="18" height="12" fill="#F4F1EA" />
      <rect x="67.4" y="18" width="18" height="4" fill={accent} />
      <rect x="0" y="94" width="100" height="10" fill={accent} />
      {[8, 28, 48, 68, 88].map((x) => <rect key={x} x={x} y="94" width="8" height="10" fill="#F4F1EA" />)}
    </>
  ),
  trophy: (accent) => (
    <>
      <rect width="100" height="104" fill={SKY} />
      {[[14, 18], [30, 10], [74, 14], [86, 30], [20, 40], [80, 46], [62, 8], [40, 22]].map(([x, y], i) => (
        <rect key={i} x={x} y={y} width="4" height="2.2" rx="0.6" fill={i % 3 === 0 ? accent : i % 3 === 1 ? "#F4F1EA" : "#FFE500"} transform={`rotate(${i * 37} ${x} ${y})`} />
      ))}
      <path d="M33 28 L67 28 L64 52 C62 62 56 66 50 66 C44 66 38 62 36 52 Z" fill="#E8C15A" />
      <path d="M50 28 L67 28 L64 52 C62 62 56 66 50 66 Z" fill="#C99A1E" />
      <path d="M33 32 C22 32 22 48 36 50" fill="none" stroke="#E8C15A" strokeWidth="3.5" />
      <path d="M67 32 C78 32 78 48 64 50" fill="none" stroke="#C99A1E" strokeWidth="3.5" />
      <rect x="46" y="66" width="8" height="10" fill="#C99A1E" />
      <rect x="38" y="76" width="24" height="6" rx="1" fill="#E8C15A" />
      <rect x="34" y="82" width="32" height="12" rx="1.5" fill={INK} />
      <rect x="34" y="86" width="32" height="2.4" fill={accent} />
    </>
  ),
  goal: (accent) => (
    <>
      <rect width="100" height="104" fill={SKY} />
      <rect y="74" width="100" height="30" fill={GRASS} />
      <rect y="84" width="100" height="8" fill={GRASS_LIGHT} />
      <g stroke="#F4F1EA" strokeOpacity="0.28" strokeWidth="0.8">
        {Array.from({ length: 11 }, (_, i) => <line key={`v${i}`} x1={12 + i * 7.6} y1="26" x2={12 + i * 7.6} y2="76" />)}
        {Array.from({ length: 7 }, (_, i) => <line key={`h${i}`} x1="12" y1={26 + i * 8} x2="88" y2={26 + i * 8} />)}
      </g>
      <path d="M10 78 L10 24 L90 24 L90 78" fill="none" stroke="#F4F1EA" strokeWidth="3.5" />
      <circle cx="66" cy="60" r="6" fill="#F4F1EA" />
      <path d="M63 57 L69 57 L66 62 Z" fill={INK} />
      <rect x="0" y="74" width="100" height="1.4" fill="#F4F1EA" opacity="0.7" />
      <rect x="0" y="0" width="100" height="5" fill={accent} />
    </>
  ),
};

export function StickerArt({ kind, accent }: { kind: ArtKind; accent: string }) {
  return (
    <svg viewBox="0 0 100 104" preserveAspectRatio="xMidYMid slice" className="size-full" aria-hidden>
      {ART[kind](accent)}
    </svg>
  );
}
