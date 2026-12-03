"use client";

import { PassDevControls } from "./PassDev";
import { setPlaceholderXp, useRoadXp } from "./placeholderXp";
import { levelForXp, xpForLevel } from "./road";

const PRESETS: { label: string; xp: number }[] = [
  { label: "L1", xp: 0 },
  { label: "L8 (fixture)", xp: 1410 },
  { label: "L9, 40 XP to an item", xp: xpForLevel(10) - 40 },
  { label: "L39", xp: xpForLevel(40) - 300 },
  { label: "L50", xp: xpForLevel(50) },
];

/** Dev only (English, never shipped): sets the placeholder Road XP. Same as `?roadxp=` / `?roadlevel=` in the URL. */
export function RoadDevPanel({ className }: { className?: string }) {
  const { xp } = useRoadXp();
  if (process.env.NODE_ENV === "production") return null;
  return (
    <div className={className} data-road-dev-panel>
      <div className="rounded-2xl border border-dashed border-white/20 bg-black/20 p-3 font-poppins text-[12px] text-white/75">
        <p className="mb-2 font-semibold text-white">
          Placeholder Season Pass XP (dev): {xp.toLocaleString("en")} XP · Level {levelForXp(xp)}
        </p>
        <div className="flex flex-wrap gap-1.5">
          {PRESETS.map((p) => (
            <button key={p.label} type="button" onClick={() => setPlaceholderXp(p.xp)} className="rounded-full bg-white/[0.08] px-2.5 py-1 hover:bg-white/[0.16]">
              {p.label}
            </button>
          ))}
        </div>
        <input
          type="range"
          min={0}
          max={xpForLevel(50)}
          step={10}
          value={xp}
          onChange={(e) => setPlaceholderXp(Number(e.target.value))}
          className="mt-3 w-full accent-[#FFE500]"
          aria-label="Placeholder Road XP"
        />
        <PassDevControls />
      </div>
    </div>
  );
}
