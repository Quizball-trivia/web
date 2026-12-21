import type { MessageKey } from "@/lib/i18n/messages";
import type { EarnItem } from "./api";

/** One short line per badge path: how to get it. */
const BADGE_LINE: Record<string, MessageKey> = {
  all_rounder: "store.earn.allRounder",
  on_fire: "store.earn.onFire",
  perfect_match: "store.earn.perfectMatch",
  comeback: "store.earn.comeback",
  cabinet: "store.earn.cabinet",
  ever_present: "store.earn.everPresent",
  mastery: "store.earn.mastery",
  top_fan: "store.earn.topFan",
};

/** How an earn-only item is earned, in one short line (the profile Collection shows it). */
export function earnLine(item: Pick<EarnItem, "path" | "buyVia">, t: (key: MessageKey, params?: Record<string, string | number>) => string): string {
  const n = item.path.target ?? 0;
  if (item.path.source === "road") return t(item.buyVia === "season_set" ? "store.earn.seasonSetOrRoad" : "store.earn.road", { n });
  if (item.path.source === "badge" && item.path.badge && BADGE_LINE[item.path.badge]) return t(BADGE_LINE[item.path.badge], { n });
  if (item.path.source === "ranked_wins") return t("store.earn.rankedWins", { n });
  return t("store.earn.generic");
}
