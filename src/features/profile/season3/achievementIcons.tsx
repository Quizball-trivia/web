import { Lock } from "lucide-react";

import { cn } from "@/lib/utils";

/** Football with a centre pentagon and five seams; reads as a ball down to ~8 px. */
function Ball({ cx, cy, r }: { cx: number; cy: number; r: number }) {
  const point = (i: number, radius: number) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
    return [cx + radius * Math.cos(a), cy + radius * Math.sin(a)] as const;
  };
  const pentagon = [0, 1, 2, 3, 4].map((i) => point(i, r * 0.4).join(",")).join(" ");
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} className="fill-white" />
      <polygon points={pentagon} className="fill-surface-play-card" />
      {[0, 1, 2, 3, 4].map((i) => {
        const [x1, y1] = point(i, r * 0.4);
        const [x2, y2] = point(i, r * 0.92);
        return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} strokeWidth={r * 0.14} strokeLinecap="round" className="stroke-surface-play-card" />;
      })}
    </g>
  );
}

function Cup({ cx, base, s, className }: { cx: number; base: number; s: number; className: string }) {
  // Bowl, stem and foot, sized by the bowl's half-width `s`, standing on `base`.
  const top = base - s * 2.4;
  return (
    <g className={className}>
      <path d={`M${cx - s} ${top} h${2 * s} v${s * 0.5} a${s} ${s} 0 0 1 ${-2 * s} 0 Z`} />
      <rect x={cx - s * 0.2} y={top + s * 1.4} width={s * 0.4} height={s * 0.6} />
      <rect x={cx - s * 0.65} y={base - s * 0.45} width={s * 1.3} height={s * 0.45} rx={s * 0.12} />
    </g>
  );
}

const SHIRT = "M0 5 L8 0 Q13 4 18 0 L26 5 L23 12 L20 10.5 V24 H6 V10.5 L3 12 Z";

interface Design {
  face: string;
  art: React.ReactNode;
}

