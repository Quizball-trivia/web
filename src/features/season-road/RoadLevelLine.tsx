"use client";

import { useRoadText } from "./copy";
import { useRoad } from "./useRoad";

/** "Road level N" for the signed-in member's own profile; nothing while the Road is off, loading or a guest's. */
export function RoadLevelLine({ className }: { className?: string }) {
  const { road } = useRoad();
  const text = useRoadText();
  if (!road) return null;
  return <span className={className} data-road-level-line={road.level}>{text("profileS3.roadLevel", { n: road.level })}</span>;
}
