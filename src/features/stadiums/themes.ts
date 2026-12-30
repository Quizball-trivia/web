/**
 * Each ground as a 3D theme for the stadium (features/stadium/theme.ts): seat colours, stand shape, roof, outer skin,
 * floodlights and signature pieces, matching its flat drawing in art/scenes.tsx. Inspirations are in that file.
 */

import type { StadiumTheme, ThemeDetail } from "@/features/stadium/theme";
import type { StageTier } from "@/features/stage/stageQuality";
import type { StadiumId } from "./art/scenes";
import { STAR_PACKS } from "@/features/star-packs/packs.generated";
import type { StarPack } from "@/features/star-packs/types";
import type { HomeStadiumId } from "./catalog";

/** The stage's quality tier → how much of the ground it draws (low: colours only; LiteStands takes `seats`). */
export const THEME_DETAIL: Record<Exclude<StageTier, "2d">, ThemeDetail> = { high: "full", medium: "shape", low: "colors" };

/** The device's tier as theme detail (no tier yet while hydrating: full). */
export const detailForTier = (tier: StageTier | null): ThemeDetail => (tier === null ? "full" : tier === "2d" ? "colors" : THEME_DETAIL[tier]);

export const THEMES: Record<StadiumId, StadiumTheme> = {
  local: {
    id: "local",
    seats: { steps: ["#2E6FD6", "#2763C2"], riser: "#1b2a44", wall: "#2a3346" },
    stands: { rise: 0.38, openEnd: true },
    roof: { kind: "ring", color: "#d9dee3", reach: 6 },
    facade: { kind: "plain", color: "#8a939c", accent: "#c5ccd3" },
    floodlights: "masts",
    signature: [],
    accent: "#c5ccd3",
  },
  tbilisi: {
    id: "tbilisi",
    seats: { steps: ["#1F5FBF", "#E9EEF5"], riser: "#16305e", wall: "#d8d3c8", band: "#e9e6dd" },
    stands: { tiers: [4.2], lift: 1.8 },
    roof: { kind: "canopyFar", color: "#f3f4f6" },
    facade: { kind: "plain", color: "#e4e0d6", accent: "#cfc9bb" },
    floodlights: "roof",
    signature: ["tvTower", "fortress"],
    accent: "#ffffff",
  },
  istanbul: {
    id: "istanbul",
    seats: { steps: ["#C8102E", "#9E0C24"], riser: "#3a0b14", wall: "#2b2f37" },
    stands: { rise: 0.78 },
    roof: { kind: "closed", color: "#d9dde2", reach: 12 },
    facade: { kind: "plain", color: "#5a616c", accent: "#D7262E" },
    floodlights: "roof",
    signature: ["minarets"],
    accent: "#D7262E",
  },
  piraeus: {
    id: "piraeus",
    seats: { steps: ["#C62633", "#A81E2A"], riser: "#4a0d14", wall: "#8e1824" },
    stands: { rise: 0.62 },
    roof: { kind: "ring", color: "#f5f5f5" },
    facade: { kind: "panels", color: "#C62633", accent: "#ffffff" },
    floodlights: "roof",
    signature: ["cranes"],
    accent: "#ffffff",
  },
  buenosaires: {
    id: "buenosaires",
    seats: { steps: ["#F6C21C", "#1B47A6"], riser: "#10295f", wall: "#1B47A6" },
    stands: { rise: 0.66, farRise: 1.15 },
    roof: { kind: "none", color: "#e8edf2" },
    facade: { kind: "plain", color: "#1B47A6", accent: "#F6C21C" },
    floodlights: "masts",
    signature: ["boxes"],
    accent: "#F6C21C",
  },
  mexico: {
    id: "mexico",
    seats: { steps: ["#2D5DA8", "#E8E2D4"], riser: "#1d2f55", wall: "#cdbfa8", band: "#d8cbb3" },
    stands: { tiers: [4.6], lift: 1.8 },
    roof: { kind: "ring", color: "#636c77", reach: 7 },
    facade: { kind: "plain", color: "#dccfb6", accent: "#a08f74" },
    floodlights: "roof",
    signature: ["volcano"],
    accent: "#ffffff",
  },
  lisbon: {
    id: "lisbon",
    seats: { steps: ["#D3202A", "#B21A24"], riser: "#5a0d12", wall: "#d9e0e6", band: "#d9e0e6" },
    stands: { tiers: [4.4], lift: 1.4 },
    roof: { kind: "ring", color: "#eef2f4" },
    facade: { kind: "plain", color: "#d9e0e6", accent: "#D3202A" },
    floodlights: "roof",
    signature: ["redArches"],
    accent: "#D3202A",
  },
  milan: {
    id: "milan",
    seats: { steps: ["#B23A3A", "#2E4E8F"], riser: "#2a2f3a", wall: "#9c9586", band: "#c8c2b5" },
    stands: { tiers: [3.2, 6], lift: 1.4 },
    roof: { kind: "ring", color: "#e5e9ec", reach: 11 },
    facade: { kind: "plain", color: "#c8c2b5", accent: "#8a8273" },
    floodlights: "roof",
    signature: ["spiralTowers"],
    accent: "#D4202C",
  },
  paris: {
    id: "paris",
    seats: { steps: ["#1F3F8F", "#C8303C"], riser: "#13234d", wall: "#9da6af" },
    stands: { rise: 0.6 },
    roof: { kind: "ring", color: "#c4c9cf", reach: 10 },
    facade: { kind: "plain", color: "#9da6af", accent: "#5f6973" },
    floodlights: "roof",
    signature: ["ribs"],
    accent: "#d9d6cf",
  },
  munich: {
    id: "munich",
    seats: { steps: ["#C23A44", "#8E99A6"], riser: "#3a1a20", wall: "#e3e8ec", band: "#e3e8ec" },
    stands: { rise: 0.64, tiers: [3.4, 6.2], lift: 1.4 },
    roof: { kind: "closed", color: "#e3e8ec" },
    facade: { kind: "cushion", color: "#eef1f4", accent: "#e3223a" },
    floodlights: "roof",
    signature: [],
    accent: "#e3223a",
  },
  dortmund: {
    id: "dortmund",
    seats: { steps: ["#FFCC00", "#1B1B1B"], riser: "#2a2a2a", wall: "#3a3f47" },
    stands: { rise: 0.66 },
    roof: { kind: "ring", color: "#d3d8dd", reach: 10 },
    facade: { kind: "plain", color: "#4c535d", accent: "#FFCC00" },
    floodlights: "roof",
    signature: ["pylons"],
    accent: "#FFCC00",
  },
  marseille: {
    id: "marseille",
    seats: { steps: ["#3FA0DC", "#F5F7F9"], riser: "#1c4a6a", wall: "#e9ecef" },
    roof: { kind: "wave", color: "#fafbfb", reach: 11 },
    facade: { kind: "plain", color: "#edf0f2", accent: "#a6afb8" },
    floodlights: "roof",
    signature: ["basilica"],
    accent: "#ffffff",
  },
  madrid: {
    id: "madrid",
    seats: { steps: ["#F4F6F8", "#DDE2E8"], riser: "#4a5361", wall: "#2b3446", band: "#d5dbe1" },
    stands: { rise: 0.62, tiers: [3.2, 6], lift: 1.3 },
    roof: { kind: "closed", color: "#ced5dc" },
    facade: { kind: "ribbon", color: "#d5dbe1" },
    floodlights: "roof",
    signature: ["screenRing"],
    accent: "#ffffff",
  },
  barcelona: {
    id: "barcelona",
    seats: { steps: ["#A3194E", "#1E4AA1"], riser: "#2b2f40", wall: "#e5ddce", band: "#e5ddce" },
    stands: { tiers: [2.8, 5.6], lift: 1.5 },
    roof: { kind: "ring", color: "#f6f5f1", reach: 4 },
    facade: { kind: "plain", color: "#e5ddce", accent: "#4a4b55" },
    floodlights: "roof",
    signature: [],
    accent: "#ffffff",
  },
  rio: {
    id: "rio",
    seats: { steps: ["#1F55B5", "#F4C51B"], riser: "#173a7a", wall: "#f3f3f0" },
    roof: { kind: "membrane", color: "#fbfbfb", reach: 12 },
    facade: { kind: "plain", color: "#f3f3f0", accent: "#8e9aa6" },
    floodlights: "roof",
    signature: ["sugarloaf"],
    accent: "#ffffff",
  },
  london: {
    id: "london",
    seats: { steps: ["#C8102E", "#A80D26"], riser: "#4a0a16", wall: "#cbd5de", band: "#cbd5de" },
    stands: { tiers: [3.2, 6], lift: 1.3 },
    roof: { kind: "ring", color: "#f3f5f7", reach: 12 },
    facade: { kind: "plain", color: "#cbd5de", accent: "#7d8c9b" },
    floodlights: "roof",
    signature: ["arch"],
    accent: "#ffffff",
  },
  desert: {
    id: "desert",
    seats: { steps: ["#7A1E3A", "#E9E2D2"], riser: "#3a0e1c", wall: "#e9b949", band: "#e9b949" },
    stands: { tiers: [4], lift: 1.4 },
    roof: { kind: "closed", color: "#f6f1e4", reach: 13 },
    facade: { kind: "lantern", color: "#e9b949" },
    floodlights: "roof",
    signature: ["palms"],
    accent: "#e9b949",
  },
  floodlit: {
    id: "floodlit",
    seats: { steps: ["#7A1E2A", "#5C1620"], riser: "#2a0b10", wall: "#6e2c22" },
    stands: { rise: 0.62 },
    roof: { kind: "ring", color: "#4a5866", reach: 7 },
    facade: { kind: "brick", color: "#a44a3a", accent: "#f2efe8" },
    floodlights: "masts",
    signature: [],
    accent: "#c3cad1",
  },
};

