import type { AvatarPart } from "./parts";
import { avatarAssetUrl } from "./assetUrl";
import { SEASON_3_ENABLED } from "@/lib/config";
import { STAR_BOOTS } from "@/features/star-packs/parts";
import { teamKit } from "./teamKits";

/**
 * Shorts, socks and boots: coloured into the full-body figure (AvatarFigure.tsx),
 * so a new colourway is a palette entry, not a new image. Only the full-body
 * views show them; small avatars stay waist-up.
 */
export const KIT_SLOTS = ["shorts", "socks", "boots"] as const;

/**
 * Season 3 only. The backend must accept these slots and sell the products
 * first: its avatar schema is strict, so a look with shorts is refused
 * otherwise. The local store preview (/dev/store-examples) shows the kit
 * regardless.
 */
export const AVATAR_KIT_ENABLED = SEASON_3_ENABLED;
export type KitSlot = (typeof KIT_SLOTS)[number];

export interface KitColors {
  main: string;
  /** Shorts hem, sock cuff, boot side design. */
  trim: string;
  /** Boot sole and studs, or the second hoop colour on socks. */
  detail?: string;
  pattern?: "plain" | "hoops";
  /** Boots only: the side design drawn in `trim` (fading to `trimTo` at the toe). */
  design?: BootDesign;
  trimTo?: string;
  /** Boots only: the upper fades from `main` at the heel to this at the toe. */
  fadeTo?: string;
  heel?: string;
  /** "none" for laceless boots. */
  laces?: string;
  /** Boots only: a knit sock-like ankle collar in this colour (modern speed boots). */
  collar?: string;
  /** Boots only: a big fold-over tongue in this colour, over the laces. */
  tongue?: string;
}

/**
 * Plain shapes, no maker marks: two slashes, a side flash, a wide side panel, a two-tone toe, or a
 * two-tone lower half.
 */
export type BootDesign = "slashes" | "flash" | "wide" | "toe" | "lower";

type KitPart = AvatarPart & { slot: KitSlot; kit: KitColors };

const kitPart = (
  slot: KitSlot,
  id: string,
  name: string,
  kit: KitColors,
  price?: number,
  art?: string,
): KitPart => ({
  id,
  slot,
  name,
  asset: "",
  // Coloured into the full-body figure, not overlaid, so no overlay position.
  position: { top: 0, left: 0, width: 0 },
  kit,
  ...(art ? { art: avatarAssetUrl(art) } : {}),
  ...(price ? { priceCoins: price, productSlug: `avatar_${id}` } : { free: true }),
});

// "Team" shorts and socks take their colours from the shirt being worn.
const TEAM_PLACEHOLDER: KitColors = { main: "transparent", trim: "transparent" };

export const SHORTS_PARTS: KitPart[] = [
  kitPart("shorts", "shorts_team", "Team Shorts", TEAM_PLACEHOLDER),
  kitPart("shorts", "shorts_navy", "Navy Shorts", { main: "#1d3b8f", trim: "#f4c64e" }),
  kitPart("shorts", "shorts_white", "White Shorts", { main: "#f3f5f8", trim: "#2244c8" }),
  kitPart("shorts", "shorts_black", "Black Shorts", { main: "#1c1c22", trim: "#ffffff" }),
  kitPart("shorts", "shorts_red", "Red Shorts", { main: "#c8202f", trim: "#ffffff" }, 1500),
  kitPart("shorts", "shorts_royal", "Royal Blue Shorts", { main: "#2244c8", trim: "#ffffff" }, 1500),
  kitPart("shorts", "shorts_green", "Green Shorts", { main: "#1f8a3a", trim: "#ffffff" }, 1500),
  kitPart("shorts", "shorts_sky", "Sky Blue Shorts", { main: "#6cb4ee", trim: "#1d3b8f" }, 1500),
  kitPart("shorts", "shorts_claret", "Claret Shorts", { main: "#7a1f3d", trim: "#9fd3f2" }, 1500),
];

