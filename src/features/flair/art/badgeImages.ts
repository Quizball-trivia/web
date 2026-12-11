/**
 * The approved badge art (crest style C2, owner 2026-12-04): 22 designs, 52 images in public/assets/flair/badge-art.
 * The 7 Classics have one look; the 15 graded families come in bronze, silver and gold (only the rim changes). Each
 * image is 256 px with a 96 px "-sm" copy for small sizes. Art missing here draws the SVG icon set instead.
 */

import type { BadgeArt } from "../BadgeMedal";
import type { ClassicId, GlyphId, MetalGrade } from "./BadgeIcons";

export const BADGE_ART_DIR = "/assets/flair/badge-art";
export const BADGE_ART_PX = { full: 256, small: 96 } as const;

const ALL_METALS: readonly MetalGrade[] = ["bronze", "silver", "gold"];

export const CLASSIC_IMAGES: Readonly<Record<ClassicId, boolean>> = {
  debut_match: true,
  hat_trick_hero: true,
  lightning_counter: true,
  clean_sheet: true,
  winning_streak: true,
  multiplayer_master: true,
  trophy_collector: true,
};

export const GLYPH_IMAGES: Readonly<Record<GlyphId, readonly MetalGrade[]>> = {
  wl: ALL_METALS,
  worldcup: ALL_METALS,
  board: ALL_METALS,
  perfect: ALL_METALS,
  comeback: ALL_METALS,
  specialist: ALL_METALS,
  onfire: ALL_METALS,
  everpresent: ALL_METALS,
  mastery: ALL_METALS,
  allrounder: ALL_METALS,
  promoted: ALL_METALS,
  contender: ALL_METALS,
  cabinet: ALL_METALS,
  utility: ALL_METALS,
  professor: ALL_METALS,
};

/** Server badge keys with no drawing yet: they show the generic medal until their art lands in the folder above. */
export const NO_ART_YET = [
  "clean_sweep",
  "perfect_ten",
  "time_on_the_ball",
  "season_road",
  "top_fan",
  "first_edition",
  "voice_of_the_fans",
  "bug_hunter",
  "old_guard",
] as const;

export interface BadgeImage {
  src: string;
  srcSet: string;
}

const image = (name: string): BadgeImage => ({
  src: `${BADGE_ART_DIR}/${name}.webp`,
  srcSet: `${BADGE_ART_DIR}/${name}-sm.webp ${BADGE_ART_PX.small}w, ${BADGE_ART_DIR}/${name}.webp ${BADGE_ART_PX.full}w`,
});

/** The image of a badge's art at a metal (Classics ignore it); null when that art has no image. */
export function badgeArtImage(art: BadgeArt, metal: MetalGrade): BadgeImage | null {
  if ("classic" in art) return CLASSIC_IMAGES[art.classic] ? image(art.classic) : null;
  if (!("glyph" in art)) return null;
  return GLYPH_IMAGES[art.glyph]?.includes(metal) ? image(`${art.glyph}-${metal}`) : null;
}

/** Every image file the manifest names (the asset test checks each one is on disk). */
export function badgeImageFiles(): string[] {
  const names = [
    ...(Object.keys(CLASSIC_IMAGES) as ClassicId[]).filter((id) => CLASSIC_IMAGES[id]),
    ...(Object.entries(GLYPH_IMAGES) as Array<[GlyphId, readonly MetalGrade[]]>).flatMap(([glyph, metals]) => metals.map((m) => `${glyph}-${m}`)),
  ];
  return names.flatMap((n) => [`${n}.webp`, `${n}-sm.webp`]);
}
