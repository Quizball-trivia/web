import { SHOW_LAYOUT } from "@/features/stage/set/show";
import type { StageSetLayout } from "@/features/stage/set/stageSet";

/** The rail occupies the middle six world units. Fill both wings from the inside out. */
export function closestPartyLayout(count: number): StageSetLayout | null {
  if (count < 3 || count > 6) return null;
  const spots = Array.from({ length: count }, (_, i) => ({
    x: (i % 2 ? 1 : -1) * (4 + 2.7 * Math.floor(i / 2)),
    z: 0.6,
  }));
  return {
    ...SHOW_LAYOUT,
    spots,
    frame: { ...SHOW_LAYOUT.frame, w: 12 + 5.4 * Math.floor((count - 1) / 2) },
    share: 0.31,
  };
}
