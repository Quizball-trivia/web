"use client";

import { useMemo, useState } from "react";

import { TickIcon } from "@/features/season-road/art/RoadArt";
import { cn } from "@/lib/utils";
import { FAMILY, FAMILY_ORDER, byClosest, countOwned, nextUp, type Collectible, type Family } from "./model";
import { Bar, Lock, StickerTap, Tap, Thing, TierTag, albumCount, useHow, useLab } from "./shared";

type Pick = Family | "all" | "album";

/**
 * B · Progress board. Steam-achievements style: one row per collectible with its rule and a real progress bar, grouped by
 * the seven ways to earn, the closest first; earned ones fold into a strip of colour at the top of their group.
 */
export function OptionBoard() {
  const { data } = useLab();
  const [pick, setPick] = useState<Pick>("all");
  const items = data.items;
  const families = FAMILY_ORDER.filter((f) => items.some((c) => c.family === f));
  const shown = pick === "all" ? families : pick === "album" ? [] : [pick];
  const closest = nextUp(items, 3).filter((c) => c.ratio > 0);
  const owned = countOwned(items);

  return (
    <div className="mx-auto w-full max-w-[1240px] px-4 pb-16 pt-6 md:px-8 md:pt-10">
      <div className="md:grid md:grid-cols-[260px_minmax(0,1fr)] md:gap-10">
        <aside className="md:sticky md:top-16 md:self-start">
          <div className="flex items-baseline gap-2">
            <span className="font-poppins text-[34px] font-extrabold leading-none tabular-nums text-white md:text-[44px]">{owned}</span>
            <span className="font-poppins text-[15px] font-bold tabular-nums text-white/40">/ {items.length} earned</span>
          </div>
          <Bar value={owned} target={items.length} className="mt-3 h-2" />
          <nav className="-mx-4 mt-4 flex gap-1.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none] md:mx-0 md:mt-6 md:flex-col md:gap-0.5 md:overflow-visible md:px-0" aria-label="Ways to earn">
            <RailItem active={pick === "all"} onClick={() => setPick("all")} color="#FFFFFF" name="All" have={owned} total={items.length} />
            {families.map((f) => {
              const list = items.filter((c) => c.family === f);
              return <RailItem key={f} active={pick === f} onClick={() => setPick(f)} color={FAMILY[f].color} name={FAMILY[f].name} have={countOwned(list)} total={list.length} />;
            })}
            {data.album && (() => {
              const a = albumCount(data.album);
              return <RailItem active={pick === "album"} onClick={() => setPick("album")} color="#FF4FA3" name="Sticker album" have={a.have} total={a.total} />;
            })()}
          </nav>
        </aside>

        <main className="mt-6 min-w-0 md:mt-0">
          {pick === "all" && closest.length > 0 && (
            <section className="mb-8">
              <h2 className="mb-3 font-poppins text-[12px] font-bold uppercase tracking-[0.16em] text-brand-yellow">Closest to earn</h2>
              <div className="grid gap-2 md:grid-cols-3 md:gap-3">
                {closest.map((c) => <Spotlight key={c.key} c={c} />)}
              </div>
            </section>
          )}
          {shown.map((f) => <Group key={f} family={f} items={items.filter((c) => c.family === f)} />)}
          {(pick === "album" || pick === "all") && data.album && <AlbumGroup />}
        </main>
      </div>
    </div>
  );
}

function RailItem({ active, onClick, color, name, have, total }: { active: boolean; onClick: () => void; color: string; name: string; have: number; total: number }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={active}
      className={cn("flex h-9 shrink-0 items-center gap-2 rounded-full px-3.5 font-poppins text-[12px] font-bold transition-colors md:h-11 md:w-full md:rounded-[10px] md:px-3 md:text-[13px]",
        active ? "bg-white/[0.1] text-white" : "bg-white/[0.04] text-white/60 hover:text-white md:bg-transparent")}>
      <span className="size-2 shrink-0 rounded-full" style={{ background: color }} />
      <span className="whitespace-nowrap md:flex-1 md:text-left">{name}</span>
      <span className="tabular-nums text-white/40">{have}/{total}</span>
    </button>
  );
}

/** One of the three closest: bigger art, the bar, how many to go. */
function Spotlight({ c }: { c: Collectible }) {
  const p = c.progress!;
  const color = FAMILY[c.family].color;
  return (
    <Tap c={c} className="flex items-center gap-3 overflow-hidden rounded-[14px] border border-white/[0.06] bg-surface-play-card p-3 transition-colors hover:bg-surface-play-card-hover md:flex-col md:items-stretch md:p-4">
      <div className="relative size-[72px] shrink-0 rounded-[10px] bg-white/[0.03] md:h-[120px] md:w-full"><Thing c={c} lock="dim" sealSize={44} /></div>
      <div className="min-w-0 flex-1">
        <div className="truncate font-poppins text-[13px] font-bold text-white md:text-[14px]">{c.name}</div>
        <div className="mt-2 flex items-center gap-2">
          <Bar value={p.value} target={p.target} color={color} className="h-2 flex-1" />
          <span className="font-poppins text-[12px] font-bold tabular-nums text-white">{p.value}<span className="text-white/40">/{p.target}</span></span>
        </div>
        <div className="mt-1 font-poppins text-[11px] font-semibold text-white/45">{p.target - p.value} to go</div>
      </div>
    </Tap>
  );
}

