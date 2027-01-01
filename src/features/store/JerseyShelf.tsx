"use client";

import { useState, type ReactNode } from "react";

import { useLocale } from "@/contexts/LocaleContext";
import type { MessageKey } from "@/lib/i18n/messages";
import { fanOrder, useFan, whoseIs } from "@/lib/fanOrder";
import { cn } from "@/lib/utils";
import { jerseyKind, type JerseyKind } from "./jerseyKind";
import { ownerOfJersey } from "./shirts/shirts";
import { useStoreSearchQuery } from "./search/StoreSearchProvider";

type Filter = "all" | JerseyKind;
const FILTERS: readonly { id: Filter; label: MessageKey }[] = [
  { id: "all", label: "store.filter.all" }, { id: "clubs", label: "store.filter.clubs" }, { id: "countries", label: "store.filter.countries" }, { id: "other", label: "store.filter.other" },
];

/** The jerseys with whose they are to narrow them by; the player's own club, their country and its clubs come first. A search narrows them itself. */
export function JerseyShelf({ cards, className }: { cards: readonly { id: string; card: ReactNode }[]; className: string }) {
  const { t } = useLocale();
  const searching = Boolean(useStoreSearchQuery()?.applied);
  const fan = useFan();
  const [filter, setFilter] = useState<Filter>("all");
  const shown = fanOrder(cards, fan, ({ id }) => whoseIs(fan, ownerOfJersey(id) ?? {}));
  const on = (id: string) => searching || filter === "all" || jerseyKind(id) === filter;
  return (
    <>
      {!searching && (
        <div className="-mt-2 mb-4 flex flex-wrap gap-1.5" role="group" aria-label={t("store.filter.label")}>
          {FILTERS.map(({ id, label }) => (
            <button key={id} type="button" aria-pressed={filter === id} onClick={() => setFilter(id)} data-jersey-filter={id}
              className={cn("min-h-9 rounded-full px-3.5 font-poppins text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white", filter === id ? "bg-white text-black" : "bg-line/50 text-white hover:bg-line/80")}>
              {t(label)}
            </button>
          ))}
        </div>
      )}
      <div className={className}>{shown.map(({ id, card }) => <div key={id} className="contents">{on(id) ? card : null}</div>)}</div>
    </>
  );
}
