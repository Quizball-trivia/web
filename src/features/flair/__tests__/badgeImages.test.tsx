import { existsSync } from "node:fs";
import { join } from "node:path";
import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { CLASSIC_IDS, GLYPH_IDS } from "../art/BadgeIcons";
import { BADGE_ART_DIR, badgeArtImage, badgeImageFiles, NO_ART_YET } from "../art/badgeImages";
import { BadgeMedal } from "../BadgeMedal";
import { badgeImageFor } from "../badgeImage";
import { FLAIR_COPY } from "../copy/all";
import { en } from "../copy/en";
import { badgeName } from "../display";

/**
 * Every badge the server can send, with its number of grades: a mirror of the backend's `badges.definitions.ts`
 * (BADGE_DEFS without title-only rungs; grades = thresholds), the 7 legacy Classics (one look) and the three event
 * kinds (places 1–3 → grades 3–1). Kept in step with the badge copy below: a new server badge needs copy, so it fails
 * here until it is listed and has art or is marked "no art yet".
 */
const SERVER_BADGES: Readonly<Record<string, number>> = {
  debut_match: 1, hat_trick_hero: 1, lightning_counter: 1, clean_sheet: 1, winning_streak: 1, multiplayer_master: 1, trophy_collector: 1,
  wl: 3, world_cup: 3, season_board: 3,
  perfect_match: 3, comeback: 3, clean_sweep: 3, perfect_ten: 3,
  specialist: 2, professor: 1,
  on_fire: 3, ever_present: 1,
  mastery: 3, all_rounder: 2,
  title_contender: 1, promoted: 1,
  cabinet: 4, utility_player: 1,
  time_on_the_ball: 3, season_road: 3, top_fan: 1, first_edition: 1, voice_of_the_fans: 1, bug_hunter: 3, old_guard: 1,
  season_member: 1,
};

/**
 * The backend's title-only badges (BADGE_DEFS with `titleOnly`) and the titles each grade carries (badges.titles.ts).
 * They are never shown as a badge, so they have no badge name: every title they carry needs a name and its own rule.
 */
const TITLE_ONLY_BADGES: Readonly<Record<string, readonly string[]>> = {
  road_title: ["season_regular", "halfway_hero", "road_finisher"],
  season_title: ["season_award", "season_award_silver", "season_award_gold", "season_award_animated"],
};

const noArt = new Set<string>(NO_ART_YET);
const DRAWN = new Set<string>(["season_member"]);

