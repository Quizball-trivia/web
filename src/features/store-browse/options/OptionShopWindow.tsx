"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ChevronRight } from "lucide-react";

import { CoinIcon } from "@/features/store/components/CoinIcon";
import { cn } from "@/lib/utils";
import { LOOK_SLOTS, progress, RARITY_RANK, SLOTS, sortItems, type BrowseItem, type SlotId } from "../catalog";
import { fill, useBrowseCopy } from "../copy";
import { Grid, SLOT_ICON, SubChips, useFiltered, useFilters } from "../controls";
import { DressingRoom } from "../DressingRoom";
import { DetailHost, ItemDetail, useHoverIntent, useIsDesktop } from "../ItemDetail";
import { ItemThumb } from "../ItemThumb";
import { ItemTile } from "../ItemTile";
import { newBadge } from "../useBrowseCatalog";
import { useSlotName, type Browse } from "../useBrowse";

/**
 * B · Shop window (the research's suggested merge): the store home is shelves (New this season · Sets · one shelf
 * per slot, no countdowns), "See all" opens that slot as a dressing room (try on, cart, sets with X/Y owned).
 */
export function OptionShopWindow({ b }: { b: Browse }) {
  const nav = usePageNav<{ slot: SlotId; tryKey?: string }>();
  const page = nav.page;
  if (page && LOOK_SLOTS.includes(page.slot)) {
    return <DressingRoom b={b} slot={page.slot} onSlot={(slot) => nav.replace({ slot })} entry="store" layout="grid" onBack={nav.back} initialTry={page.tryKey} />;
  }
  if (page) return <PlainSlotPage b={b} slot={page.slot} onBack={nav.back} />;
  return <Home b={b} open={(slot, tryKey) => nav.open({ slot, tryKey })} />;
}

/**
 * A drill-down page kept on the page (prototype; the real store would put it in the URL so the phone's back gesture
 * works): opening one starts at the top, going back returns to where you were on the home.
 */
export function usePageNav<P>() {
  const [page, setPage] = useState<P | null>(null);
  const homeY = useRef(0);
  const restore = useRef<number | null>(null);
  useEffect(() => {
    if (restore.current === null) return;
    const y = restore.current;
    restore.current = null;
    requestAnimationFrame(() => window.scrollTo({ top: y }));
  }, [page]);
  const open = useCallback((next: P) => {
    homeY.current = window.scrollY;
    setPage(next);
    window.scrollTo({ top: 0 });
  }, []);
  const replace = useCallback((next: P) => {
    setPage(next);
    window.scrollTo({ top: 0 });
  }, []);
  const back = useCallback(() => {
    restore.current = homeY.current;
    setPage(null);
  }, []);
  return { page, open, replace, back };
}

