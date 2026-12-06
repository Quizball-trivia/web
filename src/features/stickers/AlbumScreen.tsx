"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ChevronLeft, Repeat2 } from "lucide-react";
import { toast } from "sonner";

import { useLocale } from "@/contexts/LocaleContext";
import { cn } from "@/lib/utils";
import { PackArt } from "./PackArt";
import { PackOpening } from "./PackOpening";
import { PackLabelsContext } from "./opening/labels";
import { StickerFace } from "./opening/StickerFace";
import { localName, toPackSticker } from "./packSticker";
import { useStickerActions, useStickerAlbum, type StickerAlbum, type StickerGrant, type StickerView } from "./stickers.api";

type Filter = "all" | "missing" | "spares";
const HEADER = { fontFamily: "'Poppins', sans-serif", fontWeight: 600, letterSpacing: "0", lineHeight: 1 } as const;

/** /stickers: the member's album, page by page, with unopened packs and the Swap Desk. */
export function AlbumScreen() {
  const { t } = useLocale();
  const album = useStickerAlbum();
  const [filter, setFilter] = useState<Filter>("all");
  const [opening, setOpening] = useState<{ grant: StickerGrant; queue: StickerGrant[] } | null>(null);
  const data = album.data;

  return (
    <div className="mx-auto max-w-5xl px-4 pb-16 pt-4 font-poppins text-white md:px-0 md:pt-8" data-sticker-album>
      <Link href="/store#stickers" className="mb-4 inline-flex items-center gap-1 rounded-full bg-white/[0.06] px-3 py-1.5 text-[12px] font-bold uppercase tracking-wide text-white/70 hover:bg-white/10">
        <ChevronLeft className="size-4" aria-hidden />{t("stickers.backToStore")}
      </Link>
      <h1 className="text-[34px] uppercase sm:text-[44px]" style={HEADER}>{t("stickers.title")}</h1>

      {album.isLoading && <p className="mt-6 text-white/60">{t("common.loading")}</p>}
      {!album.isLoading && !data && <p className="mt-6 text-white/60">{t("stickers.unavailable")}</p>}
      {data && (
        <>
          <Progress data={data} />
          {data.unopened.length > 0 && (
            <div className="mt-4 flex items-center justify-between gap-3 rounded-[16px] border border-brand-yellow/30 bg-brand-yellow/[0.07] p-4" data-unopened={data.unopened.length}>
              <span className="flex items-center gap-3">
                <PackArt className="h-12 w-9 shrink-0" />
                <span className="text-[14px] font-bold">{t("stickers.packsWaiting", { count: String(data.unopened.length) })}</span>
              </span>
              <button type="button" data-open-packs onClick={() => setOpening({ grant: data.unopened[0]!, queue: data.unopened.slice(1) })}
                className="h-10 shrink-0 rounded-[10px] bg-brand-yellow px-5 text-[14px] font-bold text-black hover:bg-brand-yellow-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60">
                {t("stickers.open")}
              </button>
            </div>
          )}
          <div className="mt-6 inline-flex gap-1 rounded-full bg-white/[0.06] p-1" role="tablist" aria-label={t("stickers.filter")}>
            {(["all", "missing", "spares"] as const).map((f) => (
              <button key={f} type="button" role="tab" aria-selected={filter === f} onClick={() => setFilter(f)} data-album-filter={f}
                className={cn("h-8 rounded-full px-4 text-[12px] font-bold uppercase tracking-wide", filter === f ? "bg-white text-[#0B1220]" : "text-white/70 hover:text-white")}>
                {t(`stickers.filter_${f}` as never)}
              </button>
            ))}
          </div>
          <Pages data={data} filter={filter} />
        </>
      )}
      {opening && <PackOpening key={opening.grant.id} grant={opening.grant} queue={opening.queue} onClose={() => setOpening(null)} />}
    </div>
  );
}

function Progress({ data }: { data: StickerAlbum }) {
  const { t } = useLocale();
  const pct = data.total ? Math.round((100 * data.have) / data.total) : 0;
  return (
    <div className="mt-4 rounded-[16px] bg-store-card p-4" data-album-progress>
      <div className="flex items-baseline justify-between gap-3 text-[15px] font-bold">
        <span>{t("stickers.albumProgress", { have: String(data.have), total: String(data.total) })}</span>
        <span className="text-[13px] font-semibold text-white/60">{t("stickers.sparesCount", { count: String(data.spares) })}</span>
      </div>
      <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-white/10">
        <div className="h-full rounded-full bg-brand-yellow" style={{ width: `${pct}%` }} />
      </div>
      <p className="mt-2 text-[12px] text-white/50">{t("stickers.swapHint", { base: String(data.swapCost.base), shiny: String(data.swapCost.shiny) })}</p>
    </div>
  );
}