/**
 * The Season 3 Stadium (Season Pass L45, catalog id "road"), drawn flat in season-road/art/RoadStadium: a closed navy
 * bowl with a gold ring of seats, a light roof ring and four corner floodlight masts.
 */
export const ROAD_THEME: StadiumTheme = {
  id: "road",
  seats: { steps: ["#14275E", "#1A2E66"], riser: "#0C1A40", wall: "#0C1A40", band: "#E3B23C" },
  stands: { tiers: [3.4], lift: 1.2 },
  roof: { kind: "ring", color: "#e6eaf0", reach: 7 },
  facade: { kind: "plain", color: "#14275E", accent: "#E3B23C" },
  floodlights: "masts",
  signature: [],
  accent: "#E3B23C",
};

/** A Star Pack's night: the stadium it is played in, with its seats in the pack's colours. */
function starTheme(pack: StarPack, base: StadiumTheme): StadiumTheme {
  const [a, b] = pack.colors;
  return { ...base, id: `star_${pack.id}`, seats: { ...base.seats, steps: [a, b], band: "#E3B23C" }, accent: "#E3B23C" };
}

/** Every home stadium a player can equip, as its 3D theme. */
export const HOME_THEMES: Record<HomeStadiumId, StadiumTheme> = {
  ...THEMES, road: ROAD_THEME,
  ...Object.fromEntries(STAR_PACKS.map((pack) => [`star_${pack.id}`, starTheme(pack, THEMES[pack.ground as StadiumId])])),
};
