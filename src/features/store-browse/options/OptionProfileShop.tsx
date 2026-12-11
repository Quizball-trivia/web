"use client";

import { useCallback, useMemo, useState } from "react";
import { SlidersHorizontal } from "lucide-react";

import { cn } from "@/lib/utils";
import { applyFilters, SLOTS, sortItems, type SlotId } from "../catalog";
import { useBrowseCopy } from "../copy";
import { FilterTray, SortSelect, SubChips, useFilters } from "../controls";
import { MinGrid, useMinDetail } from "../minimal";
import { useSlotName, type Browse } from "../useBrowse";

/**
 * F · Profile shop (Steam Points Shop / Discord Shop): categories as a quiet text list (desktop) or one row of text tabs
 * (phone), a uniform grid (image, name, price; rarity only as a small dot), an "Owned only" switch and a sort, the
 * rest behind one Filters button. An item opens on your own profile card (Discord's try-on); buy or equip there.
 */
export function OptionProfileShop({ b }: { b: Browse }) {
  const { c } = useBrowseCopy();
  const slotName = useSlotName();
  const api = useFilters("qb.proto.storeSort.f.v1");
  const [slot, setSlot] = useState<SlotId>("frames");
  const [tray, setTray] = useState(false);
  // Card-slot items open on your card (sceneFor); balls and tifos on the item itself.
  const detail = useMinDetail(b);
  const closeTray = useCallback(() => setTray(false), []);
  const slots = SLOTS.filter((s) => (b.bySlot.get(s) ?? []).length > 0);
  const all = useMemo(() => (b.bySlot.get(slot) ?? []).filter((i) => !i.bundle), [b.bySlot, slot]);
  const list = useMemo(() => sortItems(applyFilters(all, api.filters, b.seen.isUnseen), api.sort), [all, api.filters, api.sort, b.seen.isUnseen]);
  const ownedOnly = api.filters.own === "owned";
  const pick = (s: SlotId) => {
    if (s === slot) return;
    b.markSlotSeen(slot);
    api.reset();
    setSlot(s);
    window.scrollTo({ top: 0 });
  };
  const advanced = api.filters.rarities.length + (api.filters.newOnly ? 1 : 0) + (api.filters.own === "notOwned" || api.filters.own === "earn" ? 1 : 0);

  const toolbar = (
    <div className="flex items-center gap-2">
      <button
        type="button"
        role="switch"
        aria-checked={ownedOnly}
        onClick={() => api.setFilters({ ...api.filters, own: ownedOnly ? "all" : "owned" })}
        className="flex h-9 min-w-0 shrink items-center gap-2 rounded-full pr-1 text-left text-[13px] leading-tight text-white/75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-cyan"
        data-f-owned
      >
        <span className={cn("relative h-5 w-9 shrink-0 rounded-full transition-colors", ownedOnly ? "bg-brand-cyan" : "bg-white/15")}>
          <span className={cn("absolute top-0.5 size-4 rounded-full bg-white transition-transform", ownedOnly ? "translate-x-[18px]" : "translate-x-0.5")} />
        </span>
        {c.ownedOnly}
      </button>
      <span className="flex-1" />
      <SortSelect api={api} className="max-w-[55%] border-0 bg-white/[0.06]" />
      <button type="button" onClick={() => setTray(true)} aria-label={c.filters} className="relative flex size-8 shrink-0 items-center justify-center rounded-full bg-white/[0.06] text-white/80 hover:bg-white/[0.1]">
        <SlidersHorizontal className="size-4" />
        {advanced > 0 && <span className="absolute -right-0.5 -top-0.5 size-2 rounded-full bg-brand-cyan" />}
      </button>
    </div>
  );

  const content = (
    <div className="min-w-0 flex-1 space-y-6">
      <h2 className="hidden font-poppins text-[28px] font-semibold text-white lg:block">{slotName(slot)}</h2>
      {toolbar}
      {(slot === "kit" || slot === "helplines") && <SubChips slot={slot} items={all} api={api} />}
      <MinGrid items={list} customization={b.look.customization} onSelect={detail.open} showRarity />
    </div>
  );

  return (
    <div className="mx-auto max-w-[1240px] pb-16">
      {/* Breakpoints in CSS (not JS), so the first paint is already the right layout. */}
      <nav className="sticky top-0 z-[40] -mx-4 mb-5 flex gap-6 overflow-x-auto border-b border-white/[0.08] bg-surface-page px-4 [scrollbar-width:none] lg:hidden" aria-label="Categories">
        {slots.map((s) => (
          <button key={s} type="button" onClick={() => pick(s)} aria-current={slot === s ? "page" : undefined}
            className={cn("relative h-12 shrink-0 font-poppins text-[15px]", slot === s ? "font-medium text-white" : "text-white/45")}>
            {slotName(s)}
            {slot === s && <span className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-white" />}
          </button>
        ))}
      </nav>
      <div className="lg:flex lg:gap-10">
          <nav className="sticky top-[60px] hidden h-fit w-[180px] shrink-0 lg:block" aria-label="Categories">
            {slots.map((s) => (
              <button key={s} type="button" onClick={() => pick(s)} aria-current={slot === s ? "page" : undefined}
                className={cn("block w-full rounded-[10px] px-3 py-2.5 text-left font-poppins text-[15px] transition-colors", slot === s ? "bg-white/[0.07] font-medium text-white" : "text-white/50 hover:text-white")}>
                {slotName(s)}
              </button>
            ))}
          </nav>
          {content}
      </div>
      <FilterTray open={tray} onClose={closeTray} api={api} items={all} countFor={(f) => applyFilters(all, f, b.seen.isUnseen).length} />
      {detail.node}
    </div>
  );
}