const DESIGNS: Record<string, Design> = {
  debut_match: {
    face: "fill-brand-green-deep",
    art: (
      <>
        <rect x="11" y="47" width="42" height="3" rx="1.5" className="fill-white/70" />
        <Ball cx={45} cy={19} r={7.5} />
        <path d="M13 32 c0 -3 2 -5 5 -5 h6 c2 0 3 1 4 2.5 l2 3 c4.5 0.5 9.5 1.6 13.5 3.6 c3 1.5 5 3.6 5 6.2 v1.2 c0 1 -1 1.5 -2 1.5 H15 c-1.2 0 -2 -0.8 -2 -2 Z" className="fill-white" />
        {[29, 33.5, 38].map((x) => <path key={x} d={`M${x} ${x * 0.28 + 23.2} l-2 3.2`} strokeWidth="1.8" strokeLinecap="round" className="stroke-brand-green-deep" />)}
        {[16, 22, 35, 42].map((x) => <rect key={x} x={x} y="44" width="3.2" height="3" rx="1" className="fill-white" />)}
      </>
    ),
  },
  hat_trick_hero: {
    face: "fill-store-accent",
    art: (
      <>
        <Ball cx={32} cy={21} r={8.5} />
        <Ball cx={22} cy={39} r={8.5} />
        <Ball cx={42} cy={39} r={8.5} />
      </>
    ),
  },
  clean_sheet: {
    face: "fill-brand-cyan-deep",
    art: (
      <>
        {[
          [20, 18, 15],
          [25.5, 14, 19],
          [31, 13, 20],
          [36.5, 15, 18],
        ].map(([x, y, h]) => <rect key={x} x={x} y={y} width="5" height={h} rx="2.5" className="fill-white" />)}
        <rect x="40" y="27" width="5.5" height="13" rx="2.75" transform="rotate(28 42.75 33.5)" className="fill-white" />
        <rect x="20" y="27" width="22" height="17" rx="5" className="fill-white" />
        <rect x="21" y="44" width="20" height="6" rx="2" className="fill-brand-yellow" />
      </>
    ),
  },
  winning_streak: {
    face: "fill-brand-red",
    art: (
      <>
        <path d="M32 9 C35 16 46 21 46 34 a14 14 0 0 1 -28 0 c0 -7 4 -11 7 -14 c0.5 4 2 6.5 4.5 7.5 C28 21 29 14 32 9 Z" className="fill-brand-yellow" />
        <Ball cx={32} cy={38} r={9} />
      </>
    ),
  },
  multiplayer_master: {
    face: "fill-brand-blue",
    art: (
      <>
        <path d={SHIRT} transform="translate(25 13)" className="fill-brand-yellow" />
        <path d={SHIRT} transform="translate(13 22)" className="fill-white" />
        <path d="M21 26 Q26 30 31 26" strokeWidth="1.8" fill="none" strokeLinecap="round" className="stroke-brand-blue" />
      </>
    ),
  },
  trophy_collector: {
    face: "fill-surface-card-light",
    art: (
      <>
        <rect x="15" y="13" width="34" height="38" rx="3" className="fill-black/25" />
        <rect x="15" y="30.5" width="34" height="2.5" className="fill-white" />
        <rect x="15" y="48.5" width="34" height="2.5" rx="1" className="fill-white" />
        <Cup cx={32} base={30.5} s={5.2} className="fill-brand-yellow" />
        <Cup cx={21.5} base={30.5} s={3} className="fill-white" />
        <Cup cx={42.5} base={30.5} s={3} className="fill-white" />
        <Cup cx={25} base={48.5} s={4} className="fill-brand-silver" />
        <circle cx="40" cy="42.5" r="5" className="fill-brand-bronze" />
      </>
    ),
  },
  lightning_counter: {
    face: "fill-brand-yellow-deep",
    art: (
      <>
        <rect x="28.5" y="11" width="7" height="5" rx="1.5" className="fill-surface-play-card" />
        <rect x="41" y="17" width="5" height="4" rx="1.2" transform="rotate(45 43.5 19)" className="fill-surface-play-card" />
        <circle cx="32" cy="35" r="15.5" className="fill-surface-play-card" />
        <path d="M34.5 23 L25.5 37 H31.5 L29.5 48 L39 33.5 H33 Z" className="fill-brand-yellow" />
      </>
    ),
  },
};

const FALLBACK: Design = {
  face: "fill-brand-slate",
  art: <path d="M32 14 l5.3 10.8 11.9 1.7 -8.6 8.4 2 11.8 -10.6 -5.6 -10.6 5.6 2 -11.8 -8.6 -8.4 11.9 -1.7 Z" className="fill-white" />,
};

export function hasAchievementArt(id: string): boolean {
  return id in DESIGNS;
}

/** One flat medal per achievement (backend ids); locked: greyed with a lock. */
export function AchievementIcon({ id, size = 48, locked = false, className }: { id: string; size?: number; locked?: boolean; className?: string }) {
  const design = DESIGNS[id] ?? FALLBACK;
  return (
    <span className={cn("relative inline-flex shrink-0", className)} style={{ width: size, height: size }} data-achievement-icon={id} data-locked={locked || undefined}>
      <svg viewBox="0 0 64 64" className={cn("size-full", locked && "opacity-50 grayscale")} aria-hidden>
        <circle cx="32" cy="32" r="31" className={design.face} />
        <circle cx="32" cy="32" r="26" className="fill-black/15" />
        {design.art}
      </svg>
      {locked && (
        <span className="absolute -bottom-0.5 -right-0.5 flex items-center justify-center rounded-full bg-surface-page ring-2 ring-surface-play-card" style={{ width: size * 0.36, height: size * 0.36 }}>
          <Lock className="text-white/70" style={{ width: size * 0.2, height: size * 0.2 }} strokeWidth={2.6} />
        </span>
      )}
    </span>
  );
}
