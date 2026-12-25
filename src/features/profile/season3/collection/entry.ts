import type { FlairCopy } from "@/features/flair/copy";
import { badgeView, titleView } from "@/features/flair/display";
import { SEASON_ROAD_ENABLED, seasonRoadHref } from "@/features/season-road/flag";
import { earnLine } from "@/features/store/earn/earnLine";
import type { EarnItem } from "@/features/store/earn/api";
import { momentOf, isToxicGoal } from "@/features/store/toxic/catalog";
import type { MessageKey } from "@/lib/i18n/messages";
import type { CollectionEntry } from "./api";

type T = (key: MessageKey, params?: Record<string, string | number>) => string;

export function entryName(entry: CollectionEntry, copy: FlairCopy, locale: string): string {
  if (entry.kind === "title" && entry.title) return titleView(entry.title, copy, locale).text;
  if (entry.kind === "badge" && entry.badge) return badgeView(entry.badge, copy, locale)?.name ?? entry.badge.badge;
  return entry.name?.[locale] ?? entry.name?.en ?? entry.itemId ?? entry.key;
}

/** "5 own this" up to 20 owners, else the share (earned items only). */
export function ownedLine(entry: CollectionEntry, t: T, locale: string): string | null {
  const share = entry.ownedShare;
  if (!share || share.owners <= 0) return null;
  if (share.owners <= 20) return t("profileCollection.collection.ownCount", { n: share.owners.toLocaleString(locale) });
  if (share.below) return t("profileCollection.collection.ownBelow");
  return t("profileCollection.collection.ownPct", { pct: share.pct.toLocaleString(locale) });
}

/** "No. 7 · S3" (open), "No. 7 of 13 · S3" (closed season), "No. 7" (no season). */
export function serialLine(entry: CollectionEntry, t: T, locale: string): string | null {
  const s = entry.serial;
  if (!s) return null;
  const no = s.no.toLocaleString(locale);
  if (s.season === null) return t("profileCollection.collection.serialPlain", { no });
  if (s.of !== null) return t("profileCollection.collection.serialOf", { no, of: s.of.toLocaleString(locale), season: s.season });
  return t("profileCollection.collection.serial", { no, season: s.season });
}

/** How to get it: the earn path, the store price, or "not on sale". */
export function howLine(entry: CollectionEntry, t: T, locale: string): string {
  if (entry.kind === "title") return t("profileCollection.collection.titleHow");
  if (entry.kind === "badge") return t("profileCollection.collection.badgeHow");
  const path = entry.path;
  if (path?.source === "season_tier") return t("profileCollection.collection.seasonTier");
  if (path?.source === "event") return t("profileCollection.collection.eventPodium");
  // Season Road off (lib/config): its items are not offered anywhere (the server lists only the ones already held).
  if (path?.source === "road" && !SEASON_ROAD_ENABLED) return t("profileCollection.collection.offSale");
  if (path && (path.source === "badge" || path.source === "road" || path.source === "ranked_wins")) {
    return earnLine({ path: { ...path, source: path.source } } as unknown as EarnItem, t);
  }
  if (entry.price) return t("profileCollection.collection.inStore", { price: entry.price.toLocaleString(locale) });
  return t("profileCollection.collection.offSale");
}

const STORE_SECTION: Partial<Record<CollectionEntry["slot"], string>> = {
  frame: "frames",
  jersey: "jerseys",
  kit: "kit",
  ball: "balls",
  celebration: "celebrations",
  card_animation: "card-animations",
  tifo: "tifos",
  stadium: "stadiums",
};
const STYLE_SECTION: Readonly<Record<string, string>> = { hair: "hair", glasses: "glasses", facialHair: "facialHair", headwear: "headwear", earwear: "accessories" };

/** Where "Get it" goes: the store slot while it's on sale, the Season Road for Road items, the badge cabinet. */
export function getItHref(entry: CollectionEntry): string | null {
  if (entry.kind !== "item") return "/badges";
  if (entry.path?.source === "ranked_wins") return "/play";
  if (entry.path?.source === "road") return SEASON_ROAD_ENABLED ? seasonRoadHref(entry.path.level) : null;
  if (entry.path?.source === "badge") return "/badges";
  if (!entry.price) return null;
  if (entry.itemId && entry.slot === "celebration" && isToxicGoal(entry.itemId)) return "/store#toxic-goals";
  if (entry.itemId && momentOf(entry.itemId)) return "/store#toxic-moments";
  const section = entry.slot === "style" ? STYLE_SECTION[entry.part ?? ""] : STORE_SECTION[entry.slot];
  return section ? `/store#${section}` : "/store";
}
