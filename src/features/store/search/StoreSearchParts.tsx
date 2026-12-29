"use client";

import { useEffect, useRef, useState } from "react";

import { useLocale } from "@/contexts/LocaleContext";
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
  if (!search) return null;

  return (
    <>
      <StoreSearchBar ref={searchBar} root={root} sections={presentSections} applied={applied} onApply={search.setApplied} external={search.external} chips={chips} />
      {nothingFound && (
        <div className="flex flex-col items-center gap-4 py-16 text-center" data-store-search-empty>
          <p className="font-poppins text-base font-semibold text-white/70 sm:text-xl">{t("store.search.noResults", { query: applied })}</p>
          <button
            type="button"
            onClick={() => searchBar.current?.clear()}
            className="h-10 rounded-full border border-line px-5 font-poppins text-sm font-semibold text-white transition-colors hover:bg-line/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            {t("store.search.clearShort")}
          </button>
        </div>
      )}
    </>
  );
}
