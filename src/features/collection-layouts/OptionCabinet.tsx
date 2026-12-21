"use client";

import { useLocale } from "@/contexts/LocaleContext";

import Link from "next/link";

import type { CollectionSlot } from "@/features/profile/season3/collection/api";
import { cn } from "@/lib/utils";
import { NewDot } from "@/features/unlock/NewDot";
import { Goal, Summary } from "./OptionBento";
import { byClosest, byRarest, countOwned, nextUp, type Collectible } from "./model";
import { Art, Bar, Lock, Seal, SeeAll, Sticker, StickerTap, Tap, TierTag, Wrap, albumCount, newFirst, useIsNew, useLab, useOwnedStickers, useSeeAll } from "./shared";

const CASES: readonly { id: CollectionSlot; wide?: boolean }[] = [
  { id: "frame" }, { id: "jersey" }, { id: "kit" }, { id: "ball" }, { id: "celebration" }, { id: "card_animation" }, { id: "style" },
  { id: "stadium", wide: true }, { id: "tifo", wide: true },
];

/**
 * A · Trophy shelf. The Collection tab as a showcase (Steam's showcase, PlayStation's trophy case): the rarest earned
 * pieces stand named on one shelf; the owner gets the closest goal under it; then a small case per type with what is
 * earned lit and the rest as a count. Tap a piece: the item sheet. A case's header: the full page on that type.
 */
