"use client";

/**
 * /dev/flair §6: Panini stickers (docs/season3/PANINI-SYSTEM.md v2). Generic layout only: the stickers themselves
 * load from local dev data (see data.ts) and every number here is fake local state.
 */

import { memo, useMemo, useState, type ReactNode } from "react";
import { House } from "lucide-react";

import { cn } from "@/lib/utils";
import { AlbumSlot, Sticker } from "../../Sticker";
import s from "../../sticker.module.css";
import { PLAYERS } from "../fixtures";
import { Section, SubHead, useAnimate, useWide } from "../labKit";
import { ProfileHeaderMock, VsMock } from "../surfaces";
import { PICK_COST, applyCard, entriesOf, initialAlbum, pickMissing, type AlbumState, type Entry, type PackCard } from "./album";
import { PANINI_URL, usePaniniData, type Finish, type PaniniData, type PaniniSticker, type StyleKey } from "./data";
import { Modal, PackOpening, PickSheet, PointsPanel } from "./PackOpening";

const pct = (n: number, of: number) => Math.round((n / of) * 100);

function Chip({ on, onClick, children, label }: { on: boolean; onClick: () => void; children: ReactNode; label?: string }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={label}
      onClick={onClick}
      className={cn("inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 font-poppins text-[11px] font-bold uppercase focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-yellow", on ? "bg-white text-surface-page" : "bg-white/[0.06] text-white/70 hover:text-white")}
    >
      {children}
    </button>
  );
}

function Meter({ value, of, className }: { value: number; of: number; className?: string }) {
  return (
    <div className={cn("h-2 overflow-hidden rounded-full bg-white/10", className)} role="meter" aria-valuemin={0} aria-valuemax={of} aria-valuenow={value} aria-label={`${value} of ${of}`}>
      <div className={cn("h-full w-full rounded-full bg-gradient-to-r from-brand-green-bright to-[#c8ff4d]", s.meterFill)} style={{ transform: `scaleX(${value / of})` }} />
    </div>
  );
}

/* ───────────── Anatomy ───────────── */

const PARTS: [string, string][] = [
  ["Number", "Page code + slot, e.g. “ABC 05”. Slot 5 of every page is that page's shiny. QB 00 is the cover crest, outside the count."],
  ["Finish tag", "Shiny or Extra. Base stickers carry none."],
  ["Art", "One image per sticker, 3:4, 600×800 (300×400 in grids). No crests, sponsor marks, shirt numbers or faces."],
  ["Family colour", "The bar over the title: Moments, Stadiums, Quizball. Region shows in the page and the family line."],
  ["Title", "Short and ours. Every word on the sticker is HTML over the art, so all 9 languages share one image."],
  ["Fact line", "Date · competition · score, in yellow caps."],
  ["Caption", "One factual sentence. Detail view only; grids show number and title."],
  ["Illustration", "Always said in the detail view: the art is drawn, not a photo of the match."],
];

