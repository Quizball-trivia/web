import { FAN_TEAM_KITS } from "./fanJerseys";
import { STAR_TEAM_KITS } from "@/features/star-packs/parts";
import type { KitColors } from "./kit";

/** The shorts and socks each jersey is worn with; the free "Team" shorts and socks follow them. */
export interface TeamKit {
  shorts: KitColors;
  socks: KitColors;
}

const NAVY = "#172f6b";
const WHITE = "#f4f5f7";
const BLACK = "#1b1b20";

const kit = (main: string, trim: string): KitColors => ({ main, trim });

export const TEAM_KITS: Record<string, TeamKit> = {
  jersey_green: { shorts: kit(WHITE, "#3cb521"), socks: kit("#3cb521", WHITE) },
  jersey_blue: { shorts: kit(WHITE, "#2140c4"), socks: kit("#2140c4", WHITE) },
  jersey_yellow: { shorts: kit("#2aa52a", "#ffdf1a"), socks: kit("#ffdf1a", "#2aa52a") },
  jersey_red: { shorts: kit(WHITE, "#ff3d12"), socks: kit("#ff3d12", WHITE) },
  jersey_violet: { shorts: kit(WHITE, "#b10ee8"), socks: kit("#b10ee8", WHITE) },
  jersey_pink: { shorts: kit(WHITE, "#ef3fb5"), socks: kit("#ef3fb5", WHITE) },
  jersey_celtic: { shorts: kit(WHITE, "#137a43"), socks: kit(WHITE, "#137a43") },
  jersey_real: { shorts: kit(WHITE, "#7b2fd6"), socks: kit(WHITE, "#7b2fd6") },
  jersey_barcelona: { shorts: kit("#1f3a8a", "#c91d3a"), socks: kit("#1f3a8a", "#c91d3a") },
  jersey_milan: { shorts: kit(WHITE, BLACK), socks: kit(BLACK, "#d71920") },
  jersey_liverpool: { shorts: kit("#d6282f", WHITE), socks: kit("#d6282f", WHITE) },
  jersey_bayern: { shorts: kit("#dc0613", WHITE), socks: kit("#dc0613", WHITE) },
  jersey_psg_retro: { shorts: kit("#1d2a8a", "#d01f2f"), socks: kit("#1d2a8a", "#d01f2f") },
  jersey_argentina_retro: { shorts: kit(BLACK, WHITE), socks: kit(WHITE, "#5ea3e6") },
  jersey_brazil_retro: { shorts: kit("#2140c4", WHITE), socks: kit(WHITE, "#1f9d3a") },
  jersey_france_retro: { shorts: kit(WHITE, "#2440a0"), socks: kit("#d8202f", "#2440a0") },
  jersey_germany_retro: { shorts: kit(BLACK, WHITE), socks: kit(WHITE, BLACK) },
  jersey_netherlands_retro: { shorts: kit(WHITE, "#f26522"), socks: kit("#f26522", WHITE) },
  jersey_georgia_retro: { shorts: kit(WHITE, "#d8202f"), socks: kit(WHITE, "#d8202f") },
  jersey_man_united: { shorts: kit(WHITE, "#d9262a"), socks: kit(BLACK, "#d9262a") },
  jersey_arsenal: { shorts: kit(WHITE, "#c0001f"), socks: kit(WHITE, "#c0001f") },
  jersey_man_city: { shorts: kit(WHITE, "#64addf"), socks: kit("#64addf", "#6c1d2e") },
  jersey_newcastle: { shorts: kit(BLACK, WHITE), socks: kit(BLACK, WHITE) },
  jersey_dinamo_tbilisi: { shorts: kit(WHITE, "#3a62bd"), socks: kit("#3a62bd", WHITE) },
  jersey_dortmund: { shorts: kit(BLACK, "#ffdc00"), socks: kit("#ffdc00", BLACK) },
  jersey_italy_home: { shorts: kit(WHITE, "#1c2f80"), socks: kit("#1c2f80", "#e8b83a") },
  jersey_italy_away: { shorts: kit(WHITE, "#0b4fcc"), socks: kit("#0b4fcc", WHITE) },
  jersey_italy_third: { shorts: kit(WHITE, "#1155d6"), socks: kit("#1155d6", WHITE) },
  jersey_england_home: { shorts: kit(NAVY, WHITE), socks: kit(WHITE, NAVY) },
  jersey_england_away: { shorts: kit(NAVY, "#d8202f"), socks: kit(WHITE, "#d8202f") },
  jersey_atletico_madrid: { shorts: kit(NAVY, "#d8202f"), socks: kit("#d8202f", NAVY) },
  jersey_napoli: { shorts: kit(WHITE, "#12a4e0"), socks: kit("#12a4e0", WHITE) },
  jersey_inter: { shorts: kit(BLACK, "#0e4fbf"), socks: kit(BLACK, "#0e4fbf") },
  jersey_roma: { shorts: kit(WHITE, "#8b1218"), socks: kit("#8b1218", "#f2a20f") },
  jersey_juve: { shorts: kit(WHITE, BLACK), socks: kit(WHITE, BLACK) },
  jersey_ajax: { shorts: kit(WHITE, "#d2122e"), socks: kit(WHITE, "#d2122e") },
  jersey_mimino: { shorts: kit(BLACK, "#ffd400"), socks: kit(BLACK, "#ffd400") },
  jersey_chelsea: { shorts: kit("#0b47c4", WHITE), socks: kit(WHITE, "#0b47c4") },
  jersey_tottenham: { shorts: kit("#132257", WHITE), socks: kit(WHITE, "#132257") },
  jersey_benfica: { shorts: kit(WHITE, "#d71a28"), socks: kit("#d71a28", WHITE) },
  jersey_porto: { shorts: kit("#1450b8", WHITE), socks: kit("#1450b8", WHITE) },
  jersey_sporting: { shorts: kit(BLACK, WHITE), socks: kit(BLACK, "#1b7a3e") },
  jersey_marseille: { shorts: kit(WHITE, "#7cc4ef"), socks: kit(WHITE, "#7cc4ef") },
  jersey_galatasaray: { shorts: kit(WHITE, "#a3171f"), socks: kit("#a3171f", "#f5a300") },
  jersey_fenerbahce: { shorts: kit(WHITE, "#13235b"), socks: kit("#13235b", "#f5c500") },
  jersey_boca_juniors: { shorts: kit("#13348f", "#f5c500"), socks: kit("#13348f", "#f5c500") },
  jersey_river_plate: { shorts: kit(BLACK, WHITE), socks: kit(WHITE, "#d71920") },
  jersey_portugal: { shorts: kit("#0d7a3a", "#b4121b"), socks: kit("#b4121b", "#0d7a3a") },
  jersey_spain: { shorts: kit("#16246b", "#f5c500"), socks: kit("#16246b", "#c4121d") },
  jersey_croatia: { shorts: kit(WHITE, "#d71920"), socks: kit("#1f3fa0", WHITE) },
  jersey_japan: { shorts: kit(WHITE, "#0f45c4"), socks: kit("#0f45c4", WHITE) },
  jersey_morocco: { shorts: kit("#1b7a3e", "#b8152a"), socks: kit("#b8152a", "#1b7a3e") },
  jersey_nigeria: { shorts: kit("#0f8a46", WHITE), socks: kit("#0f8a46", WHITE) },
  jersey_mexico: { shorts: kit(WHITE, "#0e5e35"), socks: kit("#c4121d", WHITE) },
  jersey_uruguay: { shorts: kit(BLACK, "#6fb0ea"), socks: kit(BLACK, "#6fb0ea") },
  jersey_retro_keeper: { shorts: kit(BLACK, "#2ac4b4"), socks: kit("#5b2bb8", "#2ac4b4") },
  jersey_neon_training: { shorts: kit("#13235b", "#c6f51a"), socks: kit("#c6f51a", "#13235b") },
  jersey_street_football: { shorts: kit(BLACK, "#2a9d9a"), socks: kit("#2a2a30", "#2a9d9a") },
  jersey_gold_champion: { shorts: kit(BLACK, "#f5b80f"), socks: kit("#f5b80f", BLACK) },
  jersey_wl_retro_home: { shorts: kit(NAVY, "#ffd36b"), socks: kit("#9b1030", "#ffd36b") },
  jersey_wl_retro_away: { shorts: kit(NAVY, "#fbc52a"), socks: kit("#fbc52a", NAVY) },
  jersey_wl_retro_training: { shorts: kit("#10235e", "#f3e7c8"), socks: kit("#10235e", "#a0102e") },
  // The new and redrawn club and country shirts (these win over the lines above).
  ...FAN_TEAM_KITS,
  ...STAR_TEAM_KITS,
};

export const DEFAULT_TEAM_KIT = TEAM_KITS.jersey_green;

export function teamKit(jerseyId: string | null | undefined): TeamKit {
  return (jerseyId && TEAM_KITS[jerseyId]) || DEFAULT_TEAM_KIT;
}
