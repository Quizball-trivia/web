"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ChevronUp, Info, RotateCcw } from "lucide-react";

import { CoinIcon } from "@/features/store/components/CoinIcon";
import { cn } from "@/lib/utils";
import { RankFrameCard } from "@/features/profile/components/RankFrameCard";
import { LOOK_SLOTS, progress, type BrowseItem, type SlotId } from "./catalog";
import { fill, useBrowseCopy } from "./copy";
import { AppliedChips, Chip, FilterButton, FilterTray, Grid, InlineFilters, SLOT_ICON, SubChips, useFiltered, useFilters } from "./controls";
import { DetailHost, DetailSheet, ItemDetail, protoBuy, useIsDesktop } from "./ItemDetail";
import { ItemThumb } from "./ItemThumb";
import { ItemTile } from "./ItemTile";
import { LookPreview, lookWith, SCENE_LABEL, SCENES, sceneFor, type Look, type Scene } from "./LookPreview";
import { applyFilters, sortItems } from "./catalog";
import { useSlotName, type Browse } from "./useBrowse";

const groupOf = (item: BrowseItem) => (item.art.kind === "kit" ? `kit:${item.art.part.slot}` : item.slot);

/** Tried-on items (one per slot), the look they make and the cart of the ones you don't own. */
export function useTryOn(b: Browse, initial?: BrowseItem | null) {
  const [tried, setTried] = useState<Record<string, string>>(() =>
    initial && LOOK_SLOTS.includes(initial.slot) ? { [groupOf(initial)]: initial.bundle ? initial.bundle.items[0] : initial.key } : {},
  );
  const tryOn = useCallback((item: BrowseItem) => {
    const target = item.bundle ? item.bundle.items[0] : item.key;
    setTried((prev) => ({ ...prev, [groupOf(item)]: target }));
  }, []);
  const reset = useCallback(() => setTried({}), []);
  const items = useMemo(() => Object.values(tried).map((k) => b.byKey.get(k)).filter((i): i is BrowseItem => !!i), [tried, b.byKey]);
  const look = useMemo<Look>(() => items.reduce((l, item) => lookWith(l, item), b.look), [items, b.look]);
  const cart = items.filter((i) => !i.owned && i.acquire === "buy" && i.price);
  const total = cart.reduce((sum, i) => sum + (i.price ?? 0), 0);
  const isTried = useCallback((key: string) => Object.values(tried).includes(key), [tried]);
  return { look, tryOn, reset, cart, total, items, isTried };
}

