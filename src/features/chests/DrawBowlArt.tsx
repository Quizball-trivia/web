import { cn } from "@/lib/utils";
import { CRATE_BAND } from "./chests";
import { BALL_R, BOWL_BALLS } from "./drawBowl";

/**
 * A Cup Draw's picture on the store shelf: the glass draw bowl full of balls in the draw's colour (owner 12-05,
 * "glass bowl with balls inside, like cases but football"). Hovering the card lifts the balls a little.
 */
export function DrawBowlArt({ id, className }: { id: string; className?: string }) {
  const shell = CRATE_BAND[id] ?? CRATE_BAND.kickoff!;
  return (
    <svg viewBox="36 150 288 220" className={cn("select-none", className)} aria-hidden>
      <path d="M168 322 L192 322 L198 350 L162 350 Z" fill={shell} opacity="0.9" />
      <rect x="112" y="348" width="136" height="12" rx="6" fill={shell} opacity="0.55" />
      <path d="M52 196 A128 128 0 0 0 308 196 Z" fill="#FFFFFF" fillOpacity="0.05" />
      <ellipse cx="180" cy="196" rx="128" ry="15" fill="none" stroke="#FFFFFF" strokeOpacity="0.18" strokeWidth="2" />
      {BOWL_BALLS.map(([x, y], i) => (
        <g key={i} className="transition-transform duration-300 ease-out group-hover:-translate-y-[5px]" style={{ transitionDelay: `${(i % 4) * 40}ms` }}>
          <DrawBall x={x} y={y} shell={shell} />
        </g>
      ))}
      <path d="M52 196 A128 128 0 0 0 308 196" fill="none" stroke="#FFFFFF" strokeOpacity="0.35" strokeWidth="2.5" />
      <path d="M52 196 A128 15 0 0 0 308 196" fill="none" stroke={shell} strokeWidth="7" strokeLinecap="round" />
    </svg>
  );
}

/** The white half of a draw ball. */
export const BALL_WHITE = "#EEF1F5";

/**
 * A closed draw ball, like the real ones: the top half in the draw's colour, the bottom half white, a thin join, an
 * outline so neighbours stay apart, a soft shade along the bottom and one curved highlight.
 */
export function DrawBall({ x, y, shell }: { x: number; y: number; shell: string }) {
  const r = BALL_R;
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d={`M${-r} 0 A${r} ${r} 0 0 1 ${r} 0 Z`} fill={shell} />
      <path d={`M${-r} 0 A${r} ${r} 0 0 0 ${r} 0 Z`} fill={BALL_WHITE} />
      <path d={`M${-r} 0 A${r} ${r} 0 0 0 ${r} 0 A${r} ${r * 0.55} 0 0 1 ${-r} 0 Z`} fill="#0B1220" opacity="0.12" />
      <rect x={-r} y={-1} width={r * 2} height={2} fill="#0B1220" opacity="0.3" />
      <circle r={r - 0.75} fill="none" stroke="#0B1220" strokeOpacity="0.28" strokeWidth="1.5" />
      <path d={`M${-r * 0.66} ${-r * 0.22} A${r * 0.7} ${r * 0.7} 0 0 1 ${-r * 0.12} ${-r * 0.66}`} fill="none" stroke="#FFFFFF" strokeOpacity="0.75" strokeWidth="3" strokeLinecap="round" />
    </g>
  );
}
