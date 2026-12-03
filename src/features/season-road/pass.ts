/**
 * The Season 3 Season Pass (owner 12-03, Valorant-style): free players unlock the Road's rewards by levelling; a pass
 * buyer gets every Road skin at once, whatever their level. Honours (titles, the Road badge) and the filler levels
 * (coins, helplines) stay with the Road level. The pass is the only way to buy Road items; never one by one.
 */

import type { ItemRarity } from "@/features/store/rarity";
import { ROAD_ITEMS, rewardsAt, type RoadItem, type RoadItemId, type RoadReward } from "./road";

const SKIN_SLOTS = new Set(["ball", "tifo", "card_animation", "celebration", "frame", "stadium"]);

export const inPass = (reward: RoadReward | undefined): boolean => reward?.kind === "item" && SKIN_SLOTS.has(reward.item.slot);

/** Every Road reward the pass unlocks, in Road order. */
export const PASS_ITEMS: readonly { level: number; item: RoadItem }[] = ROAD_ITEMS.filter((r) => SKIN_SLOTS.has(r.item.slot));

export const PASS_ITEM_IDS: ReadonlySet<RoadItemId> = new Set(PASS_ITEMS.map((r) => r.item.id));

/** A level whose shown reward the pass unlocks. */
export const passLevel = (level: number): boolean => inPass(rewardsAt(level)[0]);

/** Store value of a reward by its rarity band (the coin prices every slot shares; Iconic = the 25,000 top tier). */
const BAND_COINS: Record<ItemRarity, number> = { starter: 500, common: 1500, rare: 3000, epic: 5000, legendary: 8000, iconic: 25000 };

export const PASS_VALUE_COINS = PASS_ITEMS.reduce((sum, r) => sum + (r.item.rarity ? BAND_COINS[r.item.rarity] : 0), 0);

const RARITY_ORDER: readonly ItemRarity[] = ["iconic", "legendary", "epic", "rare", "common", "starter"];

/** The pass's showpieces: the rarest rewards first, the highest level breaking ties. */
export function passHighlights(count: number): { level: number; item: RoadItem }[] {
  const rank = (r: { level: number; item: RoadItem }) => RARITY_ORDER.indexOf(r.item.rarity ?? "starter");
  const seenSlot = new Set<string>();
  const picked: { level: number; item: RoadItem }[] = [];
  // One per slot first (a frame, a stadium, a ball…), so the preview shows the range, not three frames.
  for (const r of [...PASS_ITEMS].sort((a, b) => rank(a) - rank(b) || b.level - a.level)) {
    if (seenSlot.has(r.item.slot)) continue;
    seenSlot.add(r.item.slot);
    picked.push(r);
    if (picked.length === count) break;
  }
  return picked;
}

export type PassState = "unavailable" | "locked" | "owned" | "refunded";

/** A tile's state with the pass: a level reached is the player's; with the pass, so is every skin level above it. */
export function unlockedBy(level: number, reached: number, passOwned: boolean): "level" | "pass" | null {
  if (level <= reached) return "level";
  return passOwned && passLevel(level) ? "pass" : null;
}
