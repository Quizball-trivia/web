/**
 * The Season Road's presentation (docs/season3/PROGRESSION-SYSTEM.md §3.4–3.5, ITEM-RARITY-AND-EARNING.md §3): the
 * art, slot and reach band of each reward the server names by its `key`, the chapters the track is paged in, and the
 * rough "~N games" estimate. What a level grants, its XP and the player's state all come from the server (model.ts).
 * Road items are their own earn-only set (owner 12-01): never sold, never worn by bots.
 */

import type { ItemRarity } from "@/features/store/rarity";

export { ROAD_BALL_LOOK_BY_ITEM_ID, roadBallImage, type RoadBallLook } from "./roadBalls";

export const LEVELS_PER_CHAPTER = 5;

export type RoadSlot = "ball" | "tifo" | "card_animation" | "celebration" | "frame" | "stadium" | "badge" | "title";

/** The rewards this web build has art and names for, in Road order. */
export const ROAD_ITEM_IDS = [
  "road-ball",
  "road-tifo",
  "season-regular",
  "road-badge",
  "road-card-move",
  "road-celebration",
  "road-ball-live",
  "road-card-move-gold",
  "halfway-hero",
  "road-celebration-live",
  "road-tifo-live",
  "road-frame",
  "season3-road",
  "road-stadium",
  "road-finisher",
  "road-finisher-look",
  "road-finisher-celebration",
] as const;
export type RoadItemId = (typeof ROAD_ITEM_IDS)[number];

/** Each known reward's slot and earned reach band (ITEM-RARITY §3); honours (badges, titles) have none. */
export const ROAD_ITEM_ART: Readonly<Record<RoadItemId, { slot: RoadSlot; rarity: ItemRarity | null }>> = {
  "road-ball": { slot: "ball", rarity: "common" },
  "road-tifo": { slot: "tifo", rarity: "common" },
  "season-regular": { slot: "title", rarity: null },
  "road-badge": { slot: "badge", rarity: null },
  "road-card-move": { slot: "card_animation", rarity: "rare" },
  "road-celebration": { slot: "celebration", rarity: "rare" },
  "road-ball-live": { slot: "ball", rarity: "epic" },
  "road-card-move-gold": { slot: "card_animation", rarity: "epic" },
  "halfway-hero": { slot: "title", rarity: null },
  "road-celebration-live": { slot: "celebration", rarity: "legendary" },
  "road-tifo-live": { slot: "tifo", rarity: "legendary" },
  "road-frame": { slot: "frame", rarity: "legendary" },
  // The Road's own Legendary ball (the Season Set keeps the sold Season 3 Ball; lead 12-01).
  "season3-road": { slot: "ball", rarity: "legendary" },
  "road-stadium": { slot: "stadium", rarity: "legendary" },
  "road-finisher": { slot: "title", rarity: null },
  "road-finisher-look": { slot: "frame", rarity: "iconic" },
  "road-finisher-celebration": { slot: "celebration", rarity: "iconic" },
};

export const isRoadItemId = (key: string): key is RoadItemId => Object.prototype.hasOwnProperty.call(ROAD_ITEM_ART, key);

export interface RoadItem {
  id: RoadItemId;
  slot: RoadSlot;
  rarity: ItemRarity | null;
  /** The Road badge's grade on this level (1 bronze, 2 silver, 3 gold). */
  grade?: number;
}

/** The Road's helplines: each appears once. */
export const ROAD_HELPLINES = ["fifty", "fans", "freeze", "second"] as const;
export type RoadHelpline = (typeof ROAD_HELPLINES)[number];

export type RoadReward =
  | { kind: "item"; item: RoadItem }
  | { kind: "coins"; amount: number }
  /** A Quiz Match helpline (a different one on each level). */
  | { kind: "helpline"; id: RoadHelpline }
  /** A reward this web build has no art for (a newer server): a plain tile under its slot's name. */
  | { kind: "unknown"; key: string; slot: RoadSlot | null };

export const roadItem = (id: RoadItemId, grade?: number): RoadItem => ({ id, ...ROAD_ITEM_ART[id], ...(grade ? { grade } : {}) });

export const isItemReward = (reward: RoadReward | undefined): boolean => reward?.kind === "item" || reward?.kind === "unknown";

export const BADGE_METALS = ["bronze", "silver", "gold"] as const;
export const badgeMetal = (grade: number | undefined) => BADGE_METALS[Math.min(BADGE_METALS.length, Math.max(1, grade ?? 1)) - 1]!;

/* ── progress shapes (filled from the server's Road in model.ts) ───────── */

export interface NextItem {
  level: number;
  reward: RoadReward;
  xpLeft: number;
  /** 0–1 across the stretch since the last item level the player has reached (or the start). */
  fraction: number;
}

export interface NextLevel {
  level: number;
  xpLeft: number;
  fraction: number;
}

export interface RoadProgress {
  xp: number;
  level: number;
  /** The last level reached: nothing further to earn. */
  complete: boolean;
  /** The next level that grants an item the player doesn't hold yet; null once every Road item is theirs. */
  nextItem: NextItem | null;
  /** null at the last level. */
  nextLevel: NextLevel | null;
}

/** Above this, "~N games" reads as a wall rather than a goal: XP only. */
export const MAX_GAMES_SHOWN = 40;

/**
 * Rough Season XP one game earns (a finish, a good result and the day's bonuses averaged, PROGRESSION §3.3), for the
 * "~N games" hint only. The server does not send the player's own pace.
 */
export const TYPICAL_XP_PER_GAME = 85;

export type TierState = "owned" | "next" | "locked";

export function tierState(level: number, progress: Pick<RoadProgress, "level" | "nextItem" | "nextLevel">): TierState {
  if (level <= progress.level) return "owned";
  const target = progress.nextItem?.level ?? progress.nextLevel?.level;
  return level === target ? "next" : "locked";
}

/** Rough games to cover `xpLeft` at `xpPerGame` (never below one). */
export const gamesFor = (xpLeft: number, xpPerGame: number) => Math.max(1, Math.round(xpLeft / Math.max(1, xpPerGame)));

/* ── chapters (five levels each) ─────────────────────────────────────────── */

export const chapterOf = (level: number) => Math.max(1, Math.ceil(level / LEVELS_PER_CHAPTER));
export const chapterCount = (lastLevel: number) => Math.max(1, Math.ceil(lastLevel / LEVELS_PER_CHAPTER));

export function chapterLevels(chapter: number): number[] {
  const first = (chapter - 1) * LEVELS_PER_CHAPTER + 1;
  return Array.from({ length: LEVELS_PER_CHAPTER }, (_, i) => first + i);
}
