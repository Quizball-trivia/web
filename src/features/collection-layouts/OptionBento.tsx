"use client";

import { useState } from "react";

import type { CollectionSlot } from "@/features/profile/season3/collection/api";
import { ChevronIcon, StarIcon } from "@/features/season-road/art/RoadArt";
import { cn } from "@/lib/utils";
import { FAMILY, SLOT_NAME, byClosest, bySlot, countOwned, nextUp, rarestOwned, rarityColor, type Collectible } from "./model";
import { Art, Bar, Lock, Ring, Sticker, StickerTap, Tap, Thing, TierTag, albumCount, useLab, useOwnedStickers } from "./shared";

type CardId = CollectionSlot | "album" | "honours";

/** Bento sizes on the 12-column desktop grid (6 on phones). */
const SIZE: Partial<Record<CardId, string>> = {
  frame: "col-span-6 lg:col-span-6 lg:row-span-2",
  album: "col-span-6 lg:col-span-6 lg:row-span-2",
  stadium: "col-span-6 lg:col-span-4",
  tifo: "col-span-6 lg:col-span-4",
  honours: "col-span-6 lg:col-span-8",
};
const DEFAULT_SIZE = "col-span-3 lg:col-span-2";

/**
 * D · Bento dashboard. A hero with the overall ring, your rarest piece in the spotlight and the three closest to earn;
 * then one tile per slot (a mini grid of the items + its count). A tile opens in place to its full set.
 */
export function OptionBento() {
  const { data } = useLab();
  const items = data.items;
  const [open, setOpen] = useState<CardId | null>(null);
  const owned = countOwned(items);
  const star = rarestOwned(items);
  const next = nextUp(items, 3);
  const slots = (["frame", "jersey", "kit", "ball", "celebration", "card_animation", "stadium", "tifo"] as CollectionSlot[]).filter((s) => bySlot(items, s).length > 0);
  const honours = items.filter((c) => c.slot === "title" || c.slot === "badge");

  return (
    <div className="mx-auto w-full max-w-[1240px] px-4 pb-16 pt-6 md:px-8 md:pt-10">
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-12 lg:gap-4">
        <div className="flex flex-col items-center justify-center gap-2 rounded-[20px] bg-surface-play-card p-4 lg:col-span-3 lg:p-6">
          <Ring value={owned} total={items.length} size={124} stroke={11}>
            <span className="font-poppins text-[30px] font-extrabold leading-none tabular-nums text-white">{owned}</span>
            <span className="mt-1 font-poppins text-[11px] font-bold tabular-nums text-white/45">of {items.length}</span>
          </Ring>
          <span className="font-poppins text-[11px] font-bold uppercase tracking-[0.14em] text-white/55">Collected</span>
        </div>
        {star && <Spotlight c={star} />}
        <div className="col-span-2 lg:col-span-5">
          <div className="mb-2 flex items-center justify-between px-1">
            <span className="font-poppins text-[11px] font-bold uppercase tracking-[0.14em] text-brand-yellow">Next to unlock</span>
          </div>
          <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0">
            {next.map((c) => <NextCard key={c.key} c={c} />)}
          </div>
        </div>
      </section>

      <section className="mt-6 grid auto-rows-[minmax(150px,auto)] grid-cols-6 gap-3 lg:mt-8 lg:grid-cols-12 lg:gap-4" style={{ gridAutoFlow: "dense" }}>
        {slots.map((s) => (
          <SlotTile key={s} id={s} name={SLOT_NAME[s]} items={bySlot(items, s).sort(byClosest)} open={open === s} onToggle={() => setOpen(open === s ? null : s)} />
        ))}
        {data.album && <AlbumTile open={open === "album"} onToggle={() => setOpen(open === "album" ? null : "album")} />}
        {honours.length > 0 && <SlotTile id="honours" name="Medals & titles" items={honours.sort(byClosest)} open={open === "honours"} onToggle={() => setOpen(open === "honours" ? null : "honours")} />}
      </section>
    </div>
  );
}

function Spotlight({ c }: { c: Collectible }) {
  const color = c.iconic ? "#E9C85B" : rarityColor(c.entry.rarity);
  return (
    <Tap c={c} className="relative flex min-h-[190px] flex-col overflow-hidden rounded-[20px] p-4 lg:col-span-4 lg:min-h-[250px] lg:p-5"
      style={{ background: `radial-gradient(90% 70% at 50% 60%, ${color}33, transparent 70%), linear-gradient(180deg,#14262E,#0C171C)` }}>
      <span className="relative z-[1] inline-flex items-center gap-1.5 font-poppins text-[10.5px] font-bold uppercase tracking-[0.14em]" style={{ color }}>
        <StarIcon filled className="size-3" />Rarest
      </span>
      <div className="relative min-h-0 flex-1 py-2"><Art c={c} /></div>
      <div className="relative z-[1]">
        <div className="truncate font-poppins text-[13px] font-bold text-white lg:text-[15px]">{c.name}</div>
        <div className="flex items-center gap-2">
          <TierTag c={c} />
          {c.entry.serial && <span className="font-poppins text-[10.5px] font-bold text-white/50">No. {c.entry.serial.no}</span>}
        </div>
      </div>
    </Tap>
  );
}

