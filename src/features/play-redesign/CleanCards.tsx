"use client";

import { useRef, useState } from "react";
import { AnimatePresence } from "motion/react";
import { Check, ChevronRight, Play, Star } from "lucide-react";

import { GameArt as DemoModeArt } from "./GameArt";
import { CoinIcon } from "@/features/store/components/CoinIcon";
import { tierConfig } from "@/utils/tierVisuals";
import { cn } from "@/lib/utils";
import { DAILY_COINS, GAMES, KIND_LABEL, type ProtoGame } from "./fixtures";
import { KIND_COLOR, useFavs } from "./InkFinder";
import { poppins, useOpenGame } from "./parts";
import { GamePreview, PREVIEW_W, PreviewSheet } from "./v2/GamePreview";
import { ArtPanel } from "./v2/ArtPanel";

export type CleanStyle = "art" | "plain" | "thumb" | "type" | "duotone" | "white" | "fixture";

export const CLEAN_STYLES: { id: CleanStyle; label: string; why: string; list: boolean }[] = [
  { id: "art", label: "G · New art grid", list: false, why: "Small dark card, the new transparent art shown whole (never cropped), name under it. 3 per row on phones, up to 6 on desktop." },
  { id: "plain", label: "A · Plain", list: false, why: "Dark card, no picture at all. Name big, one line on what you do, type as a small coloured word. Like Apple TV / Linear." },
  { id: "thumb", label: "B · Small thumb", list: true, why: "A row: small square crop of our art on the left, name + one line, status on the right. The art is there but tiny, so it can't shout." },
  { id: "type", label: "C · Big name", list: false, why: "The game name IS the picture: large bold type on the type colour, faint pitch lines behind. Editorial, very football-poster." },
  { id: "duotone", label: "D · Toned art", list: false, why: "Our art kept full size but turned into one colour (the type colour) and darkened — calm, matching, still a picture." },
  { id: "white", label: "E · White card", list: false, why: "Light cards on the dark page, black text, a thin coloured top edge. The cleanest; reads like NYT Games / a menu." },
  { id: "fixture", label: "F · Fixture list", list: true, why: "Like a matches list in a football app (FotMob): thin rows, no boxes, type colour bar on the left, status like a score on the right." },
];

const short = (g: ProtoGame) => g.title.replace(/^Football /i, "");
const tierName = (g: ProtoGame) => (g.tier === "Starting11" ? "Starting XI" : g.tier);

function Tier({ game, className }: { game: ProtoGame; className?: string }) {
  if (!game.tier) return null;
  const { Icon, color } = tierConfig[game.tier];
  return <Icon weight="fill" className={cn("size-3.5 shrink-0", color, className)} />;
}

function Star2({ game, dark = false, className }: { game: ProtoGame; dark?: boolean; className?: string }) {
  const { favs, toggle } = useFavs();
  const on = favs.includes(game.slug);
  return (
    <button type="button" aria-pressed={on} aria-label={on ? `Unpin ${game.title}` : `Pin ${game.title}`} onClick={(e) => { e.stopPropagation(); toggle(game.slug); }}
      className={cn("z-10 flex size-8 shrink-0 items-center justify-center rounded-full transition-colors", on ? "text-brand-yellow" : dark ? "text-black/25 hover:text-black/60" : "text-white/75 hover:text-white", className)}>
      <Star className={cn("size-[18px]", on && "fill-current")} strokeWidth={2} />
    </button>
  );
}

/** Daily status as words, not a badge. */
function Status({ game, dark = false }: { game: ProtoGame; dark?: boolean }) {
  return game.dailyDone
    ? <span className={cn("inline-flex items-center gap-1", dark ? "text-brand-green-deep" : "text-brand-green-light")}><Check className="size-3.5" strokeWidth={3} />Daily done</span>
    : <span className={cn("inline-flex items-center gap-1", dark ? "text-black" : "text-white")}><CoinIcon size={13} />+{DAILY_COINS}<span className="hidden sm:inline"> daily</span></span>;
}

