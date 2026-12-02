"use client";

import { memo, useCallback, useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import { ChevronRight, Search, X } from "lucide-react";

import { CoinIcon } from "@/features/store/components/CoinIcon";
import { formatUsd } from "@/features/store/coins/realMoney";
import { cn } from "@/lib/utils";
import type { AvatarCustomization } from "@/types/game";
import { progress, RARITY_HEX, type BrowseItem, type SlotId } from "./catalog";
import { fill, useBrowseCopy } from "./copy";
import { SLOT_ICON } from "./controls";
import { DetailSheet, ItemDetail } from "./ItemDetail";
import { ItemThumb } from "./ItemThumb";
import type { Scene } from "./LookPreview";
import { useItemSearch } from "./search";
import { useSlotName, type Browse } from "./useBrowse";

/* The calm stores (E · F · G): big art, a name, a price. No stickers, no rarity bars, one accent. */

const noop = () => () => {};
/**
 * Draws its children only after hydration: avatar figures take ids from their place in the tree, and the server's
 * tree (signed-out state) isn't the client's, so their ids would not match.
 */
export function ClientOnly({ children, fallback = null }: { children: ReactNode; fallback?: ReactNode }) {
  const client = useSyncExternalStore(noop, () => true, () => false);
  return <>{client ? children : fallback}</>;
}

/** Price, "Owned", "Equipped" or "Earn": one quiet line. */
export function MinState({ item }: { item: BrowseItem }) {
  const { c, locale } = useBrowseCopy();
  if (item.equipped) return <span className="text-brand-green-light">{c.equipped}</span>;
  if (item.owned || item.acquire === "free") return <span className="text-white/45">{c.owned}</span>;
  if (item.acquire === "earn") return <span className="text-white/45">{c.earnShort}</span>;
  if (item.acquire === "cash") return <span className="text-white/45">{item.cashCents ? formatUsd(item.cashCents) : ""} · {c.coinsSoon}</span>;
  return (
    <span className="flex items-center gap-1 text-white">
      <CoinIcon size={13} />
      {item.price?.toLocaleString(locale) ?? "—"}
    </span>
  );
}

/**
 * Image + name + one line. The item is the only colour: equipped is a 2 px ring, new a 6 px dot, rarity (only where a
 * store asks for it) a small dot before the name.
 */
export const MinTile = memo(function MinTile({ item, customization, onSelect, unseen = false, showRarity = false, className, wide = false }: { item: BrowseItem; customization: AvatarCustomization; onSelect: (i: BrowseItem) => void; unseen?: boolean; showRarity?: boolean; className?: string; /** A feature tile two columns wide (feeds). */ wide?: boolean }) {
  const { c } = useBrowseCopy();
  return (
    <button
      type="button"
      onClick={() => onSelect(item)}
      data-browse-item={item.key}
      className={cn("group flex w-full min-w-0 flex-col gap-2 text-left [contain-intrinsic-size:auto_240px] [content-visibility:auto] focus-visible:outline-none", className)}
    >
      <span className={cn("relative block w-full overflow-hidden rounded-[18px]", wide ? "aspect-[2/1]" : "aspect-square", "bg-white/[0.04] transition-colors group-hover:bg-white/[0.07] group-focus-visible:ring-2 group-focus-visible:ring-brand-cyan", item.equipped && "ring-2 ring-brand-green-light")}>
        <ItemThumb item={item} customization={customization} />
        {unseen && <span className="absolute right-2.5 top-2.5 size-1.5 rounded-full bg-brand-yellow"><span className="sr-only">{c.isNew}</span></span>}
      </span>
      <span className="flex min-w-0 flex-col gap-0.5 px-0.5">
        <span className="flex min-w-0 items-center gap-1.5">
          {showRarity && item.rarity && item.rarity !== "free" && <span className="size-1.5 shrink-0 rounded-full" style={{ background: RARITY_HEX[item.rarity] }} aria-hidden />}
          <span className="truncate font-poppins text-[14px] font-medium text-white">{item.name}</span>
        </span>
        <span className="font-poppins text-[13px] font-medium">
          <MinState item={item} />
        </span>
      </span>
    </button>
  );
});

/** 2 columns on a phone (bigger art), 3 on a tablet, 4–5 on desktop. */
export function MinGrid({ items, customization, onSelect, isUnseen, showRarity, itemClass }: { items: BrowseItem[]; customization: AvatarCustomization; onSelect: (i: BrowseItem) => void; isUnseen?: (key: string) => boolean; showRarity?: boolean; /** Per-position classes (a section that shows full rows at every width). */ itemClass?: (index: number) => string | undefined }) {
  const { c } = useBrowseCopy();
  if (!items.length) return <p className="py-16 text-center text-[14px] text-white/50">{c.noResults}</p>;
  return (
    <div className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 lg:grid-cols-4 lg:gap-x-5 lg:gap-y-8 xl:grid-cols-5" data-browse-grid>
      {items.map((i, n) => <MinTile key={i.key} item={i} customization={customization} onSelect={onSelect} unseen={!!isUnseen && i.isNew && isUnseen(i.key)} showRarity={showRarity} className={itemClass?.(n)} />)}
    </div>
  );
}

/** The item over the page: a bottom sheet on a phone, a centred two-column dialog on desktop. */
export function useMinDetail(b: Browse, initialScene?: Scene) {
  const [key, setKey] = useState<string | null>(null);
  const item = key ? b.byKey.get(key) ?? null : null;
  const open = useCallback((i: BrowseItem) => setKey(i.key), []);
  const close = useCallback(() => setKey(null), []);
  const node = (
    <DetailSheet open={!!item} onClose={close} label={item?.name} centered>
      {item && (
        <ItemDetail item={item} look={b.look} byKey={b.byKey} customization={b.look.customization} onEquip={b.equip} onSelect={open} coins={b.coins} minimal split initialScene={initialScene} />
      )}
    </DetailSheet>
  );
  return { open, node };
}

/** A category as one calm row: icon, name, "6 of 29 owned", three small pictures, a chevron. */
export function CategoryRow({ b, slot, onOpen }: { b: Browse; slot: SlotId; onOpen: (s: SlotId) => void }) {
  const { c } = useBrowseCopy();
  const slotName = useSlotName();
  const items = (b.bySlot.get(slot) ?? []).filter((i) => !i.bundle);
  const p = progress(items);
  const Icon = SLOT_ICON[slot];
  const peek = [...items].sort((a, z) => Number(z.owned) - Number(a.owned) || a.order - z.order).slice(0, 3);
  const collectible = slot !== "coins" && slot !== "helplines";
  return (
    <button type="button" onClick={() => onOpen(slot)} className="flex w-full items-center gap-3 rounded-[16px] px-3 py-3 text-left transition-colors hover:bg-white/[0.05]" data-min-row={slot}>
      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-white/[0.06]"><Icon className="size-[18px] text-white/80" /></span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-poppins text-[15px] font-semibold text-white">{slotName(slot)}</span>
        <span className="block text-[12px] text-white/45">{collectible ? fill(c.ofOwned, p) : fill(c.items, { n: items.length })}</span>
      </span>
      <span className="hidden shrink-0 gap-1.5 min-[360px]:flex">
        {peek.map((i) => (
          <span key={i.key} className="relative size-10 overflow-hidden rounded-[10px] bg-white/[0.05]">
            <ItemThumb item={i} customization={b.look.customization} />
          </span>
        ))}
      </span>
      <ChevronRight className="size-4 shrink-0 text-white/35" />
    </button>
  );
}

export function SearchField({ value, onChange, onSubmit, onFocus, autoFocus, big = true }: { value: string; onChange: (v: string) => void; onSubmit?: () => void; onFocus?: () => void; autoFocus?: boolean; big?: boolean }) {
  const { c } = useBrowseCopy();
  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit?.();
      }}
      className={cn("flex items-center gap-3 rounded-full bg-white/[0.07] px-4 focus-within:bg-white/[0.1] focus-within:ring-1 focus-within:ring-white/25", big ? "h-14" : "h-11")}
    >
      <Search className={cn("shrink-0 text-white/50", big ? "size-5" : "size-4")} />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onFocus={onFocus}
        placeholder={c.search}
        aria-label={c.search}
        autoFocus={autoFocus}
        enterKeyHint="search"
        className={cn("min-w-0 flex-1 bg-transparent text-white outline-none placeholder:text-white/40 [&::-webkit-search-cancel-button]:appearance-none", big ? "text-[17px]" : "text-[15px]")}
        data-min-search
      />
      {value && (
        <button
          type="button"
          onClick={(e) => {
            onChange("");
            (e.currentTarget.closest("form")?.querySelector("input") as HTMLInputElement | null)?.focus();
          }}
          aria-label={c.clearRecent}
          className="flex size-7 items-center justify-center rounded-full bg-white/10">
          <X className="size-4 text-white/70" />
        </button>
      )}
    </form>
  );
}

