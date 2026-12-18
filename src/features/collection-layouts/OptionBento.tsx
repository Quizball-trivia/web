"use client";

import { useLocale } from "@/contexts/LocaleContext";

import Link from "next/link";
import { useState } from "react";

import type { CollectionSlot } from "@/features/profile/season3/collection/api";
import { StarIcon } from "@/features/season-road/art/RoadArt";
import { cn } from "@/lib/utils";
import { SLOT_NAME, byClosest, byRarest, countOwned, nextUp, rarestOwned, rarityColor, type Collectible } from "./model";
import { Art, Bar, Lock, SeeAll, Seal, Sticker, StickerTap, Tap, Thing, TierTag, albumCount, litUp, useHow, useLab, useOwnedStickers, useSeeAll, Wrap } from "./shared";

type TileId = CollectionSlot | "honours";
interface TileDef { id: TileId; name: string; slots: CollectionSlot[]; wide?: boolean }

const TILES: readonly TileDef[] = [
  { id: "frame", name: SLOT_NAME.frame, slots: ["frame"] },
  { id: "jersey", name: SLOT_NAME.jersey, slots: ["jersey"] },
  { id: "kit", name: SLOT_NAME.kit, slots: ["kit"] },
  { id: "ball", name: SLOT_NAME.ball, slots: ["ball"] },
  { id: "celebration", name: SLOT_NAME.celebration, slots: ["celebration"] },
  { id: "card_animation", name: SLOT_NAME.card_animation, slots: ["card_animation"] },
  { id: "style", name: SLOT_NAME.style, slots: ["style"] },
  { id: "stadium", name: SLOT_NAME.stadium, slots: ["stadium"], wide: true },
  { id: "tifo", name: SLOT_NAME.tifo, slots: ["tifo"], wide: true },
  { id: "honours", name: "Medals & titles", slots: ["badge", "title"], wide: true },
];

/**
 * D · Bento. The profile's Collection tab as a summary: the count with "See all collectibles", the rarest earned piece
 * next to what is closest to earn (visitors: more of the owner's best pieces), then one tile per type with three
 * pictures. Tap a picture: the item sheet. A tile's header or "See all": the full page on that type.
 */
export function OptionBento() {
  const { data } = useLab();
  const items = data.items;
  const self = data.isSelf;
  const owned = countOwned(items);
  const star = rarestOwned(items);
  const next = nextUp(items, 3);
  const showcase = items.filter((c) => c.owned && c.key !== star?.key && c.entry.kind === "item").sort(byRarest).slice(0, 3);
  const tiles = TILES.filter((t) => items.some((c) => t.slots.includes(c.slot)));

  return (
    <Wrap>
      <Summary owned={owned} total={items.length} />

      <section className="mt-4 grid gap-3 md:grid-cols-12 md:gap-4">
        <div className={cn("min-w-0 md:col-span-5", self && "order-2 md:order-none")}>{star ? <Featured c={star} /> : <FirstGoal c={next[0] ?? null} self={self} />}</div>
        {self ? (
          <div className="flex min-w-0 flex-col rounded-[18px] bg-surface-play-card p-3.5 md:col-span-7 md:p-4" data-bento="next">
            <div className="mb-2 flex items-center justify-between gap-2">
              <h3 className="font-poppins text-[12px] font-bold uppercase tracking-[0.12em] text-brand-yellow">Closest to earn</h3>
              <SeeAll view="source" filter="locked" label="Browse unlocks" className="-mr-2 h-7" />
            </div>
            <div className="flex flex-col divide-y divide-white/[0.05]">
              {next.map((c) => <Goal key={c.key} c={c} />)}
            </div>
          </div>
        ) : (
          <div className="min-w-0 rounded-[18px] bg-surface-play-card p-3.5 md:col-span-7 md:p-4" data-bento="showcase">
            <h3 className="mb-2 font-poppins text-[12px] font-bold uppercase tracking-[0.12em] text-white/60">More of {data.ownerName}&apos;s best</h3>
            {showcase.length > 0 ? (
              <div className="grid grid-cols-3 gap-2">
                {showcase.map((c) => (
                  <Tap key={c.key} c={c} className="flex flex-col gap-1.5 rounded-[12px] bg-white/[0.035] p-2">
                    <span className="relative block aspect-square w-full shrink-0"><Art c={c} /></span>
                    <span className="truncate font-poppins text-[12px] font-bold text-white">{c.name}</span>
                    <TierTag c={c} />
                  </Tap>
                ))}
              </div>
            ) : <p className="py-6 text-center font-poppins text-[13px] text-white/45">Nothing else earned yet.</p>}
          </div>
        )}
      </section>

      <section className="mt-6 md:mt-8" aria-label="By type">
        <div className="mb-2.5 flex items-center justify-between">
          <h3 className="font-poppins text-[12px] font-bold uppercase tracking-[0.12em] text-white/50">By type</h3>
        </div>
        <div className="grid grid-flow-row-dense grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
          {tiles.map((t) => <SlotTile key={t.id} def={t} items={items.filter((c) => t.slots.includes(c.slot))} self={self} />)}
          {data.album && <AlbumTile />}
        </div>
      </section>
    </Wrap>
  );
}

