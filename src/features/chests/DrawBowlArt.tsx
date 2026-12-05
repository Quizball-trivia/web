import { cn } from "@/lib/utils";
import { CRATE_BAND } from "./chests";

/** The balls in the shelf bowl, back row first (the same bowl as the draw, a few fewer balls). */
const BALLS: ReadonlyArray<readonly [number, number]> = [
  [96, 232], [136, 236], [178, 238], [220, 236], [262, 232],
  [114, 270], [156, 274], [198, 274], [240, 268],
  [140, 304], [180, 308], [220, 304],
];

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
      {BALLS.map(([x, y], i) => (
        <g key={i} className="transition-transform duration-300 ease-out group-hover:-translate-y-[5px]" style={{ transitionDelay: `${(i % 4) * 40}ms` }}>
          <g transform={`translate(${x} ${y})`}>
            <circle r="18" fill={shell} />
            <path d="M-18 0 A18 18 0 0 0 18 0 Z" fill="#000" opacity="0.16" />
            <line x1="-18" y1="0" x2="18" y2="0" stroke="#000" strokeOpacity="0.25" strokeWidth="1.5" />
            <ellipse cx="-6" cy="-8" rx="5" ry="3" fill="#FFFFFF" opacity="0.45" />
          </g>
        </g>
      ))}
      <path d="M52 196 A128 128 0 0 0 308 196" fill="none" stroke="#FFFFFF" strokeOpacity="0.35" strokeWidth="2.5" />
      <path d="M74 226 A104 104 0 0 0 140 308" fill="none" stroke="#FFFFFF" strokeOpacity="0.2" strokeWidth="5" strokeLinecap="round" />
      <path d="M52 196 A128 15 0 0 0 308 196" fill="none" stroke={shell} strokeWidth="7" strokeLinecap="round" />
    </svg>
  );
}
