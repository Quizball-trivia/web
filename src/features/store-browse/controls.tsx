"use client";

import { useMemo, useState, type ReactNode } from "react";
import { Award, Coins, Flag, Frame, LifeBuoy, PartyPopper, Search, Shirt, SlidersHorizontal, Sparkles, Volleyball, X, type LucideIcon } from "lucide-react";

import { useLocale } from "@/contexts/LocaleContext";
import { useFlairCopy } from "@/features/flair/copy";
import { cn } from "@/lib/utils";
import type { AvatarCustomization } from "@/types/game";
import { applyFilters, facets, KIT_SUBS, NO_FILTERS, RARITY_HEX, sortItems, type BrowseItem, type Filters, type ItemRarity, type OwnFilter, type SlotId, type SortId } from "./catalog";
import { fill, useBrowseCopy } from "./copy";
import { DetailSheet } from "./ItemDetail";
import { ItemTile } from "./ItemTile";
import { useRemembered } from "./useBrowseCatalog";

export const SLOT_ICON: Record<SlotId, LucideIcon> = {
  frames: Frame,
  titles: Award,
  celebrations: PartyPopper,
  entrances: Flag,
  balls: Volleyball,
  cardAnimations: Sparkles,
  kit: Shirt,
  helplines: LifeBuoy,
  coins: Coins,
};

const SORTS: SortId[] = ["featured", "priceLow", "priceHigh", "rarity", "name"];
const RARITIES: ItemRarity[] = ["starter", "common", "rare", "epic", "legendary"];
const OWNS: OwnFilter[] = ["all", "notOwned", "owned", "earn"];

/** Filters for one view; the sort is remembered across visits (players hate a sort that resets). */
export function useFilters(storageKey = "qb.proto.storeSort.v1") {
  const [filters, setFilters] = useState<Filters>(NO_FILTERS);
  const [sort, setSort] = useRemembered<SortId>(storageKey, "featured", SORTS);
  return { filters, setFilters, sort, setSort, reset: () => setFilters(NO_FILTERS) };
}
export type FilterApi = ReturnType<typeof useFilters>;

export function useFiltered(items: BrowseItem[], api: FilterApi, isUnseen: (k: string) => boolean, ownedFirst = false) {
  const { c } = useBrowseCopy();
  return useMemo(() => sortItems(applyFilters(items, api.filters, isUnseen, (r) => c.rarity[r]), api.sort, ownedFirst), [items, api.filters, api.sort, isUnseen, ownedFirst, c]);
}

/** Only the filters that mean something for this slot (Titles: no rarity, no price; Coins: nothing to own). */
function useOptions(items: BrowseItem[]) {
  const f = facets(items);
  const owns = OWNS.filter((o) => o === "all" || (f.own && (o === "owned" || (o === "notOwned" && f.buy) || (o === "earn" && f.earn))));
  const sorts = SORTS.filter((s) => (s !== "priceLow" && s !== "priceHigh") || f.price).filter((s) => s !== "rarity" || f.rarity);
  return { owns: owns.length > 1 ? owns : [], sorts, rarity: f.rarity, isNew: f.isNew };
}

/** Labels for the own filter and sorts. */
export function useLabels() {
  const { c } = useBrowseCopy();
  const own: Record<OwnFilter, string> = { all: c.all, owned: c.owned, notOwned: c.notOwned, earn: c.earnOnly };
  const sort: Record<SortId, string> = { featured: c.sortFeatured, priceLow: c.sortPriceLow, priceHigh: c.sortPriceHigh, rarity: c.sortRarity, name: c.sortName };
  return { own, sort };
}

export function Chip({ active, onClick, children, className, dot }: { active?: boolean; onClick?: () => void; children: ReactNode; className?: string; dot?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 font-poppins text-[12px] font-semibold transition-colors",
        active ? "border-white bg-white text-black" : "border-white/15 text-white/80 hover:border-white/35",
        className,
      )}
    >
      {dot && <span className="size-2 rounded-full" style={{ background: dot }} />}
      {children}
    </button>
  );
}

/** Kit parts or the helplines' game: a row of sub-chips above the grid. */
export function SubChips({ slot, items, api }: { slot: SlotId; items: BrowseItem[]; api: FilterApi }) {
  const { t } = useLocale();
  const { c } = useBrowseCopy();
  const { copy: flair } = useFlairCopy();
  if (slot !== "kit" && slot !== "helplines") return null;
  const subs =
    slot === "kit"
      ? KIT_SUBS.filter((s) => items.some((i) => i.sub === s.id)).map((s) => ({ id: s.id, label: s.id === "boots" ? c.bootsKit : t(s.title), n: items.filter((i) => i.sub === s.id).length }))
      : [
          { id: "zone_match", label: flair.games.zone_match, n: items.filter((i) => i.sub === "zone_match").length },
        ];
  const set = (sub: string | null) => api.setFilters({ ...api.filters, sub });
  return (
    <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] lg:mx-0 lg:flex-wrap lg:px-0">
      <Chip active={!api.filters.sub} onClick={() => set(null)}>{c.all}</Chip>
      {subs.map((s) => (
        <Chip key={s.id} active={api.filters.sub === s.id} onClick={() => set(s.id)}>
          {s.label} <span className="opacity-60">{s.n}</span>
        </Chip>
      ))}
      {slot === "helplines" && (
        <>
          <Chip className="opacity-40">{flair.games.tenable} · {c.coinsSoon}</Chip>
          <Chip className="opacity-40">{flair.games.auction} · {c.coinsSoon}</Chip>
        </>
      )}
    </div>
  );
}

