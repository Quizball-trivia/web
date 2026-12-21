import { BALL_STYLES } from "../zone-match/zoneMatch.ballSkin";
import { ROAD_ITEM_ART, ROAD_ITEM_IDS } from "../season-road/road";
import { ROAD_COPY } from "../season-road/copy";
import type { CosmeticItem, CosmeticKind } from "../play-redesign/cosmetics/locker";

/** Include earned designs in local previews without adding them to the sale catalogue. */
export function withLocalRewards(kind: CosmeticKind, items: CosmeticItem[]): CosmeticItem[] {
  if (process.env.NODE_ENV !== "development") return items;
  const extra = ROAD_ITEM_IDS.filter(id => ROAD_ITEM_ART[id].slot === kind && !items.some(item => item.id === id));
  const designs = [...items, ...extra.map((id): CosmeticItem => {
    const rarity = ROAD_ITEM_ART[id].rarity;
    return { id, name: (ROAD_COPY.en.items as Record<string, string>)[id] ?? id, earned: true, rarity: !rarity || rarity === "iconic" ? "legendary" : rarity };
  })];
  if (kind === "ball") {
    for (const { id, label } of BALL_STYLES) {
      if (!designs.some(item => item.id === id)) designs.push({ id, name: label, earned: true, rarity: "common" });
    }
  }
  return designs;
}
