"use client";

import { StarIcon } from "@/features/season-road/art/RoadArt";
import { cn } from "@/lib/utils";
import { HONOUR_SLOTS, ITEM_SLOTS, SLOT_NAME, byClosest, bySlot, countOwned, rarityColor, type Collectible } from "./model";
import { Art, Lock, Seal, StickerTap, albumCount, useLab, useOwnedStickers } from "./shared";
import type { CollectionSlot } from "@/features/profile/season3/collection/api";

/**
 * A · Trophy room. Every slot is a lit glass case; earned items stand lit on its shelves, the rest wait as dark
 * silhouettes with a lock and their count. The Iconics share one case on top, each under its own spotlight.
 */
export function OptionCabinet() {
  const { data } = useLab();
  const items = data.items;
  const owned = countOwned(items);
  const iconic = items.filter((c) => c.iconic).sort(byClosest);
  const slots = ITEM_SLOTS.filter((s) => bySlot(items, s).some((c) => !c.iconic));
  return (
    <div className="mx-auto w-full max-w-[1240px] px-4 pb-16 pt-6 md:px-8 md:pt-10">
      <header className="mb-6 flex items-end justify-between gap-4 md:mb-8">
        <div>
          <div className="font-poppins text-[11px] font-bold uppercase tracking-[0.2em] text-[#E9C85B]/80">Trophy room</div>
          <div className="mt-1 font-poppins text-[40px] font-extrabold leading-none tabular-nums text-white md:text-[56px]">
            {owned}<span className="text-white/30"> / {items.length}</span>
          </div>
        </div>
        <div className="pb-1 text-right font-poppins text-[12px] font-semibold text-white/50 md:text-[13px]">{items.length - owned} to earn</div>
      </header>

      {iconic.length > 0 && <IconicCase items={iconic} />}

      <div className="mt-5 flex flex-col gap-4 md:mt-6 md:flex-row md:flex-wrap md:gap-5">
        {slots.map((s) => {
          const list = bySlot(items, s).filter((c) => !c.iconic).sort(byClosest);
          const w = Math.min(10, WIDE.has(s) ? list.length * 1.7 : list.length);
          return <Case key={s} slot={s} items={list} style={{ ["--case-flex" as string]: `${w} 1 ${Math.max(240, w * 118)}px` }} />;
        })}
        {data.album && <AlbumCase />}
        <HonourCase items={items.filter((c) => HONOUR_SLOTS.includes(c.slot))} />
      </div>
    </div>
  );
}

const GOLD_SILHOUETTE = { filter: "brightness(0) drop-shadow(0 0 0.8px rgba(233,200,91,0.95)) drop-shadow(0 0 8px rgba(233,200,91,0.25))" } as const;
/** A silhouette lit at the edge in its tier colour, so a locked shape still reads (and says how rare it is). */
const rimmed = (c: Collectible) => ({
  filter: `brightness(0.16) saturate(0) drop-shadow(0 0 1px ${rarityColor(c.entry.rarity)}) drop-shadow(0 0 6px ${rarityColor(c.entry.rarity)}40)`,
});
const WIDE: ReadonlySet<CollectionSlot> = new Set(["stadium", "tifo"]);
/** Same-shaped items (frames, balls, pitches) read better dimmed than as identical silhouettes. */
const DIM: ReadonlySet<CollectionSlot> = new Set(["frame", "ball", "stadium", "tifo", "card_animation"]);

/** Glass: a dark case, a lamp strip on top, one diagonal reflection. */
function Glass({ children, className, style, lamp = "rgba(255,240,200,0.55)" }: { children: React.ReactNode; className?: string; style?: React.CSSProperties; lamp?: string }) {
  return (
    <div style={style} className={cn("relative overflow-hidden rounded-[18px] border border-white/[0.07] bg-[linear-gradient(180deg,#10232B_0%,#0A161B_100%)] shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_20px_40px_-24px_rgba(0,0,0,0.9)]", className)}>
      <span aria-hidden className="pointer-events-none absolute inset-x-[12%] top-0 h-px" style={{ background: `linear-gradient(90deg, transparent, ${lamp}, transparent)` }} />
      <span aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-28" style={{ background: "radial-gradient(60% 100% at 50% 0%, rgba(255,240,200,0.07), transparent 70%)" }} />
      {children}
      <span aria-hidden className="pointer-events-none absolute inset-0 bg-[linear-gradient(115deg,transparent_55%,rgba(255,255,255,0.025)_62%,transparent_70%)]" />
    </div>
  );
}

function Plate({ name, have, total }: { name: string; have: number; total: number }) {
  const done = have === total;
  return (
    <div className="flex items-center justify-between gap-3 px-4 pt-3.5 md:px-5">
      <span className="font-poppins text-[12px] font-bold uppercase tracking-[0.14em] text-white/80">{name}</span>
      <span className={cn("rounded-full px-2.5 py-0.5 font-poppins text-[11px] font-bold tabular-nums", done ? "bg-[#E9C85B] text-[#1B1405]" : "bg-white/[0.06] text-white/60")}>
        {have} / {total}
      </span>
    </div>
  );
}

