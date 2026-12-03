"use client";

import { cn } from "@/lib/utils";
import { PASS_ITEMS } from "./pass";
import { RewardFit } from "./RoadRewardArt";
import type { RoadItemId } from "./road";

/**
 * The Premium contents as the picture itself, no lock art: the best skins standing together on transparent ground, the
 * way a battle-pass screen shows its lineup. Positions are fractions of the box (its aspect is fixed per layout), so it
 * scales from the store strip to the buy sheet. Every piece is a real reward, fitted and clipped to its own box.
 */

interface Piece {
  id: RoadItemId;
  /** Centre x, bottom y (0–1 of the box), height (0–1), turn (deg), stacking. */
  x: number;
  y: number;
  h: number;
  /** Width ÷ height of the piece's box in pixels (cards 0.625 by default). */
  a?: number;
  rot?: number;
  z: number;
}

/**
 * Wide lineup (the pass band, the buy sheet), one of each kind so no face repeats: the stadium as the ground, the tifo on
 * the back stand, the L50 card in the middle, the Sky Scissor figure beside it, two balls at the front.
 */
const LINEUP: readonly Piece[] = [
  { id: "road-stadium", x: 0.5, y: 0.97, h: 0.4, a: 5 / 3, z: 0 },
  { id: "road-tifo-live", x: 0.175, y: 0.56, h: 0.24, a: 2.56, z: 0 },
  { id: "road-finisher-look", x: 0.5, y: 0.92, h: 0.9, z: 3 },
  { id: "road-celebration-live", x: 0.79, y: 0.94, h: 0.66, a: 0.8, z: 2 },
  { id: "season3-road", x: 0.29, y: 1, h: 0.3, a: 1, z: 4 },
  { id: "road-ball-live", x: 0.66, y: 1, h: 0.22, a: 1, z: 4 },
];

/** Compact lineup (the store strip, the owned band): the L50 card over the stadium, a ball at its foot. */
const COMPACT: readonly Piece[] = [
  { id: "road-stadium", x: 0.5, y: 0.99, h: 0.42, a: 5 / 3, z: 0 },
  { id: "road-finisher-look", x: 0.5, y: 0.96, h: 0.94, z: 2 },
  { id: "season3-road", x: 0.78, y: 1, h: 0.36, a: 1, z: 3 },
];

/** Phone band: three clear silhouettes — the L50 card, the Sky Scissor figure, the Comet Ball. */
const TRIO: readonly Piece[] = [
  { id: "road-finisher-look", x: 0.36, y: 0.98, h: 0.96, z: 1 },
  { id: "road-celebration-live", x: 0.78, y: 0.98, h: 0.72, a: 0.8, z: 2 },
  { id: "road-ball-live", x: 0.15, y: 1, h: 0.3, a: 1, z: 3 },
];

const itemOf = (id: RoadItemId) => PASS_ITEMS.find((r) => r.item.id === id)!.item;

const BOX: Record<"lineup" | "compact" | "trio", number> = { lineup: 16 / 9, compact: 4 / 3, trio: 1.15 };
const LAYOUT = { lineup: LINEUP, compact: COMPACT, trio: TRIO } as const;
const ASPECT_CLASS = { lineup: "aspect-[16/9]", compact: "aspect-[4/3]", trio: "aspect-[1.15]" } as const;

export function PassShowcase({ layout = "lineup", moving = false, className }: { layout?: "lineup" | "compact" | "trio"; moving?: boolean; className?: string }) {
  const pieces = LAYOUT[layout];
  return (
    <div className={cn("relative", ASPECT_CLASS[layout], className)} data-pass-showcase={layout}>
      {pieces.map((p) => (
        <div
          key={p.id}
          className="absolute"
          style={{
            left: `${(p.x - (p.h * (p.a ?? 0.625)) / BOX[layout] / 2) * 100}%`,
            width: `${((p.h * (p.a ?? 0.625)) / BOX[layout]) * 100}%`,
            top: `${(p.y - p.h) * 100}%`,
            height: `${p.h * 100}%`,
            zIndex: p.z,
            transform: p.rot ? `rotate(${p.rot}deg)` : undefined,
            transformOrigin: "50% 100%",
          }}
          data-pass-piece={p.id}
        >
          <RewardFit reward={{ kind: "item", item: itemOf(p.id) }} moving={moving} className="size-full" />
        </div>
      ))}
    </div>
  );
}
