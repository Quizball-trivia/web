"use client";

/* eslint-disable @next/next/no-img-element -- generated sticker art from the dev-data folder, many small sizes */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, X } from "lucide-react";

import { useLocale } from "@/contexts/LocaleContext";
import { usePrefersReducedMotion } from "@/features/card-animations/CardFigure";
import { artUrl, usePaniniData, type PaniniData, type PaniniPage, type PaniniSticker } from "@/features/flair/proto/panini/data";
import { SEASON_3_ENABLED } from "@/lib/config";
import { cn } from "@/lib/utils";
import { Collapsible } from "./Collapsible";

/**
 * The Panini album on the profile (owner 12-02, PANINI-SYSTEM §5): 5:7 sticker cards with their generated art, regions
 * as tiles, a region's page of 9, a sticker to inspect (tilt + glare); the missing ones as faint numbered slots. Stickers aren't stored server-side yet, so this runs
 * only on the local dev stack: pages and art come from the prototype's data (real moments + art load from the
 * gitignored public/dev-data/flair-panini/, else the invented pages) and what a player holds is a per-player local
 * fixture. Production builds show nothing until the album has a backend and its art a real asset path.
 */
export const PROFILE_ALBUM_ENABLED = SEASON_3_ENABLED && process.env.NODE_ENV !== "production";

/** The player's regional page (§5.0) by their country; everyone else gets the World page. */
const PAGE_BY_COUNTRY: Readonly<Record<string, string>> = {
  GE: "GEO", TR: "TUR", GR: "GRE", RU: "RUS", BR: "BRA", AR: "ARG", MX: "MEX", ES: "ESP", GB: "ENG", DE: "GER", FR: "FRA",
};

const hash = (s: string) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i += 1) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h >>> 0) % 1000;
};

/**
 * Local fixture of what a player holds: every sticker that has generated art (so the art shows on every test account),
 * plus a stable 2–5 of their home page.
 */
function fixtureOwned(userId: string, data: PaniniData, home: PaniniPage): Set<string> {
  const owned = new Set<string>();
  for (const p of data.pages) for (const s of p.stickers) if (artUrl(s, "thumb")) owned.add(s.num);
  const ranked = [...home.stickers].sort((a, b) => hash(`${userId}:${a.num}`) - hash(`${userId}:${b.num}`));
  for (const s of ranked.slice(0, 2 + (hash(userId) % 4))) owned.add(s.num);
  return owned;
}

export interface PlayerAlbum {
  pages: PaniniPage[];
  home: PaniniPage;
  owned: Set<string>;
}

export function usePlayerAlbum(userId: string, country: string | null): PlayerAlbum | null {
  const { source, data } = usePaniniData();
  return useMemo(() => {
    if (!PROFILE_ALBUM_ENABLED || source === "loading" || !userId || data.pages.length === 0) return null;
    const wanted = PAGE_BY_COUNTRY[(country ?? "").toUpperCase()] ?? "WLD";
    const home = data.pages.find((p) => p.code === wanted) ?? data.pages.find((p) => p.code === data.demo.home) ?? data.pages[0]!;
    // Home page first, then the album's order.
    return { pages: [home, ...data.pages.filter((p) => p !== home)], home, owned: fixtureOwned(userId, data, home) };
  }, [source, data, userId, country]);
}

const countOf = (album: PlayerAlbum, pages = album.pages) => {
  let have = 0;
  let total = 0;
  for (const p of pages) for (const s of p.stickers) { total += 1; if (album.owned.has(s.num)) have += 1; }
  return { have, total };
};