function Home({ b, open }: { b: Browse; open: (slot: SlotId, tryKey?: string) => void }) {
  const { c } = useBrowseCopy();
  const slotName = useSlotName();
  const desktop = useIsDesktop();
  const [selected, setSelected] = useState<string | null>(null);
  const select = (i: BrowseItem) => setSelected(i.key);
  const { hovered, onHover, leave } = useHoverIntent(desktop);

  // This season: the new drops you don't own, best first, taking turns between slots so one slot can't fill the shelf.
  const season = useMemo(() => {
    const bySlot = new Map<SlotId, BrowseItem[]>();
    for (const i of sortItems(b.items.filter((x) => x.isNew && !x.bundle && x.acquire === "buy" && !x.owned), "rarity")) bySlot.set(i.slot, [...(bySlot.get(i.slot) ?? []), i]);
    const out: BrowseItem[] = [];
    for (let round = 0; out.length < 12 && [...bySlot.values()].some((l) => l.length > round); round++) for (const l of bySlot.values()) if (l[round]) out.push(l[round]);
    return out.slice(0, 12);
  }, [b.items]);
  const unseenSeason = season.filter((i) => b.seen.isUnseen(i.key)).length;
  const shownKey = hovered ?? selected ?? (desktop ? season[0]?.key ?? null : null);
  const shown = shownKey ? b.byKey.get(shownKey) ?? null : null;
  const sets = useMemo(() => b.items.filter((i) => i.bundle), [b.items]);
  const slotList = SLOTS.filter((s) => (b.bySlot.get(s) ?? []).length > 0);

  const detail = shown && (
    <ItemDetail coins={b.coins} item={shown} look={b.look} byKey={b.byKey} customization={b.look.customization} onEquip={b.equip} onSelect={select}
      onTryOn={(i) => open(i.slot, i.key)} />
  );

  const shelves = (
    <div className="min-w-0 flex-1 space-y-7" onMouseLeave={leave}>
      {season.length > 0 && (
        <Shelf title={c.newThisSeason} accent count={unseenSeason ? newBadge(unseenSeason) : undefined} onMarkSeen={unseenSeason ? () => b.seen.markSeen(season.map((i) => i.key)) : undefined}>
          {season.map((i) => <ItemTile key={i.key} item={i} customization={b.look.customization} onSelect={select} onHover={onHover} selected={shownKey === i.key} unseen={b.seen.isUnseen(i.key)} eager className="w-[132px] shrink-0 snap-start sm:w-[150px]" />)}
        </Shelf>
      )}
      {sets.length > 0 && (
        <Shelf title={c.bundles}>
          {sets.map((bundle) => <SetCard key={bundle.key} bundle={bundle} b={b} onSelect={select} />)}
        </Shelf>
      )}
      {slotList.map((s) => {
        const items = sortItems((b.bySlot.get(s) ?? []).filter((i) => !i.bundle), "featured");
        const p = progress(items);
        // Earned-only items always get a place on the shelf (with "Earn only"), so nobody thinks they're missing.
        const earn = items.filter((i) => i.acquire === "earn");
        const rest = items.filter((i) => i.acquire !== "earn");
        const shelf = earn.length ? [...rest.slice(0, 8), ...earn.slice(0, rest.length ? 2 : 10)] : items.slice(0, 10);
        return (
          <Shelf key={s} title={slotName(s)} icon={SLOT_ICON[s]} count={s === "coins" || s === "helplines" ? String(items.length) : `${items.length} · ${fill(c.ownedCount, p)}`} onSeeAll={() => open(s)}>
            {shelf.map((i) => <ItemTile key={i.key} item={i} customization={b.look.customization} onSelect={select} onHover={onHover} selected={shownKey === i.key} unseen={i.isNew && b.seen.isUnseen(i.key)} eager compact className="w-[114px] shrink-0 snap-start sm:w-[140px]" />)}
            <button type="button" onClick={() => open(s)} className="flex w-[90px] shrink-0 flex-col items-center justify-center gap-1 rounded-[12px] border border-dashed border-white/20 text-[12px] font-semibold text-white/70 hover:border-white/40">
              <ChevronRight className="size-5" />{c.seeAll}
            </button>
          </Shelf>
        );
      })}
      <p className="text-center text-[11px] text-white/35">Prototype note: same price for everyone, no timers; every item stays in the catalogue.</p>
    </div>
  );

  if (desktop) {
    return (
      <div className="flex gap-5">
        <nav className="sticky top-[60px] h-fit w-[200px] shrink-0 space-y-1">
          {slotList.map((s) => {
            const Icon = SLOT_ICON[s];
            const unseen = b.unseenIn(b.bySlot.get(s) ?? []).length;
            return (
              <button key={s} type="button" onClick={() => open(s)} className="flex h-11 w-full items-center gap-2.5 rounded-[12px] px-3 text-left text-white/75 hover:bg-white/[0.06] hover:text-white">
                <Icon className="size-4" />
                <span className="flex-1 truncate font-poppins text-[14px] font-semibold">{slotName(s)}</span>
                {unseen > 0 && <span className="rounded-full bg-brand-yellow px-1.5 text-[10px] font-extrabold text-black">{newBadge(unseen)}</span>}
              </button>
            );
          })}
        </nav>
        {shelves}
        <DetailHost desktop open={!!shown} onClose={() => setSelected(null)}>{detail}</DetailHost>
      </div>
    );
  }
  return (
    <>
      {shelves}
      <DetailHost desktop={false} open={!!shown} onClose={() => setSelected(null)}>{detail}</DetailHost>
    </>
  );
}

