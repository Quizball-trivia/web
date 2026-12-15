import type { ReactNode } from "react";
import { getTierAccent, getTierVisual } from "@/utils/tierVisuals";

/** A separate rank line so artwork and translations never take space from the player. */
export function PlayerRank({ tier, label, rp, caption, detail }: {
  tier: string;
  label: string;
  rp?: string;
  caption?: string;
  detail?: ReactNode;
}) {
  const { Icon } = getTierVisual(tier);
  return (
    <div data-player-rank className="flex min-w-0 flex-wrap items-center justify-center gap-x-2 gap-y-1 font-poppins leading-tight text-white">
      <div className="flex min-w-0 flex-1 items-center gap-2">
        <Icon weight="fill" size={24} className="shrink-0" style={{ color: getTierAccent(tier) }} />
        <div className="min-w-0">
          {caption && <div className="text-[10px] font-semibold uppercase tracking-wide text-white/60">{caption}</div>}
          <div className="flex flex-wrap items-baseline gap-x-2">
            <span className="text-sm font-bold [overflow-wrap:anywhere]">{label}</span>
            {rp && <span className="whitespace-nowrap text-[13px] font-bold tabular-nums text-brand-yellow">{rp}</span>}
          </div>
        </div>
      </div>
      {detail}
    </div>
  );
}