export const SOCKS_PARTS: KitPart[] = [
  kitPart("socks", "socks_team", "Team Socks", TEAM_PLACEHOLDER),
  kitPart("socks", "socks_white", "White Socks", { main: "#f3f5f8", trim: "#d9dee6" }),
  kitPart("socks", "socks_navy", "Navy Socks", { main: "#1d3b8f", trim: "#f4c64e" }),
  kitPart("socks", "socks_black", "Black Socks", { main: "#1c1c22", trim: "#3a3a44" }),
  kitPart("socks", "socks_red", "Red Socks", { main: "#c8202f", trim: "#ffffff" }, 1500),
  kitPart("socks", "socks_blue", "Blue Socks", { main: "#2244c8", trim: "#ffffff" }, 1500),
  kitPart("socks", "socks_yellow", "Yellow Socks", { main: "#f4c64e", trim: "#1d3b8f" }, 1500),
  kitPart("socks", "socks_green", "Green Socks", { main: "#1f8a3a", trim: "#ffffff" }, 1500),
  kitPart("socks", "socks_hoops_red", "Red Hoop Socks", { main: "#c8202f", trim: "#ffffff", detail: "#ffffff", pattern: "hoops" }, 2000),
  // Earned, never sold (the price is only the product's value): season-colour hoops, and gold for the Iconic month.
  kitPart("socks", "socks_matchday", "Matchday Socks", { main: "#5b2ccf", trim: "#ffffff", detail: "#19c3a6", pattern: "hoops" }, 5000),
  kitPart("socks", "socks_ever_present_s3", "Ever Present Socks · S3", { main: "#d4af37", trim: "#0b1830", detail: "#0b1830", pattern: "hoops" }, 8000),
];

export const BOOTS_PARTS: KitPart[] = [
  kitPart("boots", "boots_black", "Black Boots", { main: "#1c1c22", trim: "#5c5c68", detail: "#f4c64e", design: "slashes" }),
  kitPart("boots", "boots_black_gold", "Black & Gold Boots", { main: "#1c1c22", trim: "#f4c64e", detail: "#f4c64e", design: "slashes", laces: "#f4c64e" }, 2000),
  kitPart("boots", "boots_white", "White Boots", { main: "#f3f5f8", trim: "#1c1c22", detail: "#d5dae3", design: "slashes" }, 2500),
  kitPart("boots", "boots_red", "Red Boots", { main: "#d62a1e", trim: "#ffffff", detail: "#ffffff", design: "flash" }, 2000),
  kitPart("boots", "boots_neon", "Neon Boots", { main: "#7ee03a", trim: "#1c1c22", detail: "#1c1c22", design: "flash" }, 2500),
  kitPart("boots", "boots_orange", "Orange Boots", { main: "#ff6a1a", trim: "#1c1c22", detail: "#1c1c22", design: "toe" }, 2500),
  kitPart("boots", "boots_pink", "Pink Boots", { main: "#ef5fa7", trim: "#ffffff", detail: "#ffffff", design: "flash" }, 2500),
  // Famous boots, by colourway only: the names nod to the moment, never to a maker or a player.
  kitPart("boots", "boots_third_star_70", "Third Star '70", { main: "#2a2a2e", trim: "#f2c230", detail: "#ffffff", design: "wide", laces: "#ffffff" }, 6000, "/assets/store/boots/boots_third_star_70.webp"),
  kitPart("boots", "boots_century_goal_86", "Century Goal '86", { main: "#2a2a2e", trim: "#ffffff", detail: "#ffffff", design: "wide", laces: "#ffffff" }, 6000, "/assets/store/boots/boots_century_goal_86.webp"),
  kitPart("boots", "boots_phenomenon_98", "Phenomenon '98", { main: "#c7c9cc", trim: "#1f4fd1", detail: "#1f4fd1", heel: "#f6d21c", design: "flash", laces: "#ffffff" }, 6000, "/assets/store/boots/boots_phenomenon_98.webp"),
  kitPart("boots", "boots_champagne_02", "Champagne '02", { main: "#efe6d6", trim: "#2a2a2e", detail: "#efe6d6", design: "slashes", laces: "#ffffff" }, 6000, "/assets/store/boots/boots_champagne_02.webp"),
  kitPart("boots", "boots_unbeaten_red_04", "Unbeaten Red '04", { main: "#8a1a2a", trim: "#ffffff", detail: "#5a0f1a", design: "flash", laces: "#ffffff" }, 6500, "/assets/store/boots/boots_unbeaten_red_04.webp"),
  kitPart("boots", "boots_white_magic_05", "White Magic '05", { main: "#ffffff", trim: "#e8b02a", detail: "#e8b02a", heel: "#e8b02a", design: "flash", laces: "#ffffff" }, 6500, "/assets/store/boots/boots_white_magic_05.webp"),
  kitPart("boots", "boots_golden_samba", "Golden Samba", { main: "#e8b02a", trim: "#ffffff", detail: "#ffffff", heel: "#ffffff", laces: "#ffffff" }, 8000, "/assets/store/boots/boots_golden_samba.webp"),
  kitPart("boots", "boots_golden_farewell_06", "Golden Farewell '06", { main: "#d9a63a", trim: "#ffffff", detail: "#d9a63a", design: "slashes", laces: "#ffffff" }, 8000, "/assets/store/boots/boots_golden_farewell_06.webp"),
  kitPart("boots", "boots_madrid_debut_09", "Madrid Debut '09", { main: "#2a2a2e", trim: "#e3141b", detail: "#e3141b", heel: "#e3141b", design: "wide", laces: "#3a3a40" }, 7000, "/assets/store/boots/boots_madrid_debut_09.webp"),
  kitPart("boots", "boots_teal_pride_18", "Teal Pride '18", { main: "#0f5f5f", fadeTo: "#13a3a0", trim: "#c9a24a", detail: "#3ad6cf", design: "flash", laces: "#ffffff", collar: "#2a2a2e" }, 8000, "/assets/store/boots/boots_teal_pride_18.webp"),
  kitPart("boots", "boots_mint_record_18", "Mint Record '18", { main: "#5feed6", trim: "#232a7a", detail: "#5feed6", heel: "#232a7a", design: "slashes", laces: "none", collar: "#232a7a" }, 7000, "/assets/store/boots/boots_mint_record_18.webp"),
  kitPart("boots", "boots_golden_night_22", "Golden Night '22", { main: "#d9bf5c", trim: "#ffffff", detail: "#e8b81a", heel: "#1a7fd0", design: "slashes", laces: "#ffffff" }, 9000, "/assets/store/boots/boots_golden_night_22.webp"),
  kitPart("boots", "boots_copper_hat_trick_22", "Copper Hat-Trick '22", { main: "#cf7c5c", trim: "#e2e2e6", detail: "#e88a6a", design: "flash", laces: "#ffffff", collar: "#4a2848" }, 9000, "/assets/store/boots/boots_copper_hat_trick_22.webp"),
  kitPart("boots", "boots_coral_dream_22", "Coral Dream '22", { main: "#f46244", trim: "#d4b874", detail: "#c8a85c", heel: "#d4b874", design: "lower", laces: "#ffffff" }, 7500, "/assets/store/boots/boots_coral_dream_22.webp"),
  kitPart("boots", "boots_treble_volt_23", "Treble Volt '23", { main: "#e4f86a", trim: "#1a1a1a", detail: "#d4f45a", heel: "#ffcc00", design: "flash", laces: "#ffffff" }, 8000, "/assets/store/boots/boots_treble_volt_23.webp"),
  kitPart("boots", "boots_golden_year_24", "Golden Year '24", { main: "#2a2a2e", trim: "#d9a63a", detail: "#d9a63a", heel: "#d9a63a", design: "slashes", laces: "#2a2a2e" }, 8000, "/assets/store/boots/boots_golden_year_24.webp"),
  kitPart("boots", "boots_teen_pink_24", "Teen Pink '24", { main: "#ffa6c8", fadeTo: "#d8b4f0", trim: "#ef5f9e", detail: "#ffa6c8", heel: "#ef5f9e", design: "slashes", laces: "none", collar: "#e2d4f4" }, 8500, "/assets/store/boots/boots_teen_pink_24.webp"),
  kitPart("boots", "boots_kite_flyer_25", "Kite Flyer '25", { main: "#2a2a2e", trim: "#ff6a7d", trimTo: "#ffd400", detail: "#ffc6d8", heel: "#ff6a7d", design: "wide", laces: "#2a2a2e" }, 8500, "/assets/store/boots/boots_kite_flyer_25.webp"),
];

