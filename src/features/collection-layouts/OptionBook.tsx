"use client";

import { useEffect, useMemo, useState } from "react";

import type { PaniniPage } from "@/features/flair/proto/panini/data";
import { ChevronIcon } from "@/features/season-road/art/RoadArt";
import { cn } from "@/lib/utils";
import { byClosest, countOwned, type Collectible } from "./model";
import { Bar, Seal, StickerTap, Tap, Thing, albumCount, useLab } from "./shared";

type Chapter =
  | { id: string; name: string; color: string; kind: "items"; items: Collectible[]; wide?: boolean; words?: boolean }
  | { id: string; name: string; color: string; kind: "panini"; page: PaniniPage };

const HALFTONE = "radial-gradient(rgba(255,255,255,0.07) 1px, transparent 1.3px) 0 0 / 7px 7px";

/**
 * C · Sticker book. The whole Collection as one album: a chapter per slot with numbered spaces; what you earned is
 * "stuck in" as a sticker, the rest is a faint print of the item with its number. The Panini regions are the last
 * chapters. Two pages side by side on desktop, one page and a flip on phones.
 */
export function OptionBook() {
  const { data } = useLab();
  const chapters = useMemo<Chapter[]>(() => {
    const it = data.items;
    const pick = (...slots: string[]) => it.filter((c) => slots.includes(c.slot)).sort((a, b) => Number(b.iconic) - Number(a.iconic) || a.step - b.step);
    const list: Chapter[] = [
      { id: "frame", name: "Frames", color: "#163A78", kind: "items", items: pick("frame") },
      { id: "kit", name: "Shirts & kit", color: "#0F5A39", kind: "items", items: pick("jersey", "kit") },
      { id: "ball", name: "Balls", color: "#7A3510", kind: "items", items: pick("ball") },
      { id: "moves", name: "Moves", color: "#561D6B", kind: "items", items: pick("celebration", "card_animation") },
      { id: "stands", name: "Stands", color: "#0E4F62", kind: "items", items: pick("stadium", "tifo"), wide: true },
      { id: "badge", name: "Medals", color: "#5C1530", kind: "items", items: pick("badge") },
      { id: "title", name: "Titles", color: "#5E4A0E", kind: "items", items: it.filter((c) => c.slot === "title").sort(byClosest), words: true },
    ];
    const out = list.filter((c) => c.kind !== "items" || c.items.length > 0);
    for (const p of data.album?.pages ?? []) out.push({ id: `p-${p.code}`, name: p.name, color: p.accent, kind: "panini", page: p });
    return out;
  }, [data.items, data.album]);

  // Sticker numbers run through the whole book.
  const startNo = useMemo(() => {
    const m = new Map<string, number>();
    let n = 1;
    for (const ch of chapters) { m.set(ch.id, n); n += ch.kind === "items" ? ch.items.length : ch.page.stickers.length; }
    return m;
  }, [chapters]);

  const [at, setAt] = useState(0);
  const [wide, setWide] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const on = () => setWide(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  const step = wide ? 2 : 1;
  const first = wide ? at - (at % 2) : at;
  const go = (d: number) => setAt((i) => Math.min(chapters.length - 1, Math.max(0, (wide ? i - (i % 2) : i) + d * step)));
  const showing = chapters.slice(first, first + step);
  const albumC = data.album ? albumCount(data.album) : null;

  return (
    <div className="mx-auto w-full max-w-[1280px] px-4 pb-16 pt-6 md:px-8 md:pt-8">
      <header className="mb-4 flex items-end justify-between gap-4">
        <div>
          <div className="font-poppins text-[11px] font-bold uppercase tracking-[0.2em] text-white/50">My album · Season 3</div>
          <div className="mt-1 font-poppins text-[30px] font-extrabold leading-none tabular-nums text-white md:text-[40px]">{countOwned(data.items)}<span className="text-white/30"> / {data.items.length}</span>
            {albumC && <span className="mt-1.5 block font-poppins text-[12px] font-bold tabular-nums text-white/45 md:ml-3 md:mt-0 md:inline md:align-middle">+ stickers {albumC.have} / {albumC.total}</span>}</div>
        </div>
        <div className="flex items-center gap-2">
          <Flip dir="left" disabled={first === 0} onClick={() => go(-1)} />
          <span className="min-w-[48px] text-center font-poppins text-[12px] font-bold tabular-nums text-white/55">{first + 1}{step === 2 && first + 1 < chapters.length ? `–${first + 2}` : ""} / {chapters.length}</span>
          <Flip dir="right" disabled={first + step >= chapters.length} onClick={() => go(1)} />
        </div>
      </header>

      <nav className="-mx-4 mb-4 flex gap-1.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none] md:mx-0 md:px-0" aria-label="Chapters">
        {chapters.map((ch, i) => {
          const on = i >= first && i < first + step;
          const c = ch.kind === "items" ? { have: countOwned(ch.items), total: ch.items.length } : albumCount(data.album!, [ch.page]);
          return (
            <button key={ch.id} type="button" onClick={() => setAt(i)} aria-current={on || undefined}
              className={cn("flex h-8 shrink-0 items-center gap-1.5 rounded-[6px] px-2.5 font-poppins text-[11.5px] font-bold transition-colors", on ? "text-white" : "text-white/55 hover:text-white")}
              style={{ background: on ? ch.color : "rgba(255,255,255,0.05)" }}>
              {ch.kind === "panini" && <span className="size-1.5 rounded-full" style={{ background: ch.color }} />}
              <span className="whitespace-nowrap">{ch.kind === "panini" ? ch.page.code : ch.name}</span>
              <span className="tabular-nums opacity-60">{c.have}/{c.total}</span>
            </button>
          );
        })}
      </nav>

      <div className="relative grid overflow-hidden rounded-[14px] shadow-[0_30px_60px_-30px_rgba(0,0,0,0.9)] lg:grid-cols-2" data-book-spread>
        {showing.map((ch, i) => (
          <Page key={ch.id} ch={ch} no={first + i + 1} startNo={startNo.get(ch.id) ?? 1} side={i === 0 ? "left" : "right"} />
        ))}
        {showing.length === 2 && <span aria-hidden className="pointer-events-none absolute inset-y-0 left-1/2 w-16 -translate-x-1/2 bg-[linear-gradient(90deg,transparent,rgba(0,0,0,0.45)_48%,rgba(255,255,255,0.06)_50%,rgba(0,0,0,0.35)_52%,transparent)]" />}
      </div>
    </div>
  );
}

function Flip({ dir, disabled, onClick }: { dir: "left" | "right"; disabled: boolean; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} aria-label={dir === "left" ? "Previous page" : "Next page"}
      className="flex size-10 items-center justify-center rounded-full bg-white/[0.08] text-white transition-colors hover:bg-white/[0.14] disabled:opacity-30">
      <ChevronIcon dir={dir} className="size-4" />
    </button>
  );
}