function Group({ family, items }: { family: Family; items: Collectible[] }) {
  const f = FAMILY[family];
  const earned = items.filter((c) => c.owned).sort(byClosest);
  const locked = useMemo(() => items.filter((c) => !c.owned).sort(byClosest), [items]);
  const [all, setAll] = useState(false);
  const rows = all ? locked : locked.slice(0, 5);
  return (
    <section className="mb-8" data-board-family={family}>
      <header className="mb-2 flex items-center gap-3 border-b border-white/[0.06] pb-2.5">
        <span className="h-5 w-1 rounded-full" style={{ background: f.color }} />
        <h2 className="font-poppins text-[16px] font-bold uppercase text-white md:text-[18px]">{f.name}</h2>
        <span className="hidden font-poppins text-[12px] font-semibold text-white/40 sm:inline">{f.line}</span>
        <span className="ml-auto font-poppins text-[13px] font-bold tabular-nums text-white/70">{earned.length}<span className="text-white/35">/{items.length}</span></span>
      </header>
      {earned.length > 0 && (
        <div className="mb-1.5 flex flex-wrap gap-1.5 py-1.5">
          {earned.map((c) => (
            <Tap key={c.key} c={c} className="relative size-[52px] rounded-[10px] bg-white/[0.05] ring-1 ring-inset md:size-[60px]" style={{ ["--tw-ring-color" as string]: `${f.color}55` }}>
              <Thing c={c} sealSize={26} />
              <span className="absolute -right-1 -top-1 flex size-4 items-center justify-center rounded-full text-[#071013]" style={{ background: f.color }}><TickIcon className="size-2.5" /></span>
            </Tap>
          ))}
        </div>
      )}
      <div className="divide-y divide-white/[0.04]">
        {rows.map((c) => <Row key={c.key} c={c} color={f.color} />)}
      </div>
      {locked.length > rows.length && (
        <button type="button" onClick={() => setAll(true)} className="mt-1 h-9 rounded-full bg-white/[0.05] px-4 font-poppins text-[12px] font-bold text-white/70 hover:text-white">Show {locked.length - rows.length} more</button>
      )}
    </section>
  );
}

function Row({ c, color }: { c: Collectible; color: string }) {
  const how = useHow();
  const p = c.progress;
  return (
    <Tap c={c} className="grid w-full grid-cols-[52px_minmax(0,1fr)] items-center gap-x-3 gap-y-1.5 py-2.5 transition-colors hover:bg-white/[0.02] md:grid-cols-[60px_minmax(0,1fr)_minmax(0,240px)_72px] md:gap-x-4">
      <div className="relative row-span-2 size-[52px] rounded-[10px] bg-white/[0.03] md:row-span-1 md:size-[60px]">
        <Thing c={c} sealSize={26} />
        <span className="absolute bottom-0.5 right-0.5 flex size-4 items-center justify-center rounded-full bg-black/60"><Lock className="size-2.5" /></span>
      </div>
      <div className="min-w-0">
        <div className="truncate font-poppins text-[13px] font-bold text-white/90 md:text-[14px]">{c.name}</div>
        <div className="truncate font-poppins text-[11.5px] text-white/45 md:text-[12px]">{how(c)}</div>
      </div>
      <div className="flex items-center gap-2">
        <Bar value={p?.value ?? 0} target={p?.target ?? 1} color={p && p.value > 0 ? color : "transparent"} className="h-1.5 flex-1" />
        <span className="w-[62px] text-right font-poppins text-[11.5px] font-bold tabular-nums text-white/70">{p ? <>{p.value}<span className="text-white/35">/{p.target}</span></> : <span className="text-white/30">{c.stepLabel || "—"}</span>}</span>
      </div>
      <TierTag c={c} className="hidden text-right md:block" />
    </Tap>
  );
}

function AlbumGroup() {
  const { data } = useLab();
  const album = data.album!;
  const a = albumCount(album);
  return (
    <section className="mb-8" data-board-family="album">
      <header className="mb-2 flex items-center gap-3 border-b border-white/[0.06] pb-2.5">
        <span className="h-5 w-1 rounded-full bg-[#FF4FA3]" />
        <h2 className="font-poppins text-[16px] font-bold uppercase text-white md:text-[18px]">Sticker album</h2>
        <span className="hidden font-poppins text-[12px] font-semibold text-white/40 sm:inline">Fill a page per region</span>
        <span className="ml-auto font-poppins text-[13px] font-bold tabular-nums text-white/70">{a.have}<span className="text-white/35">/{a.total}</span></span>
      </header>
      <div className="divide-y divide-white/[0.04]">
        {album.pages.map((p) => {
          const pc = albumCount(album, [p]);
          return (
            <div key={p.code} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 py-2.5 md:grid-cols-[150px_minmax(0,1fr)_minmax(0,160px)] md:gap-x-4">
              <div className="flex items-center gap-2 font-poppins text-[13px] font-bold text-white/90"><span className="size-2 rounded-full" style={{ background: p.accent }} />{p.name}</div>
              <div className="col-span-2 grid grid-cols-9 gap-1 md:col-span-1 md:max-w-[360px]">
                {p.stickers.map((s) => <StickerTap key={s.num} page={p} sticker={s} owned={album.owned.has(s.num)} thin />)}
              </div>
              <div className="col-start-2 row-start-1 flex items-center gap-2 md:col-start-auto md:row-start-auto">
                <Bar value={pc.have} target={pc.total} color="#FF4FA3" className="hidden h-1.5 flex-1 md:block" />
                <span className="font-poppins text-[11.5px] font-bold tabular-nums text-white/70">{pc.have}<span className="text-white/35">/{pc.total}</span></span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
