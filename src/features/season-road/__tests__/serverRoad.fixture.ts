import type { RoadView, ServerReward } from "../model";

/**
 * An invented server Road (10 levels, made-up thresholds and reward keys mixed with a few this build has art for), so
 * the tests show the web follows whatever the server sends.
 */
type Reward = Partial<ServerReward> & Pick<ServerReward, "key" | "kind">;
const r = (reward: Reward): ServerReward => ({ state: "locked", owed: false, equip: null, ...reward });

export const ZONE_EQUIP = (slot: string, id: string) => ({ method: "PUT" as const, path: "/api/v1/zone-match/loadout" as const, body: { [slot]: id } });

export function serverRoad(over: Partial<RoadView> = {}): RoadView {
  const level = over.level ?? 5;
  const at = (l: number) => (l <= level ? "earned" : "locked") as ServerReward["state"];
  const levels: RoadView["levels"] = [
    { level: 2, xp: 100, rewards: [r({ key: "road-ball", kind: "skin", game: "zone_match", slot: "ball", itemId: "road-ball", state: at(2), equip: ZONE_EQUIP("ball", "road-ball") })] },
    { level: 3, xp: 220, rewards: [r({ key: "coins", kind: "coins", coins: 40, state: at(3) })] },
    { level: 4, xp: 360, rewards: [r({ key: "nebula-scarf", kind: "skin", game: "zone_match", slot: "tifo", itemId: "nebula-scarf", state: at(4), equip: ZONE_EQUIP("tifo", "nebula-scarf") })] },
    { level: 5, xp: 520, rewards: [r({ key: "season-regular", kind: "title", titleId: "season_regular", grade: 1, state: at(5), owed: true })] },
    { level: 6, xp: 700, rewards: [r({ key: "helpline-fifty", kind: "helpline", helpline: "fifty", state: at(6) })] },
    { level: 7, xp: 900, rewards: [r({ key: "road-tifo-live", kind: "skin", game: "zone_match", slot: "tifo", itemId: "road-tifo-live", state: level >= 7 ? "earned" : "pass", equip: ZONE_EQUIP("tifo", "road-tifo-live") })] },
    { level: 8, xp: 1120, rewards: [r({ key: "road-badge", kind: "badge", grade: 2, state: at(8) })] },
    { level: 9, xp: 1360, rewards: [r({ key: "coins", kind: "coins", coins: 40, state: at(9) })] },
    { level: 10, xp: 1620, rewards: [r({ key: "comet-trail", kind: "skin", game: "zone_match", slot: "ball", itemId: "comet-trail", state: at(10) })] },
  ];
  return {
    enabled: true,
    seasonId: 77,
    roadSeason: 9,
    xp: 600,
    level,
    maxLevel: 10,
    levelXp: levels.find((l) => l.level === level)?.xp ?? 0,
    nextLevelXp: level < 10 ? levels.find((l) => l.level === level + 1)!.xp : null,
    complete: level >= 10,
    passOwned: true,
    levels,
    ...over,
  };
}