function Page({ ch, no, startNo, side }: { ch: Chapter; no: number; startNo: number; side: "left" | "right" }) {
  const { data } = useLab();
  const count = ch.kind === "items" ? { have: countOwned(ch.items), total: ch.items.length } : albumCount(data.album!, [ch.page]);
  return (
    <section className="relative min-h-[520px] px-4 pb-10 pt-5 md:px-7 md:pt-7" data-book-page={ch.id}
      style={{ background: `${HALFTONE}, linear-gradient(170deg, ${ch.color} 0%, color-mix(in srgb, ${ch.color} 45%, #071013) 100%)` }}>
      <header className="mb-5 flex items-center gap-3">
        <span className="font-poppins text-[44px] font-extrabold leading-none text-transparent md:text-[56px]" style={{ WebkitTextStroke: "1.5px rgba(255,255,255,0.45)" }}>{String(no).padStart(2, "0")}</span>
        <div className="min-w-0 flex-1">
          <h2 className="truncate font-poppins text-[18px] font-extrabold uppercase leading-tight text-white md:text-[22px]">{ch.name}</h2>
          <div className="mt-1.5 flex items-center gap-2">
            <Bar value={count.have} target={count.total} color="#FFFFFF" track="rgba(0,0,0,0.25)" className="h-1 w-24" />
            <span className="font-poppins text-[11px] font-bold tabular-nums text-white/70">{count.have} / {count.total}</span>
          </div>
        </div>
      </header>
      {ch.kind === "items" ? (
        <div className={cn("grid gap-3 md:gap-4", ch.wide ? "grid-cols-2" : ch.words ? "grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3" : "grid-cols-3 sm:grid-cols-4")}>
          {ch.items.map((c, i) => (ch.words ? <TitleSpace key={c.key} c={c} no={startNo + i} /> : <Space key={c.key} c={c} no={startNo + i} wide={ch.wide} />))}
        </div>
      ) : (
        <div className="mx-auto grid max-w-[440px] grid-cols-3 gap-3 md:gap-4">
          {ch.page.stickers.map((s, i) => (
            <div key={s.num} className="relative">
              <StickerTap page={ch.page} sticker={s} owned={data.album!.owned.has(s.num)} tilt={data.album!.owned.has(s.num) ? tiltOf(s.num) : 0} />
              <span className="pointer-events-none absolute -bottom-4 left-0 font-poppins text-[9px] font-bold tabular-nums text-white/40">{startNo + i}</span>
            </div>
          ))}
        </div>
      )}
      <span className={cn("absolute bottom-3 font-poppins text-[11px] font-bold tabular-nums text-white/35", side === "left" ? "left-5" : "right-5")}>{no}</span>
    </section>
  );
}

