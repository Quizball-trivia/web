"use client";

import { useMemo, useState } from "react";
import { ChevronRight } from "lucide-react";

import { cn } from "@/lib/utils";
import { LOOK_SLOTS, progress, RARITY_HEX, RARITY_RANK, sortItems, type BrowseItem, type ItemRarity, type SlotId } from "../catalog";
import { fill, useBrowseCopy } from "../copy";
import { Chip, Grid, SLOT_ICON } from "../controls";
import { DetailHost, ItemDetail, useIsDesktop } from "../ItemDetail";
import { ItemThumb } from "../ItemThumb";
import { useSlotName, type Browse } from "../useBrowse";
import { PlainSlotPage, usePageNav } from "./OptionShopWindow";

const ALBUM_SLOTS: SlotId[] = ["frames", "celebrations", "entrances", "balls", "cardAnimations", "kit"];

const pct = (p: { owned: number; total: number }) => (p.total ? Math.round((p.owned / p.total) * 100) : 0);

function Bar({ value, className }: { value: number; className?: string }) {
  return (
    <span className={cn("block h-1.5 overflow-hidden rounded-full bg-white/10", className)}>
      <span className="block h-full rounded-full bg-brand-green-light" style={{ width: `${value}%` }} />
    </span>
  );
}

/**
 * D · Collection: the catalogue as an album. Per slot and per set "X/Y owned"; what you lack stays visible (dimmed,
 * with its price), earn-only items you lack are silhouettes with "How to get it". The total is only shown once it
 * is encouraging (10 % or more).
 */
export function OptionCollection({ b }: { b: Browse }) {
  const nav = usePageNav<{ slot: SlotId; group?: "rarity" | "set" }>();
  const page = nav.page;
  if (page && (page.slot === "helplines" || page.slot === "coins")) return <PlainSlotPage b={b} slot={page.slot} onBack={nav.back} />;
  if (page) return <Album key={page.slot} b={b} slot={page.slot} initialGroup={page.group} onBack={nav.back} onSlot={(slot) => nav.replace({ slot })} />;
  return <Overview b={b} open={(slot, group) => nav.open({ slot, group })} />;
}

