"use client";

import { useCallback, useMemo, useState } from "react";
import { ChevronRight, Search } from "lucide-react";

import { BUNDLES } from "@/features/play-redesign/helplines/locker";
import { progress, RARITY_RANK, SLOTS, sortItems, type BrowseItem, type SlotId } from "../catalog";
import { fill, useBrowseCopy } from "../copy";
import { DetailSheet } from "../ItemDetail";
import { ItemThumb } from "../ItemThumb";
import { CategoryRow, MinGrid, MinHeader, SearchPanel, useMinDetail } from "../minimal";
import type { Browse } from "../useBrowse";
import { SlotGrid } from "./OptionSearch";
import { usePageNav } from "./OptionShopWindow";

interface Collection {
  id: string;
  name: string;
  /** The banner's one tint (the item art brings the rest of the colour). */
  tint: string;
  items: BrowseItem[];
}

/** Themed collections that mix slots, worked out from the catalogue (prototype rules; the real ones would be curated). */
function useCollections(b: Browse): Collection[] {
  const { c } = useBrowseCopy();
  return useMemo(() => {
    const items = b.items.filter((i) => !i.bundle && i.acquire !== "cash" && i.slot !== "helplines");
    const world = BUNDLES.find((x) => x.id === "worldClassics");
    const vintage = BUNDLES.find((x) => x.id === "vintageClassics");
    const list: Collection[] = [
      { id: "vintage", name: c.collVintage, tint: "#B07A3E", items: items.filter((i) => i.set === vintage?.name || /'(5|6|7)\d\b|\b19[3-7]\d\b/.test(i.name)) },
      { id: "country", name: c.setCountry, tint: "#2FD27A", items: items.filter((i) => i.slot === "frames" && i.set === c.setCountry) },
      { id: "starter", name: c.collStarter, tint: "#5CC8FF", items: items.filter((i) => i.rarity === "starter") },
      { id: "gold", name: c.collGold, tint: "#FFC93C", items: items.filter((i) => /gold/i.test(i.name)) },
      { id: "world", name: world?.name ?? "World Classics", tint: "#1645FF", items: items.filter((i) => i.set === world?.name) },
      { id: "moves", name: c.collMoves, tint: "#C084FC", items: items.filter((i) => i.slot === "celebrations" || i.slot === "cardAnimations") },
    ];
    return list.filter((x) => x.items.length >= 3).map((x) => ({ ...x, items: sortItems(x.items, "rarity") }));
  }, [b.items, c]);
}

/** One picture per slot first, so a mixed collection shows its mix. */
function cover(items: BrowseItem[], n: number) {
  const out: BrowseItem[] = [];
  const seen = new Set<SlotId>();
  for (const i of [...items].sort((a, z) => RARITY_RANK[z.rarity ?? "free"] - RARITY_RANK[a.rarity ?? "free"])) {
    if (out.length < n && !seen.has(i.slot)) {
      out.push(i);
      seen.add(i.slot);
    }
  }
  for (const i of items) if (out.length < n && !out.includes(i)) out.push(i);
  return out;
}

/**
 * G · Collections (App Store "Today" + Discord's collection sections): one curated card at the top, then each
 * collection as a calm section of a few items (no carousels), then every category as a row. Search sits in the
 * header and opens E's search over the page.
 */
export function OptionCollections({ b }: { b: Browse }) {
  const { c } = useBrowseCopy();
  const collections = useCollections(b);
  const nav = usePageNav<{ kind: "collection"; id: string } | { kind: "slot"; slot: SlotId }>();
  const detail = useMinDetail(b);
  const [searching, setSearching] = useState(false);
  const slots = SLOTS.filter((s) => (b.bySlot.get(s) ?? []).length > 0);
  const today = collections[0];
  const rest = collections.slice(1);
  const closeSearch = useCallback(() => setSearching(false), []);
  // Six items, hidden per width so every width shows full rows: 4 (2 cols) · 6 (3 cols) · 4 (4 cols) · 5 (5 cols).
  const rowFit = (n: number) => (n === 4 ? "hidden sm:flex lg:hidden xl:flex" : n === 5 ? "hidden sm:flex lg:hidden" : undefined);

  const searchButton = (
    <button type="button" onClick={() => setSearching(true)} aria-label={c.search} className="flex size-10 shrink-0 items-center justify-center rounded-full bg-white/[0.07] text-white hover:bg-white/[0.12]" data-g-search>
      <Search className="size-[18px]" />
    </button>
  );
  // Home: the search looks like a field (it opens the full search).
  const searchBar = (
    <button type="button" onClick={() => setSearching(true)} className="flex h-12 w-full items-center gap-3 rounded-full bg-white/[0.07] px-4 text-left text-[15px] text-white/40 hover:bg-white/[0.1]" data-g-search>
      <Search className="size-[18px] text-white/50" />
      {c.search}
    </button>
  );

  let body;
  if (nav.page?.kind === "collection") {
    const col = collections.find((x) => x.id === (nav.page as { id: string }).id);
    body = col ? (
      <div>
        <MinHeader title={col.name} sub={fill(c.ofOwned, progress(col.items))} onBack={nav.back} right={searchButton} />
        <MinGrid items={col.items} customization={b.look.customization} onSelect={detail.open} isUnseen={b.seen.isUnseen} />
      </div>
    ) : null;
  } else if (nav.page?.kind === "slot") {
    const slot = nav.page.slot;
    body = <SlotGrid b={b} slot={slot} onBack={() => { b.markSlotSeen(slot); nav.back(); }} onSelect={detail.open} />;
  } else {
    body = (
      <div className="space-y-12">
        {searchBar}
        {today && (
          <button type="button" onClick={() => nav.open({ kind: "collection", id: today.id })} className="group relative block w-full overflow-hidden rounded-[24px] text-left" style={{ background: `linear-gradient(135deg, ${today.tint}40, ${today.tint}10 60%, transparent)` }} data-g-today>
            <div className="grid gap-4 p-5 lg:grid-cols-[1fr_1.3fr] lg:items-center lg:p-10">
              <div className="space-y-2">
                <p className="text-[12px] font-semibold uppercase tracking-[0.1em] text-white/55">{c.featured}</p>
                <h2 className="font-poppins text-[30px] font-semibold leading-tight text-white lg:text-[40px]">{today.name}</h2>
                <p className="text-[14px] text-white/55">{fill(c.items, { n: today.items.length })} · {fill(c.ofOwned, progress(today.items))}</p>
                <span className="inline-flex items-center gap-1 pt-2 font-poppins text-[14px] font-medium text-white">{c.seeAll}<ChevronRight className="size-4 transition-transform group-hover:translate-x-0.5" /></span>
              </div>
              <div className="grid grid-cols-3 gap-3">
                {cover(today.items, 3).map((i) => (
                  <span key={i.key} className="relative aspect-square overflow-hidden rounded-[18px] bg-black/20">
                    <ItemThumb item={i} customization={b.look.customization} eager />
                  </span>
                ))}
              </div>
            </div>
          </button>
        )}
        {rest.map((col) => (
          <section key={col.id}>
            <div className="mb-4 flex items-start gap-3">
              <div className="min-w-0">
                <h3 className="font-poppins text-[20px] font-semibold leading-tight text-white">{col.name}</h3>
                <p className="mt-0.5 text-[13px] text-white/40">{fill(c.ofOwned, progress(col.items))}</p>
              </div>
              <button type="button" onClick={() => nav.open({ kind: "collection", id: col.id })} className="ml-auto shrink-0 pt-1 font-poppins text-[14px] font-medium text-brand-cyan">{c.seeAll}</button>
            </div>
            <MinGrid items={cover(col.items, 6)} customization={b.look.customization} onSelect={detail.open} isUnseen={b.seen.isUnseen} itemClass={rowFit} />
          </section>
        ))}
        <section>
          <h3 className="mb-2 font-poppins text-[20px] font-semibold text-white">{c.allItems}</h3>
          <div className="-mx-3 divide-y divide-white/[0.06] lg:mx-0">
            {slots.map((s) => <CategoryRow key={s} b={b} slot={s} onOpen={(slot) => nav.open({ kind: "slot", slot })} />)}
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1100px] pb-16">
      {body}
      <DetailSheet open={searching} onClose={closeSearch} label={c.search} full>
        <SearchPanel b={b} onSelect={detail.open} autoFocus />
      </DetailSheet>
      {detail.node}
    </div>
  );
}