/** "23 / 66 earned" with the bar, and the way to everything. */
export function Summary({ owned, total }: { owned: number; total: number }) {
  const { t } = useLocale();
  const { data } = useLab();
  const line = data.isSelf ? t("profileCollection.collection.toGo", { n: total - owned }) : data.ownerName;
  return (
    <header data-collection-summary>
      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-baseline gap-2">
            <span className="font-poppins text-[28px] font-bold leading-none tabular-nums text-white md:text-[32px]">{owned}</span>
            <span className="font-poppins text-[15px] font-semibold tabular-nums text-white/45">/ {total} · {t("profileCollection.collection.earned")}</span>
          </div>
          <p className="mt-1.5 font-poppins text-[12px] font-medium text-white/50">{line}</p>
        </div>
        <SeeAll label={t("profileCollection.shelf.all")} className="hidden bg-white/[0.07] hover:bg-white/[0.12] md:inline-flex" />
      </div>
      <Bar value={owned} target={total} className="mt-3 h-1.5" />
      <SeeAll label={t("profileCollection.shelf.all")} className="mt-3 flex min-h-11 w-full justify-between rounded-[12px] bg-white/[0.06] px-4 text-[13px] text-white md:hidden" />
    </header>
  );
}

function Featured({ c }: { c: Collectible }) {
  const color = c.iconic ? "#E9C85B" : rarityColor(c.entry.rarity);
  return (
    <Tap c={c} className="relative flex h-full min-h-[112px] w-full overflow-hidden rounded-[18px] bg-surface-play-card md:min-h-[260px] md:flex-col">
      <span aria-hidden className="pointer-events-none absolute inset-0" style={{ background: `radial-gradient(70% 60% at 30% 55%, ${color}24, transparent 70%)` }} />
      <div className="relative w-[34%] shrink-0 overflow-hidden p-2.5 md:h-[200px] md:w-full md:px-8 md:pt-5"><Art c={c} /></div>
      <div className="relative flex min-w-0 flex-1 flex-col justify-center gap-1 p-3.5 pl-1 md:justify-end md:p-5 md:pt-2">
        <span className="inline-flex items-center gap-1.5 font-poppins text-[10.5px] font-bold uppercase tracking-[0.14em]" style={{ color }}>
          <StarIcon filled className="size-3" />Rarest earned
        </span>
        <span className="line-clamp-2 font-poppins text-[16px] font-bold leading-tight text-white md:text-[18px]">{c.name}</span>
        <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
          <TierTag c={c} />
          <span className="font-poppins text-[11px] font-semibold text-white/45">{SLOT_NAME[c.slot]}</span>
          {c.entry.serial && <span className="font-poppins text-[11px] font-bold text-[#E9C85B]">No. {c.entry.serial.no}</span>}
        </span>
        {c.entry.ownedShare && c.entry.ownedShare.owners > 0 && (
          <span className="font-poppins text-[11.5px] font-semibold text-white/60">{c.entry.ownedShare.owners === 1 ? "Only 1 player owns this" : `Only ${c.entry.ownedShare.owners.toLocaleString()} players own this`}</span>
        )}
      </div>
    </Tap>
  );
}

/** Nothing earned yet: the first one to go for (owner), or a plain line (visitor). */
function FirstGoal({ c, self }: { c: Collectible | null; self: boolean }) {
  return (
    <div className="flex h-full min-h-[150px] flex-col items-start justify-center gap-2 rounded-[18px] bg-surface-play-card p-5">
      <span className="font-poppins text-[16px] font-bold text-white">{self ? "Your first collectible is waiting" : "No collectibles earned yet"}</span>
      {self && c && <span className="font-poppins text-[13px] text-white/55">Closest: {c.name}</span>}
      {self && <Link href="/play" className="mt-1 inline-flex h-9 items-center rounded-full bg-brand-yellow px-4 font-poppins text-[12px] font-bold uppercase text-surface-page">Play</Link>}
    </div>
  );
}