/** A sticker in the album: its art, or until art exists an album-style card (region colour, number, short title); thin white border. */
function StickerCard({ sticker, accent, onOpen, size = "grid" }: { sticker: PaniniSticker; accent: string; onOpen?: () => void; size?: "grid" | "strip" }) {
  const src = artUrl(sticker, "thumb");
  const shiny = sticker.rarity === "shiny";
  const body = (
    <span className={cn("@container relative block aspect-[5/7] overflow-hidden bg-[#0d1b21] shadow-[0_2px_6px_rgba(0,0,0,0.35)]", size === "strip" ? "rounded-[3px] border" : "rounded-[5px] border-2", "border-white")}
      data-sticker={sticker.num} data-art={src ? "real" : "placeholder"}>
      {src ? <img src={src} alt="" loading="lazy" decoding="async" draggable={false} className="absolute inset-0 size-full object-cover" /> : <PlaceholderFace sticker={sticker} accent={accent} title={size === "grid"} />}
      {shiny && <span aria-hidden className="pointer-events-none absolute inset-0 bg-[linear-gradient(115deg,transparent_35%,rgba(255,255,255,0.28)_48%,rgba(255,240,200,0.18)_52%,transparent_65%)] mix-blend-screen" />}
      {size === "grid" && src && (
        <span className="absolute left-[5%] top-[4%] rounded-[3px] bg-black/55 px-1 py-px font-poppins text-[8px] font-bold leading-none text-white/90">{sticker.slot}</span>
      )}
    </span>
  );
  if (!onOpen) return body;
  return (
    <button type="button" onClick={onOpen} className="block w-full rounded-[5px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70" aria-label={sticker.title}>
      {body}
    </button>
  );
}

/** The face of a sticker whose art isn't generated yet: region colour, its code and number, the title on a band. */
function PlaceholderFace({ sticker, accent, title }: { sticker: PaniniSticker; accent: string; title: boolean }) {
  const [code] = sticker.num.split(" ");
  return (
    <span className="absolute inset-0" style={{ background: `linear-gradient(165deg, ${accent} 0%, ${accent}cc 45%, #0d1b21 100%)` }} data-needs-art={sticker.num}>
      <span aria-hidden className="absolute inset-0 opacity-[0.12]" style={{ background: "repeating-linear-gradient(135deg,#fff 0 2cqw,transparent 2cqw 7cqw)" }} />
      <span className="absolute left-[7cqw] top-[6cqw] font-poppins text-[10cqw] font-extrabold uppercase leading-none tracking-wide text-white/90">{code}</span>
      <span className="absolute inset-x-0 top-[26%] text-center font-poppins text-[34cqw] font-extrabold leading-none text-white/25">{sticker.slot}</span>
      {title && (
        <span className="absolute inset-x-0 bottom-0 bg-black/45 px-[6cqw] py-[5cqw] text-center font-poppins text-[9cqw] font-bold uppercase leading-[1.15] text-white">
          <span className="line-clamp-2">{sticker.title}</span>
        </span>
      )}
    </span>
  );
}

/** A missing sticker: a quiet outline with its number. */
function EmptySlot({ sticker, onOpen, size = "grid" }: { sticker: PaniniSticker; onOpen?: () => void; size?: "grid" | "strip" }) {
  const { t } = useLocale();
  const body = (
    <span className={cn("flex aspect-[5/7] items-center justify-center border border-dashed border-white/15 font-poppins font-bold text-white/30", size === "strip" ? "rounded-[3px] text-[8px]" : "rounded-[5px] text-[11px]")}
      data-sticker-empty={sticker.num}>
      {sticker.slot}
    </span>
  );
  if (!onOpen) return body;
  return (
    <button type="button" onClick={onOpen} className="block w-full rounded-[5px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70" aria-label={`${sticker.num}, ${sticker.title}, ${t("profileCollection.album.missing")}`}>
      {body}
    </button>
  );
}

