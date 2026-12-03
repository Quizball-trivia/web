import { TIERS } from "@/features/flair/catalog";
import type { CollectionEntry, CollectionSlot } from "@/features/profile/season3/collection/api";
import type { Progress } from "@/features/profile/season3/collection/progress";
import { RARITY_DOT } from "@/features/store/rarity";

/**
 * Dev prototype (changelog 4b29): the same Collection data, laid out five ways for the owner to pick one. Every option
 * reads `Collectible`s: a collection entry plus how it is earned (one of the seven source families of
 * docs/season3/COLLECTIBLES-EARN-SYSTEM.md §1), where it sits on that path and the viewer's progress.
 */

export type Family = "road" | "signature" | "mastery" | "goat" | "topfan" | "streak" | "league" | "feats";
export const FAMILY_ORDER: readonly Family[] = ["road", "signature", "mastery", "goat", "topfan", "streak", "league", "feats"];

/** Prototype English (dev page only). */
export const FAMILY: Record<Family, { name: string; line: string; color: string }> = {
  road: { name: "Season Pass", line: "Level up the Season Pass", color: "#FFE500" },
  signature: { name: "Game signatures", line: "Win a game again and again", color: "#5AA9FF" },
  mastery: { name: "Mastery", line: "Play a game on many days", color: "#4CC38A" },
  goat: { name: "GOAT", line: "Finish the season high", color: "#E9C85B" },
  topfan: { name: "Top Fan", line: "Be your club's top fan", color: "#FF6B6B" },
  streak: { name: "Streaks", line: "Show up day after day", color: "#FF8A3D" },
  league: { name: "Weekend League", line: "Finish on the podium", color: "#5EC8D8" },
  feats: { name: "Feats", line: "Feats and sets", color: "#B58CFF" },
};

export interface Collectible {
  key: string;
  entry: CollectionEntry;
  slot: CollectionSlot;
  owned: boolean;
  family: Family;
  /** Order on its path (level, wins, tier, target). */
  step: number;
  /** Short label of that step: "L40", "100 wins", "Captain", "No.1". */
  stepLabel: string;
  progress: Progress | null;
  /** 1 owned, else the share done (0 when nothing counts yet). */
  ratio: number;
  iconic: boolean;
  name: string;
}

const BADGE_FAMILY: Readonly<Record<string, Family>> = {
  mastery: "mastery",
  utility_player: "mastery",
  specialist: "mastery",
  professor: "mastery",
  signature: "signature",
  top_fan: "topfan",
  on_fire: "streak",
  ever_present: "streak",
  winning_streak: "streak",
  title_contender: "goat",
  promoted: "goat",
};

export function familyOf(e: CollectionEntry): Family {
  const p = e.path;
  if (p?.source === "road") return "road";
  if (p?.source === "ranked_wins") return "signature";
  if (p?.source === "season_tier") return "goat";
  if (p?.source === "event") return p.event === "season_board" ? "goat" : p.event === "weekend_league" ? "league" : "feats";
  const badge = p?.source === "badge" ? p.badge : e.badge?.badge;
  if (badge && BADGE_FAMILY[badge]) return BADGE_FAMILY[badge]!;
  const fam = e.badge?.family;
  if (fam === "streak") return "streak";
  if (fam === "topfan") return "topfan";
  return "feats";
}

const GRADE = ["", "Bronze", "Silver", "Gold", "Hall"];
const tierIndex = (tier: string) => TIERS.findIndex((t) => t.toLowerCase().replace(/[^a-z0-9]+/g, "_") === tier);
const tierName = (tier: string) => TIERS[tierIndex(tier)] ?? tier;