/** Scroll position past a threshold (the phone's preview header collapses). */
function useScrolledPast(px: number) {
  const [past, setPast] = useState(false);
  useEffect(() => {
    const on = () => setPast(window.scrollY > px);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, [px]);
  return past;
}

/**
 * The dressing room: your look large (Card · VS · Results), the slots beside it, one grid per slot. A tap tries the
 * item on at once; a second tap (or Details) opens it in full. Unowned items you try build a cart ("Buy the look").
 * `entry`: from the store (what you can still get first) or the locker (what you own first).
 */
export function DressingRoom({
  b,
  slot,
  onSlot,
  entry,
  onEntry,
  layout,
  onBack,
  initialTry,
}: {
  b: Browse;
  slot: SlotId;
  onSlot: (slot: SlotId) => void;
  entry: "store" | "locker";
  onEntry?: (e: "store" | "locker") => void;
  /** grid: the preview collapses into a strip while you scroll a full grid (B); stage: the look stays big and items run in a strip on phones (C). */
  layout: "grid" | "stage";
  onBack?: () => void;
  /** Opened from "Try on" elsewhere: start with this item on. */
  initialTry?: string | null;
}) {
  const { c, locale } = useBrowseCopy();
  const slotName = useSlotName();
  const desktop = useIsDesktop();
  const api = useFilters(`qb.proto.storeSort.dr.v1`);
  const first = initialTry ? b.byKey.get(initialTry) ?? null : null;
  const t = useTryOn(b, first);
  const [scene, setScene] = useState<Scene>(sceneFor(first?.slot ?? slot));
  const [replay, setReplay] = useState(0);
  const [detail, setDetail] = useState<BrowseItem | null>(null);
  const [selected, setSelected] = useState<string | null>(first?.key ?? null);
  const [tray, setTray] = useState(false);
  const [bySet, setBySet] = useState(false);
  const collapsed = useScrolledPast(layout === "grid" ? 300 : 340) && !desktop;

  const all = b.bySlot.get(slot) ?? [];
  const list = useFiltered(all, api, b.seen.isUnseen, entry === "locker");
  const setTry = useCallback(
    (item: BrowseItem) => {
      if (selected === item.key) {
        setDetail(item);
        return;
      }
      setSelected(item.key);
      if (LOOK_SLOTS.includes(item.slot)) {
        t.tryOn(item);
        const s = sceneFor(item.slot);
        setScene(s);
        setReplay((r) => r + 1);
      } else setDetail(item);
    },
    [selected, t],
  );

  // Changing slot: its scene, filters reset, the new items you saw in the old one stop being new.
  const switchSlot = (next: SlotId) => {
    if (next === slot) return;
    b.markSlotSeen(slot);
    setScene(sceneFor(next));
    setSelected(null);
    api.reset();
    setBySet(false);
    onSlot(next);
  };
  const back = onBack && (() => {
    b.markSlotSeen(slot);
    onBack();
  });

  const { owned, total } = progress(all);
  // Phone: keep the open slot in view in its scrolling row.
  useEffect(() => {
    const el = document.querySelector<HTMLElement>(`[data-dr-slot="${slot}"]`);
    const row = el?.parentElement;
    if (el && row && row.scrollWidth > row.clientWidth) {
      const r = el.getBoundingClientRect();
      row.scrollTo({ left: row.scrollLeft + r.left - row.getBoundingClientRect().left - row.clientWidth / 2 + r.width / 2 });
    }
  }, [slot]);
  const stage = (
    <div className={cn("relative overflow-hidden rounded-[16px] border border-white/10 bg-surface-card-deeper", desktop ? "h-[440px]" : layout === "stage" ? "h-[300px]" : "h-[280px]")} data-browse-stage>
      <LookPreview look={t.look} scene={scene} replay={replay} overlay />
      <div className="absolute inset-x-2 bottom-2 flex gap-1 rounded-full bg-black/55 p-1 backdrop-blur-sm">
        {SCENES.map((s) => (
          <button key={s} type="button" onClick={() => (s === scene ? setReplay((r) => r + 1) : setScene(s))}
            className={cn("h-7 flex-1 rounded-full font-poppins text-[11px] font-semibold", s === scene ? "bg-white text-black" : "text-white/75")}>
            {SCENE_LABEL[s]}
          </button>
        ))}
      </div>
      {t.items.length > 0 && (
        <button type="button" onClick={t.reset} className="absolute right-2 top-2 flex h-7 items-center gap-1 rounded-full bg-black/60 px-2.5 text-[11px] font-semibold text-white">
          <RotateCcw className="size-3.5" />{c.reset}
        </button>
      )}
    </div>
  );

  const slotBar = (
    <div className={cn(desktop ? "flex flex-col gap-1" : "-ml-4 flex gap-1.5 overflow-x-auto pl-4 pr-1 [scrollbar-width:none]")} role="tablist">
      {LOOK_SLOTS.map((s) => {
        const Icon = SLOT_ICON[s];
        const worn = (b.bySlot.get(s) ?? []).find((i) => (t.items.find((x) => x.slot === s) ?? null)?.key === i.key) ?? (b.bySlot.get(s) ?? []).find((i) => i.equipped && !i.bundle);
        const unseen = b.unseenIn(b.bySlot.get(s) ?? []).length;
        return (
          <button key={s} type="button" role="tab" aria-selected={slot === s} onClick={() => switchSlot(s)} data-dr-slot={s}
            className={cn(
              "relative flex shrink-0 items-center gap-2 rounded-[12px] border text-left transition-colors",
              desktop ? "h-14 w-full px-2" : layout === "stage" ? "h-16 w-16 flex-col justify-center gap-0.5 px-1" : "h-9 rounded-full px-3",
              slot === s ? "border-white bg-white/10" : "border-white/10 hover:border-white/30",
            )}>
            {(desktop || layout === "stage") && worn ? (
              <span className={cn("relative shrink-0 overflow-hidden rounded-[8px] bg-store-card", desktop ? "size-10" : "size-9")}>
                <ItemThumb item={worn} customization={b.look.customization} />
              </span>
            ) : (
              <Icon className="size-4 shrink-0 text-white/80" />
            )}
            <span className={cn("min-w-0 font-poppins font-semibold text-white", desktop ? "text-[13px]" : layout === "stage" ? "w-full truncate text-center text-[9px]" : "text-[12px]")}>
              {slotName(s)}
              {desktop && worn && <span className="block truncate text-[11px] font-normal text-white/50">{worn.name}</span>}
            </span>
            {unseen > 0 && <span className="absolute right-1 top-1 size-2 rounded-full bg-brand-yellow" />}
          </button>
        );
      })}
    </div>
  );

  const entryToggle = onEntry && (
    <div className="flex rounded-full border border-white/15 p-0.5">
      {(["store", "locker"] as const).map((e) => (
        <button key={e} type="button" onClick={() => onEntry(e)} className={cn("h-7 rounded-full px-3 font-poppins text-[12px] font-semibold", entry === e ? "bg-white text-black" : "text-white/70")}>
          {e === "store" ? "Store" : "Locker"}
        </button>
      ))}
    </div>
  );

  // Sets inside a slot: grouped grids with "X/Y owned" (cheap once sets exist).
  const sets = useMemo(() => {
    if (!bySet) return null;
    const groups = new Map<string, BrowseItem[]>();
    for (const item of list) groups.set(item.set ?? "—", [...(groups.get(item.set ?? "—") ?? []), item]);
    return [...groups.entries()].sort((a, b) => (a[0] === "—" ? 1 : b[0] === "—" ? -1 : 0));
  }, [bySet, list]);

  const grid = (
    <div className="space-y-3">
      {desktop ? <InlineFilters api={api} items={all} count={list.length} /> : <AppliedChips api={api} />}
      <div className="flex items-center gap-2">
        <SubChips slot={slot} items={all} api={api} />
      </div>
      <div className="flex items-center justify-between gap-2">
        <span className="font-poppins text-[13px] font-semibold text-white/70">
          {slotName(slot)} · {fill(c.ownedCount, { owned, total })}
        </span>
        {all.some((i) => i.set) && <Chip active={bySet} onClick={() => setBySet((v) => !v)}>{c.bundles}</Chip>}
      </div>
      {sets ? (
        sets.map(([name, items]) => {
          const p = progress(items);
          return (
            <section key={name}>
              <h4 className="mb-2 flex items-center gap-2 font-poppins text-[13px] font-bold text-white">
                {name === "—" ? c.all : name}
                <span className="text-white/50">{p.owned}/{p.total}</span>
                <span className="h-1 flex-1 overflow-hidden rounded-full bg-white/10"><span className="block h-full bg-brand-green-light" style={{ width: `${p.total ? (p.owned / p.total) * 100 : 0}%` }} /></span>
              </h4>
              <Grid items={items} customization={b.look.customization} selectedKey={selected} onSelect={setTry} isUnseen={b.seen.isUnseen} />
            </section>
          );
        })
      ) : layout === "stage" && !desktop ? (
        <div className="-mx-4 flex snap-x gap-2 overflow-x-auto px-4 pb-2 [scrollbar-width:none]" data-browse-strip>
          {list.map((item) => (
            <ItemTile key={item.key} item={item} customization={b.look.customization} selected={selected === item.key} unseen={item.isNew && b.seen.isUnseen(item.key)} onSelect={setTry} compact className="w-[30%] shrink-0 snap-start" />
          ))}
        </div>
      ) : (
        <Grid items={list} customization={b.look.customization} selectedKey={selected} onSelect={setTry} isUnseen={b.seen.isUnseen} />
      )}
    </div>
  );

  const selectedItem = selected ? b.byKey.get(selected) ?? null : null;
  const cartBar = (t.cart.length > 0 || selectedItem) && (
    <div className={cn("flex items-center gap-2 rounded-[16px] border border-white/15 bg-surface-page-alt/95 p-2 backdrop-blur", desktop ? "flex-wrap [&>*:last-child]:w-full [&>*:last-child]:justify-center" : "fixed inset-x-3 bottom-[max(12px,env(safe-area-inset-bottom))] z-[60] shadow-[0_8px_30px_rgba(0,0,0,0.5)]")} data-browse-cart>
      {selectedItem && (
        <button type="button" onClick={() => setDetail(selectedItem)} className="flex min-w-0 flex-1 items-center gap-2 rounded-[10px] px-1 text-left">
          <span className="relative size-10 shrink-0 overflow-hidden rounded-[8px] bg-store-card"><ItemThumb item={selectedItem} customization={b.look.customization} /></span>
          <span className="min-w-0">
            <span className="block text-[10px] font-bold uppercase tracking-wide text-white/50">{c.tryingOn}</span>
            <span className="block truncate font-poppins text-[13px] font-semibold text-white">{selectedItem.name}</span>
          </span>
          <Info className="ml-auto size-4 shrink-0 text-white/50" />
        </button>
      )}
      {t.cart.length > 0 && b.coins !== null && t.total > b.coins && (
        <span className="flex h-11 shrink-0 flex-col items-center justify-center rounded-full border border-white/15 px-4 font-poppins" data-browse-cart-short>
          <span className="flex items-center gap-1 text-[13px] font-bold text-white"><CoinIcon size={14} />{t.total.toLocaleString(locale)}</span>
          <span className="text-[10px] font-semibold text-brand-yellow-soft">{fill(c.needMore, { n: (t.total - b.coins).toLocaleString(locale) })}</span>
        </span>
      )}
      {t.cart.length > 0 && (b.coins === null || t.total <= b.coins) && (
        <button type="button" onClick={() => protoBuy(t.cart.map((i) => i.name).join(", "))} className="flex h-11 shrink-0 items-center gap-1.5 rounded-full bg-store-accent px-4 font-poppins text-[13px] font-bold text-white">
          {fill(c.buyLook, { n: t.cart.length })} <CoinIcon size={16} /> {t.total.toLocaleString(locale)}
        </button>
      )}
    </div>
  );

  const detailBody = detail && (
    <ItemDetail coins={b.coins} item={b.byKey.get(detail.key) ?? detail} look={t.look} byKey={b.byKey} customization={b.look.customization} onEquip={b.equip}
      onTryOn={(i) => { t.tryOn(i); setDetail(null); }} onSelect={setDetail} showPreview={false} />
  );

  if (desktop) {
    return (
      <div className="flex gap-5">
        <nav className="w-[210px] shrink-0 space-y-3">
          {back && <button type="button" onClick={back} className="text-[13px] font-semibold text-white/60 hover:text-white">← {c.back}</button>}
          {entryToggle}
          {slotBar}
        </nav>
        <div className={cn("sticky top-[60px] h-fit shrink-0 space-y-3", layout === "stage" ? "w-[420px]" : "w-[340px]")}>
          {stage}
          {cartBar}
        </div>
        <div className="min-w-0 flex-1">{grid}</div>
        <DetailSheet open={!!detail} onClose={() => setDetail(null)}>{detailBody}</DetailSheet>
      </div>
    );
  }

  return (
    <div className="pb-28">
      {(back || entryToggle) && (
        <div className="mb-2 flex items-center justify-between pt-2">
          {back ? <button type="button" onClick={back} className="text-[13px] font-semibold text-white/60">← {c.back}</button> : <span />}
          {entryToggle}
        </div>
      )}
      <div className="pt-1">{stage}</div>
      <div className={cn("sticky top-0 z-[40] -mx-4 bg-surface-page px-4 pb-2 pt-2", collapsed && "shadow-[0_6px_20px_rgba(0,0,0,0.45)]")}>
        {collapsed && (
          <button type="button" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} className="mb-2 flex h-14 w-full items-center gap-3 rounded-[12px] border border-white/10 bg-surface-card-deeper px-3 text-left" data-browse-strip-collapsed>
            <RankFrameCard tier="Academy" tierLabel="" customization={t.look.customization} flairFrame={t.look.frame} ballId={t.look.ball} className="w-[30px] shrink-0" sizes="30px" />
            <span className="min-w-0 flex-1">
              <span className="block text-[10px] font-bold uppercase tracking-wide text-white/50">{selectedItem ? c.tryingOn : slotName(slot)}</span>
              <span className="block truncate font-poppins text-[13px] font-semibold text-white">{selectedItem ? selectedItem.name : fill(c.ownedCount, { owned, total })}</span>
            </span>
            <ChevronUp className="size-4 text-white/60" />
          </button>
        )}
        <div className="flex items-center gap-2">
          <div className="min-w-0 flex-1">{slotBar}</div>
          <FilterButton api={api} onOpen={() => setTray(true)} />
        </div>
      </div>
      <div className="pt-2">{grid}</div>
      {cartBar}
      <FilterTray open={tray} onClose={() => setTray(false)} api={api} items={all} countFor={(f) => sortItems(applyFilters(all, f, b.seen.isUnseen), api.sort).length} />
      <DetailHost desktop={false} open={!!detail} onClose={() => setDetail(null)}>{detailBody}</DetailHost>
    </div>
  );
}
