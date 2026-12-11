"use client";

import { useMemo } from "react";

import { SLOTS, sortItems, type SlotId } from "../catalog";
import { fill, useBrowseCopy } from "../copy";
import { SubChips, useFilters } from "../controls";
import { CategoryRow, MinGrid, MinHeader, SearchPanel, useMinDetail } from "../minimal";
import { applyFilters, progress } from "../catalog";
import { useSlotName, type Browse } from "../useBrowse";
import { usePageNav } from "./OptionShopWindow";

/**
 * E · Search first (Apple / Spotify calm): one big search over everything, results grouped by category as you type.
 * Before you type: a few suggestions and the categories as plain rows. A category is a clean grid; nothing else.
 */
export function OptionSearch({ b }: { b: Browse }) {
  const nav = usePageNav<SlotId>();
  const detail = useMinDetail(b);
  const slots = SLOTS.filter((s) => (b.bySlot.get(s) ?? []).length > 0);
  return (
    <div className="mx-auto max-w-[1100px] pb-16">
      {nav.page ? (
        <SlotGrid b={b} slot={nav.page} onBack={() => { b.markSlotSeen(nav.page!); nav.back(); }} onSelect={detail.open} />
      ) : (
        <SearchPanel
          b={b}
          onSelect={detail.open}
          empty={
            <div className="-mx-3 divide-y divide-white/[0.06] lg:mx-0" data-min-categories>
              {slots.map((s) => <CategoryRow key={s} b={b} slot={s} onOpen={nav.open} />)}
            </div>
          }
        />
      )}
      {detail.node}
    </div>
  );
}

/** One category: a quiet header and the grid (kit keeps its part chips: 128 items need them). */
export function SlotGrid({ b, slot, onBack, onSelect }: { b: Browse; slot: SlotId; onBack: () => void; onSelect: Parameters<typeof MinGrid>[0]["onSelect"] }) {
  const { c } = useBrowseCopy();
  const slotName = useSlotName();
  const api = useFilters();
  const all = useMemo(() => (b.bySlot.get(slot) ?? []).filter((i) => !i.bundle), [b.bySlot, slot]);
  const list = useMemo(() => sortItems(applyFilters(all, api.filters, b.seen.isUnseen), "featured"), [all, api.filters, b.seen.isUnseen]);
  const collectible = slot !== "coins" && slot !== "helplines";
  return (
    <div>
      <MinHeader title={slotName(slot)} sub={collectible ? fill(c.ofOwned, progress(all)) : slot === "coins" ? c.coinsCashOff : c.helplinesNote} onBack={onBack} />
      {(slot === "kit" || slot === "helplines") && <div className="mb-6"><SubChips slot={slot} items={all} api={api} /></div>}
      <MinGrid items={list} customization={b.look.customization} onSelect={onSelect} isUnseen={b.seen.isUnseen} />
    </div>
  );
}
