import { describe, expect, it } from "vitest";

import { isKnownFrameId } from "@/lib/avatars/frames";
import { STORE_FRAME_IDS } from "../catalog";
import { en } from "../copy/en";
import { es } from "../copy/es";
import { ka } from "../copy/ka";
import { badgeArtOf, badgeGradeOf, badgeName, frameRefOf, resolveFrame, titleView } from "../display";

const base = { copy: en, locale: "en", tier: "Captain" as const };

describe("resolveFrame", () => {
  it("a surface with flair trusts it: its frame (with the stamp), or the tier card when it has none", () => {
    const wl = resolveFrame({ ...base, customization: { skin: "s", frame: "frame_georgia" }, itemsEnabled: true,
      flairFrame: { item: "frame_wl_champion", kind: "wl", stamp: { ref: "wlreceipt:x", kind: "wl", params: { date: "2026-11-08", place: 1 } } } });
    expect(wl).toMatchObject({ kind: "wl", place: 1, stamp: { bottom: "Champion" } });
    expect((wl as { stamp: { top: string } }).stamp.top).toMatch(/^Weekend League · /);
    // Masked by the server (no longer owned, items off, banned): never the raw store frame.
    expect(resolveFrame({ ...base, customization: { skin: "s", frame: "frame_georgia" }, itemsEnabled: true, flairFrame: null })).toEqual({ kind: "tier", tier: "Captain" });
  });

  it("without flair: Weekend League as today; a store frame only while the server says items are on", () => {
    expect(resolveFrame({ ...base, customization: { skin: "s", frame: "frame_wl_podium" }, itemsEnabled: false })).toMatchObject({ kind: "wl", place: 3 });
    expect(resolveFrame({ ...base, customization: { skin: "s", frame: "frame_georgia" }, itemsEnabled: false })).toEqual({ kind: "tier", tier: "Captain" });
    expect(resolveFrame({ ...base, customization: { skin: "s", frame: "frame_georgia" }, itemsEnabled: true })).toEqual({ kind: "store", id: "frame_georgia" });
    expect(resolveFrame({ ...base, customization: { skin: "s", frame: "frame_unknown" }, itemsEnabled: true })).toEqual({ kind: "tier", tier: "Captain" });
  });

  it("season frames read their tier from the item and their stamp from the grant", () => {
    const ref = frameRefOf({ item: "frame_season_starting11", kind: "season", stamp: { ref: "grant:y", kind: "season", params: { season: 3, game: "zone_match", tier: 6 } } }, en, "en");
    expect(ref).toMatchObject({ kind: "season", tier: "Starting11", season: 3, stamp: { top: "S3 · Quiz Match", bottom: "Starting 11" } });
    // The tier on the stamp is in the viewer's language (the rank names of messages tiers.*).
    const esRef = frameRefOf({ item: "frame_season_starting11", kind: "season", stamp: { ref: "grant:y", kind: "season", params: { season: 3, game: "zone_match", tier: 6 } } }, es, "es");
    expect(esRef).toMatchObject({ stamp: { bottom: es.tiers.Starting11 } });
    expect(es.tiers.Starting11).not.toBe("Starting 11");
  });
});

describe("titles and badges", () => {
  it("fills templated titles in the viewer's language, and drops a part the server couldn't name", () => {
    const params = { category: "c1", category_en: "Invented Cups", category_ka: "გამოგონილი თასები" };
    expect(titleView({ id: "specialist", seal: "silver", params }, en, "en").text).toBe("Specialist · Invented Cups");
    expect(titleView({ id: "specialist", seal: "silver", params }, ka, "ka").text).toContain("გამოგონილი თასები");
    expect(titleView({ id: "specialist", seal: "silver", params: { category: "c9" } }, en, "en").text).toBe("Specialist");
    expect(titleView({ id: "regular", seal: "silver", params: { game: "tenable" } }, en, "en").text).toBe("Regular · Tenable");
    expect(titleView({ id: "board_no_1", seal: "gold", params: { season: "2", board: "club", key: "arsenal" } }, en, "en").text).toMatch(/^No\.1 · .+ · S2$/);
  });

  it("maps every live badge to art and a metal", () => {
    for (const key of ["debut_match", "wl", "world_cup", "season_board", "perfect_match", "comeback", "specialist", "on_fire", "ever_present", "mastery", "all_rounder", "title_contender", "promoted", "cabinet", "utility_player"]) {
      expect(badgeArtOf(key), key).not.toBeNull();
    }
    expect(badgeGradeOf("debut_match", 0)).toBe("single");
    expect(badgeGradeOf("perfect_match", 2)).toBe("silver");
    expect(badgeGradeOf("cabinet", 4)).toBe("gold");
    expect(badgeName({ badge: "mastery", params: { game: "darts501" } }, en, "en")).toBe("Mastery · Darts 501");
  });
});

describe("avatar codec frame ids", () => {
  it("knows store and season frames only with Season 3 on; Weekend League always", () => {
    expect(isKnownFrameId("frame_wl_runnerup", false, STORE_FRAME_IDS)).toBe(true);
    expect(isKnownFrameId("frame_georgia", false, STORE_FRAME_IDS)).toBe(false);
    expect(isKnownFrameId("frame_georgia", true, STORE_FRAME_IDS)).toBe(true);
    expect(isKnownFrameId("frame_season_goat", true, STORE_FRAME_IDS)).toBe(true);
    expect(isKnownFrameId("frame_<script>", true, STORE_FRAME_IDS)).toBe(false);
  });
});