const AnatomyBlock = memo(function AnatomyBlock({ data, all, animate }: { data: PaniniData; all: Entry[]; animate: boolean }) {
  const wide = useWide();
  const byNum = new Map(all.map((e) => [e.sticker.num, e]));
  const hero = byNum.get(data.demo.featured) ?? all.find((e) => e.sticker.rarity === "shiny")!;
  const base = all.find((e) => e.page.code === hero.page.code && e.sticker.rarity === "base" && e.sticker.art) ?? all.find((e) => e.sticker.rarity === "base")!;
  const finishes: [Entry, Finish, string, string][] = [
    [base, "base", "Base", "White edge, flat print. 96 of the 108."],
    [hero, "shiny", "Shiny", "Foil edge, holo sheen that follows the pointer or tilt. Same odds as base: a finish, not a rarity."],
    [hero, "extra", "Extra · Gold", "A gold copy of a page's shiny: the bonus 6th sticker in 1 pack in 25. Outside the count."],
  ];
  return (
    <div data-section="panini-anatomy">
      <SubHead>Sticker anatomy · move the pointer over it</SubHead>
      <div className="flex flex-col items-center gap-6 rounded-[20px] bg-surface-play-card p-4 sm:flex-row sm:items-start sm:p-6">
        <Sticker sticker={hero.sticker} detail="full" accent={hero.page.accent} place={hero.page.name} interactive animate={animate} className="w-[270px] sm:w-[320px]" />
        <ol className="grid w-full gap-2 sm:grid-cols-2 sm:gap-x-5">
          {PARTS.map(([name, text], i) => (
            <li key={name} className="flex gap-2.5 rounded-[12px] bg-white/[0.03] px-3 py-2.5">
              <span className="mt-px flex size-5 shrink-0 items-center justify-center rounded-full bg-brand-yellow font-poppins text-[10px] font-extrabold text-surface-page">{i + 1}</span>
              <div>
                <div className="font-poppins text-[12px] font-bold uppercase text-white">{name}</div>
                <div className="mt-0.5 font-poppins text-[11.5px] leading-snug text-white/55">{text}</div>
              </div>
            </li>
          ))}
        </ol>
      </div>

      <SubHead>Finishes · same art, three looks</SubHead>
      <div className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0" data-finishes>
        {finishes.map(([e, finish, name, note]) => (
          <div key={finish} className="flex w-[190px] shrink-0 snap-start flex-col items-center gap-3 rounded-[18px] bg-surface-play-card px-3 pb-4 pt-5 sm:w-auto" data-finish-card={finish}>
            <Sticker sticker={e.sticker} finish={finish} detail="card" accent={e.page.accent} interactive animate={animate} hiRes className={wide ? "w-[210px]" : "w-[160px]"} />
            <div className="text-center">
              <div className={cn("font-poppins text-[13px] font-extrabold uppercase", finish === "extra" ? "text-[#f5d77a]" : "text-white")}>{name}</div>
              <div className="mt-1 font-poppins text-[11px] leading-snug text-white/55">{note}</div>
            </div>
          </div>
        ))}
      </div>
      <p className="mt-2 font-poppins text-[11px] text-white/40">Sheen and tilt are transform and opacity layers only. Motion off or reduced motion: the foil stays, still, and nothing tilts.</p>
    </div>
  );
});

/* ───────────── Style compare ───────────── */