function Overview({ b, open }: { b: Browse; open: (s: SlotId, group?: "rarity" | "set") => void }) {
  const { c } = useBrowseCopy();
  const slotName = useSlotName();
  const all = useMemo(() => ALBUM_SLOTS.flatMap((s) => b.bySlot.get(s) ?? []), [b.bySlot]);
  const total = progress(all);
  const sets = useMemo(() => {
    const map = new Map<string, BrowseItem[]>();
    for (const i of all) if (i.set && !i.bundle) map.set(i.set, [...(map.get(i.set) ?? []), i]);
    return [...map.entries()].map(([name, items]) => ({ name, items, p: progress(items) })).sort((a, z) => pct(z.p) - pct(a.p));
  }, [all]);

  return (
    <div className="space-y-6 pb-10">
      <header className="rounded-[16px] border border-white/10 bg-surface-card-deeper p-4">
        <h2 className="font-poppins text-[22px] font-bold text-white">{c.yourCollection}</h2>
        {pct(total) >= 10 ? (
          <div className="mt-2 flex items-center gap-3">
            <Bar value={pct(total)} className="flex-1" />
            <span className="font-poppins text-[14px] font-bold text-white">{total.owned}/{total.total}</span>
          </div>
        ) : (
          <p className="mt-1 text-[13px] text-white/60">{fill(c.items, { n: total.total })}</p>
        )}
      </header>

      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        {ALBUM_SLOTS.filter((s) => (b.bySlot.get(s) ?? []).length).map((s) => {
          const items = (b.bySlot.get(s) ?? []).filter((i) => !i.bundle);
          const p = progress(items);
          const Icon = SLOT_ICON[s];
          const best = sortItems(items.filter((i) => i.owned), "rarity")[0] ?? sortItems(items, "rarity")[0];
          return (
            <button key={s} type="button" onClick={() => open(s)} className="flex flex-col gap-2 rounded-[14px] border border-white/10 bg-store-card p-3 text-left hover:border-white/30" data-collection-slot={s}>
              <span className="flex items-center gap-2">
                <Icon className="size-4 text-white/70" />
                <span className="flex-1 truncate font-poppins text-[14px] font-bold text-white">{slotName(s)}</span>
                <ChevronRight className="size-4 text-white/40" />
              </span>
              <span className="relative mx-auto block h-[84px] w-full overflow-hidden rounded-[10px] bg-white/[0.03]">
                {best && <ItemThumb item={best} customization={b.look.customization} ghost={!best.owned && best.acquire === "earn"} />}
              </span>
              <span className="flex items-center gap-2">
                <Bar value={pct(p)} className="flex-1" />
                <span className="font-poppins text-[12px] font-bold text-white">{p.owned}/{p.total}</span>
              </span>
              <RarityDots items={items} />
            </button>
          );
        })}
      </div>

      {sets.length > 0 && (
        <section>
          <h3 className="mb-2 font-poppins text-[17px] font-bold text-white">{c.bundles}</h3>
          <div className="grid gap-2 lg:grid-cols-2">
            {sets.map((set) => (
              <button key={set.name} type="button" onClick={() => open(set.items[0].slot, "set")} className="flex items-center gap-3 rounded-[12px] border border-white/10 bg-store-card p-2.5 text-left hover:border-white/30">
                <span className="flex shrink-0 -space-x-3">
                  {set.items.slice(0, 4).map((i) => (
                    <span key={i.key} className="relative size-10 overflow-hidden rounded-full border-2 border-store-card bg-surface-card-deeper">
                      <ItemThumb item={i} customization={b.look.customization} ghost={!i.owned && i.acquire === "earn"} />
                    </span>
                  ))}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-poppins text-[14px] font-semibold text-white">{set.name}</span>
                  <Bar value={pct(set.p)} className="mt-1" />
                </span>
                <span className="font-poppins text-[13px] font-bold text-white">{set.p.owned}/{set.p.total}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      <div className="grid grid-cols-2 gap-2 lg:max-w-[640px]">
        {(["helplines", "coins"] as const).filter((s) => (b.bySlot.get(s) ?? []).length).map((s) => {
          const Icon = SLOT_ICON[s];
          return (
            <button key={s} type="button" onClick={() => open(s)} className="flex h-12 items-center gap-2 rounded-[12px] border border-white/10 px-3 text-left text-white/80 hover:border-white/30">
              <Icon className="size-4" /><span className="flex-1 font-poppins text-[13px] font-semibold">{slotName(s)}</span><ChevronRight className="size-4 text-white/40" />
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Owned / total per rarity, as coloured pips. */
function RarityDots({ items }: { items: BrowseItem[] }) {
  const rows = (["starter", "common", "rare", "epic", "legendary"] as ItemRarity[])
    .map((r) => ({ r, total: items.filter((i) => i.rarity === r).length, owned: items.filter((i) => i.rarity === r && i.owned).length }))
    .filter((x) => x.total);
  if (!rows.length) return null;
  return (
    <span className="flex flex-wrap gap-x-2 gap-y-0.5">
      {rows.map((x) => (
        <span key={x.r} className="flex items-center gap-1 text-[10px] text-white/60">
          <span className="size-1.5 rounded-full" style={{ background: RARITY_HEX[x.r] }} />
          {x.owned}/{x.total}
        </span>
      ))}
    </span>
  );
}

function Album({ b, slot, initialGroup, onBack, onSlot }: { b: Browse; slot: SlotId; initialGroup?: "rarity" | "set"; onBack: () => void; onSlot: (s: SlotId) => void }) {
  const { c } = useBrowseCopy();
  const slotName = useSlotName();
  const desktop = useIsDesktop();
  const [group, setGroup] = useState<"rarity" | "set">(initialGroup ?? "rarity");
  const [selected, setSelected] = useState<string | null>(null);
  const items = useMemo(() => (b.bySlot.get(slot) ?? []).filter((i) => !i.bundle), [b.bySlot, slot]);
  const p = progress(items);
  const leaveTo = (next: SlotId | null) => {
    b.markSlotSeen(slot);
    setSelected(null);
    if (next) onSlot(next);
    else onBack();
  };

  const groups = useMemo(() => {
    const map = new Map<string, BrowseItem[]>();
    const keyOf = (i: BrowseItem) => (group === "set" ? i.set ?? "—" : i.acquire === "earn" ? c.earnOnly : c.rarity[i.rarity ?? "free"]);
    const sorted = [...items].sort((a, z) => RARITY_RANK[z.rarity ?? "free"] - RARITY_RANK[a.rarity ?? "free"] || a.order - z.order);
    for (const i of sorted) map.set(keyOf(i), [...(map.get(keyOf(i)) ?? []), i]);
    return [...map.entries()];
  }, [items, group, c]);
  const hasSets = items.some((i) => i.set);
  const shown = selected ? b.byKey.get(selected) ?? null : null;

  return (
    <div className="flex gap-5 pb-10">
      <div className="min-w-0 flex-1 space-y-4">
        <div className="sticky top-0 z-[30] -mx-4 space-y-2 bg-surface-page px-4 pb-2 pt-2 lg:static lg:mx-0 lg:px-0">
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => leaveTo(null)} className="text-[13px] font-semibold text-white/60 hover:text-white">← {c.back}</button>
            <div className="-mr-4 flex min-w-0 flex-1 justify-end gap-1.5 overflow-x-auto pr-4 [scrollbar-width:none] lg:mr-0 lg:pr-0">
              {ALBUM_SLOTS.map((s) => {
                const Icon = SLOT_ICON[s];
                return (
                  <button key={s} type="button" onClick={() => s !== slot && leaveTo(s)} aria-label={slotName(s)} className={cn("flex size-8 shrink-0 items-center justify-center rounded-full border", s === slot ? "border-white bg-white text-black" : "border-white/15 text-white/70")}>
                    <Icon className="size-4" />
                  </button>
                );
              })}
            </div>
          </div>
          <div className="flex items-end justify-between gap-3">
            <h2 className="font-poppins text-[22px] font-bold text-white">{slotName(slot)}</h2>
            <span className="font-poppins text-[15px] font-bold text-white">{p.owned}/{p.total}</span>
          </div>
          <Bar value={pct(p)} />
          {hasSets && (
            <div className="flex gap-1.5">
              <Chip active={group === "rarity"} onClick={() => setGroup("rarity")}>{c.sortRarity}</Chip>
              <Chip active={group === "set"} onClick={() => setGroup("set")}>{c.bundles}</Chip>
            </div>
          )}
        </div>
        {groups.map(([name, list]) => {
          const gp = progress(list);
          return (
            <section key={name}>
              <h3 className="mb-2 flex items-center gap-2 font-poppins text-[13px] font-bold uppercase tracking-wide text-white/75">
                {name === "—" ? c.all : name}
                <span className="font-semibold normal-case text-white/45">{gp.owned}/{gp.total}</span>
              </h3>
              <Grid items={list} customization={b.look.customization} selectedKey={selected} onSelect={(i) => setSelected(i.key)} isUnseen={b.seen.isUnseen} ghostEarn dimUnowned />
            </section>
          );
        })}
      </div>
      <DetailHost desktop={desktop} open={!!shown} onClose={() => setSelected(null)} empty={<p className="text-[13px] text-white/50">{fill(c.ownedCount, p)}</p>}>
        {shown && <ItemDetail coins={b.coins} item={shown} look={b.look} byKey={b.byKey} customization={b.look.customization} onEquip={b.equip} onSelect={(i) => setSelected(i.key)} showPreview={LOOK_SLOTS.includes(shown.slot)} />}
      </DetailHost>
    </div>
  );
}
