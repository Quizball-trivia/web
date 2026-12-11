"use client";

import { useCallback, useState } from "react";

import type { PaniniPage } from "@/features/flair/proto/panini/data";
import { StarIcon } from "@/features/season-road/art/RoadArt";
import { cn } from "@/lib/utils";
import { FAMILY, FAMILY_ORDER, countOwned, type Collectible, type Family } from "./model";
import { Lock, StickerTap, Tap, Thing, albumCount, useLab } from "./shared";

const PITCH = 104;
const ROAD_MAX = 50;

/**
 * E · Paths. The collection drawn as the roads that lead to it: the Season Road as a level line with you on it, every
 * other way to earn as its own track of nodes, lit up to where you have got; the next node shows its progress ring.
 */
export function OptionPaths() {
  const { data } = useLab();
  const items = data.items;
  const families = FAMILY_ORDER.filter((f) => items.some((c) => c.family === f));
  const owned = countOwned(items);
  return (
    <div className="mx-auto w-full max-w-[1280px] px-4 pb-16 pt-6 md:px-8 md:pt-10">
      <header className="mb-6 flex items-end justify-between gap-4 md:mb-8">
        <div>
          <div className="font-poppins text-[11px] font-bold uppercase tracking-[0.2em] text-white/50">Paths to earn</div>
          <div className="mt-1 font-poppins text-[34px] font-extrabold leading-none tabular-nums text-white md:text-[48px]">{owned}<span className="text-white/30"> / {items.length}</span></div>
        </div>
        <div className="hidden gap-3 md:flex">
          {families.map((f) => (
            <span key={f} className="inline-flex items-center gap-1.5 font-poppins text-[11px] font-bold text-white/55"><span className="size-2 rounded-full" style={{ background: FAMILY[f].color }} />{FAMILY[f].name}</span>
          ))}
        </div>
      </header>
      <div className="space-y-3 md:space-y-4">
        {families.map((f) => {
          const list = items.filter((c) => c.family === f).sort((a, b) => a.step - b.step || Number(b.owned) - Number(a.owned));
          return <Track key={f} family={f} items={list} />;
        })}
        {data.album && <AlbumTrack />}
      </div>
    </div>
  );
}

function Shell({ color, name, line, have, total, fade = false, focus = null, children }: { color: string; name: string; line: string; have: number; total: number; fade?: boolean; focus?: number | null; children: React.ReactNode }) {
  // A long track opens scrolled to where you are (a share of its width).
  const scroller = useCallback((el: HTMLDivElement | null) => {
    if (el && focus !== null && el.scrollWidth > el.clientWidth) el.scrollLeft = Math.max(0, (el.scrollWidth * focus) / 100 - 60);
  }, [focus]);
  return (
    <section className="overflow-hidden rounded-[18px] bg-[linear-gradient(180deg,#10212A,#0B171D)] md:grid md:grid-cols-[200px_minmax(0,1fr)]">
      <div className="flex items-center gap-3 px-4 pt-3.5 md:flex-col md:items-start md:justify-center md:gap-1 md:border-r md:border-white/[0.05] md:px-5 md:py-5">
        <span className="h-4 w-1 rounded-full md:hidden" style={{ background: color }} />
        <h2 className="font-poppins text-[14px] font-extrabold uppercase text-white md:text-[16px]" style={{ color }}>{name}</h2>
        <p className="hidden font-poppins text-[12px] text-white/45 md:block">{line}</p>
        <span className="ml-auto font-poppins text-[12px] font-bold tabular-nums text-white/70 md:ml-0 md:mt-2 md:text-[20px] md:text-white">{have}<span className="text-white/35">/{total}</span></span>
      </div>
      <div ref={scroller} className={cn("overflow-x-auto [scrollbar-width:thin]", fade && "[mask-image:linear-gradient(90deg,#000_90%,transparent)]")}>{children}</div>
    </section>
  );
}

