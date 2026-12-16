/**
 * The server's Season Road (`GET /api/v1/season-road/me`) as the web draws it: every level's rewards paired with their
 * presentation (road.ts, by the reward's `key`), and the progress lines worked out from the server's XP, level and
 * thresholds. Pure.
 */

import type { paths } from "@/types/api.generated";
import {
  ROAD_HELPLINES,
  ROAD_ITEM_ART,
  isItemReward,
  isRoadItemId,
  roadItem,
  type RoadHelpline,
  type RoadProgress,
  type RoadReward,
  type RoadSlot,
} from "./road";

export type RoadResponse = paths["/api/v1/season-road/me"]["get"]["responses"][200]["content"]["application/json"];
export type RoadView = Extract<RoadResponse, { enabled: true }>;
export type ServerReward = RoadView["levels"][number]["rewards"][number];
export type RoadEquip = NonNullable<ServerReward["equip"]>;

export interface RoadEntry {
  reward: RoadReward;
  server: ServerReward;
}

export interface RoadModel {
  xp: number;
  level: number;
  lastLevel: number;
  complete: boolean;
  passOwned: boolean;
  coinPass?: RoadView["coinPass"];
  /** XP needed to reach each level, by level (level 1: 0). */
  thresholds: ReadonlyMap<number, number>;
  levels: ReadonlyMap<number, readonly RoadEntry[]>;
  /** Levels holding an item (cosmetic or honour), in order. */
  itemLevels: readonly number[];
  /** Every Road skin (what the Season Pass unlocks), in Road order. */
  passItems: readonly { level: number; entry: RoadEntry }[];
}

const SERVER_SLOTS: Readonly<Record<string, RoadSlot>> = {
  ball: "ball",
  tifo: "tifo",
  celebration: "celebration",
  card_animation: "card_animation",
  frame: "frame",
  stadium: "stadium",
};

/** A server reward as the web draws it; a key or kind this build doesn't know becomes a plain "unknown" tile. */
export function presentReward(server: ServerReward): RoadReward {
  switch (server.kind) {
    case "coins":
      return { kind: "coins", amount: server.coins ?? 0 };
    case "helpline":
      if (server.swapped) return { kind: "coins", amount: server.coins ?? 0 };
      return (ROAD_HELPLINES as readonly string[]).includes(server.helpline ?? "")
        ? { kind: "helpline", id: server.helpline as RoadHelpline }
        : { kind: "unknown", key: server.key, slot: null };
    case "skin":
    case "title":
    case "badge": {
      const slot: RoadSlot | null = server.kind === "skin" ? SERVER_SLOTS[server.slot ?? ""] ?? null : server.kind;
      if (isRoadItemId(server.key) && ROAD_ITEM_ART[server.key].slot === slot) {
        return { kind: "item", item: roadItem(server.key, server.kind === "badge" ? server.grade : undefined) };
      }
      return { kind: "unknown", key: server.key, slot };
    }
    default:
      return { kind: "unknown", key: (server as { key: string }).key, slot: null };
  }
}

export const isSkin = (entry: RoadEntry | undefined) => entry?.server.kind === "skin";

/** The server's Road (null: this season has no Road, or it has no levels). */
export function toRoadModel(view: RoadView): RoadModel | null {
  if (view.roadSeason === null || view.maxLevel < 2 || view.levels.length === 0) return null;
  const thresholds = new Map<number, number>([[1, 0]]);
  const levels = new Map<number, RoadEntry[]>();
  for (const l of view.levels) {
    thresholds.set(l.level, l.xp);
    levels.set(l.level, l.rewards.map((server) => ({ reward: presentReward(server), server })));
  }
  const ordered = [...levels.keys()].sort((a, b) => a - b);
  return {
    xp: view.xp,
    level: view.level,
    lastLevel: view.maxLevel,
    complete: view.complete,
    passOwned: view.passOwned,
    coinPass: view.coinPass,
    thresholds,
    levels,
    itemLevels: ordered.filter((l) => levels.get(l)!.some((e) => isItemReward(e.reward))),
    passItems: ordered.flatMap((level) => levels.get(level)!.filter(isSkin).map((entry) => ({ level, entry }))),
  };
}

export const entriesAt = (model: RoadModel, level: number): readonly RoadEntry[] => model.levels.get(level) ?? [];
export const rewardsAt = (model: RoadModel, level: number): RoadReward[] => entriesAt(model, level).map((e) => e.reward);

/** XP to reach `level` (past the last level: the last level's). */
export function xpFor(model: RoadModel, level: number): number {
  if (level <= 1) return 0;
  return model.thresholds.get(Math.min(level, model.lastLevel)) ?? 0;
}

export function levelForXp(model: RoadModel, xp: number): number {
  let level = 1;
  while (level < model.lastLevel && xpFor(model, level + 1) <= xp) level++;
  return level;
}

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

const lastItemLevelReached = (model: RoadModel, level: number) => Math.max(1, ...model.itemLevels.filter((l) => l <= level));

/**
 * Progress to the next level and the next item. An item already held another way (the server's `pass` state) is
 * skipped. `atXp`: the same Road at another XP (the level-up beat holds the line on the reward being won).
 */
export function roadProgress(model: RoadModel, atXp?: number): RoadProgress {
  const xp = atXp ?? model.xp;
  const level = atXp === undefined ? model.level : levelForXp(model, atXp);
  const nextLevel =
    level >= model.lastLevel
      ? null
      : { level: level + 1, xpLeft: xpFor(model, level + 1) - xp, fraction: clamp01((xp - xpFor(model, level)) / Math.max(1, xpFor(model, level + 1) - xpFor(model, level))) };
  let nextItem: RoadProgress["nextItem"] = null;
  for (const target of model.itemLevels) {
    if (target <= level) continue;
    const fresh = entriesAt(model, target).find((e) => isItemReward(e.reward) && e.server.state === "locked");
    if (!fresh) continue;
    const from = xpFor(model, lastItemLevelReached(model, level));
    const to = xpFor(model, target);
    nextItem = { level: target, reward: fresh.reward, xpLeft: to - xp, fraction: clamp01((xp - from) / Math.max(1, to - from)) };
    break;
  }
  return { xp, level, complete: level >= model.lastLevel, nextItem, nextLevel };
}

/** 0–1 toward a locked `level`, measured like the next-item line: from the last item level reached (or the start). */
export function progressToward(model: RoadModel, level: number, progress: Pick<RoadProgress, "xp" | "level">): number {
  const from = xpFor(model, lastItemLevelReached(model, progress.level));
  const to = xpFor(model, level);
  return to <= from ? 1 : clamp01((progress.xp - from) / (to - from));
}

/** A level whose shown reward the Season Pass unlocks (a skin). */
export const passLevel = (model: RoadModel, level: number) => isSkin(entriesAt(model, level)[0]);

/** How a tile is the player's: reached by level, or (a skin above it) held through the Season Pass. */
export function unlockedBy(model: RoadModel, level: number): "level" | "pass" | null {
  if (level <= model.level) return "level";
  return entriesAt(model, level)[0]?.server.state === "pass" ? "pass" : null;
}

/** The chapter the Road opens on: the one holding the next item, else the next level (or the last). */
export const openingLevel = (model: RoadModel, progress: RoadProgress) => progress.nextItem?.level ?? progress.nextLevel?.level ?? model.lastLevel;