export const KIT_PARTS: KitPart[] = [...SHORTS_PARTS, ...SOCKS_PARTS, ...BOOTS_PARTS];

/** What the store sells, famous boots first: they are the headline kit items. */
export const KIT_STORE_PARTS: KitPart[] = [
  ...BOOTS_PARTS.filter((p) => p.art),
  ...BOOTS_PARTS.filter((p) => !p.art),
  ...SHORTS_PARTS,
  ...SOCKS_PARTS,
].filter((p) => !p.free);

/** What a bare full-body avatar wears: team shorts and socks, black boots. */
export const DEFAULT_KIT: Record<KitSlot, KitPart> = {
  shorts: SHORTS_PARTS[0],
  socks: SOCKS_PARTS[0],
  boots: BOOTS_PARTS[0],
};

export function isKitSlot(slot: string): slot is KitSlot {
  return (KIT_SLOTS as readonly string[]).includes(slot);
}

export const isTeamKit = (id: string) => id === "shorts_team" || id === "socks_team";

export function kitColors(slot: KitSlot, id: string | null | undefined, jerseyId?: string | null): KitColors {
  const star = slot === "boots" && id ? STAR_BOOTS[id] : undefined;
  if (star) return star;
  const part = KIT_PARTS.find((p) => p.slot === slot && p.id === id) ?? DEFAULT_KIT[slot];
  if (slot === "boots" || !isTeamKit(part.id)) return part.kit;
  return teamKit(jerseyId)[slot];
}
