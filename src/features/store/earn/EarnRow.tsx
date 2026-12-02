"use client";

import Link from "next/link";
import type { ReactNode } from "react";

import { useLocale } from "@/contexts/LocaleContext";
import type { MessageKey } from "@/lib/i18n/messages";
import { cn } from "@/lib/utils";
import { RarityDot } from "../rarity";
import { SearchGroup, SearchItem, useAffordFilterOn } from "../search/StoreSearchProvider";
import { EARN_SECTION, earnSearchKey } from "../search/storeSearch";
import { SEASON_ROAD_ENABLED, seasonRoadHref } from "@/features/season-road/flag";
import { earnSlotOf, useEarnItems, type EarnItem, type EarnSlot } from "./api";

const H = { fontFamily: "'Poppins', sans-serif", fontWeight: 600, letterSpacing: "0", lineHeight: 1 } as const;


/** One short line: how to get it. */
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

export function earnLine(item: EarnItem, t: (key: MessageKey, params?: Record<string, string | number>) => string): string {
  const n = item.path.target ?? 0;
  if (item.path.source === "road") return t(item.buyVia === "season_set" ? "store.earn.seasonSetOrRoad" : "store.earn.road", { n });
  if (item.path.source === "badge" && item.path.badge && BADGE_LINE[item.path.badge]) return t(BADGE_LINE[item.path.badge], { n });
  if (item.path.source === "ranked_wins") return t("store.earn.rankedWins", { n });
  return t("store.earn.generic");
}

/**
 * The last row of a store slot: what can only be earned there (never bought), with how, your progress and how many
 * players own it. Owned ones aren't repeated here (they sit in the slot's grid). `art` draws an item; `onOpenRoad`
 * opens the Season Road for its items (else a link to that Road level).
 */
export function EarnRow({ slot, art, onOpenRoad, className }: {
  slot: EarnSlot;
  art: (item: EarnItem) => ReactNode;
  onOpenRoad?: (item: EarnItem) => void;
  className?: string;
}) {
  const { t, locale } = useLocale();
  const items = useEarnItems().filter((item) => earnSlotOf(item) === slot && !item.owned);
  // Not for sale: steps aside while the store shows only what the coins can buy.
  const affordOnly = useAffordFilterOn();
  if (items.length === 0) return null;
  // Searched like the sold cards: each card under its own indexed key; the row hides when none of them matches.
  const section = EARN_SECTION[slot];
  return (
    <SearchGroup section={section} keys={items.map(earnSearchKey)}>
    <section className={cn("mt-8", className)} hidden={affordOnly} data-earn-row={slot} aria-label={t("store.earn.title")}>
      <h4 className="mb-3 text-[15px] uppercase text-white/85 sm:text-[18px]" style={H}>{t("store.earn.title")}</h4>
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
        {items.map((item) => {
          const name = item.name[locale] ?? item.name.en ?? item.slug;
          // A link only where the Road exists in this build (else its page is a 404): the line alone otherwise.
          const road = item.path.source === "road" && SEASON_ROAD_ENABLED;
          const share = item.ownedShare;
          return (
            <SearchItem key={item.slug} section={section} itemKey={earnSearchKey(item)} price={null}>
            <div className="relative flex min-h-[196px] flex-col rounded-[16px] border-2 border-dashed border-white/15 bg-[#0B1619] px-2.5 py-3 sm:min-h-[236px] sm:rounded-[20px] sm:px-4 sm:py-4" data-earn-item={item.slug}>
              <RarityDot rarity={item.rarity} label={item.rarity ? t(`store.rarity.${item.rarity}` as MessageKey) : undefined} />
              <div className="line-clamp-2 min-h-[2.3em] px-2.5 text-center text-[11px] uppercase leading-[1.15] text-white sm:text-[15px]" style={H}>{name}</div>
              <div className="flex min-h-0 flex-1 items-center justify-center py-1.5 opacity-90">{art(item)}</div>
              <div className="text-center text-[10px] font-semibold leading-snug text-white/70 sm:text-[12px]" data-earn-line>
                {road ? (
                  <Link href={seasonRoadHref(item.path.level)} onClick={onOpenRoad ? (e) => { e.preventDefault(); onOpenRoad(item); } : undefined} className="underline decoration-white/30 underline-offset-2 hover:text-white">
                    {earnLine(item, t)}
                  </Link>
                ) : earnLine(item, t)}
              </div>
              {item.progress && (
                <div className="mt-2 flex items-center gap-2" data-earn-progress>
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10">
                    <div className="h-full rounded-full bg-white/70" style={{ width: `${Math.min(100, (100 * item.progress.current) / item.progress.target)}%` }} />
                  </div>
                  <span className="text-[10px] font-bold tabular-nums text-white/70 sm:text-[11px]">{item.progress.current.toLocaleString(locale)}/{item.progress.target.toLocaleString(locale)}</span>
                </div>
              )}
              {share && (
                <div className="mt-1.5 text-center text-[10px] font-semibold text-white/45 sm:text-[11px]" data-earn-share>
                  {share.below ? t("store.earn.shareBelow") : t("store.earn.share", { pct: share.pct.toLocaleString(locale) })}
                </div>
              )}
            </div>
            </SearchItem>
          );
        })}
      </div>
    </section>
    </SearchGroup>
  );
}