/** Desktop: every filter inline above the grid. */
export function InlineFilters({ api, items, count }: { api: FilterApi; items: BrowseItem[]; count: number }) {
  const { c } = useBrowseCopy();
  const labels = useLabels();
  const opt = useOptions(items);
  const f = api.filters;
  const set = (patch: Partial<Filters>) => api.setFilters({ ...f, ...patch });
  return (
    <div className="flex flex-wrap items-center gap-2">
      <label className="flex h-9 min-w-[220px] flex-1 items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-3 focus-within:border-white/40">
        <Search className="size-4 text-white/50" />
        <input value={f.query} onChange={(e) => set({ query: e.target.value })} placeholder={c.search} className="min-w-0 flex-1 bg-transparent text-[13px] text-white outline-none placeholder:text-white/40" />
        {f.query && <button type="button" onClick={() => set({ query: "" })} aria-label={c.clearFilters}><X className="size-4 text-white/60" /></button>}
      </label>
      {opt.owns.length > 0 && (
        <div className="flex gap-1.5">
          {opt.owns.map((o) => <Chip key={o} active={f.own === o} onClick={() => set({ own: o })}>{labels.own[o]}</Chip>)}
        </div>
      )}
      {opt.isNew && <Chip active={f.newOnly} onClick={() => set({ newOnly: !f.newOnly })}>{c.isNew}</Chip>}
      <div className={cn("flex gap-1.5", !opt.rarity && "hidden")}>
        {RARITIES.map((r) => (
          <Chip key={r} dot={RARITY_HEX[r]} active={f.rarities.includes(r)} onClick={() => set({ rarities: f.rarities.includes(r) ? f.rarities.filter((x) => x !== r) : [...f.rarities, r] })}>
            {c.rarity[r]}
          </Chip>
        ))}
      </div>
      <SortSelect api={api} sorts={opt.sorts} />
      <span className="ml-auto text-[12px] text-white/50">{fill(c.items, { n: count })}</span>
    </div>
  );
}

export function SortSelect({ api, className, sorts = SORTS }: { api: FilterApi; className?: string; sorts?: SortId[] }) {
  const { c } = useBrowseCopy();
  const labels = useLabels();
  return (
    <label className={cn("flex h-8 min-w-0 items-center gap-1.5 rounded-full border border-white/15 px-3 text-[12px] text-white/70", className)}>
      <span className="hidden shrink-0 sm:inline">{c.sort}</span>
      <select value={api.sort} onChange={(e) => api.setSort(e.target.value as SortId)} className="min-w-0 truncate bg-transparent font-semibold text-white outline-none [&>option]:bg-surface-page">
        {sorts.map((s) => <option key={s} value={s}>{labels.sort[s]}</option>)}
      </select>
    </label>
  );
}

/** Applied filters as removable chips (they stay in sight after the tray closes). */
export function AppliedChips({ api }: { api: FilterApi }) {
  const { c } = useBrowseCopy();
  const labels = useLabels();
  const f = api.filters;
  const chips: { key: string; label: string; clear: () => void }[] = [];
  if (f.own !== "all") chips.push({ key: "own", label: labels.own[f.own], clear: () => api.setFilters({ ...f, own: "all" }) });
  if (f.newOnly) chips.push({ key: "new", label: c.isNew, clear: () => api.setFilters({ ...f, newOnly: false }) });
  for (const r of f.rarities) chips.push({ key: r, label: c.rarity[r], clear: () => api.setFilters({ ...f, rarities: f.rarities.filter((x) => x !== r) }) });
  if (f.query) chips.push({ key: "q", label: `“${f.query}”`, clear: () => api.setFilters({ ...f, query: "" }) });
  if (!chips.length) return null;
  return (
    <div className="-mx-4 flex gap-1.5 overflow-x-auto px-4 [scrollbar-width:none]">
      {chips.map((chip) => (
        <button key={chip.key} type="button" onClick={chip.clear} className="flex h-7 shrink-0 items-center gap-1 rounded-full bg-white/12 bg-white/10 pl-2.5 pr-1.5 text-[12px] font-semibold text-white">
          {chip.label}
          <X className="size-3.5 text-white/70" />
        </button>
      ))}
      <button type="button" onClick={api.reset} className="h-7 shrink-0 px-2 text-[12px] font-semibold text-white/60 underline">{c.clearFilters}</button>
    </div>
  );
}

