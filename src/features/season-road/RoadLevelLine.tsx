"use client";

import Link from "next/link";
import { useRoadText } from "./copy";
import { useRoad } from "./useRoad";

const NAVY = "#0B1530";

/** The member's own level on their profile: a level chip, the bar to the next level and the XP left (one row); nothing while the Road is off, loading or a guest's. */
export function RoadLevelLine({ className }: { className?: string }) {
  const { road, progress } = useRoad();
  const text = useRoadText();
  if (!road) return null;
  const next = progress?.nextLevel ?? null;
  if (!progress) return <span className={className} data-road-level-line={road.level}>{text("profileS3.roadLevel", { n: road.level })}</span>;
  const pct = next ? Math.round(Math.max(0, Math.min(1, next.fraction)) * 100) : 100;
  return (
    <Link href="/store/road" className={`flex max-w-[340px] flex-col items-start gap-1.5 sm:flex-row sm:items-center sm:gap-2.5 font-poppins ${className ?? ""}`} data-road-level-line={road.level}>
      <span className="flex h-7 shrink-0 items-center rounded-full bg-brand-yellow px-2.5 text-[12px] font-black" style={{ color: NAVY }}>{text("profileS3.roadLevel", { n: road.level })}</span>
      <span className="w-full min-w-0 sm:flex-1">
        <span className="block h-2 overflow-hidden rounded-full bg-white/10" data-road-xp-bar>
          <span className="block h-full rounded-full bg-brand-yellow" style={{ width: `${pct}%` }} />
        </span>
        <span className="mt-1 flex flex-wrap justify-between gap-x-2 text-[11px] font-semibold text-white/55">
          <span className="tabular-nums">{text("profileS3.roadXp", { xp: progress.xp.toLocaleString() })}</span>
          {next && <span className="[overflow-wrap:anywhere]">{text("profileS3.roadXpLeft", { n: next.xpLeft.toLocaleString(), level: next.level })}</span>}
        </span>
      </span>
    </Link>
  );
}
