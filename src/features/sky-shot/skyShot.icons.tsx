"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

/** The colour of each rarity tier (the same as the scene's height marks). */
export const TIER_COLOUR = ["#ffffff", "#7dd3ff", "#8dffb0", "#ffd24a", "#ff8cf0"] as const;
const MISS_COLOUR = "#8a93a6";

/** Line drawings of the heights a kick reaches, 24×24: goal, stadium, cloud, balloon, rocket; null is a miss. */
function Glyph({ tier }: { tier: number | null }) {
  switch (tier) {
    case 0:
      return (<><path d="M3 18V7h18v11" /><path d="M3 7l3 3h12l3-3" /><path d="M8 10v8M12 10v8M16 10v8M6 14h12" opacity={0.55} /></>);
    case 1:
      return (<><path d="M3 12c3 2 15 2 18 0" /><path d="M3 12v5c3 2 15 2 18 0v-5" /><path d="M5 12V6M19 12V6" /><path d="M3.5 5h3M17.5 5h3" /><path d="M8 15.5h8" opacity={0.55} /></>);
    case 2:
      return (<path d="M7 18h10.5a3.5 3.5 0 0 0 .4-6.98A5.5 5.5 0 0 0 7.3 9.6 4.2 4.2 0 0 0 7 18Z" />);
    case 3:
      return (<><path d="M12 3a6 6 0 0 1 6 6c0 3.6-3.4 6.4-6 7-2.6-.6-6-3.4-6-7a6 6 0 0 1 6-6Z" /><path d="M12 3c-1.8 2-2.4 9.6 0 13M12 3c1.8 2 2.4 9.6 0 13" opacity={0.55} /><path d="M10.5 16.3l.5 2.2h2l.5-2.2" /><rect x="10.5" y="18.5" width="3" height="2.5" rx="0.6" /></>);
    case 4:
      return (<><path d="M12 2.5c3 2.2 4.5 5.6 4.5 9.5v4h-9v-4c0-3.9 1.5-7.3 4.5-9.5Z" /><circle cx="12" cy="9.5" r="1.7" /><path d="M7.5 13l-2.5 3v2.5l2.5-1.5M16.5 13l2.5 3v2.5l-2.5-1.5" /><path d="M10.3 18.5 12 21.5l1.7-3" opacity={0.7} /></>);
    default:
      return (<><circle cx="12" cy="12" r="7.5" strokeDasharray="2.4 2.6" /><path d="M9.5 9.5l5 5M14.5 9.5l-5 5" /></>);
  }
}

/** A tier's mark in a tinted round badge. */
export function TierBadge({ tier, className, size = 40 }: { tier: number | null; className?: string; size?: number }) {
  const colour = tier === null ? MISS_COLOUR : TIER_COLOUR[Math.max(0, Math.min(4, tier))];
  return (
    <span className={cn("inline-flex shrink-0 items-center justify-center rounded-full", className)} style={{ width: size, height: size, background: `${colour}1f`, boxShadow: `inset 0 0 0 1.5px ${colour}66` }} aria-hidden>
      <svg viewBox="0 0 24 24" width={size * 0.56} height={size * 0.56} fill="none" stroke={colour} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><Glyph tier={tier} /></svg>
    </span>
  );
}

export const tierColour = (tier: number | null) => (tier === null ? MISS_COLOUR : TIER_COLOUR[Math.max(0, Math.min(4, tier))]);

/** The drawn icon of each height (public/assets/sky-shot/tiers); the line badge if the file is missing. */
const TIER_ART = ["goal", "stadium", "cloud", "balloon", "rocket"] as const;
export function TierIcon({ tier, size = 40, className }: { tier: number | null; size?: number; className?: string }) {
  const name = tier === null ? "miss" : TIER_ART[Math.max(0, Math.min(4, tier))];
  const [missing, setMissing] = useState(false);
  return (
    <span className={cn("relative inline-flex shrink-0", className)} style={{ width: size, height: size }} aria-hidden>
      {missing ? <TierBadge tier={tier} size={size} /> : (
        // eslint-disable-next-line @next/next/no-img-element -- a small decorative sprite with a fixed box
        <img src={`/assets/sky-shot/tiers/${name}.webp`} alt="" width={size} height={size} onError={() => setMissing(true)}
          className="size-full object-contain drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)]" />
      )}
    </span>
  );
}
