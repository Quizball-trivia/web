import { cn } from "@/lib/utils";

/** Each crate's colours, in the store chests' flat style (ChestArt): body, bands and lid, lock plate. */
const TONE: Record<string, { main: string; deep: string; plate: string }> = {
  kickoff: { main: "#C9D1DB", deep: "#4A5566", plate: "#FFFFFF" },
  derby: { main: "#7FB0FF", deep: "#1C4A9E", plate: "#FFFFFF" },
  final: { main: "#FFC93C", deep: "#8A5A00", plate: "#FFF4CC" },
};

/** The emblem on the lock plate: a ball, a shield, a trophy. */
function Emblem({ id, deep }: { id: string; deep: string }) {
  if (id === "derby") return <path d="M60 41 l7 2.6 v5.2 q0 5.4 -7 8.2 q-7 -2.8 -7 -8.2 v-5.2 z" fill={deep} />;
  if (id === "final")
    return (
      <g fill={deep}>
        <path d="M54.5 42 h11 v3.5 q0 5.2 -5.5 6.3 q-5.5 -1.1 -5.5 -6.3 z" />
        <rect x="58.6" y="51.5" width="2.8" height="3" />
        <rect x="55.5" y="54.3" width="9" height="2.4" rx="1" />
      </g>
    );
  return (
    <g>
      <circle cx="60" cy="49" r="7" fill={deep} />
      <path d="M60 45.2 l3.1 2.2 -1.2 3.6 h-3.8 l-1.2 -3.6 z" fill="#fff" />
    </g>
  );
}

/** A crate, flat like the store's chests; `lidOpen` (0..1) swings the lid back for the opening. */
export function CrateArt({ id, className, lidOpen = 0 }: { id: string; className?: string; lidOpen?: number }) {
  const { main, deep, plate } = TONE[id] ?? TONE.kickoff;
  return (
    <svg viewBox="0 0 120 100" className={cn("select-none", className)} aria-hidden>
      <ellipse cx="60" cy="93" rx="46" ry="5" fill="#000" opacity="0.35" />
      <rect x="12" y="44" width="96" height="46" rx="7" fill={deep} />
      <rect x="12" y="44" width="96" height="12" fill="#000" opacity="0.18" />
      <rect x="21" y="44" width="11" height="46" fill={main} opacity="0.9" />
      <rect x="88" y="44" width="11" height="46" fill={main} opacity="0.9" />
      <rect x="12" y="76" width="96" height="6" fill={main} opacity="0.55" />
      <g style={{ transformOrigin: "60px 44px", transform: `rotateX(${lidOpen * 70}deg) translateY(${-lidOpen * 10}px)`, transformBox: "view-box" }}>
        <path d="M12 44 V32 Q12 14 60 14 Q108 14 108 32 V44 Z" fill={main} />
        <path d="M12 44 V38 H108 V44 Z" fill="#000" opacity="0.15" />
        <rect x="21" y="16" width="11" height="28" fill={deep} opacity="0.35" />
        <rect x="88" y="16" width="11" height="28" fill={deep} opacity="0.35" />
        <path d="M30 24 Q60 18 90 24" stroke="#fff" strokeOpacity="0.35" strokeWidth="3" fill="none" strokeLinecap="round" />
      </g>
      <rect x="48" y="37" width="24" height="24" rx="5" fill={plate} />
      <Emblem id={id} deep={deep} />
    </svg>
  );
}
