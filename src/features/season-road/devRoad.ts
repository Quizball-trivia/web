/**
 * DEV ONLY: a server-shaped Season Road for /dev pages (placeholder XP, forced pass states) and component tests, so they
 * draw through the same code as the live Road. A copy of the Season 3 Road the backend serves (season-road/
 * road.definitions.ts); the live page never reads it.
 */

import type { RoadView, ServerReward } from "./model";

const LAST = 50;
const BANDS: readonly { through: number; cost: number }[] = [
  { through: 6, cost: 150 },
  { through: 10, cost: 250 },
  { through: 30, cost: 600 },
  { through: 50, cost: 1025 },
];
const cost = (level: number) => (level <= 1 ? 0 : BANDS.find((b) => level <= b.through)?.cost ?? 0);
const CUMULATIVE: number[] = [0, 0];
for (let level = 2; level <= LAST; level++) CUMULATIVE[level] = CUMULATIVE[level - 1]! + cost(level);

export const devXpForLevel = (level: number) => (level <= 1 ? 0 : CUMULATIVE[Math.min(level, LAST)]!);
export function devLevelForXp(xp: number): number {
  let level = 1;
  while (level < LAST && CUMULATIVE[level + 1]! <= xp) level++;
  return level;
}
export const DEV_MAX_XP = devXpForLevel(LAST);

type Def = Omit<ServerReward, "state" | "owed">;
const skin = (key: string, game: "zone_match" | "profile", slot: NonNullable<ServerReward["slot"]>, itemId: string): Def => ({ key, kind: "skin", game, slot, itemId, slug: key });
const ITEMS: Readonly<Record<number, Def[]>> = {
  2: [skin("road-ball", "zone_match", "ball", "road-ball")],
  4: [skin("road-tifo", "zone_match", "tifo", "road-tifo")],
  6: [{ key: "season-regular", kind: "title", titleId: "season_regular", grade: 1 }, { key: "road-badge", kind: "badge", grade: 1 }],
  8: [skin("road-card-move", "profile", "card_animation", "road-card-move")],
  10: [skin("road-celebration", "zone_match", "celebration", "road-celebration")],
  15: [skin("road-ball-live", "zone_match", "ball", "road-ball-live")],
  20: [skin("road-card-move-gold", "profile", "card_animation", "road-card-move-gold")],
  25: [{ key: "halfway-hero", kind: "title", titleId: "halfway_hero", grade: 2 }, { key: "road-badge", kind: "badge", grade: 2 }],
  30: [skin("road-celebration-live", "zone_match", "celebration", "road-celebration-live")],
  35: [skin("road-tifo-live", "zone_match", "tifo", "road-tifo-live")],
  40: [skin("road-frame", "profile", "frame", "frame_road"), skin("season3-road", "zone_match", "ball", "season3-road")],
  45: [skin("road-stadium", "profile", "stadium", "road"), { key: "road-badge", kind: "badge", grade: 3 }],
  50: [
    skin("road-finisher-look", "profile", "frame", "frame_road_finisher"),
    skin("road-finisher-celebration", "zone_match", "celebration", "road-finisher-celebration"),
    { key: "road-finisher", kind: "title", titleId: "road_finisher", grade: 3 },
  ],
};
const HELPLINES: Readonly<Record<number, NonNullable<ServerReward["helpline"]>>> = { 12: "fifty", 22: "fans", 32: "freeze", 42: "second" };

function defsAt(level: number): Def[] {
  if (ITEMS[level]) return ITEMS[level]!;
  if (HELPLINES[level]) return [{ key: `helpline-${HELPLINES[level]}`, kind: "helpline", helpline: HELPLINES[level] }];
  return [{ key: "coins", kind: "coins", coins: 50 }];
}

/** The Road at `xp`; `passOwned`: every skin above the level is held through the pass. No equip writes (dev). */
export function devRoadView(xp: number, passOwned = false): RoadView {
  const safe = Math.min(DEV_MAX_XP, Math.max(0, Math.round(xp)));
  const level = devLevelForXp(safe);
  const levels: RoadView["levels"] = [];
  for (let at = 2; at <= LAST; at++) {
    levels.push({
      level: at,
      xp: devXpForLevel(at),
      rewards: defsAt(at).map((d) => ({ ...d, owed: false, state: at <= level ? "earned" : passOwned && d.kind === "skin" ? "pass" : "locked", equip: null })),
    });
  }
  return {
    enabled: true,
    seasonId: 3,
    roadSeason: 3,
    xp: safe,
    level,
    maxLevel: LAST,
    levelXp: devXpForLevel(level),
    nextLevelXp: level < LAST ? devXpForLevel(level + 1) : null,
    complete: level >= LAST,
    passOwned,
    levels,
  };
}