/** Phone: the Filter button (text, not just an icon) and the tray with a live result count. */
export function FilterButton({ api, onOpen }: { api: FilterApi; onOpen: () => void }) {
  const { c } = useBrowseCopy();
  const f = api.filters;
  const n = (f.own !== "all" ? 1 : 0) + (f.newOnly ? 1 : 0) + f.rarities.length + (f.query ? 1 : 0);
  return (
    <button type="button" onClick={onOpen} className="flex h-8 shrink-0 items-center gap-1.5 rounded-full border border-white/25 bg-surface-page px-3 font-poppins text-[12px] font-semibold text-white" data-browse-filter>
      <SlidersHorizontal className="size-3.5" />
      {c.filters}
      {n > 0 && <span className="flex size-4 items-center justify-center rounded-full bg-brand-yellow text-[10px] font-extrabold text-black">{n}</span>}
    </button>
  );
}

export function FilterTray({ open, onClose, api, items, countFor }: { open: boolean; onClose: () => void; api: FilterApi; items: BrowseItem[]; countFor: (f: Filters) => number }) {
  const { c } = useBrowseCopy();
  const labels = useLabels();
  const opt = useOptions(items);
  const f = api.filters;
  const set = (patch: Partial<Filters>) => api.setFilters({ ...f, ...patch });
  return (
    <DetailSheet open={open} onClose={onClose}>
      <div className="space-y-4" data-browse-tray>
        <label className="flex h-10 items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-3">
          <Search className="size-4 text-white/50" />
          <input value={f.query} onChange={(e) => set({ query: e.target.value })} placeholder={c.search} className="min-w-0 flex-1 bg-transparent text-[14px] text-white outline-none placeholder:text-white/40" />
        </label>
        <div className="flex flex-wrap gap-2">
          {opt.owns.map((o) => <Chip key={o} active={f.own === o} onClick={() => set({ own: o })}>{labels.own[o]}</Chip>)}
          {opt.isNew && <Chip active={f.newOnly} onClick={() => set({ newOnly: !f.newOnly })}>{c.isNew}</Chip>}
        </div>
        <div className={cn(!opt.rarity && "hidden")}>
          <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-white/50">{c.sortRarity}</p>
          <div className="flex flex-wrap gap-2">
            {RARITIES.map((r) => (
              <Chip key={r} dot={RARITY_HEX[r]} active={f.rarities.includes(r)} onClick={() => set({ rarities: f.rarities.includes(r) ? f.rarities.filter((x) => x !== r) : [...f.rarities, r] })}>
                {c.rarity[r]}
              </Chip>
            ))}
          </div>
        </div>
        <div>
          <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-white/50">{c.sort}</p>
          <div className="flex flex-wrap gap-2">
            {opt.sorts.map((s) => <Chip key={s} active={api.sort === s} onClick={() => api.setSort(s)}>{labels.sort[s]}</Chip>)}
          </div>
        </div>
        <div className="flex gap-2 pt-1">
          <button type="button" onClick={api.reset} className="h-12 flex-1 rounded-full border border-white/20 font-poppins text-[14px] font-semibold text-white">{c.clearFilters}</button>
          <button type="button" onClick={onClose} className="h-12 flex-[2] rounded-full bg-white font-poppins text-[14px] font-bold text-black" data-browse-tray-count>
            {fill(c.items, { n: countFor(f) })}
          </button>
        </div>
      </div>
    </DetailSheet>
  );
}

/** One slot's items as a dense grid: 3 columns at 390 px, 5–6 on desktop. */
export function Grid({
  items,
  customization,
  selectedKey,
  onSelect,
  onHover,
  isUnseen,
  ghostEarn,
  dimUnowned,
  className,
}: {
  items: BrowseItem[];
  customization: AvatarCustomization;
  selectedKey?: string | null;
  onSelect: (item: BrowseItem) => void;
  onHover?: (item: BrowseItem) => void;
  isUnseen: (key: string) => boolean;
  ghostEarn?: boolean;
  dimUnowned?: boolean;
  className?: string;
}) {
  const { c } = useBrowseCopy();
  if (!items.length) return <p className="py-12 text-center text-[14px] text-white/60">{c.noResults}</p>;
  return (
    <div className={cn("grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-[repeat(auto-fill,minmax(140px,1fr))] lg:gap-3", className)} data-browse-grid>
      {items.map((item) => (
        <ItemTile
          key={item.key}
          item={item}
          customization={customization}
          selected={selectedKey === item.key}
          unseen={item.isNew && isUnseen(item.key)}
          onSelect={onSelect}
          onHover={onHover}
          ghostEarn={ghostEarn}
          dimUnowned={dimUnowned}
          compact
        />
      ))}
    </div>
  );
}