const tiltOf = (key: string) => {
  let h = 0;
  for (let i = 0; i < key.length; i += 1) h = (h * 31 + key.charCodeAt(i)) | 0;
  return ((Math.abs(h) % 5) - 2) * 0.8;
};

const STICKER_BG: Record<string, string> = {
  iconic: "linear-gradient(160deg,#5A4613,#1E1708)",
  legendary: "linear-gradient(160deg,#4A3D10,#141208)",
  epic: "linear-gradient(160deg,#3B1F5C,#120B1C)",
  rare: "linear-gradient(160deg,#1C3566,#0A1222)",
  common: "linear-gradient(160deg,#2B3440,#0E1318)",
};

/** A numbered space: printed outline + faint print, or the sticker stuck in. */
function Space({ c, no, wide }: { c: Collectible; no: number; wide?: boolean }) {
  const p = c.progress;
  return (
    <Tap c={c} className={cn("relative rounded-[6px]", wide ? "aspect-[5/3]" : "aspect-[4/5]")}>
      <span className="absolute inset-0 rounded-[6px] border-[1.5px] border-dashed border-white/20 bg-black/15" />
      <span className="absolute left-1.5 top-1 z-[2] font-poppins text-[10px] font-bold tabular-nums text-white/45">{no}</span>
      {c.owned ? (
        <span className={cn("absolute -inset-[3px] overflow-hidden rounded-[6px] border-[3px] shadow-[0_6px_14px_rgba(0,0,0,0.45)] transition-transform duration-200 group-hover:scale-[1.04]", c.iconic ? "border-[#E9C85B]" : "border-white")}
          style={{ transform: `rotate(${tiltOf(c.key)}deg)`, background: STICKER_BG[c.entry.rarity ?? "common"] ?? STICKER_BG.common }}>
          <span className="absolute inset-[6%]"><Thing c={c} sealSize={40} /></span>
          {c.iconic && <span aria-hidden className="pointer-events-none absolute inset-0 bg-[linear-gradient(115deg,transparent_30%,rgba(255,236,160,0.35)_45%,rgba(160,255,230,0.2)_52%,transparent_66%)] mix-blend-screen" />}
          <span className="absolute bottom-1 right-1.5 font-poppins text-[9px] font-extrabold tabular-nums text-white/70">{no}</span>
        </span>
      ) : (
        <>
          <span className="absolute inset-[12%]"><Thing c={c} lock="ghost" sealSize={36} /></span>
          {c.iconic && <span className="absolute right-1.5 top-1 font-poppins text-[8.5px] font-extrabold uppercase tracking-wide text-[#E9C85B]/80">Iconic</span>}
          {p && <Bar value={p.value} target={p.target} color="#FFFFFF" track="rgba(0,0,0,0.3)" className="absolute inset-x-2 bottom-2 h-1" />}
        </>
      )}
    </Tap>
  );
}

function TitleSpace({ c, no }: { c: Collectible; no: number }) {
  return (
    <Tap c={c} className="relative h-[62px] rounded-[6px]">
      <span className="absolute inset-0 rounded-[6px] border-[1.5px] border-dashed border-white/20 bg-black/15" />
      <span className="absolute left-1.5 top-1 font-poppins text-[9px] font-bold tabular-nums text-white/40">{no}</span>
      {c.owned ? (
        <span className="absolute -inset-[3px] flex items-center gap-2 rounded-[6px] border-[3px] border-white bg-[linear-gradient(160deg,#4A3D10,#141208)] px-2.5 shadow-[0_6px_14px_rgba(0,0,0,0.45)]" style={{ transform: `rotate(${tiltOf(c.key) / 2}deg)` }}>
          <Seal c={c} size={20} />
          <span className="line-clamp-2 font-poppins text-[11px] font-extrabold uppercase leading-tight text-[#F6E7B4]">{c.name}</span>
        </span>
      ) : (
        <span className="absolute inset-0 flex items-center gap-2 px-3 pt-1 opacity-50">
          <Seal c={c} size={16} />
          <span className="line-clamp-2 font-poppins text-[10.5px] font-bold uppercase leading-tight text-white/45">{c.name}</span>
        </span>
      )}
    </Tap>
  );
}