export function Goal({ c }: { c: Collectible }) {
  const how = useHow();
  const p = c.progress;
  return (
    <Tap c={c} className="grid w-full min-w-0 grid-cols-[52px_minmax(0,1fr)] items-center gap-3 py-2.5 first:pt-1 last:pb-0.5">
      <span className="relative size-[52px] rounded-[12px] bg-white/[0.04]">
        <span className="absolute inset-[6%]"><Thing c={litUp(c)} sealSize={22} /></span>
      </span>
      <span className="min-w-0">
        <span className="flex items-baseline justify-between gap-2">
          <span className="truncate font-poppins text-[13.5px] font-bold text-white">{c.name}</span>
          <span className="shrink-0 font-poppins text-[12px] font-bold tabular-nums text-white">{p ? <>{p.value}<span className="text-white/40"> / {p.target}</span></> : <TierTag c={c} />}</span>
        </span>
        <span className="mt-0.5 line-clamp-2 font-poppins text-[12px] leading-snug text-white/60">{how(c)}</span>
        <Bar value={p?.value ?? 0} target={p?.target ?? 1} className="mt-1.5 h-1" />
      </span>
    </Tap>
  );
}

function SlotTile({ def, items, self }: { def: TileDef; items: Collectible[]; self: boolean }) {
  const seeAll = useSeeAll();
  const [open, setOpen] = useState(false);
  const sorted = [...items].sort(byClosest);
  const shown = self ? sorted : sorted.filter((c) => c.owned);
  const have = countOwned(items);
  const honours = def.id === "honours";
  const max = open ? shown.length : honours ? 0 : def.wide ? 2 : 3;
  const href = seeAll(def.id);
  const head = (
    <>
      <span className="min-w-0 flex-1 truncate font-poppins text-[12.5px] font-bold uppercase tracking-[0.06em] text-white/90">{def.name}</span>
      <span className="font-poppins text-[12px] font-bold tabular-nums text-white">{have}<span className="text-white/40">/{items.length}</span></span>
      <span aria-hidden className="text-white/40 transition-transform group-hover/head:translate-x-0.5">›</span>
    </>
  );
  return (
    <div className={cn("flex min-w-0 flex-col gap-2.5 rounded-[16px] bg-surface-play-card p-3 md:p-3.5", def.wide && "col-span-2")} data-bento={def.id}>
      {href ? (
        <Link href={href} className="group/head -mx-1.5 -my-2 flex min-h-11 items-center gap-2 rounded-[10px] px-1.5 hover:bg-white/[0.04]" aria-label={`See all ${def.name}`}>{head}</Link>
      ) : (
        <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} className="group/head -m-1 flex items-center gap-2 rounded-[8px] p-1 text-left hover:bg-white/[0.04]">{head}</button>
      )}
      <Bar value={have} target={items.length} className="h-1" />
      {honours ? <HonourPreview items={sorted} self={self} /> : shown.length === 0 ? (
        <p className="flex min-h-[72px] items-center font-poppins text-[12px] text-white/40">None earned yet</p>
      ) : (
        <div className={cn("grid gap-1.5", def.wide ? "grid-cols-2" : "grid-cols-3")}>
          {shown.slice(0, max).map((c) => <Cell key={c.key} c={c} wide={def.wide} />)}
        </div>
      )}
      {self && !honours && <NextLine c={sorted.find((c) => !c.owned) ?? null} />}
    </div>
  );
}

function Cell({ c, wide }: { c: Collectible; wide?: boolean }) {
  return (
    <Tap c={c} className={cn("relative overflow-hidden rounded-[10px] bg-white/[0.04] transition-colors hover:bg-white/[0.07]", wide ? "aspect-[5/3]" : "aspect-square", c.iconic && "ring-1 ring-inset ring-[#E9C85B]/60")}>
      <span className="absolute inset-[7%]"><Art c={c} /></span>
      {!c.owned && <span className="absolute bottom-1 right-1 flex size-4 items-center justify-center rounded-full bg-black/60"><Lock className="size-2.5" /></span>}
    </Tap>
  );
}