function RefineChip({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={active}
      className={cn("flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 font-poppins text-[13px]", active ? "bg-white text-black" : "bg-white/[0.06] text-white/80 hover:bg-white/[0.1]")}>
      {children}
    </button>
  );
}

function SuggestionGroup({ title, items, onPick, action }: { title: string; items: string[]; onPick: (q: string) => void; action?: ReactNode }) {
  if (!items.length) return null;
  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <h3 className="text-[12px] font-semibold uppercase tracking-[0.08em] text-white/40">{title}</h3>
        {action}
      </div>
      <div className="flex flex-wrap gap-2">
        {items.map((q) => (
          <button key={q} type="button" onClick={() => onPick(q)} className="h-9 rounded-full bg-white/[0.06] px-3.5 font-poppins text-[13px] text-white/85 hover:bg-white/[0.1]">
            {q}
          </button>
        ))}
      </div>
    </div>
  );
}

/**
 * Search everything: instant results grouped by category as you type; before you type, suggestions (recent,
 * popular, games, countries) and then `empty` (the page's own calm list).
 */
export function SearchPanel({ b, onSelect, empty, autoFocus = false }: { b: Browse; onSelect: (i: BrowseItem) => void; empty?: ReactNode; autoFocus?: boolean }) {
  const { c } = useBrowseCopy();
  const slotName = useSlotName();
  const s = useItemSearch(b);
  // "Show all" per category, for this query only.
  const [expanded, setExpanded] = useState<{ q: string; slots: Set<SlotId> }>({ q: "", slots: new Set() });
  const isExpanded = (slot: SlotId) => expanded.q === s.query && expanded.slots.has(slot);
  const [focused, setFocused] = useState(autoFocus);
  // No results: new items, taking turns between categories (not eight tifos).
  const fresh = useMemo(() => {
    const by = new Map<SlotId, BrowseItem[]>();
    for (const i of b.items) if (i.isNew && !i.bundle && !i.owned) by.set(i.slot, [...(by.get(i.slot) ?? []), i]);
    const out: BrowseItem[] = [];
    for (let r = 0; out.length < 8 && [...by.values()].some((l) => l.length > r); r++) for (const l of by.values()) if (l[r] && out.length < 8) out.push(l[r]);
    return out;
  }, [b.items]);
  const pick = (q: string) => s.setQuery(q);
  const openResult = (i: BrowseItem) => {
    s.remember(s.query);
    onSelect(i);
  };
  return (
    <div className="space-y-7">
      <SearchField value={s.query} onChange={s.setQuery} onFocus={() => setFocused(true)} onSubmit={() => s.total > 0 && s.remember(s.query)} autoFocus={autoFocus} />
      <p className="sr-only" aria-live="polite">{s.results ? (s.total ? fill(c.items, { n: s.total }) : fill(c.noMatch, { q: s.query.trim() })) : ""}</p>
      {s.results && s.refined ? (
        s.results.length === 0 ? (
          <div className="space-y-6">
            <div className="py-4 text-center">
              <p className="text-[15px] text-white/60">{fill(c.noMatch, { q: s.query.trim() })}</p>
              {s.didYouMean && (
                <button type="button" onClick={() => pick(s.didYouMean!)} className="mt-2 font-poppins text-[15px] font-medium text-brand-cyan">
                  {fill(c.didYouMean, { q: s.didYouMean })}
                </button>
              )}
            </div>
            {fresh.length > 0 && (
              <section>
                <h3 className="mb-3 font-poppins text-[17px] font-semibold text-white">{c.isNew}</h3>
                <MinGrid items={fresh} customization={b.look.customization} onSelect={openResult} />
              </section>
            )}
          </div>
        ) : (
          <div className="space-y-8" data-min-results>
            {(s.results.length > 1 || b.signedIn) && (
              <div className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] lg:mx-0 lg:flex-wrap lg:px-0" data-min-refine>
                {s.results.length > 1 && s.results.map((g) => (
                  <RefineChip key={g.slot} active={s.refineSlot === g.slot} onClick={() => s.setRefineSlot(s.refineSlot === g.slot ? null : g.slot)}>
                    {slotName(g.slot)} <span className="opacity-50">{g.items.length}</span>
                  </RefineChip>
                ))}
                {s.results.length > 1 && b.signedIn && <span className="mx-1 w-px shrink-0 bg-white/10" />}
                {b.signedIn && (
                  <>
                    <RefineChip active={s.refineOwn === "owned"} onClick={() => s.setRefineOwn(s.refineOwn === "owned" ? "all" : "owned")}>{c.owned}</RefineChip>
                    <RefineChip active={s.refineOwn === "notOwned"} onClick={() => s.setRefineOwn(s.refineOwn === "notOwned" ? "all" : "notOwned")}>{c.notOwned}</RefineChip>
                  </>
                )}
              </div>
            )}
            {s.refined.length === 0 && <p className="py-6 text-center text-[14px] text-white/50">{c.noResults}</p>}
            {s.refined.map(({ slot, items }) => {
              const showAll = isExpanded(slot) || s.refineSlot === slot || items.length <= 6;
              return (
                <section key={slot}>
                  <h3 className="mb-3 flex items-baseline gap-2 font-poppins text-[17px] font-semibold text-white">
                    {slotName(slot)} <span className="text-[13px] font-normal text-white/40">{items.length}</span>
                  </h3>
                  <MinGrid items={showAll ? items : items.slice(0, 6)} customization={b.look.customization} isUnseen={b.seen.isUnseen} onSelect={openResult} />
                  {!showAll && (
                    <button type="button" onClick={() => setExpanded((e) => ({ q: s.query, slots: new Set(e.q === s.query ? [...e.slots, slot] : [slot]) }))} className="mt-4 font-poppins text-[14px] font-medium text-brand-cyan">
                      {c.showAll} ({items.length})
                    </button>
                  )}
                </section>
              );
            })}
          </div>
        )
      ) : (
        <>
          {focused && <div className="space-y-5" data-min-suggest>
            <SuggestionGroup title={c.recent} items={s.recent} onPick={pick} action={s.recent.length ? <button type="button" onClick={s.clearRecent} className="text-[12px] text-white/45 hover:text-white">{c.clearRecent}</button> : null} />
            <SuggestionGroup title={c.suggestions} items={s.suggestions.popular} onPick={pick} />
            <SuggestionGroup title={c.gamesLabel} items={s.suggestions.games} onPick={pick} />
            <SuggestionGroup title={c.countries} items={s.suggestions.countries} onPick={pick} />
          </div>}
          {empty}
        </>
      )}
    </div>
  );
}

/** A calm page header: back, title, an optional line under it. */
export function MinHeader({ title, sub, onBack, right }: { title: string; sub?: string; onBack?: () => void; right?: ReactNode }) {
  const { c } = useBrowseCopy();
  return (
    <div className="space-y-1 pb-5 pt-1">
      {onBack && <button type="button" onClick={onBack} className="mb-2 text-[14px] text-white/55 hover:text-white">← {c.back}</button>}
      <div className="flex items-end justify-between gap-3">
        <h2 className="font-poppins text-[26px] font-semibold leading-tight text-white lg:text-[30px]">{title}</h2>
        {right}
      </div>
      {sub && <p className="text-[13px] text-white/45">{sub}</p>}
    </div>
  );
}
