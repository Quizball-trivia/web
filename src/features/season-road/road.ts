/**
 * The Season 3 Road (docs/season3/PROGRESSION-SYSTEM.md §3.4–3.5, ITEM-RARITY-AND-EARNING.md §3): a free track of 50
 * levels; it ends at 50 (owner 12-01: no Extra time). Pure: the XP curve, what each level grants, and progress to
 * the next item.
 * Road items are their own earn-only set (owner 12-01): never sold, never worn by bots.
 */

import type { ItemRarity } from "@/features/store/rarity";

export const ROAD_SEASON = 3;
export const ROAD_LAST_LEVEL = 50;
export const LEVELS_PER_CHAPTER = 5;
export const ROAD_CHAPTERS = ROAD_LAST_LEVEL / LEVELS_PER_CHAPTER;
export const FILLER_COINS = 50;

/* ── XP curve (§3.4, front-loaded) ─────────────────────────────────────── */

const BANDS: readonly { through: number; cost: number }[] = [
  { through: 6, cost: 150 },
  { through: 10, cost: 250 },
  { through: 30, cost: 600 },
  { through: 50, cost: 1025 },
];

/** XP to go from `level - 1` to `level` (level 1 is where everyone starts). */
export function levelCost(level: number): number {
  if (level <= 1) return 0;
  return BANDS.find((b) => level <= b.through)?.cost ?? 0;
}

const CUMULATIVE: number[] = [0, 0];
for (let level = 2; level <= ROAD_LAST_LEVEL; level++) CUMULATIVE[level] = CUMULATIVE[level - 1]! + levelCost(level);

/** Season XP needed to reach `level`. */
export function xpForLevel(level: number): number {
  if (level <= 1) return 0;
  return CUMULATIVE[Math.min(level, ROAD_LAST_LEVEL)]!;
}

export function levelForXp(xp: number): number {
  const safe = Math.max(0, Math.floor(xp));
  const last = CUMULATIVE[ROAD_LAST_LEVEL]!;
  if (safe >= last) return ROAD_LAST_LEVEL;
  let level = 1;
  while (level < ROAD_LAST_LEVEL && CUMULATIVE[level + 1]! <= safe) level++;
  return level;
}

/* ── rewards (§3.5) ─────────────────────────────────────────────────────── */

export type RoadSlot = "ball" | "tifo" | "card_animation" | "celebration" | "frame" | "stadium" | "badge" | "title";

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

export interface RoadItem {
  id: RoadItemId;
  slot: RoadSlot;
  /** Earned reach band (ITEM-RARITY §3); honours (badges, titles) have none. */
  rarity: ItemRarity | null;
}

export type RoadReward =
  | { kind: "item"; item: RoadItem }
  | { kind: "coins"; amount: number }
  /** A Quiz Match helpline (a different one on each level); 100 coins instead for a player without a Quiz Match finish
   * this season. */
  | { kind: "helpline"; id: RoadHelpline };

/** The Road's helplines: each appears once. */
export const ROAD_HELPLINES = ["fifty", "fans", "freeze", "second"] as const;
export type RoadHelpline = (typeof ROAD_HELPLINES)[number];

const item = (id: RoadItemId, slot: RoadSlot, rarity: ItemRarity | null): RoadReward => ({
  kind: "item",
  item: { id, slot, rarity },
});

/** Levels that grant items (first reward = the one the track shows). */
const ITEM_LEVELS: Readonly<Record<number, RoadReward[]>> = {
  2: [item("road-ball", "ball", "common")],
  4: [item("road-tifo", "tifo", "common")],
  6: [item("season-regular", "title", null), item("road-badge", "badge", null)],
  8: [item("road-card-move", "card_animation", "rare")],
  10: [item("road-celebration", "celebration", "rare")],
  15: [item("road-ball-live", "ball", "epic")],
  20: [item("road-card-move-gold", "card_animation", "epic")],
  25: [item("halfway-hero", "title", null)],
  30: [item("road-celebration-live", "celebration", "legendary")],
  35: [item("road-tifo-live", "tifo", "legendary")],
  // The Road's own Legendary ball (the Season Set keeps the sold Season 3 Ball; lead 12-01).
  40: [item("road-frame", "frame", "legendary"), item("season3-road", "ball", "legendary")],
  45: [item("road-stadium", "stadium", "legendary")],
  50: [item("road-finisher-look", "frame", "iconic"), item("road-finisher-celebration", "celebration", "iconic"), item("road-finisher", "title", null)],
};
const HELPLINE_LEVELS: Readonly<Record<number, RoadHelpline>> = { 12: "fifty", 22: "fans", 32: "freeze", 42: "second" };

/** The Season Road badge is one badge that grades up with the Road level (owner 12-01: no near-identical tiles). */
export const BADGE_GRADES = [
  { level: 6, grade: "bronze" },
  { level: 25, grade: "silver" },
  { level: 45, grade: "gold" },
] as const;
export const badgeGradeAt = (level: number) => [...BADGE_GRADES].reverse().find((g) => level >= g.level)?.grade ?? "bronze";

