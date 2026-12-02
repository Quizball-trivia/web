"use client";

import { useEffect, useState } from "react";

import { cn } from "@/lib/utils";
import { applyFilters, progress, SLOTS, sortItems, type SlotId } from "../catalog";
import { fill, useBrowseCopy } from "../copy";
import { AppliedChips, FilterButton, FilterTray, Grid, InlineFilters, SLOT_ICON, SubChips, useFiltered, useFilters } from "../controls";
import { DetailHost, ItemDetail, useHoverIntent, useIsDesktop } from "../ItemDetail";
import { newBadge } from "../useBrowseCatalog";
import { useSlotName, type Browse } from "../useBrowse";

/**
 * A · Catalog: one dense grid per slot. Desktop: slot rail left, filters inline, a preview pane right that follows
 * hover. Phone: one sticky row (slot chips that shrink to icons on scroll + a Filter button), a filter tray with a live
 * count, applied filters as chips, a 3-column grid and a bottom sheet.
 */
export function OptionCatalog({ b, initialSlot = "frames" }: { b: Browse; initialSlot?: SlotId }) {
  const { c } = useBrowseCopy();
  const slotName = useSlotName();
  const desktop = useIsDesktop();
  const api = useFilters();
  const [slot, setSlot] = useState<SlotId>(initialSlot);
  const [selected, setSelected] = useState<string | null>(null);
  const [tray, setTray] = useState(false);
  const [small, setSmall] = useState(false);
  const { hovered, onHover, leave: leaveGrid, clear } = useHoverIntent(desktop);

  const all = b.bySlot.get(slot) ?? [];
  const list = useFiltered(all, api, b.seen.isUnseen);

  useEffect(() => {
    const on = () => setSmall(window.scrollY > 60);
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  // Leaving a slot clears its "New" marks (they were seen) and its filters.
  const pickSlot = (next: SlotId) => {
    if (next === slot) return;
    b.markSlotSeen(slot);
    api.reset();
    setSelected(null);
    clear();
    setSlot(next);
  };

  const shownKey = hovered || selected || (desktop ? list[0]?.key ?? null : null);
  const shown = shownKey ? b.byKey.get(shownKey) ?? null : null;

  const slotList = SLOTS.filter((s) => (b.bySlot.get(s) ?? []).length > 0);
  const detail = shown && (
    <ItemDetail coins={b.coins} item={shown} look={b.look} byKey={b.byKey} customization={b.look.customization} onEquip={b.equip} onSelect={(i) => setSelected(i.key)} />
  );

  if (desktop) {
    return (
      <div className="flex gap-5">
        <nav className="sticky top-[60px] h-fit w-[210px] shrink-0 space-y-1" aria-label="Slots">
          {slotList.map((s) => {
            const Icon = SLOT_ICON[s];
            const items = b.bySlot.get(s) ?? [];
            const p = progress(items);
            const unseen = b.unseenIn(items).length;
            return (
              <button key={s} type="button" onClick={() => pickSlot(s)} aria-current={slot === s}
                className={cn("flex h-12 w-full items-center gap-2.5 rounded-[12px] px-3 text-left transition-colors", slot === s ? "bg-white/10 text-white" : "text-white/70 hover:bg-white/[0.05]")}>
                <Icon className="size-4 shrink-0" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-poppins text-[14px] font-semibold">{slotName(s)}</span>
                  {s !== "coins" && s !== "helplines" && <span className="block text-[11px] text-white/45">{fill(c.ownedCount, p)}</span>}
                </span>
                {unseen > 0 && <span className="rounded-full bg-brand-yellow px-1.5 text-[10px] font-extrabold text-black">{newBadge(unseen)}</span>}
              </button>
            );
          })}
        </nav>
        <div className="min-w-0 flex-1 space-y-3" onMouseLeave={leaveGrid}>
          <h2 className="font-poppins text-[24px] font-bold text-white">{slotName(slot)} <span className="text-[15px] font-semibold text-white/45">{all.length}</span></h2>
          {slot === "coins" && <p className="text-[13px] text-white/60">{c.coinsCashOff}</p>}
          <InlineFilters api={api} items={all} count={list.length} />
          <SubChips slot={slot} items={all} api={api} />
          <Grid items={list} customization={b.look.customization} selectedKey={shownKey} onSelect={(i) => setSelected(i.key)} onHover={onHover} isUnseen={b.seen.isUnseen} />
        </div>
        <DetailHost desktop open={!!shown} onClose={() => setSelected(null)} empty={<p className="text-white/50">{c.noResults}</p>}>{detail}</DetailHost>
      </div>
    );
  }

  return (
    <div>
      <div className="sticky top-0 z-[40] -mx-4 space-y-2 bg-surface-page px-4 pb-2 pt-2 shadow-[0_8px_16px_-12px_rgba(0,0,0,0.8)]">
        <div className="flex items-center gap-2">
          <div className="-ml-4 flex min-w-0 flex-1 gap-1.5 overflow-x-auto pl-4 [scrollbar-width:none]" role="tablist">
            {slotList.map((s) => {
              const Icon = SLOT_ICON[s];
              const unseen = b.unseenIn(b.bySlot.get(s) ?? []).length;
              const active = slot === s;
              return (
                <button key={s} type="button" role="tab" aria-selected={active} onClick={() => pickSlot(s)}
                  className={cn("relative flex h-8 shrink-0 items-center gap-1.5 rounded-full border font-poppins text-[12px] font-semibold transition-all",
                    small && !active ? "w-8 justify-center px-0" : "px-3",
                    active ? "border-white bg-white text-black" : "border-white/15 text-white/80")}
                  aria-label={slotName(s)}>
                  <Icon className="size-3.5 shrink-0" />
                  {(!small || active) && slotName(s)}
                  {unseen > 0 && <span className="absolute -right-0.5 -top-0.5 size-2 rounded-full bg-brand-yellow" />}
                </button>
              );
            })}
          </div>
          <FilterButton api={api} onOpen={() => setTray(true)} />
        </div>
        <AppliedChips api={api} />
      </div>
      <div className="space-y-3 pt-2">
        <div className="flex items-baseline justify-between">
          <h2 className="font-poppins text-[20px] font-bold text-white">{slotName(slot)}</h2>
          {slot !== "coins" && slot !== "helplines" && <span className="text-[12px] text-white/50">{fill(c.ownedCount, progress(all))}</span>}
        </div>
        {slot === "coins" && <p className="text-[13px] text-white/60">{c.coinsCashOff}</p>}
        <SubChips slot={slot} items={all} api={api} />
        <Grid items={list} customization={b.look.customization} selectedKey={selected} onSelect={(i) => setSelected(i.key)} isUnseen={b.seen.isUnseen} />
      </div>
      <FilterTray open={tray} onClose={() => setTray(false)} api={api} items={all} countFor={(f) => sortItems(applyFilters(all, f, b.seen.isUnseen), api.sort).length} />
      <DetailHost desktop={false} open={!!selected} onClose={() => setSelected(null)}>{detail}</DetailHost>
    </div>
  );
}