function useOpen(game: ProtoGame) {
  const open = useOpenGame();
  return () => open(game.slug);
}

/* G · New art, compact grid */
function ArtCard({ game }: { game: ProtoGame }) {
  const go = useOpen(game);
  const [dx, setDx] = useState<number | null>(null);
  const [sheet, setSheet] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  // Mouse: rest on a card to see it played. Touch: the ▶ button opens the same preview in a sheet.
  const enter = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse") return;
    const el = e.currentTarget;
    timer.current = window.setTimeout(() => {
      const r = el.getBoundingClientRect();
      const ideal = r.left + r.width / 2 - PREVIEW_W / 2;
      const left = Math.min(Math.max(ideal, 12), window.innerWidth - PREVIEW_W - 12);
      setDx(left - r.left);
    }, 380);
  };
  const leave = () => { window.clearTimeout(timer.current); setDx(null); };
  return (
    <div role="button" tabIndex={0} onClick={go} onKeyDown={(e) => e.key === "Enter" && go()} onPointerEnter={enter} onPointerLeave={leave}
      className="group relative flex min-w-0 cursor-pointer flex-col rounded-[16px] bg-surface-play-card transition-colors hover:bg-surface-play-card-hover">
      <div className="relative">
        <ArtPanel slug={game.slug} className="aspect-[16/10] rounded-t-[16px]" artClassName="size-[70%] transition-transform duration-300 group-hover:scale-[1.06]" sizes="(min-width: 768px) 200px, 130px" />
        <button type="button" aria-label={`Preview ${game.title}`} onClick={(e) => { e.stopPropagation(); setSheet(true); }}
          className="absolute bottom-1.5 left-1.5 z-10 flex h-7 items-center gap-1 rounded-full bg-black/60 pl-2 pr-2.5 font-poppins text-[10px] font-bold uppercase tracking-wide text-white backdrop-blur-sm [@media(hover:hover)_and_(pointer:fine)]:hidden">
          <Play className="size-3 fill-current" />Preview
        </button>
      </div>
      <Star2 game={game} className="absolute right-1.5 top-1.5 bg-black/30 backdrop-blur-sm" />
      {game.isNew && <span className="absolute left-2.5 top-2.5 z-10 rounded bg-brand-red px-1.5 py-0.5 font-poppins text-[9px] font-black uppercase text-white">New</span>}
      <div className="flex flex-1 flex-col px-3.5 pb-3.5 pt-2.5 md:px-4 md:pb-4">
      <span className="font-poppins text-[9px] font-bold uppercase tracking-[0.14em] md:text-[10px]" style={{ color: KIND_COLOR[game.kind] }}>{KIND_LABEL[game.kind]}</span>
      <h3 className="mt-0.5 line-clamp-2 min-h-[2.2em] text-[18px] uppercase leading-[1.08] text-white md:text-[22px]" style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 700 }}>{game.title}</h3>
      <p className="mt-1 line-clamp-2 min-h-[2.6em] font-poppins text-[11px] leading-snug text-white/55 md:text-[12px]">{game.description}</p>
      <div className="mt-auto flex items-center justify-between gap-1 pt-2 font-poppins text-[10px] font-bold uppercase tracking-wide md:text-[11px]">
        <Status game={game} />
        {game.tier && <Tier game={game} className="size-3.5" />}
      </div>
      </div>
      <AnimatePresence>{dx !== null && <GamePreview game={game} onOpen={go} dx={dx} />}</AnimatePresence>
      <AnimatePresence>{sheet && <PreviewSheet game={game} onOpen={() => { setSheet(false); go(); }} onClose={() => setSheet(false)} />}</AnimatePresence>
    </div>
  );
}