export function rewardsAt(level: number): RoadReward[] {
  if (level <= 1) return [];
  if (level > ROAD_LAST_LEVEL) return [];
  if (ITEM_LEVELS[level]) return ITEM_LEVELS[level]!;
  if (HELPLINE_LEVELS[level]) return [{ kind: "helpline", id: HELPLINE_LEVELS[level]! }];
  return [{ kind: "coins", amount: FILLER_COINS }];
}

export const ITEM_LEVEL_LIST: readonly number[] = Object.keys(ITEM_LEVELS).map(Number).sort((a, b) => a - b);

export const ROAD_ITEMS: readonly { level: number; item: RoadItem }[] = ITEM_LEVEL_LIST.flatMap((level) =>
  ITEM_LEVELS[level]!.flatMap((r) => (r.kind === "item" ? [{ level, item: r.item }] : [])),
);

export const roadItemLevel = (id: RoadItemId) => ROAD_ITEMS.find((r) => r.item.id === id)?.level ?? null;

/* ── the Road's balls ───────────────────────────────────────────────────── */

/** The Road's three ball designs (art/roadBallMaterial): L2, L15 and L40. */
export type RoadBallLook = "floodlight" | "comet" | "laurel";

/** A Road ball's still picture (rendered from its 3D canvas on /dev/season-road?capture=1). */
export const roadBallImage = (look: RoadBallLook) => `/assets/season-road/ball-${look}.png`;

/** The Road balls the server lists by item id (the store's Earn row): their design. */
export const ROAD_BALL_LOOK_BY_ITEM_ID: Readonly<Record<string, RoadBallLook>> = { "season3-road": "laurel" };

/* ── progress ──────────────────────────────────────────────────────────── */

export interface NextItem {
  level: number;
  item: RoadItem;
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
  /** Level 50 reached: nothing further to earn. */
  complete: boolean;
  /** The next level that grants an item the player doesn't own yet; null once every Road item is theirs. */
  nextItem: NextItem | null;
  /** null at level 50 (the Road ends there). */
  nextLevel: NextLevel | null;
}

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

/**
 * `owned`: Road items the player already has by another route, so the next item skips them.
 * Items at or below the player's level are theirs (the claim is automatic).
 */
export function roadProgress(xp: number, owned: ReadonlySet<RoadItemId> = new Set()): RoadProgress {
  const safe = Math.max(0, Math.floor(xp));
  const level = levelForXp(safe);
  const nextLevel: NextLevel | null =
    level >= ROAD_LAST_LEVEL
      ? null
      : { level: level + 1, xpLeft: xpForLevel(level + 1) - safe, fraction: clamp01((safe - xpForLevel(level)) / levelCost(level + 1)) };

  let nextItem: NextItem | null = null;
  for (const target of ITEM_LEVEL_LIST) {
    if (target <= level) continue;
    const fresh = ITEM_LEVELS[target]!.find((r): r is Extract<RoadReward, { kind: "item" }> => r.kind === "item" && !owned.has(r.item.id));
    if (!fresh) continue;
    const from = xpForLevel(Math.max(1, ...ITEM_LEVEL_LIST.filter((l) => l <= level)));
    const to = xpForLevel(target);
    nextItem = { level: target, item: fresh.item, xpLeft: to - safe, fraction: clamp01((safe - from) / (to - from)) };
    break;
  }
  return { xp: safe, level, complete: level >= ROAD_LAST_LEVEL, nextItem, nextLevel };
}

/**
 * 0–1 progress toward a locked `level`, measured like the next-item line: from the last item level the player has
 * reached (or the start), so both bars agree on the same target.
 */
export function progressToward(level: number, progress: Pick<RoadProgress, "xp" | "level">): number {
  const from = xpForLevel(Math.max(1, ...ITEM_LEVEL_LIST.filter((l) => l <= progress.level)));
  const to = xpForLevel(level);
  return to <= from ? 1 : clamp01((progress.xp - from) / (to - from));
}

/** Above this, "~N games" reads as a wall rather than a goal: XP only. */
export const MAX_GAMES_SHOWN = 40;

export type TierState = "owned" | "next" | "locked";

export function tierState(level: number, progress: Pick<RoadProgress, "level" | "nextItem" | "nextLevel">): TierState {
  if (level <= progress.level) return "owned";
  const target = progress.nextItem?.level ?? progress.nextLevel?.level;
  return level === target ? "next" : "locked";
}

/** Rough games to cover `xpLeft` at `xpPerGame` (never below one). */
export const gamesFor = (xpLeft: number, xpPerGame: number) => Math.max(1, Math.round(xpLeft / Math.max(1, xpPerGame)));

/* ── chapters (5 levels each, ten of them) ───────────────────────────────── */

export const chapterOf = (level: number) => Math.max(1, Math.ceil(level / LEVELS_PER_CHAPTER));

export function chapterLevels(chapter: number): number[] {
  const first = (chapter - 1) * LEVELS_PER_CHAPTER + 1;
  return Array.from({ length: LEVELS_PER_CHAPTER }, (_, i) => first + i);
}

/** The chapter the Road opens on: the one holding the next item, else the player's next level (or the last). */
export const openingChapter = (progress: RoadProgress) => chapterOf(progress.nextItem?.level ?? progress.nextLevel?.level ?? ROAD_LAST_LEVEL);