function Pages({ data, filter }: { data: StickerAlbum; filter: Filter }) {
  const { t, locale } = useLocale();
  const pages = useMemo(() => {
    const out = new Map<string, { name: string; stickers: StickerView[] }>();
    for (const s of data.stickers) {
      const key = s.finish === "extra" ? "__extra" : s.page;
      if (!out.has(key)) out.set(key, { name: s.finish === "extra" ? t("stickers.extraPage") : localName(s.pageName, locale), stickers: [] });
      out.get(key)!.stickers.push(s);
    }
    return [...out.entries()];
  }, [data.stickers, locale, t]);
  const keep = (s: StickerView) => {
    const n = data.owned[s.id] ?? 0;
    return filter === "all" || (filter === "missing" ? n === 0 : n > 1);
  };
  const shown = pages.map(([key, page]) => [key, { ...page, stickers: page.stickers.filter(keep) }] as const).filter(([, page]) => page.stickers.length > 0);

  return (
    <PackLabelsContext.Provider value={{ fresh: t("stickers.tagNew"), spare: t("stickers.tagSpare"), shiny: t("stickers.shiny"), extra: t("stickers.extraGold") }}>
      {shown.length === 0 && <p className="mt-6 text-white/60">{t("stickers.nothingHere")}</p>}
      <div className="mt-5 grid gap-4 md:grid-cols-2">
        {shown.map(([key, page]) => {
          const all = pages.find(([k]) => k === key)![1].stickers;
          const have = all.filter((s) => data.owned[s.id]).length;
          return (
            <section key={key} className={cn("rounded-[20px] p-4", key === "__extra" ? "bg-[#2A1F05]" : "bg-store-card")} data-album-page={key}>
              <header className="mb-3 flex items-baseline justify-between gap-3">
                <h2 className="text-[18px] uppercase" style={HEADER}>{page.name}</h2>
                <span className={cn("text-[12px] font-bold tabular-nums", have === all.length ? "text-brand-yellow" : "text-white/55")}>{have}/{all.length}</span>
              </header>
              <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
                {page.stickers.map((s) => <Slot key={s.id} s={s} data={data} />)}
              </div>
            </section>
          );
        })}
      </div>
    </PackLabelsContext.Provider>
  );
}

function Slot({ s, data }: { s: StickerView; data: StickerAlbum }) {
  const { t, locale } = useLocale();
  const { swap } = useStickerActions();
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const copies = data.owned[s.id] ?? 0;
  const cost = s.finish === "shiny" ? data.swapCost.shiny : data.swapCost.base;
  const canSwap = copies === 0 && s.finish !== "extra" && data.spares >= cost;

  const doSwap = async () => {
    setBusy(true);
    try {
      await swap(s.id);
      toast.success(t("stickers.swapped", { name: localName(s.name, locale) }));
    } catch {
      toast.error(t("stickers.swapFailed"));
    } finally {
      setBusy(false);
      setConfirm(false);
    }
  };

  if (copies > 0) {
    return (
      <div className="relative aspect-[3/4]" data-slot={s.id} data-copies={copies}>
        <StickerFace s={toPackSticker(s, false, locale)} />
        {copies > 1 && (
          <span className="absolute -right-1.5 -top-1.5 rounded-full border border-white/20 bg-[#0F1420] px-1.5 py-0.5 text-[11px] font-extrabold tabular-nums text-white">×{copies}</span>
        )}
      </div>
    );
  }
  return (
    <div className={cn("relative flex aspect-[3/4] flex-col items-center justify-center gap-1 rounded-[10px] border-2 border-dashed p-1.5 text-center",
      s.finish === "extra" ? "border-[#C99A1E]/50 text-[#E2B53A]/70" : s.finish === "shiny" ? "border-white/30 text-white/45" : "border-white/15 text-white/40")}
      data-slot={s.id} data-copies={0}>
      <span className="text-[15px] font-extrabold tabular-nums sm:text-[18px]">{s.code}</span>
      <span className="line-clamp-2 text-[10px] font-semibold leading-tight sm:text-[11px]">{localName(s.name, locale)}</span>
      {canSwap && !confirm && (
        <button type="button" onClick={() => setConfirm(true)} data-swap={s.id}
          className="mt-1 inline-flex items-center gap-1 rounded-full bg-white/10 px-2 py-1 text-[10px] font-bold uppercase text-white hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60">
          <Repeat2 className="size-3" aria-hidden />{t("stickers.swap")}
        </button>
      )}
      {confirm && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 rounded-[8px] bg-[#0B1220]/95 p-1.5" data-swap-confirm>
          <span className="text-[10px] font-semibold leading-tight text-white/80 sm:text-[11px]">{t("stickers.swapConfirm", { count: String(cost) })}</span>
          <span className="flex gap-1">
            <button type="button" disabled={busy} onClick={() => void doSwap()} data-swap-yes
              className="rounded-full bg-brand-yellow px-2.5 py-1 text-[10px] font-extrabold uppercase text-black">{t("stickers.swap")}</button>
            <button type="button" onClick={() => setConfirm(false)} className="rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-bold uppercase text-white">{t("common.cancel")}</button>
          </span>
        </div>
      )}
    </div>
  );
}