function Track({ family, items }: { family: Family; items: Collectible[] }) {
  const { data } = useLab();
  const f = FAMILY[family];
  const road = family === "road";
  const n = items.length;
  const xOf = (c: Collectible, i: number) => (road ? 4 + (92 * Math.min(ROAD_MAX, c.step)) / ROAD_MAX : ((i + 0.5) / n) * 100);
  let fill = 0;
  if (road) fill = 4 + (92 * Math.min(ROAD_MAX, data.roadLevel)) / ROAD_MAX;
  else {
    // Lit up to where every node so far is earned; earned nodes further on glow on their own.
    let last = -1;
    while (last + 1 < n && items[last + 1]!.owned) last += 1;
    const next = items[last + 1];
    fill = last >= 0 ? xOf(items[last]!, last) : 0;
    if (next && next.ratio > 0) fill += (xOf(next, last + 1) - fill) * next.ratio;
  }
  const width = road ? Math.max(1000, n * 90) : Math.max(n * PITCH, 320);
  return (
    <Shell color={f.color} name={f.name} line={f.line} have={countOwned(items)} total={n} fade={width > 1040} focus={road ? fill : null}>
      <div className="relative" style={{ minWidth: width, height: road ? 230 : 168 }}>
        <div className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 bg-white/[0.07]" />
        <div className="absolute left-0 top-1/2 h-1 -translate-y-1/2 rounded-r-full" style={{ width: `${fill}%`, background: f.color, boxShadow: `0 0 12px ${f.color}88` }} />
        {road && <RoadTicks />}
        {road && (
          <div className="absolute top-1/2 z-[3] -translate-x-1/2 -translate-y-1/2" style={{ left: `${fill}%` }}>
            <span className="block size-4 rounded-full border-[3px] border-[#071013] shadow-[0_0_0_3px_rgba(255,229,0,0.35)]" style={{ background: f.color }} />
            <span className="absolute left-1/2 top-5 -translate-x-1/2 whitespace-nowrap rounded-full bg-brand-yellow px-2 py-0.5 font-poppins text-[10px] font-extrabold text-[#071013]">You · L{data.roadLevel}</span>
          </div>
        )}
        {items.map((c, i) => <Node key={c.key} c={c} x={xOf(c, i)} color={f.color} up={road ? i % 2 === 0 : false} road={road} />)}
      </div>
    </Shell>
  );
}

function RoadTicks() {
  return (
    <>
      {[1, 10, 20, 30, 40, 50].map((l) => (
        <span key={l} className="absolute top-1/2 h-2.5 w-px -translate-y-1/2 bg-white/20" style={{ left: `${4 + (92 * l) / ROAD_MAX}%` }} />
      ))}
    </>
  );
}

function Node({ c, x, color, up, road }: { c: Collectible; x: number; color: string; up: boolean; road: boolean }) {
  const size = c.iconic ? 84 : road ? 66 : 70;
  const p = c.progress;
  const r = size / 2 + 4;
  const len = 2 * Math.PI * r;
  const offset = road ? (up ? -62 : 62) : 0;
  const ring = c.iconic ? "#E9C85B" : color;
  return (
    <div className="absolute top-1/2 z-[2] flex flex-col items-center" style={{ left: `${x}%`, transform: `translate(-50%, calc(-50% + ${offset}px))` }}>
      {road && <span aria-hidden className="absolute left-1/2 w-px bg-white/15" style={up ? { top: "100%", height: 62 - size / 2 } : { bottom: "100%", height: 62 - size / 2 }} />}
      <Tap c={c} className="relative rounded-full" style={{ width: size, height: size }}>
        <span className={cn("absolute inset-0 overflow-hidden rounded-full transition-transform duration-200 group-hover:scale-[1.06]", c.owned ? "bg-[#13262E]" : "bg-[#0A1519]")}
          style={c.owned ? { boxShadow: `0 0 0 3px ${ring}, 0 0 22px ${ring}66` } : { boxShadow: `inset 0 0 0 2px rgba(255,255,255,0.08)${c.iconic ? ", 0 0 0 2px #E9C85B55" : ""}` }}>
          <span className="absolute inset-[13%]"><Thing c={c} lock="dim" sealSize={size * 0.42} /></span>
        </span>
        {!c.owned && p && p.value > 0 && (
          <svg className="pointer-events-none absolute -rotate-90" style={{ inset: -6, width: size + 12, height: size + 12 }} viewBox={`0 0 ${size + 12} ${size + 12}`} aria-hidden>
            <circle cx={(size + 12) / 2} cy={(size + 12) / 2} r={r} fill="none" stroke={ring} strokeWidth={3} strokeLinecap="round" strokeDasharray={`${len * Math.min(1, p.value / p.target)} ${len}`} />
          </svg>
        )}
        {c.iconic && <span className="absolute -top-2 left-1/2 flex size-5 -translate-x-1/2 items-center justify-center rounded-full bg-[#E9C85B] text-[#1B1405]"><StarIcon filled className="size-3" /></span>}
        {!c.owned && <span className="absolute -bottom-1 -right-1 flex size-5 items-center justify-center rounded-full bg-[#071013]"><Lock className="size-2.5 text-white/55" /></span>}
      </Tap>
      <span className={cn("mt-1.5 whitespace-nowrap font-poppins text-[10.5px] font-bold tabular-nums", c.owned ? "text-white/85" : "text-white/40")}>
        {c.stepLabel}
      </span>
    </div>
  );
}

