"use client";

import { cn } from "@/lib/utils";
import { RewardFit } from "./RoadRewardArt";
import type { RoadItemId, RoadReward } from "./road";
import { useRoad } from "./useRoad";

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
 * A hand of three cards (owner 12-03: the six-piece lineup was "too much", one card alone "too naked"): the Season Pass
 * frame and the Golden Juggle card fanned behind, the gold L50 card in front, the Comet Ball at its foot.
 */
const FAN: readonly Piece[] = [
  { id: "road-frame", x: 0.35, y: 0.9, h: 0.66, rot: -10, z: 0 },
  { id: "road-card-move-gold", x: 0.65, y: 0.9, h: 0.66, rot: 10, z: 0 },
  { id: "road-finisher-look", x: 0.5, y: 0.95, h: 0.86, z: 2 },
  { id: "road-ball-live", x: 0.66, y: 0.98, h: 0.22, a: 1, z: 3 },
];
const LINEUP = FAN;
const TRIO = FAN;

/** Compact (the owned strip): the L50 card and the ball. */
const COMPACT: readonly Piece[] = [
  { id: "road-finisher-look", x: 0.5, y: 0.97, h: 0.94, z: 1 },
  { id: "road-ball-live", x: 0.72, y: 1, h: 0.32, a: 1, z: 2 },
];

const BOX: Record<"lineup" | "compact" | "trio", number> = { lineup: 1.5, compact: 4 / 3, trio: 1.3 };
const LAYOUT = { lineup: LINEUP, compact: COMPACT, trio: TRIO } as const;
const ASPECT_CLASS = { lineup: "aspect-[1.5]", compact: "aspect-[4/3]", trio: "aspect-[1.3]" } as const;

/** Only skins the server's Road holds are drawn (a piece it doesn't send is left out). */
export function PassShowcase({ layout = "lineup", moving = false, className }: { layout?: "lineup" | "compact" | "trio"; moving?: boolean; className?: string }) {
  const { road } = useRoad();
  const rewardOf = (id: RoadItemId): RoadReward | null => road?.passItems.find((r) => r.entry.server.key === id)?.entry.reward ?? null;
  const pieces = LAYOUT[layout].flatMap((p) => {
    const reward = rewardOf(p.id);
    return reward ? [{ ...p, reward }] : [];
  });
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
          <RewardFit reward={p.reward} moving={moving} className="size-full" />
        </div>
      ))}
    </div>
  );
}