/** The type's next locked piece in words: what to do for it. */
function NextLine({ c }: { c: Collectible | null }) {
  const how = useHow();
  if (!c) return <p className="mt-auto font-poppins text-[12px] font-semibold text-brand-yellow">All earned</p>;
  const p = c.progress;
  return (
    <p className="mt-auto font-poppins text-[12px] leading-snug">
      <span className="block truncate font-semibold text-white/85">Next · {c.name}</span>
      <span className="block truncate text-white/55">{p ? <span className="tabular-nums">{p.value} / {p.target}</span> : how(c)}</span>
    </p>
  );
}

/** Medals as pictures, titles as words with their seal: never a bare seal. */
function HonourPreview({ items, self }: { items: Collectible[]; self: boolean }) {
  const list = self ? items : items.filter((c) => c.owned);
  const medals = list.filter((c) => c.slot === "badge").slice(0, 4);
  const titles = list.filter((c) => c.slot === "title").slice(0, 2);
  if (medals.length + titles.length === 0) return <p className="flex min-h-[72px] items-center font-poppins text-[12px] text-white/40">None earned yet</p>;
  return (
    <div className="grid gap-2 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:items-center">
      <div className="grid grid-cols-4 gap-1.5">
        {medals.map((c) => (
          <Tap key={c.key} c={c} className="relative aspect-square rounded-[10px] bg-white/[0.04] p-1">
            <Thing c={c} />
            {!c.owned && <span className="absolute bottom-1 right-1 flex size-4 items-center justify-center rounded-full bg-black/60"><Lock className="size-2.5" /></span>}
          </Tap>
        ))}
      </div>
      <div className="flex flex-col gap-1.5">
        {titles.map((c) => (
          <Tap key={c.key} c={c} className={cn("flex h-10 items-center gap-2 rounded-[10px] px-2.5", c.owned ? "bg-white/[0.06]" : "bg-white/[0.025]")}>
            <Seal c={c} size={18} />
            <span className={cn("min-w-0 flex-1 truncate font-poppins text-[11.5px] font-bold uppercase tracking-[0.03em]", c.owned ? "text-white" : "text-white/45")}>{c.name}</span>
            <span className="font-poppins text-[9.5px] font-bold uppercase tracking-[0.08em] text-white/35">Title</span>
          </Tap>
        ))}
      </div>
    </div>
  );
}

function AlbumTile() {
  const { data } = useLab();
  const seeAll = useSeeAll();
  const album = data.album!;
  const a = albumCount(album);
  const fan = useOwnedStickers(album, 4);
  const regions = [...album.pages].map((p) => ({ p, c: albumCount(album, [p]) })).sort((x, y) => y.c.have - x.c.have).slice(0, 3);
  const href = seeAll("album");
  return (
    <div className="col-span-2 flex min-w-0 gap-4 overflow-hidden rounded-[16px] bg-surface-play-card p-3 md:p-3.5" data-bento="album">
      <div className="relative flex h-[118px] w-[118px] shrink-0 items-center justify-center md:w-[150px]" aria-hidden={!!href}>
        {fan.map(({ page, sticker }, i) => {
          const mid = (fan.length - 1) / 2;
          return (
            <span key={sticker.num} className="absolute w-[58px] md:w-[66px]" style={{ transform: `translateX(${(i - mid) * 22}px) rotate(${(i - mid) * 8}deg)`, zIndex: 10 - Math.abs(i - mid) }}>
              {href ? <Sticker page={page} sticker={sticker} owned thin /> : <StickerTap page={page} sticker={sticker} owned thin />}
            </span>
          );
        })}
      </div>
      <div className="flex min-w-0 flex-1 flex-col justify-center gap-2">
        <div className="flex flex-wrap items-baseline gap-2">
          <span className="font-poppins text-[12.5px] font-bold uppercase tracking-[0.06em] text-white/90">Sticker album</span>
          <span className="font-poppins text-[12px] font-bold tabular-nums text-white">{a.have}<span className="text-white/40">/{a.total}</span></span>
        </div>
        <Bar value={a.have} target={a.total} className="h-1" />
        <div className="flex flex-wrap gap-1">
          {regions.map(({ p, c }) => (
            <span key={p.code} className="inline-flex items-center gap-1 rounded-full bg-white/[0.05] px-2 py-0.5 font-poppins text-[10.5px] font-bold text-white/60">
              <span className="size-1.5 rounded-full" style={{ background: p.accent }} />{p.code}<span className="tabular-nums text-white/40">{c.have}/{c.total}</span>
            </span>
          ))}
        </div>
        {href && <SeeAll group="album" label="Open album" className="-ml-3 self-start" />}
      </div>
    </div>
  );
}
