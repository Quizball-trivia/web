"use client";

import { useMemo, type ReactNode } from "react";

import { devLevelForXp, devRoadView, devXpForLevel } from "./devRoad";
import { PassDevControls } from "./PassDev";
import { setPlaceholderXp, useRoadXp } from "./placeholderXp";
import { RoadFixtureContext } from "./useRoad";
import { usePassMoments } from "./usePass";

const PRESETS: { label: string; xp: number }[] = [
  { label: "L1", xp: 0 },
  { label: "L8 (fixture)", xp: 1410 },
  { label: "L9, 40 XP to an item", xp: devXpForLevel(10) - 40 },
  { label: "L39", xp: devXpForLevel(40) - 300 },
  { label: "L50", xp: devXpForLevel(50) },
];

/**
 * Dev only: everything inside draws the dev Road (devRoad.ts) at the placeholder XP instead of the server's, and the
 * Season Pass can be forced (PassDev) with a simulated purchase.
 */
export function RoadDevFixture({ children }: { children: ReactNode }) {
  const { xp } = useRoadXp();
  const { forced } = usePassMoments();
  const view = useMemo(() => devRoadView(xp, forced === "owned"), [xp, forced]);
  return <RoadFixtureContext.Provider value={view}>{children}</RoadFixtureContext.Provider>;
}

/** Dev only (English, never shipped): sets the placeholder Road XP. Same as `?roadxp=` / `?roadlevel=` in the URL. */
export function RoadDevPanel({ className }: { className?: string }) {
  const { xp } = useRoadXp();
  if (process.env.NODE_ENV === "production") return null;
  return (
    <div className={className} data-road-dev-panel>
      <div className="rounded-2xl border border-dashed border-white/20 bg-black/20 p-3 font-poppins text-[12px] text-white/75">
        <p className="mb-2 font-semibold text-white">
          Placeholder Season Pass XP (dev): {xp.toLocaleString("en")} XP · Level {devLevelForXp(xp)}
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
          max={devXpForLevel(50)}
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