/* A · Plain */
function PlainCard({ game }: { game: ProtoGame }) {
  const go = useOpen(game);
  return (
    <div role="button" tabIndex={0} onClick={go} onKeyDown={(e) => e.key === "Enter" && go()}
      className="group relative flex min-h-[148px] cursor-pointer flex-col rounded-[14px] bg-surface-play-card p-4 transition-colors hover:bg-surface-play-card-hover md:min-h-[168px]">
      <div className="flex items-start justify-between gap-2">
        <span className="font-poppins text-[10px] font-bold uppercase tracking-[0.14em]" style={{ color: KIND_COLOR[game.kind] }}>{KIND_LABEL[game.kind]}</span>
        <Star2 game={game} className="-mr-2 -mt-2" />
      </div>
      <h3 className="mt-1 text-[17px] uppercase leading-[1.1] text-white md:text-xl" style={poppins}>{short(game)}</h3>
      <p className="mt-1 line-clamp-2 font-poppins text-[11px] leading-snug text-white/50 md:text-xs">{game.description}</p>
      <div className="mt-auto flex items-center justify-between pt-3 font-poppins text-[10px] font-bold uppercase tracking-wide md:text-[11px]">
        <Status game={game} />
        {game.tier ? <span className="inline-flex items-center gap-1 text-white/55"><Tier game={game} /><span className="hidden sm:inline">{tierName(game)}</span></span> : game.isNew ? <span className="text-brand-yellow">New</span> : null}
      </div>
    </div>
  );
}

/* B · Small thumb row */
function ThumbRow({ game }: { game: ProtoGame }) {
  const go = useOpen(game);
  return (
    <div role="button" tabIndex={0} onClick={go} onKeyDown={(e) => e.key === "Enter" && go()}
      className="flex min-w-0 cursor-pointer items-center gap-3 rounded-[12px] bg-surface-play-card p-2 pr-1 transition-colors hover:bg-surface-play-card-hover">
      <span className="relative size-14 shrink-0 overflow-hidden rounded-[10px] md:size-16"><DemoModeArt slug={game.slug} className="size-full" sizes="64px" /></span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className="truncate text-[14px] uppercase text-white md:text-[15px]" style={poppins}>{short(game)}</span>
          {game.isNew && <span className="rounded bg-brand-yellow px-1 font-poppins text-[8px] font-black uppercase text-black">New</span>}
        </span>
        <span className="block truncate font-poppins text-[11px] text-white/50">{game.description}</span>
        <span className="mt-0.5 flex items-center gap-2 font-poppins text-[10px] font-bold uppercase tracking-wide"><Status game={game} />{game.tier && <span className="inline-flex items-center gap-1 text-white/50"><Tier game={game} />{tierName(game)}</span>}</span>
      </span>
      <Star2 game={game} />
    </div>
  );
}

function PitchLines({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 300 200" preserveAspectRatio="xMidYMid slice" className={cn("pointer-events-none absolute inset-0 size-full", className)} aria-hidden>
      <g fill="none" stroke="currentColor" strokeWidth="2">
        <line x1="150" y1="0" x2="150" y2="200" /><circle cx="150" cy="100" r="34" />
        <rect x="-2" y="50" width="48" height="100" /><rect x="254" y="50" width="48" height="100" />
      </g>
    </svg>
  );
}

