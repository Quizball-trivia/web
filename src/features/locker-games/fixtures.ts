/**
 * Invented people and numbers for the locker-games prototype. The repository is public: nothing here is a real player,
 * club, list or answer (the invented universe of features/playground/fixtures).
 */

import { PLAYERS } from "@/features/playground/fixtures/universe";
import type { AvatarCustomization } from "@/types/game";

export { PLAYERS };

export const YOU = {
  name: "You",
  look: { skin: "skin_male_white", jersey: "jersey_green", hair: "hair_boy_basic" } as AvatarCustomization,
  /** The owner's two colours (jersey / favourite club), which team tifos are played in. */
  colors: ["#1E9E4A", "#FFFFFF"] as [string, string],
};

export const RIVAL = {
  name: "Rival Inventado",
  look: { skin: "skin_male_dark", jersey: "jersey_red", hair: "hair_short_twists", shorts: "shorts_navy", socks: "socks_navy" } as AvatarCustomization,
  /** The rival's own items: what you see of theirs (a store ball, a plain tifo). */
  ball: "classicred",
  tifo: "torch-wave",
  colors: ["#C8102E", "#FFFFFF"] as [string, string],
};

export const THIRD = {
  name: "Lola Brisa",
  look: { skin: "skin_male_dark_alt", jersey: "jersey_blue", hair: "hair_boy_basic", shorts: "shorts_black", socks: "socks_black" } as AvatarCustomization,
};

/** An invented Tenable list (no real list is ever in code). */
export const TENABLE_LIST = { title: "Top 10 Liga Aurora appearances", asOf: "1 Oct 2026" };
export const TENABLE_ROWS = PLAYERS.slice(0, 10).map((name, i) => ({ rank: i + 1, name, detail: `${412 - i * 17} apps` }));

/** Invented darts visits: a named player is a dart, his number comes off 501. */
export const DARTS_VISITS = [
  { name: PLAYERS[3], value: 140, by: "you" as const },
  { name: PLAYERS[6], value: 95, by: "rival" as const },
  { name: PLAYERS[1], value: 44, by: "you" as const },
];

/** Invented nations for the race (the playground's invented pack uses three-letter codes like these). */
export const RACE_LANES = [
  { code: "AUR", name: "Aurora", color: "#FF9600", mine: true },
  { code: "BRI", name: "Brisa", color: "#1645FF", mine: false },
];

/** Invented auction lot. */
export const AUCTION_LOT = { position: "FWD", name: PLAYERS[9], price: 74 };
