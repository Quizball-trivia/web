import { describe, expect, it } from "vitest";
import { JERSEY_PARTS } from "@/lib/avatars/parts";
import { TEAM_KITS } from "@/lib/avatars/teamKits";
import { kitColors } from "@/lib/avatars/kit";
import { resolveAvatarCustomization } from "@/lib/avatars";

describe("team kits", () => {
  it("covers every jersey, so Team Shorts and Team Socks always match the shirt", () => {
    expect(JERSEY_PARTS.map((part) => part.id).filter((id) => !TEAM_KITS[id])).toEqual([]);
  });

  it("dresses team shorts and socks in the jersey's own kit", () => {
    expect(kitColors("shorts", "shorts_team", "jersey_wl_retro_away")).toEqual(TEAM_KITS.jersey_wl_retro_away.shorts);
    expect(kitColors("socks", undefined, "jersey_barcelona")).toEqual(TEAM_KITS.jersey_barcelona.socks);
    expect(kitColors("shorts", "shorts_red", "jersey_barcelona").main).toBe("#c8202f");
  });

  it("keeps the default shirt and hair when only boots are equipped", () => {
    const fresh = resolveAvatarCustomization({});
    const booted = resolveAvatarCustomization({ boots: "boots_golden_samba" });
    expect(booted).toMatchObject({ jersey: fresh.jersey, hair: fresh.hair, boots: "boots_golden_samba" });
  });
});