/* C · Big name */
function TypeCard({ game }: { game: ProtoGame }) {
  const go = useOpen(game);
  return (
    <div role="button" tabIndex={0} onClick={go} onKeyDown={(e) => e.key === "Enter" && go()}
      className="relative flex aspect-[4/3] cursor-pointer flex-col overflow-hidden rounded-[14px] p-3.5 transition-[filter] hover:brightness-110 md:p-4" style={{ backgroundColor: KIND_COLOR[game.kind] }}>
      <PitchLines className="text-white/[0.12]" />
      <div className="relative flex items-start justify-between">
        <span className="font-poppins text-[9px] font-black uppercase tracking-[0.16em] text-black/55 md:text-[10px]">{KIND_LABEL[game.kind]}</span>
        <Star2 game={game} dark className="-mr-2 -mt-2" />
      </div>
      <h3 className="relative mt-auto text-[22px] uppercase leading-[0.95] tracking-tight text-white md:text-[28px]" style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 800 }}>{short(game)}</h3>
      <div className="relative mt-2 flex items-center justify-between font-poppins text-[10px] font-bold uppercase tracking-wide">
        {game.dailyDone ? <span className="inline-flex items-center gap-1 text-white/85"><Check className="size-3.5" strokeWidth={3} />Daily done</span> : <span className="inline-flex items-center gap-1 rounded-full bg-black px-2 py-0.5 text-white"><CoinIcon size={12} />+{DAILY_COINS}</span>}
        {game.tier && <span className="inline-flex items-center gap-1 text-black/70"><Tier game={game} className="text-black/70" /><span className="hidden sm:inline">{tierName(game)}</span></span>}
      </div>
    </div>
  );
}

/* D · Toned art */
function DuotoneCard({ game }: { game: ProtoGame }) {
  const go = useOpen(game);
  const color = KIND_COLOR[game.kind];
  return (
    <div role="button" tabIndex={0} onClick={go} onKeyDown={(e) => e.key === "Enter" && go()}
      className="group relative flex aspect-[4/5] cursor-pointer flex-col justify-end overflow-hidden rounded-[14px] p-3.5 md:aspect-[4/3] md:p-4">
      <span className="absolute inset-0 [filter:grayscale(1)_contrast(1.1)]"><DemoModeArt slug={game.slug} className="size-full transition-transform duration-500 group-hover:" /></span>
      <span className="absolute inset-0 mix-blend-multiply" style={{ backgroundColor: color }} />
      <span className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-black/10" />
      <Star2 game={game} className="absolute right-1.5 top-1.5" />
      <span className="relative font-poppins text-[9px] font-black uppercase tracking-[0.16em] text-white/65">{KIND_LABEL[game.kind]}</span>
      <h3 className="relative mt-0.5 text-[17px] uppercase leading-[1.05] text-white md:text-xl" style={poppins}>{short(game)}</h3>
      <div className="relative mt-1.5 flex items-center justify-between font-poppins text-[10px] font-bold uppercase tracking-wide"><Status game={game} />{game.tier && <Tier game={game} />}</div>
    </div>
  );
}

/* E · White card */
function WhiteCard({ game }: { game: ProtoGame }) {
  const go = useOpen(game);
  return (
    <div role="button" tabIndex={0} onClick={go} onKeyDown={(e) => e.key === "Enter" && go()}
      className="relative flex min-h-[140px] cursor-pointer flex-col overflow-hidden rounded-[12px] bg-white p-4 pt-5 transition-transform hover:-translate-y-0.5 md:min-h-[160px]">
      <span className="absolute inset-x-0 top-0 h-1.5" style={{ backgroundColor: KIND_COLOR[game.kind] }} />
      <div className="flex items-start justify-between gap-2">
        <h3 className="text-[16px] uppercase leading-[1.1] text-black md:text-lg" style={poppins}>{short(game)}</h3>
        <Star2 game={game} dark className="-mr-2 -mt-2" />
      </div>
      <p className="mt-1 line-clamp-2 font-poppins text-[11px] leading-snug text-black/55">{game.description}</p>
      <div className="mt-auto flex items-center justify-between pt-3 font-poppins text-[10px] font-bold uppercase tracking-wide">
        <Status game={game} dark />
        {game.tier ? <span className="inline-flex items-center gap-1 text-black/55"><Tier game={game} /><span className="hidden sm:inline">{tierName(game)}</span></span> : game.isNew ? <span className="rounded bg-black px-1.5 py-0.5 text-[9px] text-white">New</span> : null}
      </div>
    </div>
  );
}