/** One line: "Album · 9 / 108 · 99 to go" and a thin bar. */
function AlbumHeader({ album, as: Tag = "h3", right }: { album: PlayerAlbum; as?: "h2" | "h3"; right?: React.ReactNode }) {
  const { t, locale } = useLocale();
  const { have, total } = countOf(album);
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <Tag className="min-w-0 truncate font-poppins text-[14px] font-semibold uppercase text-white md:text-[15px]" data-album-progress>
          {t("profileCollection.album.title")}
          <span className="ml-2 text-[12px] font-semibold normal-case tabular-nums text-white/60">
            {t("profileCollection.album.progress", { owned: have.toLocaleString(locale), total: total.toLocaleString(locale) })}
            {have < total ? ` · ${t("profileCollection.collection.toGo", { n: (total - have).toLocaleString(locale) })}` : ` · ${t("profileCollection.collection.complete")}`}
          </span>
        </Tag>
        {right}
      </div>
      <div className="mt-1.5 h-1 max-w-[320px] overflow-hidden rounded-full bg-white/[0.08]" aria-hidden>
        <div className="h-full rounded-full bg-brand-yellow" style={{ width: `${(100 * have) / Math.max(1, total)}%` }} />
      </div>
    </div>
  );
}

/** Owned stickers as tiny thumbs (art first), at most `max`, then "+N". */
function TinyRow({ album, pages, max = 6 }: { album: PlayerAlbum; pages: PaniniPage[]; max?: number }) {
  const owned = pages.flatMap((p) => p.stickers.filter((s) => album.owned.has(s.num)).map((s) => ({ s, p })));
  owned.sort((a, b) => Number(!!artUrl(b.s, "thumb")) - Number(!!artUrl(a.s, "thumb")));
  if (owned.length === 0) return null;
  return (
    <div className="flex items-center gap-1" aria-hidden>
      {owned.slice(0, max).map(({ s, p }) => (
        <span key={s.num} className="w-[26px] shrink-0"><StickerCard sticker={s} accent={p.accent} size="strip" /></span>
      ))}
      {owned.length > max && <span className="ml-1 font-poppins text-[11px] font-bold text-white/50">+{owned.length - max}</span>}
    </div>
  );
}

/** A region as a tile: name, "3 / 9", a mini bar and its page in miniature (3 × 3). */
function RegionTile({ album, page, onOpen, hint }: { album: PlayerAlbum; page: PaniniPage; onOpen: () => void; hint?: string }) {
  const { locale } = useLocale();
  const c = countOf(album, [page]);
  return (
    <button type="button" onClick={onOpen} data-album-region={page.code}
      className="flex min-w-0 flex-col gap-2 rounded-[14px] bg-white/[0.04] p-2.5 text-left transition-colors hover:bg-white/[0.07] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70">
      <span className="flex items-baseline justify-between gap-2">
        <span className="min-w-0 truncate font-poppins text-[12px] font-bold uppercase text-white">
          <span className="mr-1.5 inline-block size-2 rounded-full align-middle" style={{ background: page.accent }} aria-hidden />{page.name}
        </span>
        <span className="shrink-0 font-poppins text-[11px] font-semibold tabular-nums text-white/55">{c.have.toLocaleString(locale)} / {c.total.toLocaleString(locale)}</span>
      </span>
      <span className="block h-1 overflow-hidden rounded-full bg-white/[0.08]" aria-hidden>
        <span className="block h-full rounded-full bg-brand-yellow" style={{ width: `${(100 * c.have) / Math.max(1, c.total)}%` }} />
      </span>
      <span className="mx-auto grid w-full max-w-[150px] grid-cols-3 gap-1" aria-hidden>
        {page.stickers.map((st) => (
          <span key={st.num} className="min-w-0">
            {album.owned.has(st.num) ? <StickerCard sticker={st} accent={page.accent} size="strip" /> : <EmptySlot sticker={st} size="strip" />}
          </span>
        ))}
      </span>
      {hint && <span className="font-poppins text-[11px] font-bold text-white/60">{hint} ›</span>}
    </button>
  );
}

/**
 * The album in the Collection tab, collapsed by default ("Album · 8 / 108 · 100 to go" with a few stickers). Open: the
 * regions as tiles with their page in miniature; a region opens its page (9 stickers at a readable size), and any
 * sticker opens the inspect view.
 */
