import type { Crate, CrateItem, CrateRarity } from "./crates.api";

export const RARITY_COLOR: Record<CrateRarity, string> = { common: "#AEB7C2", rare: "#7FB0FF", epic: "#C792FF", legendary: "#FFD23F" };
/** Rarest first, the order the odds are listed in. */
export const RARITIES: readonly CrateRarity[] = ["legendary", "epic", "rare", "common"];
export const CRATE_BAND: Record<string, string> = { kickoff: "#AEB7C2", derby: "#7FB0FF", final: "#FFE500" };

/** The secret legendary tier's tile (CS2's "rare special item"). */
export const SPECIAL = "special" as const;
export type ReelTile = CrateItem | typeof SPECIAL;

/**
 * A filler tile for the reel, drawn at the crate's published chances (no planted near-misses); the secret tier shows
 * as its ★ tile. Only for the picture: the server already drew the real prize.
 */
export function fillerItem(crate: Crate, rand: () => number = Math.random): ReelTile | null {
  const special = crate.special?.chance ?? 0;
  let x = rand() * (crate.items.reduce((s, i) => s + i.chance, 0) + special);
  if (x < special) return SPECIAL;
  x -= special;
  for (const item of crate.items) {
    x -= item.chance;
    if (x < 0) return item;
  }
  return crate.items[crate.items.length - 1] ?? null;
}