function AlbumTrack() {
  const { data } = useLab();
  const album = data.album!;
  const a = albumCount(album);
  const [open, setOpen] = useState<PaniniPage | null>(null);
  return (
    <Shell color="#FF4FA3" name="Sticker album" line="One page per region" have={a.have} total={a.total} fade={album.pages.length * 96 > 1040}>
      <div className="relative" style={{ minWidth: Math.max(album.pages.length * 96, 320), height: 150 }}>
        <div className="absolute inset-x-0 top-[44%] h-1 bg-white/[0.07]" />
        {album.pages.map((p, i) => {
          const pc = albumCount(album, [p]);
          const size = 62;
          const r = size / 2 + 3;
          const len = 2 * Math.PI * r;
          const x = ((i + 0.5) / album.pages.length) * 100;
          return (
            <button key={p.code} type="button" onClick={() => setOpen(open === p ? null : p)} aria-pressed={open === p}
              className="absolute top-[44%] flex -translate-x-1/2 -translate-y-1/2 flex-col items-center pt-[26px]" style={{ left: `${x}%` }}>
              <span className="relative block" style={{ width: size, height: size }}>
                <span className={cn("absolute inset-0 flex items-center justify-center rounded-full font-poppins text-[12px] font-extrabold", pc.have === pc.total ? "text-[#071013]" : "text-white")}
                  style={{ background: pc.have === pc.total ? p.accent : `color-mix(in srgb, ${p.accent} 30%, #0A1519)`, boxShadow: open === p ? `0 0 0 3px #fff` : undefined }}>{p.code}</span>
                <svg className="pointer-events-none absolute -rotate-90" style={{ inset: -6, width: size + 12, height: size + 12 }} viewBox={`0 0 ${size + 12} ${size + 12}`} aria-hidden>
                  <circle cx={(size + 12) / 2} cy={(size + 12) / 2} r={r} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth={3} />
                  <circle cx={(size + 12) / 2} cy={(size + 12) / 2} r={r} fill="none" stroke={p.accent} strokeWidth={3} strokeLinecap="round" strokeDasharray={`${(len * pc.have) / Math.max(1, pc.total)} ${len}`} />
                </svg>
              </span>
              <span className="mt-2 font-poppins text-[10.5px] font-bold tabular-nums text-white/55">{pc.have}/{pc.total}</span>
            </button>
          );
        })}
      </div>
      {open && (
        <div className="grid max-w-[620px] grid-cols-9 gap-1.5 px-4 pb-4">
          {open.stickers.map((s) => <StickerTap key={s.num} page={open} sticker={s} owned={album.owned.has(s.num)} thin />)}
        </div>
      )}
    </Shell>
  );
}