export function AlbumSection({ album }: { album: PlayerAlbum }) {
  const { t, locale } = useLocale();
  const total = countOf(album);
  return (
    <Collapsible id="album" title={t("profileCollection.album.title")} counts={{ owned: total.have, total: total.total }}
      toGoLabel={(n) => t("profileCollection.collection.toGo", { n: n.toLocaleString(locale) })} completeLabel={t("profileCollection.collection.complete")}
      preview={<TinyRow album={album} pages={album.pages} />}>
      <AlbumBrowser album={album} />
    </Collapsible>
  );
}

/** The album's regions as tiles; a region opens its page of 9, a sticker the inspect view. `startAt` opens on one region. */
export function AlbumBrowser({ album, startAt = null, regionHint, className }: { album: PlayerAlbum; startAt?: string | null; regionHint?: string; className?: string }) {
  const { t } = useLocale();
  const [page, setPage] = useState<PaniniPage | null>(() => album.pages.find((p) => p.code === startAt) ?? null);
  const [inspect, setInspect] = useState<number | null>(null);
  return (
    <div className={className}>
      {page ? (
        <div data-album-page={page.code}>
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => setPage(null)} className="inline-flex h-8 items-center gap-1 rounded-full bg-white/[0.07] pl-2 pr-3 font-poppins text-[12px] font-bold uppercase text-white/80 hover:text-white" data-album-back>
              <ChevronLeft className="size-4" aria-hidden />{t("profileCollection.album.regions")}
            </button>
            <span className="font-poppins text-[13px] font-bold uppercase text-white">
              <span className="mr-1.5 inline-block size-2 rounded-full align-middle" style={{ background: page.accent }} aria-hidden />{page.name}
            </span>
            <span className="font-poppins text-[12px] font-semibold tabular-nums text-white/55">{countOf(album, [page]).have} / {page.stickers.length}</span>
          </div>
          <div className="grid max-w-[330px] grid-cols-3 gap-2.5 sm:max-w-none sm:grid-cols-[repeat(5,minmax(0,124px))] sm:gap-3">
            {page.stickers.map((st, i) => (
              <div key={st.num} className="min-w-0">
                {album.owned.has(st.num)
                  ? <StickerCard sticker={st} accent={page.accent} onOpen={() => setInspect(i)} />
                  : <EmptySlot sticker={st} onOpen={() => setInspect(i)} />}
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4" data-album-regions>
          {album.pages.map((p) => <RegionTile key={p.code} album={album} page={p} onOpen={() => setPage(p)} hint={regionHint} />)}
        </div>
      )}
      {page && inspect !== null && (
        <InspectView page={page} index={inspect} owned={album.owned} onIndex={setInspect} onClose={() => setInspect(null)} />
      )}
    </div>
  );
}

const MAX_TILT = 18;

/**
 * Inspect a sticker: large and centred over a dimmed page; it tilts toward the pointer or a dragging finger (one
 * element, transforms only) with a glare that follows and a stronger moving foil on shinies; it springs back on
 * release. Arrows or a quick swipe go to the next / previous sticker of the page; Esc, X or a tap outside close it.
 * Still with reduced motion.
 */
function InspectView({ page, index, owned, onIndex, onClose }: {
  page: PaniniPage;
  index: number;
  owned: Set<string>;
  onIndex: (i: number) => void;
  onClose: () => void;
}) {
  const { t } = useLocale();
  const reduce = usePrefersReducedMotion();
  const sticker = page.stickers[index]!;
  const have = owned.has(sticker.num);
  const card = useRef<HTMLDivElement>(null);
  const glare = useRef<HTMLSpanElement>(null);
  const foil = useRef<HTMLSpanElement>(null);
  const swipe = useRef<{ x: number; at: number } | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const n = page.stickers.length;
  const go = useCallback((step: number) => onIndex((index + step + n) % n), [index, n, onIndex]);

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, onClose]);

  const tilt = (clientX: number, clientY: number) => {
    const el = card.current;
    if (!el || reduce) return;
    const r = el.getBoundingClientRect();
    const x = Math.min(1, Math.max(0, (clientX - r.left) / r.width));
    const y = Math.min(1, Math.max(0, (clientY - r.top) / r.height));
    el.style.transition = "transform 60ms linear";
    el.style.transform = `perspective(900px) rotateY(${((x - 0.5) * 2 * MAX_TILT).toFixed(1)}deg) rotateX(${((0.5 - y) * 2 * MAX_TILT).toFixed(1)}deg)`;
    if (glare.current) glare.current.style.background = `radial-gradient(circle at ${(x * 100).toFixed(0)}% ${(y * 100).toFixed(0)}%, rgba(255,255,255,0.45), transparent 55%)`;
    if (foil.current) foil.current.style.backgroundPosition = `${(x * 100).toFixed(0)}% ${(y * 100).toFixed(0)}%`;
  };
  const rest = () => {
    const el = card.current;
    if (!el) return;
    el.style.transition = "transform 450ms cubic-bezier(.2,1.4,.4,1)";
    el.style.transform = "perspective(900px) rotateY(0deg) rotateX(0deg)";
    if (glare.current) glare.current.style.background = "transparent";
  };

  const full = have ? artUrl(sticker, "art") : null;
  // Over everything (the app's bottom bar included): rendered at the end of the page.
  return createPortal(
    <div className="fixed inset-0 z-[300] flex flex-col items-center justify-center overflow-y-auto bg-black/85 px-4 py-10" role="dialog" aria-modal="true" aria-label={sticker.title}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }} data-sticker-inspect={sticker.num}>
      <button ref={closeRef} type="button" onClick={onClose} aria-label={t("profileCollection.collection.close")} className="absolute right-4 top-4 flex size-10 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20" data-inspect-close>
        <X className="size-5" aria-hidden />
      </button>
      <div className="flex w-full max-w-[480px] items-center justify-center gap-3">
        <button type="button" onClick={() => go(-1)} aria-label={t("profileCollection.album.previous")} className="hidden size-10 shrink-0 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 sm:flex"><ChevronLeft className="size-5" aria-hidden /></button>
        <div
          ref={card}
          className="relative w-[70vw] max-w-[360px] touch-none select-none will-change-transform sm:w-[360px]"
          style={{ transform: "perspective(900px)" }}
          onPointerMove={(e) => tilt(e.clientX, e.clientY)}
          onPointerLeave={rest}
          onPointerDown={(e) => { swipe.current = { x: e.clientX, at: Date.now() }; e.currentTarget.setPointerCapture(e.pointerId); tilt(e.clientX, e.clientY); }}
          onPointerUp={(e) => {
            const s = swipe.current;
            swipe.current = null;
            rest();
            if (s && Date.now() - s.at < 300 && Math.abs(e.clientX - s.x) > 60) go(e.clientX < s.x ? 1 : -1);
          }}
          onPointerCancel={rest}
          data-inspect-card
        >
          <span className="@container relative block aspect-[5/7] overflow-hidden rounded-[14px] border-[5px] border-white bg-[#0d1b21] shadow-[0_18px_50px_rgba(0,0,0,0.6)]">
            {have ? (
              full ? <img src={full} alt="" draggable={false} className="absolute inset-0 size-full object-cover" /> : <PlaceholderFace sticker={sticker} accent={page.accent} title />
            ) : (
              <span className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#132229] text-white/40">
                <span className="font-poppins text-[54px] font-extrabold leading-none">{sticker.slot}</span>
                <span className="font-poppins text-[12px] font-bold uppercase tracking-wide">{t("profileCollection.album.missing")}</span>
              </span>
            )}
            {have && sticker.rarity === "shiny" && (
              <span ref={foil} aria-hidden className="pointer-events-none absolute inset-0 opacity-55 mix-blend-color-dodge"
                style={{ backgroundImage: "linear-gradient(115deg, rgba(255,95,162,0.4), rgba(255,215,94,0.4), rgba(95,255,200,0.4), rgba(95,180,255,0.4), rgba(255,95,162,0.4))", backgroundSize: "300% 300%" }} />
            )}
            <span ref={glare} aria-hidden className="pointer-events-none absolute inset-0 mix-blend-soft-light" />
          </span>
        </div>
        <button type="button" onClick={() => go(1)} aria-label={t("profileCollection.album.next")} className="hidden size-10 shrink-0 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 sm:flex"><ChevronRight className="size-5" aria-hidden /></button>
      </div>
      <div className="mt-5 w-full max-w-[400px] text-center">
        <div className="font-poppins text-[11px] font-bold uppercase tracking-wide text-white/55">
          {[sticker.num, page.name, sticker.rarity === "shiny" ? t("profileCollection.album.shiny") : null, have ? null : t("profileCollection.album.missing")].filter(Boolean).join(" · ")}
        </div>
        <div className="mt-1 font-poppins text-[18px] font-bold uppercase leading-tight text-white">{sticker.title}</div>
        <div className="mt-1 font-poppins text-[12px] font-semibold text-white/55">{sticker.fact}</div>
        <p className="mt-2 font-poppins text-[13px] leading-snug text-white/75">{have ? sticker.caption : t("profileCollection.album.how")}</p>
        <div className="mt-3 flex justify-center gap-2 sm:hidden">
          <button type="button" onClick={() => go(-1)} aria-label={t("profileCollection.album.previous")} className="flex size-9 items-center justify-center rounded-full bg-white/10 text-white"><ChevronLeft className="size-4" aria-hidden /></button>
          <span className="self-center font-poppins text-[12px] font-semibold tabular-nums text-white/50">{index + 1} / {n}</span>
          <button type="button" onClick={() => go(1)} aria-label={t("profileCollection.album.next")} className="flex size-9 items-center justify-center rounded-full bg-white/10 text-white"><ChevronRight className="size-4" aria-hidden /></button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