const StylesBlock = memo(function StylesBlock({ data, animate, local }: { data: PaniniData; animate: boolean; local: boolean }) {
  const [mode, setMode] = useState<StyleKey | "both">("both");
  const styles = data.styles.filter((x) => x.key === "a" || x.key === "d");
  const name = (k: StyleKey) => styles.find((x) => x.key === k)?.name ?? k.toUpperCase();
  const one = (st: PaniniSticker, k: StyleKey, w: string) => (
    <div className="flex flex-col items-center gap-2">
      <Sticker sticker={st} detail="card" artStyle={k} interactive animate={animate} hiRes className={w} />
      <span className="font-poppins text-[10px] font-bold uppercase tracking-wide text-white/55"><b className="mr-1 rounded bg-white px-1.5 text-surface-page">{k.toUpperCase()}</b>{name(k)}</span>
    </div>
  );
  return (
    <div data-section="panini-styles">
      <SubHead>Art style · A cinematic (recommended) vs D painterly (fallback) · owner to choose</SubHead>
      <div className="mb-4 flex flex-wrap gap-1.5" role="group" aria-label="Art style">
        <Chip on={mode === "both"} onClick={() => setMode("both")}>Side by side</Chip>
        {styles.map((x) => <Chip key={x.key} on={mode === x.key} onClick={() => setMode(x.key)}>{x.key.toUpperCase()} · {x.name}</Chip>)}
      </div>
      {mode === "both" ? (
        <div className="grid gap-3 lg:grid-cols-2">
          {data.compare.map((st) => (
            <div key={st.num} className="rounded-[18px] bg-surface-play-card p-3 sm:p-4" data-compare={st.num}>
              <div className="mb-3 truncate font-poppins text-[12px] font-bold uppercase text-white/80">{st.num} · {st.title}</div>
              <div className="grid grid-cols-2 gap-2 sm:gap-4">
                {one(st, "a", "w-full max-w-[220px]")}
                {one(st, "d", "w-full max-w-[220px]")}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {data.compare.map((st) => <div key={st.num} data-compare={st.num}>{one(st, mode, "w-full")}</div>)}
        </div>
      )}
      <p className="mt-3 max-w-[760px] font-poppins text-[11px] leading-relaxed text-white/45">
        A: strongest light and contrast, reads best at grid size, but looks like a real photo, so every sticker says “Illustration”. D: clearly art, softer at thumbnail size. {local && data.compareNote ? data.compareNote : ""}
      </p>
    </div>
  );
});

/* ───────────── Album page ───────────── */

const AlbumBlock = memo(function AlbumBlock({ data, album, animate, onOpen }: { data: PaniniData; album: AlbumState; animate: boolean; onOpen: (num: string) => void }) {
  const wide = useWide();
  const [code, setCode] = useState(data.demo.home);
  const owned = new Set(album.owned);
  const extras = new Set(album.extras);
  const pages = [data.pages.find((p) => p.code === data.demo.home)!, ...data.pages.filter((p) => p.code !== data.demo.home)];
  const page = data.pages.find((p) => p.code === code) ?? pages[0];
  const count = (codeOf: string) => data.pages.find((p) => p.code === codeOf)!.stickers.filter((x) => owned.has(x.num)).length;
  const total = album.owned.length;
  const isHome = page.code === data.demo.home;
  const homePage = pages[0];
  return (
    <div id="panini-album" className="scroll-mt-16" data-section="panini-album">
      <SubHead>Album · your home page first · tap a sticker</SubHead>
      <div className="-mx-4 mb-4 flex gap-1.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0" role="group" aria-label="Album pages">
        {pages.map((p) => (
          <Chip key={p.code} on={p.code === page.code} onClick={() => setCode(p.code)} label={`${p.name}, ${count(p.code)} of 9`}>
            {p.code === data.demo.home && <House className="size-3" />}
            {p.name}
            <span className="tabular-nums opacity-55">{count(p.code)}/9</span>
          </Chip>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="rounded-[18px] bg-[#f3efe6] px-3 pb-4 pt-4 text-[#15171a] shadow-[inset_0_0_0_1px_#d9d2c3] sm:px-7 sm:pb-7 sm:pt-6" data-album-page={page.code}>
          <div className="flex items-end justify-between gap-3 pb-2.5" style={{ borderBottom: `2px solid ${page.accent}` }}>
            <div className="min-w-0">
              <div className="font-poppins text-[10px] font-semibold uppercase tracking-[0.14em] text-[#8a8273] sm:text-[11px]">
                Season 3 · {isHome ? "Your home page" : `Page ${pages.indexOf(page) + 1} of ${pages.length}`}
              </div>
              <h4 className="mt-1 font-poppins text-[18px] font-extrabold leading-tight sm:text-[26px]">{page.title}</h4>
            </div>
            <span className="shrink-0 rounded-full bg-[#15171a] px-3 py-1 font-poppins text-[12px] font-extrabold tabular-nums text-white" data-page-count>{count(page.code)} / 9</span>
          </div>
          {page.intro && <p className="mt-2.5 max-w-[640px] font-poppins text-[12px] leading-relaxed text-[#4a4740]">{page.intro}</p>}
          <div className="mx-auto mt-4 grid max-w-[700px] grid-cols-3 gap-2 sm:gap-5">
            {page.stickers.map((st) =>
              owned.has(st.num) ? (
                <div key={st.num} className="relative" data-slot={st.num} data-filled>
                  <Sticker sticker={st} detail={wide ? "card" : "thumb"} accent={page.accent} animate={animate} className="w-full" onOpen={() => onOpen(st.num)} />
                  {extras.has(st.num) && <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 rounded-full bg-[#f5d77a] px-2 py-0.5 font-poppins text-[9px] font-extrabold uppercase text-[#2a1d00] shadow">+ Extra</span>}
                </div>
              ) : (
                <button key={st.num} type="button" onClick={() => onOpen(st.num)} className="rounded-[8px] text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue" aria-label={`${st.num}, ${st.title}, missing: how to get it`}>
                  <AlbumSlot sticker={st} compact={!wide} />
                </button>
              ),
            )}
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <div className="rounded-[16px] bg-surface-play-card p-4" data-album-meter>
            <div className="flex items-baseline justify-between">
              <span className="font-poppins text-[13px] font-extrabold uppercase text-white">{data.album.name}</span>
              <span className="font-poppins text-[13px] font-extrabold tabular-nums text-white">{total} / {data.album.total}</span>
            </div>
            <Meter value={total} of={data.album.total} className="mt-2.5" />
            <div className="mt-2 font-poppins text-[11px] text-white/55">
              {pct(total, data.album.total)} % · {homePage.name} {count(homePage.code)}/9 · {album.extras.length} Extra{album.extras.length === 1 ? "" : "s"} (outside the count)
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-[16px] bg-surface-play-card p-4">
            <Sticker sticker={data.crest} detail="thumb" animate={animate} className="w-[64px]" onOpen={() => onOpen(data.crest.num)} />
            <div className="font-poppins text-[11px] leading-snug text-white/60"><b className="text-white">{data.crest.num} · {data.crest.title}</b><br />Cover sticker, shiny. Everyone gets it on first open; it isn&apos;t in the {data.album.total}.</div>
          </div>
          <div className="rounded-[16px] bg-surface-play-card p-4 font-poppins text-[11px] leading-relaxed text-white/55">
            <b className="text-[12px] uppercase text-white">How to get these</b><br />
            Every sticker on every page comes from free packs with the same odds. Your 2 welcome packs come from your home page. Empty slots show what you&apos;re looking for.
          </div>
        </div>
      </div>
    </div>
  );
});

function DetailSheet({ entry, crest, owned, open, onClose, onFeature, featured, animate, extra }: {
  entry: Entry | null;
  crest: boolean;
  owned: boolean;
  open: boolean;
  onClose: () => void;
  onFeature: (finish: Finish) => void;
  featured: { num: string; finish: Finish };
  animate: boolean;
  extra: boolean;
}) {
  const [showExtra, setShowExtra] = useState(false);
  if (!entry) return null;
  const st = entry.sticker;
  const finish: Finish = showExtra && extra ? "extra" : st.rarity;
  const isFeatured = featured.num === st.num && featured.finish === finish;
  const how = crest
    ? "given on first open."
    : finish === "extra"
      ? "the bonus 6th sticker in 1 pack in 25 on average; after 108/108, 30 points pick a missing Extra."
      : "free packs, or 5 points from doubles.";
  return (
    <Modal open={open} onClose={() => { setShowExtra(false); onClose(); }} label={`${st.num} ${st.title}`}>
      <div className="flex flex-col items-center gap-4" data-detail={st.num}>
        {owned ? (
          <Sticker sticker={st} finish={finish} detail="full" accent={entry.page.accent} place={crest ? undefined : entry.page.name} interactive animate={animate} className="w-[280px] sm:w-[300px]" />
        ) : (
          <div className="w-[240px] rounded-[14px] bg-[#f3efe6] p-3 sm:w-[260px]"><AlbumSlot sticker={st} /></div>
        )}
        {extra && owned && (
          <div className="flex gap-1.5">
            <Chip on={!showExtra} onClick={() => setShowExtra(false)}>{st.rarity === "shiny" ? "Shiny" : "Base"}</Chip>
            <Chip on={showExtra} onClick={() => setShowExtra(true)}>Extra · Gold</Chip>
          </div>
        )}
        <div className="w-full rounded-[14px] bg-white/[0.04] p-3 font-poppins text-[12px] leading-relaxed text-white/60">
          {!owned && <><b className="text-white">Missing.</b> {st.caption} </>}
          <b className="text-white">How to get it:</b> {how} <b className="text-white">Comes back:</b> {crest ? "every season's album opens with its own crest." : "Season 3 album, then the archive (earnable)."}
          {st.art && owned && <> <b className="text-white">Art:</b> illustration, style {(st.style ?? "a").toUpperCase()}. <b className="text-white">Sources:</b> two per fact, listed here from the database.</>}
        </div>
        {owned && (
          <button type="button" onClick={() => onFeature(finish)} disabled={isFeatured} className="w-full rounded-[12px] bg-brand-yellow py-2.5 font-poppins text-[12px] font-extrabold uppercase text-surface-page disabled:bg-white/10 disabled:text-white/50" data-feature>
            {isFeatured ? "Featured on your profile" : "Feature on my profile"}
          </button>
        )}
      </div>
    </Modal>
  );
}

/* ───────────── Profile + VS ───────────── */

const ProfileBlock = memo(function ProfileBlock({ data, album, all, animate }: { data: PaniniData; album: AlbumState; all: Entry[]; animate: boolean }) {
  const byNum = new Map([...all.map((e) => [e.sticker.num, e] as const), [data.crest.num, { sticker: data.crest, page: data.pages[0] }]]);
  const feat = byNum.get(album.featured) ?? byNum.get(data.demo.featured)!;
  const rival = all.find((e) => e.sticker.art && e.sticker.num !== feat.sticker.num && album.owned.includes(e.sticker.num) && e.page.code !== feat.page.code) ?? { sticker: data.crest, page: data.pages[0] };
  const home = data.pages.find((p) => p.code === data.demo.home)!;
  const homeCount = home.stickers.filter((x) => album.owned.includes(x.num)).length;
  const total = album.owned.length;
  const finishOf = (e: Entry): Finish => (e === feat && album.featuredFinish === "extra" && album.extras.includes(e.sticker.num) ? "extra" : e.sticker.rarity);
  const mini = (e: Entry) => (
    <div className="absolute right-[6%] top-[22%] w-[30px] rotate-6 sm:w-[40px]" data-vs-sticker={e.sticker.num}>
      <Sticker sticker={e.sticker} finish={finishOf(e)} detail="mini" accent={e.page.accent} animate={animate} className="w-full" label={`Featured sticker ${e.sticker.num}`} />
    </div>
  );
  return (
    <div data-section="panini-profile">
      <SubHead>On the profile · featured sticker beside the 3 pinned badges, album meter under</SubHead>
      <ProfileHeaderMock
        aside={
          <div className="flex shrink-0 flex-col items-center gap-2" data-featured-sticker={feat.sticker.num}>
            <span className="font-poppins text-[9px] font-bold uppercase tracking-wide text-white/40">Featured sticker</span>
            <Sticker sticker={feat.sticker} finish={finishOf(feat)} detail="card" accent={feat.page.accent} interactive animate={animate} className="w-[150px] sm:w-[164px]" />
          </div>
        }
        footer={
          <div className="mt-5 flex flex-col gap-3 border-t border-white/[0.06] pt-4 sm:flex-row sm:items-center sm:gap-6" data-profile-album>
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-2 font-poppins text-[12px] font-bold text-white">
                <span className="uppercase">{data.album.name}</span>
                <span className="tabular-nums">{total}/{data.album.total} · {pct(total, data.album.total)} %</span>
              </div>
              <Meter value={total} of={data.album.total} className="mt-2" />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-white/[0.06] px-2.5 py-1 font-poppins text-[11px] font-bold text-white/80" title="Others see your home page only if you turn it on"><House className="size-3" />{home.name} {homeCount}/9 <span className="font-semibold text-white/40">· only you see this</span></span>
              <a href="#panini-album" className="rounded-full border border-white/15 px-2.5 py-1 font-poppins text-[11px] font-bold uppercase text-white/70 hover:text-white">Open album</a>
            </div>
          </div>
        }
      />
      <div className="mt-6" data-section="panini-vs">
        <SubHead>Quiz Match VS · small featured sticker · step 2 (later)</SubHead>
        <VsMock overlays={[mini(rival), mini(feat)]} caption={`Each player's featured sticker sits small in the corner of the VS intro only (${PLAYERS.orla.name}: ${rival.sticker.num}; ${PLAYERS.kai.name}: ${feat.sticker.num}). Not on lobby rows or leaderboards.`} />
      </div>
    </div>
  );
});

/* ───────────── Share image ───────────── */

type ShareKind = "shiny" | "extra" | "page" | "album";

const ShareBlock = memo(function ShareBlock({ data, album, all }: { data: PaniniData; album: AlbumState; all: Entry[] }) {
  const [kind, setKind] = useState<ShareKind>("shiny");
  const [handle, setHandle] = useState(false);
  const home = data.pages.find((p) => p.code === data.demo.home)!;
  const shiny = all.find((e) => e.sticker.num === data.demo.featured) ?? all.find((e) => e.sticker.rarity === "shiny")!;
  const homeCount = home.stickers.filter((x) => album.owned.includes(x.num)).length;
  // Page / album complete are previews of a future moment, so their counts are the finished ones.
  const total = kind === "album" ? data.album.total : kind === "page" ? album.owned.length - homeCount + 9 : album.owned.length;
  const kicker = { shiny: "New shiny!", extra: "Extra · Gold!", page: `${home.name} complete!`, album: "Album complete!" }[kind];
  const line = kind === "page" ? `${home.name} · 9 / 9` : kind === "album" ? `${data.crest.num} · Album Gold` : `${shiny.sticker.num} · ${shiny.sticker.title}`;
  return (
    <div data-section="panini-share">
      <SubHead>Share image · 4:5 · handle off by default</SubHead>
      <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
        <div
          className="relative aspect-[4/5] w-full max-w-[360px] shrink-0 overflow-hidden rounded-[20px] self-center sm:self-start"
          style={{ background: `radial-gradient(120% 80% at 50% 38%, ${shiny.page.accent}55 0%, #0F1420 58%, #071013 100%)` }}
          data-share={kind}
        >
          <div className="absolute inset-x-0 top-0 flex items-center justify-between px-[5%] pt-[5%] font-poppins text-[11px] font-extrabold uppercase tracking-[0.14em] text-white/80">
            <span>Quizball</span>
            <span className="text-white/50">Season 3</span>
          </div>
          <div className={cn("absolute inset-x-0 top-[12%] text-center font-poppins text-[22px] font-extrabold uppercase sm:text-[24px]", kind === "extra" || kind === "album" ? "text-[#f5d77a]" : "text-brand-yellow")} style={{ textShadow: "0 2px 12px rgba(0,0,0,.5)" }}>{kicker}</div>
          {kind === "page" ? (
            <div className="absolute left-1/2 top-[25%] grid w-[62%] -translate-x-1/2 grid-cols-3 gap-1.5 rounded-[10px] bg-[#f3efe6] p-2">
              {home.stickers.map((st) => <Sticker key={st.num} sticker={st} detail="mini" accent={home.accent} animate={false} className="w-full" />)}
            </div>
          ) : (
            <div className="absolute left-1/2 top-[23%] w-[50%] -translate-x-1/2 -rotate-3">
              <Sticker sticker={kind === "album" ? data.crest : shiny.sticker} finish={kind === "shiny" ? "shiny" : "extra"} detail="card" accent={shiny.page.accent} animate={false} className="w-full" />
            </div>
          )}
          <div className="absolute inset-x-0 bottom-0 px-[6%] pb-[5%] text-center font-poppins">
            <div className="truncate text-[13px] font-bold text-white">{line}</div>
            <div className="mt-1 text-[11px] font-semibold text-white/60">{data.album.name} · {total} / {data.album.total}</div>
            {handle && <div className="mt-1 text-[11px] font-bold text-white/85" data-share-handle>{PLAYERS.kai.name}</div>}
            <div className="mt-1.5 text-[12px] font-extrabold tracking-wide text-brand-green-bright">quizball.io</div>
          </div>
        </div>
        <div className="flex min-w-0 flex-col gap-3">
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Share image">
            <Chip on={kind === "shiny"} onClick={() => setKind("shiny")}>New shiny</Chip>
            <Chip on={kind === "extra"} onClick={() => setKind("extra")}>Extra · Gold</Chip>
            <Chip on={kind === "page"} onClick={() => setKind("page")}>Page complete</Chip>
            <Chip on={kind === "album"} onClick={() => setKind("album")}>Album complete</Chip>
          </div>
          <label className="inline-flex cursor-pointer items-center gap-2.5 font-poppins text-[12px] font-semibold text-white/80">
            <button type="button" role="switch" aria-checked={handle} onClick={() => setHandle((v) => !v)} className={cn("relative h-6 w-11 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-yellow", handle ? "bg-brand-green" : "bg-white/15")} data-handle-toggle>
              <span className={cn("absolute left-0 top-0.5 size-5 rounded-full bg-white transition-transform", handle ? "translate-x-[22px]" : "translate-x-0.5")} />
            </button>
            Show my name on the image
          </label>
          <p className="max-w-[420px] font-poppins text-[11.5px] leading-relaxed text-white/50">
            Made for new shinies, Extras, a finished page and the finished album (the last two are previews of that moment, so they show finished counts). The image shows the sticker, the album count and quizball.io. The name only if the player turns it on; never dates of play or opponents. 1080×1350 when exported.
          </p>
        </div>
      </div>
    </div>
  );
});

/* ───────────── Section ───────────── */

function PaniniBody({ data, local }: { data: PaniniData; local: boolean }) {
  const animate = useAnimate();
  const all = useMemo(() => entriesOf(data), [data]);
  const [album, setAlbum] = useState<AlbumState>(() => initialAlbum(data));
  // Cards revealed from the open pack: points count live, the stickers go into the album when the pack is done.
  const [pending, setPending] = useState<PackCard[]>([]);
  const [busy, setBusy] = useState(false);
  const [picking, setPicking] = useState(false);
  const [detail, setDetail] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const crestEntry: Entry = { sticker: data.crest, page: data.pages[0] };
  const detailEntry = detail === data.crest.num ? crestEntry : all.find((e) => e.sticker.num === detail) ?? null;

  return (
    <div className="flex flex-col gap-8">
      <AnatomyBlock data={data} all={all} animate={animate} />
      <StylesBlock data={data} animate={animate} local={local} />
      <AlbumBlock data={data} album={album} animate={animate} onOpen={setDetail} />
      <div data-section="panini-pack">
        <SubHead>Pack opening · 5 stickers, one by one</SubHead>
        <PackOpening
          data={data}
          all={all}
          album={album}
          animate={animate}
          onStart={() => setBusy(true)}
          onReveal={(c) => setPending((p) => [...p, c])}
          onDone={(cards) => {
            setAlbum((a) => ({ ...cards.reduce(applyCard, a), packsOpened: a.packsOpened + 1 }));
            setPending([]);
            setBusy(false);
          }}
          onReset={() => setAlbum(initialAlbum(data))}
        />
      </div>
      <div data-section="panini-points">
        <SubHead>Doubles and points · {PICK_COST} points pick a missing sticker</SubHead>
        <PointsPanel album={pending.length ? pending.reduce(applyCard, album) : album} all={all} busy={busy} onPick={() => setPicking(true)} />
        {toast && <div className="mt-2 font-poppins text-[12px] font-semibold text-brand-green-light" role="status">{toast}</div>}
      </div>
      <ProfileBlock data={data} album={album} all={all} animate={animate} />
      <ShareBlock data={data} album={album} all={all} />

      <PickSheet
        open={picking && !busy}
        onClose={() => setPicking(false)}
        data={data}
        all={all}
        album={album}
        onConfirm={(num) => {
          setAlbum((a) => pickMissing(a, num));
          setPicking(false);
          setToast(`${num} is in your album.`);
        }}
      />
      <DetailSheet
        entry={detailEntry}
        crest={detail === data.crest.num}
        owned={!!detail && (detail === data.crest.num || album.owned.includes(detail))}
        open={!!detailEntry}
        onClose={() => setDetail(null)}
        featured={{ num: album.featured, finish: album.featuredFinish }}
        extra={!!detail && album.extras.includes(detail)}
        onFeature={(finish) => detail && setAlbum((a) => ({ ...a, featured: detail, featuredFinish: finish }))}
        animate={animate}
      />
    </div>
  );
}

export function PaniniSection() {
  const { source, data } = usePaniniData();
  return (
    <Section
      id="panini"
      title="6 · Shmanini stickers"
      note="Season 3 album: 12 region pages × 9 = 108 stickers of famous moments, plus the QB 00 crest. Packs of 5 come free from play; doubles become points; 5 points pick a missing sticker. Shiny is a finish, Extra · Gold a bonus outside the count. Everything below is fake local state."
    >
      {source === "loading" ? (
        <p className="font-poppins text-[12px] text-white/45" data-panini-loading>Loading local stickers…</p>
      ) : (
        <>
          {source === "fallback" && (
            <div className="mb-6 rounded-[14px] border border-brand-orange/40 bg-brand-orange/10 px-4 py-3 font-poppins text-[12px] leading-relaxed text-white/80" data-panini-fallback>
              <b className="text-brand-orange">Local art not present.</b> Showing invented pages and placeholder art. The real stickers load from <code className="text-white/90">{PANINI_URL}</code> (gitignored, built from the private store).
            </div>
          )}
          <PaniniBody key={source} data={data} local={source === "local"} />
        </>
      )}
    </Section>
  );
}