/* F · Fixture list */
function FixtureRow({ game }: { game: ProtoGame }) {
  const go = useOpen(game);
  return (
    <div role="button" tabIndex={0} onClick={go} onKeyDown={(e) => e.key === "Enter" && go()}
      className="flex min-w-0 cursor-pointer items-center gap-3 border-b border-white/[0.07] py-2.5 pr-1 transition-colors hover:bg-white/[0.03]">
      <span className="h-9 w-1 shrink-0 rounded-full" style={{ backgroundColor: KIND_COLOR[game.kind] }} />
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2"><span className="truncate font-poppins text-[14px] font-semibold text-white">{game.title}</span>{game.isNew && <span className="font-poppins text-[9px] font-black uppercase text-brand-yellow">New</span>}</span>
        <span className="flex items-center gap-1.5 font-poppins text-[10px] font-semibold uppercase tracking-wide text-white/40">{KIND_LABEL[game.kind]}{game.tier && <><span>·</span><Tier game={game} />{tierName(game)}</>}</span>
      </span>
      <span className={cn("min-w-[52px] rounded-md px-2 py-1 text-center font-poppins text-[11px] font-bold tabular-nums", game.dailyDone ? "bg-white/[0.06] text-brand-green-light" : "bg-white/[0.06] text-white")}>
        {game.dailyDone ? "Done" : <span className="inline-flex items-center gap-0.5"><CoinIcon size={12} />{DAILY_COINS}</span>}
      </span>
      <Star2 game={game} />
      <ChevronRight className="size-4 shrink-0 text-white/25" />
    </div>
  );
}

export function CleanCard({ style, game }: { style: CleanStyle; game: ProtoGame }) {
  switch (style) {
    case "art": return <ArtCard game={game} />;
    case "thumb": return <ThumbRow game={game} />;
    case "type": return <TypeCard game={game} />;
    case "duotone": return <DuotoneCard game={game} />;
    case "white": return <WhiteCard game={game} />;
    case "fixture": return <FixtureRow game={game} />;
    default: return <PlainCard game={game} />;
  }
}

export function cleanGridClass(style: CleanStyle) {
  if (style === "fixture") return "grid grid-cols-[minmax(0,1fr)] md:grid-cols-2 md:gap-x-8";
  if (style === "art") return "grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4 xl:grid-cols-4";
  if (style === "thumb") return "grid grid-cols-[minmax(0,1fr)] gap-2 md:grid-cols-2 lg:grid-cols-3";
  return "grid grid-cols-2 gap-2.5 md:grid-cols-3 md:gap-3 lg:grid-cols-4";
}

/** Card lab 2: six clean options on the same eight games. */
export function CleanCardLab() {
  const games = ["match", "football-draft", "football-darts-501", "mini-football-grid", "auction", "minuto", "pistas", "daily-trueFalse"].map((s) => GAMES.find((g) => g.slug === s)!);
  return (
    <div className="mx-auto max-w-6xl space-y-10 px-4 py-4 font-fun md:py-8">
      <div>
        <h1 className="text-2xl uppercase text-white md:text-4xl" style={poppins}>Clean card options</h1>
        <p className="mt-1 max-w-3xl font-poppins text-[12px] text-white/60 md:text-sm">No arcade icons, no busy art. Same 8 games in each. Every card: name first, one status (daily), rank only if you have one, ☆ to pin as favourite. Colour = type of game, used small.</p>
      </div>
      {CLEAN_STYLES.map((s) => (
        <section key={s.id}>
          <div className="mb-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <h2 className="text-lg uppercase text-white md:text-2xl" style={poppins}>{s.label}</h2>
            <p className="font-poppins text-[11px] text-white/55 md:text-xs">{s.why}</p>
          </div>
          <div className={cleanGridClass(s.id)}>{games.map((g) => <CleanCard key={g.slug} style={s.id} game={g} />)}</div>
        </section>
      ))}
    </div>
  );
}