/** The Overview's album strip (under the recent matches): one row of tiny stickers (owned first), and a way in. */
export function AlbumStrip({ album, onOpen }: { album: PlayerAlbum; onOpen: () => void }) {
  const { t } = useLocale();
  const row = useMemo(() => {
    const owned = album.pages.flatMap((p) => p.stickers.filter((s) => album.owned.has(s.num)).map((s) => ({ s, p })));
    owned.sort((a, b) => Number(!!artUrl(b.s, "thumb")) - Number(!!artUrl(a.s, "thumb")));
    const missing = album.home.stickers.filter((s) => !album.owned.has(s.num)).map((s) => ({ s, p: album.home }));
    return [...owned, ...missing].slice(0, 9);
  }, [album]);
  return (
    <section data-profile-album-strip aria-label={t("profileCollection.album.title")}>
      <AlbumHeader album={album} as="h2" right={
        <button type="button" onClick={onOpen} className="inline-flex shrink-0 items-center gap-0.5 font-poppins text-[12px] font-bold uppercase tracking-wide text-brand-yellow hover:underline" data-album-open>
          {t("profileCollection.album.open")}
          <ChevronRight className="size-3.5" aria-hidden />
        </button>
      } />
      <button type="button" onClick={onOpen} className="mt-2.5 grid w-full max-w-[460px] grid-cols-9 gap-1 rounded-[8px] text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70" aria-label={t("profileCollection.album.open")}>
        {row.map(({ s, p }) => (
          <span key={s.num} className="min-w-0">
            {album.owned.has(s.num) ? <StickerCard sticker={s} accent={p.accent} size="strip" /> : <EmptySlot sticker={s} size="strip" />}
          </span>
        ))}
      </button>
    </section>
  );
}
