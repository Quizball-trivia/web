"use client";

import { useState, type ReactNode } from "react";

import { useLocale } from "@/contexts/LocaleContext";
import type { MessageKey } from "@/lib/i18n/messages";
import { cn } from "@/lib/utils";
import { useRealMoneyShop } from "./coins/CoinsSection";
import { jerseyKind, type JerseyKind } from "./jerseyKind";
import { useStoreSearchQuery } from "./search/StoreSearchProvider";

type Filter = "all" | JerseyKind;
const FILTERS: readonly { id: Filter; label: MessageKey }[] = [
  { id: "all", label: "store.filter.all" }, { id: "clubs", label: "store.filter.clubs" }, { id: "countries", label: "store.filter.countries" }, { id: "other", label: "store.filter.other" },
];

/** The jerseys with whose they are to narrow them by; the player's own club and country come first. A search narrows them itself. */
export function JerseyShelf({ cards, className }: { cards: readonly { id: string; card: ReactNode }[]; className: string }) {
  const { t } = useLocale();
  const searching = Boolean(useStoreSearchQuery()?.applied);
  const shop = useRealMoneyShop();
  const [filter, setFilter] = useState<Filter>("all");
  const kit = shop?.chests.find((chest) => chest.fanKit)?.fanKit;
  const mine = kit && (kit.club || kit.country) ? kit.shirts.flatMap((shirt) => shirt.options.map(({ line }) => line.itemId)) : [];
  const first = cards.filter(({ id }) => mine.includes(id));
  const shown = [...first, ...cards.filter((card) => !first.includes(card))];
  const on = (id: string) => searching || filter === "all" || jerseyKind(id) === filter;
  return (
    <>
      {!searching && (
        <div className="-mt-2 mb-4 flex flex-wrap gap-1.5" role="group" aria-label={t("store.filter.label")}>
          {FILTERS.map(({ id, label }) => (
            <button key={id} type="button" aria-pressed={filter === id} onClick={() => setFilter(id)} data-jersey-filter={id}
              className={cn("min-h-9 rounded-full px-3.5 font-poppins text-[13px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white", filter === id ? "bg-white text-black" : "bg-white/10 text-white hover:bg-white/20")}>
              {t(label)}
            </button>
          ))}
        </div>
      )}
      <div className={className}>{shown.map(({ id, card }) => <div key={id} className="contents">{on(id) ? card : null}</div>)}</div>
    </>
  );
}