describe("badge art: the approved images", () => {
  it("mirrors the badge copy: every server badge has a name and every named badge is a server badge", () => {
    expect(Object.keys(SERVER_BADGES).sort()).toEqual(Object.keys(en.badges).sort());
  });

  it("names every server badge in every locale, and every title a title-only badge carries (never the raw key)", () => {
    const missing: string[] = [];
    for (const [locale, copy] of Object.entries(FLAIR_COPY)) {
      for (const badge of Object.keys(SERVER_BADGES)) {
        if (badgeName({ badge, params: {} }, copy, locale) === badge) missing.push(`${locale}:badges.${badge}`);
      }
      for (const [badge, titles] of Object.entries(TITLE_ONLY_BADGES)) {
        if (Object.hasOwn(copy.badges, badge)) missing.push(`${locale}:badges.${badge} is title-only and must not be named as a badge`);
        for (const title of titles) {
          if (!(copy.titles as Record<string, string>)[title]) missing.push(`${locale}:titles.${title}`);
          if (!(copy.titleRules as Record<string, string>)[title]) missing.push(`${locale}:titleRules.${title}`);
        }
      }
    }
    expect(missing).toEqual([]);
  });

  it("every server badge × grade has an image, or is explicitly listed as having no art yet", () => {
    const missing: string[] = [];
    for (const [badge, grades] of Object.entries(SERVER_BADGES)) {
      for (let grade = 1; grade <= grades; grade += 1) {
        const img = badgeImageFor(badge, grade);
        // Drawn in code (the season badge's SVG), not an image.
        if (DRAWN.has(badge)) continue;
        if (noArt.has(badge)) expect(img, `${badge} is listed as no art yet but has an image`).toBeNull();
        else if (!img) missing.push(`${badge}:g${grade}`);
      }
    }
    expect(missing).toEqual([]);
    for (const key of NO_ART_YET) expect(SERVER_BADGES[key], `${key} is not a server badge`).toBeDefined();
  });

  it("grades pick the metal; single-metal badges and Classics always draw the same image", () => {
    expect(badgeImageFor("perfect_match", 1)?.src).toBe(`${BADGE_ART_DIR}/perfect-bronze.webp`);
    expect(badgeImageFor("perfect_match", 2)?.src).toBe(`${BADGE_ART_DIR}/perfect-silver.webp`);
    expect(badgeImageFor("perfect_match", 3)?.src).toBe(`${BADGE_ART_DIR}/perfect-gold.webp`);
    expect(badgeImageFor("cabinet", 4)?.src).toBe(`${BADGE_ART_DIR}/cabinet-gold.webp`);
    expect(badgeImageFor("wl", 3)?.src).toBe(`${BADGE_ART_DIR}/wl-gold.webp`);
    expect(badgeImageFor("title_contender", 1)?.src).toBe(`${BADGE_ART_DIR}/contender-silver.webp`);
    expect(badgeImageFor("ever_present", 1)?.src).toBe(`${BADGE_ART_DIR}/everpresent-gold.webp`);
    expect(badgeImageFor("debut_match", 0)?.src).toBe(`${BADGE_ART_DIR}/debut_match.webp`);
    expect(badgeImageFor("specialist", 1)?.srcSet).toBe(`${BADGE_ART_DIR}/specialist-bronze-sm.webp 96w, ${BADGE_ART_DIR}/specialist-bronze.webp 256w`);
  });

  it("all 52 approved images are wired: 7 Classics + 15 families × 3 metals, each file (and its small copy) on disk", () => {
    const images = CLASSIC_IDS.length + GLYPH_IDS.length * 3;
    expect(images).toBe(52);
    for (const id of CLASSIC_IDS) expect(badgeArtImage({ classic: id }, "bronze")).not.toBeNull();
    for (const glyph of GLYPH_IDS) for (const metal of ["bronze", "silver", "gold"] as const) expect(badgeArtImage({ glyph }, metal)).not.toBeNull();
    const files = badgeImageFiles();
    expect(files).toHaveLength(104);
    const publicDir = join(process.cwd(), "public");
    expect(files.filter((f) => !existsSync(join(publicDir, BADGE_ART_DIR, f)))).toEqual([]);
  });

  it("an unknown badge key resolves to nothing and draws the generic medal without crashing", () => {
    expect(badgeImageFor("not_a_badge", 2)).toBeNull();
    const { container } = render(<BadgeMedal art={null} grade="bronze" size={40} label="Mystery" />);
    const medal = container.querySelector('[data-badge-art="generic"]');
    expect(medal?.getAttribute("aria-label")).toBe("Mystery, bronze");
    expect(medal?.querySelector("img")).toBeNull();
  });

  it("draws a sized, lazy image named after the badge (no layout shift: the box and the image carry the size)", () => {
    const { container } = render(<BadgeMedal art={{ glyph: "comeback" }} grade="silver" size={40} label="Comeback" />);
    const box = container.querySelector<HTMLElement>('[data-badge-art="comeback"]')!;
    expect(box.style.width).toBe("40px");
    expect(box.style.height).toBe("40px");
    const img = box.querySelector("img")!;
    expect(img.getAttribute("alt")).toBe("Comeback, silver");
    expect(img.getAttribute("width")).toBe("40");
    expect(img.getAttribute("height")).toBe("40");
    expect(img.getAttribute("loading")).toBe("lazy");
    expect(img.getAttribute("src")).toBe(`${BADGE_ART_DIR}/comeback-silver.webp`);
    const decorative = render(<BadgeMedal art={{ classic: "debut_match" }} grade="single" size={18} tiny />);
    expect(decorative.container.querySelector("img")?.getAttribute("alt")).toBe("");
  });
});