function Shelf({ title, count, icon: Icon, onSeeAll, onMarkSeen, accent, children }: {
  title: string;
  count?: string;
  icon?: React.ComponentType<{ className?: string }>;
  onSeeAll?: () => void;
  onMarkSeen?: () => void;
  accent?: boolean;
  children: ReactNode;
}) {
  const { c } = useBrowseCopy();
  return (
    <section>
      <div className="mb-2.5 flex items-center gap-2">
        {Icon && <Icon className="size-4 text-white/70" />}
        <h3 className={cn("font-poppins text-[17px] font-bold text-white sm:text-[19px]", accent && "text-brand-yellow")}>{title}</h3>
        {count && <span className="truncate text-[12px] text-white/45">{count}</span>}
        {onMarkSeen && <button type="button" onClick={onMarkSeen} className="ml-auto shrink-0 text-[12px] font-semibold text-white/55 hover:text-white">{c.markSeen}</button>}
        {onSeeAll && (
          <button type="button" onClick={onSeeAll} className="ml-auto flex shrink-0 items-center gap-0.5 font-poppins text-[13px] font-semibold text-brand-cyan">
            {c.seeAll}<ChevronRight className="size-4" />
          </button>
        )}
      </div>
      <div className="-mx-4 flex snap-x gap-2.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none] lg:mx-0 lg:px-0 lg:pb-2.5 lg:[scrollbar-width:thin]">{children}</div>
    </section>
  );
}

/** A set: its items, how many you own, the price for the rest (never locked because you own part of it). */
function SetCard({ bundle, b, onSelect }: { bundle: BrowseItem; b: Browse; onSelect: (i: BrowseItem) => void }) {
  const { c, locale } = useBrowseCopy();
  const children = (bundle.bundle?.items ?? []).map((k) => b.byKey.get(k)).filter((i): i is BrowseItem => !!i);
  const owned = children.filter((i) => i.owned).length;
  const top = [...children].sort((a, z) => RARITY_RANK[z.rarity ?? "free"] - RARITY_RANK[a.rarity ?? "free"]);
  return (
    <button type="button" onClick={() => onSelect(bundle)} className="flex w-[230px] shrink-0 snap-start flex-col gap-2 rounded-[14px] border border-white/10 bg-store-card p-2.5 text-left hover:border-white/30">
      <span className="grid grid-cols-4 gap-1">
        {top.slice(0, 4).map((i) => (
          <span key={i.key} className={cn("relative aspect-square overflow-hidden rounded-[8px] bg-white/[0.04]", !i.owned && "opacity-90")}>
            <ItemThumb item={i} customization={b.look.customization} />
          </span>
        ))}
      </span>
      <span className="flex items-center justify-between gap-2">
        <span className="min-w-0">
          <span className="block truncate font-poppins text-[14px] font-bold text-white">{bundle.name}</span>
          <span className="block text-[11px] text-white/55">{owned}/{children.length} · {c.owned.toLowerCase()}</span>
        </span>
        {bundle.price !== null && owned < children.length && (
          <span className="flex shrink-0 items-center gap-1 font-poppins text-[13px] font-bold text-white"><CoinIcon size={14} />{bundle.price.toLocaleString(locale)}</span>
        )}
      </span>
      <span className="h-1 overflow-hidden rounded-full bg-white/10"><span className="block h-full bg-brand-green-light" style={{ width: `${children.length ? (owned / children.length) * 100 : 0}%` }} /></span>
    </button>
  );
}

/** Helplines and cash offers: not looks, so a plain grid with their sub-chips. */
export function PlainSlotPage({ b, slot, onBack }: { b: Browse; slot: SlotId; onBack: () => void }) {
  const { c } = useBrowseCopy();
  const slotName = useSlotName();
  const desktop = useIsDesktop();
  const api = useFilters();
  const all = b.bySlot.get(slot) ?? [];
  const list = useFiltered(all, api, b.seen.isUnseen);
  const [selected, setSelected] = useState<string | null>(null);
  const shown = selected ? b.byKey.get(selected) ?? null : null;
  return (
    <div className="flex gap-5">
      <div className="min-w-0 flex-1 space-y-3">
        <button type="button" onClick={onBack} className="pt-2 text-[13px] font-semibold text-white/60 hover:text-white">← {c.back}</button>
        <h2 className="font-poppins text-[22px] font-bold text-white">{slotName(slot)}</h2>
        <p className="text-[13px] text-white/60">{slot === "coins" ? c.coinsCashOff : c.helplinesNote}</p>
        <SubChips slot={slot} items={all} api={api} />
        <Grid items={list} customization={b.look.customization} selectedKey={selected} onSelect={(i) => setSelected(i.key)} isUnseen={b.seen.isUnseen} />
      </div>
      <DetailHost desktop={desktop} open={!!shown} onClose={() => setSelected(null)} empty={null}>
        {shown && <ItemDetail coins={b.coins} item={shown} look={b.look} byKey={b.byKey} customization={b.look.customization} onEquip={b.equip} />}
      </DetailHost>
    </div>
  );
}