export function stepOf(e: CollectionEntry): { step: number; label: string } {
  const p = e.path;
  if (p?.source === "road") return { step: p.level ?? 0, label: `L${p.level ?? "?"}` };
  if (p?.source === "ranked_wins") return { step: p.wins ?? 0, label: `${p.wins ?? "?"} wins` };
  if (p?.source === "season_tier") return { step: tierIndex(p.tier ?? ""), label: tierName(p.tier ?? "") };
  if (p?.source === "event") return { step: 10 - (p.place ?? 9), label: p.event === "season_board" ? "No.1" : `#${p.place ?? "?"}` };
  if (p?.source === "badge") {
    if (p.target && p.target > 1) return { step: p.target, label: `${p.target}` };
    return { step: p.target ?? p.grade ?? 0, label: GRADE[p.grade ?? 0] || "Feat" };
  }
  if (e.badge) return { step: e.badge.grade, label: GRADE[e.badge.grade] || "Feat" };
  return { step: 0, label: "" };
}

export function toCollectible(entry: CollectionEntry, progress: Progress | null, name: string): Collectible {
  const { step, label } = stepOf(entry);
  return {
    key: entry.key,
    entry,
    slot: entry.slot,
    owned: entry.owned,
    family: familyOf(entry),
    step,
    stepLabel: label,
    progress: entry.owned ? null : progress,
    ratio: entry.owned ? 1 : progress && progress.target > 0 ? Math.min(1, progress.value / progress.target) : 0,
    iconic: entry.rarity === "iconic",
    name,
  };
}

/** Item slots in display order (honours last). */
export const ITEM_SLOTS: readonly CollectionSlot[] = ["frame", "jersey", "kit", "ball", "celebration", "card_animation", "tifo", "stadium", "style"];
export const HONOUR_SLOTS: readonly CollectionSlot[] = ["title", "badge"];

export const SLOT_NAME: Record<CollectionSlot, string> = {
  frame: "Frames",
  jersey: "Jerseys",
  kit: "Kit",
  ball: "Balls",
  celebration: "Celebrations",
  card_animation: "Card moves",
  tifo: "Tifos",
  stadium: "Stadiums",
  title: "Titles",
  badge: "Badges",
  style: "Style",
};

export const rarityColor = (r: CollectionEntry["rarity"]): string => (r && r !== "starter" ? RARITY_DOT[r] : "#9AA4B2");
export const RARITY_RANK: Record<string, number> = { iconic: 5, legendary: 4, epic: 3, rare: 2, common: 1, starter: 0 };
export const rarityRank = (r: CollectionEntry["rarity"]) => RARITY_RANK[r ?? "starter"] ?? 0;

/** Earned first (rarest first), then closest to earning. */
export function byClosest(a: Collectible, b: Collectible): number {
  if (a.owned !== b.owned) return a.owned ? -1 : 1;
  if (a.owned) return rarityRank(b.entry.rarity) - rarityRank(a.entry.rarity);
  return b.ratio - a.ratio || a.step - b.step;
}

export const bySlot = (items: readonly Collectible[], slot: CollectionSlot) => items.filter((c) => c.slot === slot);
export const countOwned = (items: readonly Collectible[]) => items.reduce((n, c) => n + (c.owned ? 1 : 0), 0);

/** The few unearned items closest to done (something counted), then the easiest rarities. */
export function nextUp(items: readonly Collectible[], n: number): Collectible[] {
  return items
    .filter((c) => !c.owned && c.slot !== "badge")
    .sort((a, b) => b.ratio - a.ratio || rarityRank(a.entry.rarity) - rarityRank(b.entry.rarity))
    .slice(0, n);
}

export function rarestOwned(items: readonly Collectible[]): Collectible | null {
  const owned = items.filter((c) => c.owned && c.entry.kind === "item");
  owned.sort(byRarest);
  // Only medals or titles so far: the first one still leads.
  return owned[0] ?? items.find((c) => c.owned) ?? null;
}

const owners = (c: Collectible) => c.entry.ownedShare?.owners ?? Number.MAX_SAFE_INTEGER;
/** Rarest first: the tier, then the fewest owners. */
export const byRarest = (a: Collectible, b: Collectible) => rarityRank(b.entry.rarity) - rarityRank(a.entry.rarity) || owners(a) - owners(b);