/** One shelf cell: the item stands on its plank. */
function Shelved({ c, tall, card }: { c: Collectible; tall?: boolean; card?: boolean }) {
  const p = c.progress;
  return (
    <Tap c={c} className="flex flex-col items-stretch">
      <div className={cn("relative mx-1.5 flex items-end justify-center", card ? "h-[120px] md:h-[172px]" : tall ? "h-[92px] md:h-[124px]" : "h-[76px] md:h-[112px]")}>
        {c.owned && <span aria-hidden className="absolute inset-x-[8%] bottom-0 h-8 rounded-[50%] bg-[radial-gradient(closest-side,rgba(255,236,180,0.32),transparent)]" />}
        <div className={cn("relative h-full w-full overflow-hidden transition-transform duration-300 group-hover:-translate-y-1", c.owned ? "drop-shadow-[0_8px_8px_rgba(0,0,0,0.55)]" : "")}>
          <Art c={c} lock="dim" lockStyle={DIM.has(c.slot) ? undefined : rimmed(c)} />
        </div>
      </div>
      <span aria-hidden className="block h-[7px] bg-[linear-gradient(180deg,rgba(255,255,255,0.16)_0,rgba(255,255,255,0.05)_1px,#0B1418_2px,#050B0D_100%)]" />
      <span className="flex h-6 items-center justify-center gap-1 font-poppins text-[10px] font-bold tabular-nums text-white/45">
        {c.owned ? null : <>
          <Lock className="size-2.5 text-white/40" />
          {p ? <span>{p.value}/{p.target}</span> : null}
        </>}
      </span>
    </Tap>
  );
}

function Tap({ c, className, children }: { c: Collectible; className?: string; children: React.ReactNode }) {
  const { open, setActive } = useLab();
  return (
    <button type="button" onClick={() => open(c)} aria-label={c.name} data-collectible={c.key} data-owned={c.owned || undefined}
      onPointerEnter={(e) => { if (e.pointerType === "mouse") setActive(c.key); }}
      onPointerLeave={(e) => { if (e.pointerType === "mouse") setActive(null); }}
      className={cn("group rounded-[6px] outline-none focus-visible:ring-2 focus-visible:ring-white/60", className)}>
      {children}
    </button>
  );
}

function Case({ slot, items, style }: { slot: CollectionSlot; items: Collectible[]; style?: React.CSSProperties }) {
  const wide = WIDE.has(slot);
  return (
    <Glass style={style} className="md:[flex:var(--case-flex)]">
      <Plate name={SLOT_NAME[slot]} have={countOwned(items)} total={items.length} />
      <div className={cn("grid px-2 pb-1 pt-2 md:px-3", wide ? "grid-cols-2 md:grid-cols-[repeat(auto-fill,minmax(180px,1fr))]" : "grid-cols-4 md:grid-cols-[repeat(auto-fill,minmax(112px,1fr))]")}>
        {items.map((c) => <Shelved key={c.key} c={c} tall={slot === "frame" || slot === "celebration"} card={slot === "card_animation"} />)}
      </div>
    </Glass>
  );
}

/** The top case: Iconics only, each under a spotlight, gold rim on the silhouettes. */
function IconicCase({ items }: { items: Collectible[] }) {
  return (
    <Glass className="border-[#E9C85B]/20 bg-[linear-gradient(180deg,#17160F_0%,#0B1113_100%)]" lamp="rgba(233,200,91,0.9)">
      <div className="flex items-center justify-between px-4 pt-3.5 md:px-5">
        <span className="inline-flex items-center gap-1.5 font-poppins text-[12px] font-bold uppercase tracking-[0.18em] text-[#E9C85B]">
          <StarIcon filled className="size-3.5" />Iconic
        </span>
        <span className="font-poppins text-[11px] font-semibold text-[#E9C85B]/60">fewer than 1 in 1,000</span>
      </div>
      <div className="flex gap-2 overflow-x-auto px-3 pb-2 pt-1 [scrollbar-width:none] md:justify-center md:gap-6 md:px-5">
        {items.map((c) => (
          <Tap key={c.key} c={c} className="relative w-[150px] shrink-0 md:w-[220px]">
            <span aria-hidden className={cn("pointer-events-none absolute inset-x-[18%] top-0 h-full [clip-path:polygon(38%_0,62%_0,100%_100%,0_100%)]",
              c.owned ? "bg-[linear-gradient(180deg,rgba(255,236,170,0.28),rgba(255,236,170,0.04))]" : "bg-[linear-gradient(180deg,rgba(255,236,170,0.08),transparent)]")} />
            <div className="relative mx-auto flex h-[140px] items-end justify-center pt-4 md:h-[170px]">
              {c.owned && <span aria-hidden className="absolute inset-x-[10%] bottom-0 h-10 rounded-[50%] bg-[radial-gradient(closest-side,rgba(255,226,140,0.45),transparent)]" />}
              <div className={cn("relative h-full w-full transition-transform duration-300 group-hover:-translate-y-1", c.owned && "drop-shadow-[0_10px_10px_rgba(0,0,0,0.6)]")}>
                <Art c={c} lockStyle={GOLD_SILHOUETTE} />
              </div>
            </div>
            <span aria-hidden className="block h-[8px] bg-[linear-gradient(180deg,rgba(233,200,91,0.55)_0,rgba(233,200,91,0.15)_1px,#14110A_2px,#070605_100%)]" />
            <span className="flex h-6 items-center justify-center gap-1 font-poppins text-[10px] font-bold tabular-nums text-[#E9C85B]/70">
              {c.owned ? (c.entry.serial ? `No. ${c.entry.serial.no}` : null) : <><Lock className="size-2.5 text-[#E9C85B]/60" />{c.progress ? `${c.progress.value}/${c.progress.target}` : null}</>}
            </span>
          </Tap>
        ))}
      </div>
    </Glass>
  );
}

