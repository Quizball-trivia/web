"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import { useLocale } from "@/contexts/LocaleContext";
import { CoinsSection } from "@/features/store/coins/CoinsSection";
import { SEARCH_DEBOUNCE_MS, StoreSearchBar, useStoreSections, type StoreSearchBarHandle } from "./StoreSearchBar";
import { useStoreSearchQuery } from "./StoreSearchProvider";

/** The search bar and "nothing found": they follow every query, the store's sections don't re-render. */
export function StoreSearchHeader({ root, chips = true }: { root: HTMLElement | null; chips?: boolean }) {
  const { t } = useLocale();
  const search = useStoreSearchQuery();
  const hits = search?.hits ?? null;
  const applied = search?.applied ?? "";
  const searchBar = useRef<StoreSearchBarHandle>(null);
  const presentSections = useStoreSections(root, hits);
  // No hits at all: nothing found at once. Hits that render nothing (off sale, or a catalogue still loading) count as
  // nothing found only once the page has had a moment to show them.
  const [renderedNothingFor, setRenderedNothingFor] = useState<string | null>(null);
  const rendersNothing = Boolean(hits && hits.size > 0 && presentSections.length === 0);
  useEffect(() => {
    if (!rendersNothing) return;
    const timer = window.setTimeout(() => setRenderedNothingFor(applied), 1200 + SEARCH_DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [rendersNothing, applied]);
  const nothingFound = Boolean(hits && (hits.size === 0 || (rendersNothing && renderedNothingFor === applied)));
  // "Can afford" with nothing within the coins: one line where the sections were (Coins stays below, the chip above).
  const affordEmpty = Boolean(search && search.afford !== null && !hits && presentSections.every((id) => id === "coins"));
  if (!search) return null;

  return (
    <>
      <StoreSearchBar ref={searchBar} root={root} sections={presentSections} applied={applied} onApply={search.setApplied} affordToggle={search.affordToggle} external={search.external} chips={chips} />
      {affordEmpty && (
        <p className="py-12 text-center font-poppins text-[15px] font-semibold text-white/70 sm:text-[17px]" data-store-afford-empty>{t("store.affordEmpty")}</p>
      )}
      {nothingFound && (
        <div className="flex flex-col items-center gap-4 py-16 text-center" data-store-search-empty>
          <p className="font-poppins text-[16px] font-semibold text-white/80 sm:text-[18px]">{t("store.search.noResults", { query: applied })}</p>
          <button
            type="button"
            onClick={() => searchBar.current?.clear()}
            className="h-10 rounded-full border border-white/20 px-5 font-poppins text-[13px] font-semibold uppercase tracking-wide text-white transition-colors hover:bg-white/[0.08] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-store-accent"
          >
            {t("store.search.clearShort")}
          </button>
        </div>
      )}
    </>
  );
}

/** Coins: their catalogue steps aside while searching (re-rendered only when that changes, not per query). */
export function SearchAwareCoins() {
  const searching = Boolean(useStoreSearchQuery()?.applied);
  return useMemo(() => <CoinsSection catalogueHidden={searching} />, [searching]);
}
