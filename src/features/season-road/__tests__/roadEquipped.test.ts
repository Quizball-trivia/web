import { describe, expect, it } from "vitest";

import type { CardAnimationLocker } from "@/features/card-animations/api";
import type { IdentityLoadout } from "@/features/flair/api";
import type { ZoneLocker } from "@/features/zone-match/api/zoneItems";
import type { RoadEquip } from "../model";
import { roadEquipped, type EquipSources } from "../useRoadEquipped";

const ZONE = "/api/v1/zone-match/loadout" as const;
const CARD = "/api/v1/profile-items/card-animations" as const;
const LOADOUT = "/api/v1/profile-items/loadout" as const;
const put = (path: RoadEquip["path"], body: Record<string, unknown>): RoadEquip => ({ method: "PUT", path, body });

const zone = (equipped: Partial<ZoneLocker["equipped"]>): ZoneLocker =>
  ({ enabled: true, helplines: {}, owned: { ball: [], tifo: [], celebration: [] }, equipped: { ball: "classic", tifo: "matchday-mix", celebration: "classic", ...equipped } }) as unknown as ZoneLocker;
const cards = (equipped: string, on: boolean): CardAnimationLocker => ({ enabled: true, owned: [], equipped, on } as unknown as CardAnimationLocker);
const loadout = (o: { frame?: string; stadium?: string; title?: { id: string; ref: string } }): IdentityLoadout =>
  ({
    enabled: true, badgesEnabled: true, pins: [],
    frame: { equipped: o.frame ? { item: o.frame, kind: "store", stampRef: null } : null, owned: [] },
    title: { equipped: o.title ? { ...o.title, seal: "bronze", params: {}, validUntil: null } : null, owned: [] },
    stadium: { equipped: o.stadium ?? null, owned: [] },
  }) as IdentityLoadout;
const none: EquipSources = { zone: null, cards: null, loadout: null };

describe("Road equipped state from the lockers", () => {
  it("Quiz Match items: the zone locker's slot", () => {
    const write = put(ZONE, { celebration: "road-celebration" });
    expect(roadEquipped(write, { ...none, zone: zone({ celebration: "road-celebration" }) })).toBe(true);
    expect(roadEquipped(write, { ...none, zone: zone({}) })).toBe(false);
    expect(roadEquipped(write, none)).toBeNull();
  });

  it("card moves: equipped and switched on", () => {
    const write = put(CARD, { animation: "road-card-move", on: true });
    expect(roadEquipped(write, { ...none, cards: cards("road-card-move", true) })).toBe(true);
    expect(roadEquipped(write, { ...none, cards: cards("road-card-move", false) })).toBe(false);
    expect(roadEquipped(write, { ...none, cards: cards("classic", true) })).toBe(false);
  });

  it("frames, stadiums and titles: the identity loadout (a title by its exact grant ref)", () => {
    expect(roadEquipped(put(LOADOUT, { frame: "frame_road" }), { ...none, loadout: loadout({ frame: "frame_road" }) })).toBe(true);
    expect(roadEquipped(put(LOADOUT, { frame: "frame_road" }), { ...none, loadout: loadout({ frame: "frame_road_finisher" }) })).toBe(false);
    expect(roadEquipped(put(LOADOUT, { stadium: "road" }), { ...none, loadout: loadout({ stadium: "road" }) })).toBe(true);
    expect(roadEquipped(put(LOADOUT, { stadium: "road" }), { ...none, loadout: loadout({}) })).toBe(false);
    const title = put(LOADOUT, { title: { id: "season_regular", ref: "grant:1" } });
    expect(roadEquipped(title, { ...none, loadout: loadout({ title: { id: "season_regular", ref: "grant:1" } }) })).toBe(true);
    expect(roadEquipped(title, { ...none, loadout: loadout({ title: { id: "season_regular", ref: "grant:2" } }) })).toBe(false);
    expect(roadEquipped(title, none)).toBeNull();
  });
});