/** Titles as engraved plaques, badges as medals on a rail. */
function HonourCase({ items }: { items: Collectible[] }) {
  const badges = items.filter((c) => c.slot === "badge").sort(byClosest);
  const titles = items.filter((c) => c.slot === "title").sort(byClosest);
  if (items.length === 0) return null;
  return (
    <Glass className="md:basis-full">
      <Plate name="Medals & titles" have={countOwned(items)} total={items.length} />
      <div className="grid gap-4 px-3 pb-4 pt-2 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:px-5">
        <div className="grid grid-cols-4 gap-1 sm:grid-cols-5 md:grid-cols-[repeat(auto-fill,minmax(76px,1fr))]">
          {badges.map((c) => (
            <Tap key={c.key} c={c} className="flex flex-col items-center">
              <span aria-hidden className="h-3 w-px bg-white/15" />
              <span className="block size-[64px]"><Art c={c} lock="dim" /></span>
            </Tap>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-1.5 self-start sm:grid-cols-3">
          {titles.map((c) => (
            <Tap key={c.key} c={c} className={cn("flex h-11 items-center gap-2 rounded-[8px] border px-2.5", c.owned ? "border-[#E9C85B]/25 bg-[linear-gradient(180deg,#2A2414,#16130B)]" : "border-white/[0.05] bg-white/[0.02]")}>
              <Seal c={c} size={18} />
              <span className={cn("min-w-0 flex-1 truncate font-poppins text-[10.5px] font-bold uppercase tracking-[0.04em]", c.owned ? "text-[#F3E3B0]" : "text-white/35")}>{c.name}</span>
              {!c.owned && c.progress && <span className="font-poppins text-[9.5px] font-bold tabular-nums text-white/35">{c.progress.value}/{c.progress.target}</span>}
            </Tap>
          ))}
        </div>
      </div>
    </Glass>
  );
}

/** The album stands in its own case: owned stickers propped on the shelf. */
function AlbumCase() {
  const { data } = useLab();
  const album = data.album!;
  const shown = useOwnedStickers(album, 10);
  const c = albumCount(album);
  const missing = album.home.stickers.filter((s) => !album.owned.has(s.num)).slice(0, Math.max(0, 10 - shown.length));
  return (
    <Glass className="md:basis-full">
      <Plate name="Sticker album" have={c.have} total={c.total} />
      <div className="grid grid-cols-5 gap-x-2 gap-y-3 px-4 pb-1 pt-3 sm:grid-cols-10 md:px-6">
        {shown.map(({ page, sticker }, i) => (
          <StickerTap key={sticker.num} page={page} sticker={sticker} owned thin tilt={i % 2 ? 1.5 : -1.5} />
        ))}
        {missing.map((s) => <StickerTap key={s.num} page={album.home} sticker={s} owned={false} />)}
      </div>
      <span aria-hidden className="mt-2 block h-[7px] bg-[linear-gradient(180deg,rgba(255,255,255,0.16)_0,rgba(255,255,255,0.05)_1px,#0B1418_2px,#050B0D_100%)]" />
      <div className="flex gap-1.5 overflow-x-auto px-4 py-3 [scrollbar-width:none] md:px-6">
        {album.pages.map((p) => {
          const pc = albumCount(album, [p]);
          return (
            <span key={p.code} className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-white/[0.04] px-2.5 py-1 font-poppins text-[10.5px] font-bold text-white/55">
              <span className="size-1.5 rounded-full" style={{ background: p.accent }} />{p.code}<span className="tabular-nums text-white/35">{pc.have}/{pc.total}</span>
            </span>
          );
        })}
      </div>
    </Glass>
  );
}
