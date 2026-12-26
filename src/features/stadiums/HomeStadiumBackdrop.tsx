"use client";

import { useState } from "react";
import { useHomeGround } from "@/features/zone-match/useHomeGround";
import { useMyStadium } from "@/features/stage/myLoadout";
import { SEASON_3_ENABLED } from "@/lib/config";
import { SceneGuard } from "./SceneGuard";
import { StadiumPhoto } from "./StadiumPhoto";

/**
 * Your home stadium behind a "finding opponent" screen: its picture at once, then the 3D ground (a device too weak for it
 * keeps the picture). Nothing without a stadium. Sits at the back of its parent, which needs its own stacking context.
 */
export function HomeStadiumBackdrop() {
  const id = useMyStadium().stadium;
  const kit = useHomeGround();
  // The grass starts above the players' feet: on a phone they stand higher up the screen.
  const [horizon] = useState(() => (typeof window !== "undefined" && window.innerWidth < window.innerHeight ? 0.43 : 0.6));
  if (!SEASON_3_ENABLED || !id) return null;
  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden" aria-hidden data-home-stadium={id}>
      <StadiumPhoto id={id} size="wide" />
      {kit && <SceneGuard className="absolute inset-0 animate-in fade-in duration-700"><kit.Backdrop kit={kit} horizon={horizon} on /></SceneGuard>}
      {/* The words and the players stay easy to read over the crowd. */}
      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(7,13,32,0.86)_0%,rgba(7,13,32,0.56)_30%,rgba(7,13,32,0.5)_60%,rgba(7,13,32,0.88)_100%)]" />
    </div>
  );
}