export function OptionCabinet() {
  const { t } = useLocale();
  const { data } = useLab();
  const items = data.items;
  const self = data.isSelf;
  const owned = countOwned(items);
  const best = items.filter((c) => c.owned && c.entry.kind === "item").sort(byRarest).slice(0, 5);
  const goals = nextUp(items, 2);
  const goal = goals[0] ?? null;
  const cases = CASES.filter((c) => items.some((i) => i.slot === c.id));
  const honours = items.filter((c) => c.slot === "title" || c.slot === "badge");

  return (
    <Wrap>
      <Summary owned={owned} total={items.length} />

      <div className={cn("mt-4 grid gap-3 md:gap-4", self && goal && "lg:grid-cols-[minmax(0,1fr)_320px]")}>
        <section className="min-w-0 overflow-hidden rounded-[18px] bg-white/[0.035]" data-shelf="showcase">
          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 px-4 pt-3.5 md:px-5">
            <h3 className="font-poppins text-[12px] font-bold uppercase tracking-[0.12em] text-[#E9C85B]">{self ? t("profileCollection.shelf.showcase") : data.ownerName}</h3>
            <span className="font-poppins text-[11px] font-semibold text-white/40">{t("profileCollection.shelf.rarest")}{best.length > 2 && <span className="md:hidden"> · {t("profileCollection.shelf.swipe")}</span>}</span>
          </div>
          {best.length > 0 ? (
            <div className="relative">
              <div className="-mb-px flex snap-x snap-mandatory gap-2 overflow-x-auto px-3 pt-2 [scrollbar-width:none] md:grid md:gap-3 md:overflow-visible md:px-4"
                style={{ gridTemplateColumns: `repeat(${best.length}, minmax(0, 1fr))` }}>
                {best.map((c) => <Pedestal key={c.key} c={c} />)}
              </div>
              {best.length > 2 && <span aria-hidden className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-[linear-gradient(90deg,transparent,hsl(var(--surface-play-card)))] md:hidden" />}
            </div>
          ) : (
            <div className="flex flex-col items-start gap-2 px-5 py-6">
              <span className="font-poppins text-[15px] font-bold text-white">{self ? t("profileCollection.collection.emptySelf") : t("profileCollection.collection.emptyOther")}</span>
              {self && <Link href="/play" className="inline-flex h-9 items-center rounded-full bg-brand-yellow px-4 font-poppins text-[12px] font-bold uppercase text-surface-page">{t("common.play")}</Link>}
            </div>
          )}
          <span aria-hidden className="mx-4 block h-px bg-white/[0.08] md:mx-5" />
        </section>
        {self && goal && (
          <section className="flex min-w-0 flex-col rounded-[18px] bg-white/[0.035] px-3.5 pb-3 pt-2.5 md:px-4" data-shelf="next">
            <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
              <h3 className="font-poppins text-[11px] font-bold uppercase tracking-[0.12em] text-brand-yellow">{t("profileCollection.shelf.next")}</h3>
              <SeeAll view="source" filter="locked" label={t("profileCollection.shelf.locked")} className="-me-2 min-h-8" />
            </div>
            <div className="flex flex-col divide-y divide-white/[0.05]">
              {goals.map((c) => <Goal key={c.key} c={c} />)}
            </div>
          </section>
        )}
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3 md:mt-8 md:gap-4 xl:grid-cols-3">
        {cases.map((s) => <Case key={s.id} slot={s.id} wide={s.wide} items={items.filter((c) => c.slot === s.id)} self={self} />)}
        {honours.length > 0 && <HonourCase items={honours} self={self} />}
        {data.album && <AlbumCase />}
      </div>
    </Wrap>
  );
}

/** One showcase piece: standing on the shelf, named underneath with its tier. */
function Pedestal({ c }: { c: Collectible }) {
  const { t } = useLocale();
  return (
    <Tap c={c} className="flex w-[40%] shrink-0 snap-start flex-col items-center md:w-auto">
      <span className="relative flex h-[96px] w-full items-end justify-center md:h-[150px]">
        <span className="relative h-full w-full overflow-hidden transition-transform duration-300 group-hover:-translate-y-1"><Art c={c} /></span>
      </span>
      <span className="mt-2 line-clamp-2 min-h-[2.5em] w-full text-center font-poppins text-[12.5px] font-bold leading-tight text-white">{c.name}</span>
      <span className="mb-2 flex items-center gap-1.5"><TierTag c={c} />{c.entry.serial && <span className="font-poppins text-[10px] font-bold text-[#E9C85B]">{t("profileCollection.collection.serialPlain", { no: c.entry.serial.no })}</span>}</span>
    </Tap>
  );
}

function CaseHead({ group, name, have, total, fresh = false }: { group: string; name: string; have: number; total: number; fresh?: boolean }) {
  const { t } = useLocale();
  const label = `${t("profileCollection.shelf.view")} · ${name}${fresh ? ` · ${t("profileCollection.collection.newItems")}` : ""}`;
  const href = useSeeAll()(group);
  const body = (
    <>
      <span className="min-w-0 flex-auto [overflow-wrap:anywhere] font-poppins text-[12px] font-bold uppercase tracking-[0.02em] text-white/90 sm:text-[12.5px] sm:tracking-[0.06em]">{name}{fresh && <NewDot className="ms-1.5 inline-block align-middle" />}</span>
      <span className={cn("shrink-0 font-poppins text-[12px] font-bold tabular-nums", have === total ? "text-[#E9C85B]" : "text-white")}>{have}<span className="text-white/40">/{total}</span></span>
      {href && <span aria-hidden className="text-white/40">›</span>}
    </>
  );
  return href
    ? <Link href={href} className="-mx-1.5 -my-2 flex min-h-11 flex-wrap items-center gap-1.5 rounded-[10px] px-1.5 hover:bg-white/[0.04]" aria-label={label}>{body}</Link>
    : <div className="flex items-center gap-2">{body}</div>;
}

/** A type's case: earned pieces lit on the shelf, then (owner) the closest locked ones dimmed, then "+N locked". */
function Case({ slot, wide, items, self }: { slot: CollectionSlot; wide?: boolean; items: Collectible[]; self: boolean }) {
  const { t } = useLocale();
  const isNew = useIsNew();
  const sorted = newFirst([...items].sort(byClosest), isNew);
  const earned = sorted.filter((c) => c.owned);
  const per = wide ? 2 : 4;
  const shown = (self ? sorted : earned).slice(0, per);
  const rest = items.length - shown.length;
  const phoneRest = items.length - (wide ? shown.length : Math.min(2, shown.length));
  return (
    <section className={cn("flex min-w-0 flex-col gap-1 rounded-[16px] bg-white/[0.035] p-3 md:p-3.5", wide && "col-span-2 xl:col-span-1")} data-case={slot}>
      <CaseHead group={slot} name={t(`profileCollection.collection.slots.${slot}`)} have={earned.length} total={items.length} fresh={items.some(isNew)} />
      {shown.length === 0 ? (
        <p className="flex min-h-[86px] items-center font-poppins text-[12px] text-white/40">{t("profileCollection.collection.emptyOther")}</p>
      ) : (
        <div className={cn("mt-2 grid items-start gap-1.5", wide ? "grid-cols-2" : "grid-cols-2 sm:grid-cols-4")}>
          {shown.map((c, i) => (
            <Tap key={c.key} c={c} className={cn("flex flex-col items-stretch", !wide && i >= 2 && "max-sm:hidden")}>
              <span className={cn("relative block", wide ? "aspect-[5/3]" : "aspect-square")}>
                <span className="absolute inset-[6%] overflow-hidden"><Art c={c} /></span>
                {!c.owned && <span className="absolute bottom-0.5 right-0.5 flex size-4 items-center justify-center rounded-full bg-black/60"><Lock className="size-2.5" /></span>}
              </span>
              <span className={cn("mt-1 line-clamp-2 text-center font-poppins text-[11.5px] font-semibold leading-tight", c.owned ? "text-white" : "text-white/50")}>{c.name}</span>
              {c.owned ? <TierTag c={c} className="mt-0.5 text-center text-[9px]" /> : c.progress && c.progress.value > 0 ? <Bar value={c.progress.value} target={c.progress.target} className="mx-auto mt-1 h-1 w-3/4" /> : null}
            </Tap>
          ))}
        </div>
      )}
      {rest > 0 && <SeeAll group={slot} label={t("profileCollection.shelf.view")} className="-ms-3 mt-auto hidden self-start sm:inline-flex" />}
      {phoneRest > 0 && <SeeAll group={slot} label={t("profileCollection.shelf.view")} className="-ms-3 mt-auto self-start sm:hidden" />}
    </section>
  );
}

/** Titles as plaques with their seal, medals beside them. */
function HonourCase({ items, self }: { items: Collectible[]; self: boolean }) {
  const { t } = useLocale();
  const isNew = useIsNew();
  const sorted = newFirst([...items].sort(byClosest), isNew);
  const list = self ? sorted : sorted.filter((c) => c.owned);
  const titles = list.filter((c) => c.slot === "title").slice(0, 3);
  const medals = list.filter((c) => c.slot === "badge").slice(0, 5);
  const have = countOwned(items);
  return (
    <section className="col-span-2 flex min-w-0 flex-col gap-2.5 rounded-[16px] bg-white/[0.035] p-3 md:p-3.5" data-case="honours">
      <CaseHead group="honours" name={t("profileCollection.shelf.honours")} have={have} total={items.length} fresh={items.some(isNew)} />
      <div className="grid gap-2.5 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] md:items-center">
        <div className="grid grid-cols-5 gap-1.5">
          {medals.map((c) => (
            <Tap key={c.key} c={c} className="relative aspect-square p-0.5">
              <Art c={c} />
              {!c.owned && <span className="absolute bottom-0 right-0 flex size-4 items-center justify-center rounded-full bg-black/60"><Lock className="size-2.5" /></span>}
            </Tap>
          ))}
        </div>
        <div className="flex flex-col gap-1.5">
          {titles.map((c) => (
            <Tap key={c.key} c={c} className={cn("flex h-10 items-center gap-2 rounded-[10px] border px-2.5", c.owned ? "border-[#E9C85B]/25 bg-[#E9C85B]/[0.06]" : "border-white/[0.05] bg-white/[0.02]")}>
              <Seal c={c} size={18} />
              <span className={cn("min-w-0 flex-1 truncate font-poppins text-[11.5px] font-bold uppercase tracking-[0.03em]", c.owned ? "text-[#F3E3B0]" : "text-white/40")}>{c.name}</span>
              {!c.owned && c.progress && <span className="font-poppins text-[10px] font-bold tabular-nums text-white/40">{c.progress.value}/{c.progress.target}</span>}
            </Tap>
          ))}
        </div>
      </div>
    </section>
  );
}

function AlbumCase() {
  const { t } = useLocale();
  const { data } = useLab();
  const href = useSeeAll()("album");
  const album = data.album!;
  const a = albumCount(album);
  const shown = useOwnedStickers(album, 12);
  return (
    <section className="col-span-2 flex min-w-0 scroll-mt-24 flex-col gap-2.5 rounded-[16px] bg-white/[0.035] p-3 md:p-3.5 xl:col-span-3" data-case="album">
      <CaseHead group="album" name={t("profileCollection.album.title")} have={a.have} total={a.total} />
      <div className="grid grid-cols-6 gap-1.5 xl:grid-cols-12">
        {shown.map(({ page, sticker }, i) => (
          <span key={sticker.num} className={cn("block", i >= 6 && "max-xl:hidden")} style={{ transform: `rotate(${i % 2 ? 1.5 : -1.5}deg)` }}>
            {href ? <Sticker page={page} sticker={sticker} owned thin /> : <StickerTap page={page} sticker={sticker} owned thin />}
          </span>
        ))}
      </div>
      {href && <SeeAll group="album" label={t("profileCollection.album.open")} className="-ml-3 self-start" />}
    </section>
  );
}