function NextCard({ c }: { c: Collectible }) {
  const p = c.progress;
  const color = FAMILY[c.family].color;
  return (
    <Tap c={c} className="flex w-[230px] shrink-0 items-center gap-3 rounded-[16px] bg-surface-play-card p-2.5 pr-4 transition-colors hover:bg-surface-play-card-hover lg:w-full">
      <div className="relative size-[60px] shrink-0 rounded-[12px] bg-white/[0.04]"><Thing c={c} sealSize={30} /></div>
      <div className="min-w-0 flex-1">
        <div className="truncate font-poppins text-[13px] font-bold text-white">{c.name}</div>
        <div className="mt-1.5 flex items-center gap-2">
          <Bar value={p?.value ?? 0} target={p?.target ?? 1} color={color} className="h-1.5 flex-1" />
          <span className="font-poppins text-[11px] font-bold tabular-nums text-white/70">{p ? `${p.value}/${p.target}` : c.stepLabel}</span>
        </div>
      </div>
    </Tap>
  );
}

function TileHead({ name, have, total, open, onToggle }: { name: string; have: number; total: number; open: boolean; onToggle: () => void }) {
  return (
    <button type="button" onClick={onToggle} aria-expanded={open} className="flex w-full items-center gap-2 text-left">
      <span className="min-w-0 flex-1 truncate font-poppins text-[12px] font-bold uppercase tracking-[0.08em] text-white/85">{name}</span>
      <span className="font-poppins text-[12px] font-bold tabular-nums text-white">{have}<span className="text-white/35">/{total}</span></span>
      <ChevronIcon dir="right" className={cn("size-3.5 text-white/40 transition-transform", open && "rotate-90")} />
    </button>
  );
}

function SlotTile({ id, name, items, open, onToggle }: { id: CardId; name: string; items: Collectible[]; open: boolean; onToggle: () => void }) {
  const have = countOwned(items);
  const big = id === "frame" || id === "honours";
  const wide = id === "stadium" || id === "tifo";
  const max = open ? items.length : big ? 12 : wide ? 3 : 4;
  return (
    <div className={cn("flex flex-col gap-3 rounded-[18px] bg-surface-play-card p-3.5 lg:p-4", open ? "col-span-6 lg:col-span-12" : SIZE[id] ?? DEFAULT_SIZE)} data-bento={id}>
      <TileHead name={name} have={have} total={items.length} open={open} onToggle={onToggle} />
      <Bar value={have} target={items.length} className="h-1" />
      <div className={cn("grid flex-1 gap-1.5", open ? (wide ? "grid-cols-2 lg:grid-cols-4" : "grid-cols-3 sm:grid-cols-4 lg:grid-cols-8")
        : big ? "grid-cols-4 lg:grid-cols-6" : wide ? "grid-cols-3" : "grid-cols-2")}>
        {items.slice(0, max).map((c) => (
          <Tap key={c.key} c={c} className={cn("relative rounded-[10px] bg-white/[0.035]", wide ? "aspect-[5/3]" : "aspect-square", c.iconic && "ring-1 ring-inset ring-[#E9C85B]/60")}>
            <span className="absolute inset-[6%]"><Thing c={c} sealSize={open ? 34 : 24} /></span>
            {!c.owned && <span className="absolute bottom-1 right-1"><Lock className="size-2.5 text-white/40" /></span>}
            {open && (
              <span className="absolute inset-x-1.5 bottom-1.5 flex items-center gap-1">
                {c.progress && <Bar value={c.progress.value} target={c.progress.target} className="h-1 flex-1" />}
              </span>
            )}
          </Tap>
        ))}
      </div>
      {!open && items.length > max && (
        <button type="button" onClick={onToggle} className="self-start font-poppins text-[11px] font-bold text-white/45 hover:text-white">+{items.length - max} more</button>
      )}
    </div>
  );
}

function AlbumTile({ open, onToggle }: { open: boolean; onToggle: () => void }) {
  const { data } = useLab();
  const album = data.album!;
  const a = albumCount(album);
  const fan = useOwnedStickers(album, 5);
  return (
    <div className={cn("flex flex-col gap-3 overflow-hidden rounded-[18px] p-3.5 lg:p-4", open ? "col-span-6 lg:col-span-12" : SIZE.album)}
      style={{ background: "radial-gradient(80% 60% at 50% 70%, rgba(255,79,163,0.14), transparent 70%), hsl(var(--surface-play-card))" }} data-bento="album">
      <TileHead name="Sticker album" have={a.have} total={a.total} open={open} onToggle={onToggle} />
      <Bar value={a.have} target={a.total} color="#FF4FA3" className="h-1" />
      {open ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {album.pages.map((p) => {
            const pc = albumCount(album, [p]);
            return (
              <div key={p.code} className="rounded-[12px] bg-black/20 p-2.5">
                <div className="mb-2 flex items-center justify-between font-poppins text-[11px] font-bold text-white/80">
                  <span className="flex items-center gap-1.5"><span className="size-1.5 rounded-full" style={{ background: p.accent }} />{p.name}</span>
                  <span className="tabular-nums text-white/45">{pc.have}/{pc.total}</span>
                </div>
                <div className="grid grid-cols-3 gap-1">{p.stickers.map((s) => <StickerTap key={s.num} page={p} sticker={s} owned={album.owned.has(s.num)} thin />)}</div>
              </div>
            );
          })}
        </div>
      ) : (
        <button type="button" onClick={onToggle} className="relative flex min-h-[170px] flex-1 items-center justify-center" aria-label="Open the album">
          {fan.map(({ page, sticker }, i) => {
            const mid = (fan.length - 1) / 2;
            return (
              <span key={sticker.num} className="absolute w-[86px] lg:w-[104px]" style={{ transform: `translateX(${(i - mid) * 46}px) rotate(${(i - mid) * 7}deg) translateY(${Math.abs(i - mid) * 6}px)`, zIndex: 10 - Math.abs(i - mid) }}>
                <Sticker page={page} sticker={sticker} owned />
              </span>
            );
          })}
          {fan.length === 0 && <span className="font-poppins text-[12px] font-semibold text-white/40">Open a pack to start</span>}
        </button>
      )}
    </div>
  );
}
