"use client";

import { useCardAnimationLocker, type CardAnimationLocker } from "@/features/card-animations/api";
import { useIdentityLoadout, type IdentityLoadout } from "@/features/flair/api";
import { useZoneLocker, type ZoneLocker } from "@/features/zone-match/api/zoneItems";
import type { RoadEquip } from "./model";

export interface EquipSources {
  zone: ZoneLocker | null;
  cards: CardAnimationLocker | null;
  loadout: IdentityLoadout | null;
}

const str = (value: unknown): string | null => (typeof value === "string" ? value : null);

/**
 * Whether what a Road reward's write would equip is what the player wears now, read from the same lockers the write
 * changes (the Quiz Match locker, the card-animation locker, the identity loadout). Null: that locker isn't loaded.
 */
export function roadEquipped(write: RoadEquip, s: EquipSources): boolean | null {
  const body = write.body as Record<string, unknown>;
  switch (write.path) {
    case "/api/v1/zone-match/loadout": {
      if (!s.zone) return null;
      const slots = Object.entries(body);
      return slots.length > 0 && slots.every(([slot, id]) => (s.zone!.equipped as Record<string, string | undefined>)[slot] === id);
    }
    case "/api/v1/profile-items/card-animations":
      if (!s.cards) return null;
      return s.cards.on && s.cards.equipped === str(body.animation);
    case "/api/v1/profile-items/loadout": {
      if (!s.loadout) return null;
      const title = body.title as { id?: unknown; ref?: unknown } | undefined;
      if (title) return s.loadout.title.equipped?.id === str(title.id) && s.loadout.title.equipped?.ref === str(title.ref);
      if ("frame" in body) return s.loadout.frame.equipped?.item === str(body.frame);
      if ("stadium" in body) return s.loadout.stadium.equipped === str(body.stadium);
      return null;
    }
  }
}

/** `roadEquipped` for the signed-in player; only the locker the write touches is read. */
export function useRoadEquipped(write: RoadEquip | null | undefined): boolean | null {
  const path = write?.path;
  const { locker: zone } = useZoneLocker(path === "/api/v1/zone-match/loadout");
  const { locker: cards } = useCardAnimationLocker(path === "/api/v1/profile-items/card-animations");
  const { loadout } = useIdentityLoadout(path === "/api/v1/profile-items/loadout");
  return write ? roadEquipped(write, { zone, cards, loadout }) : null;
}
