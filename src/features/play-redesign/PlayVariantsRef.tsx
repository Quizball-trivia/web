"use client";

import { useState } from "react";
import { Bot, CheckCircle2, ChevronRight, Clock3, Flame, Play, Search, Users, Wifi, X } from "lucide-react";
import { SoccerBall } from "@phosphor-icons/react";

import { GameArt as DemoModeArt } from "./GameArt";
import { CoinIcon } from "@/features/store/components/CoinIcon";
import { tierConfig } from "@/utils/tierVisuals";
import { colors } from "@/lib/colors";
import { cn } from "@/lib/utils";
import { StyledGameCard } from "./Cards";
import { IDENTITY } from "./identity";
import { COINS, DAILIES_DONE, DAILY_COINS, GAMES, KIND_LABEL, MY_GAMES, STREAK, type GameKind, type ProtoGame } from "./fixtures";
import { Finder, SectionHead, filterGames, poppins, useOpenGame, useRankedName, type Filter } from "./parts";

const Shell = ({ children, wide = false }: { children: React.ReactNode; wide?: boolean }) => (
  <div className={cn("mx-auto space-y-5 px-4 py-3 font-fun md:space-y-7 md:py-6", wide ? "max-w-7xl" : "max-w-5xl")}>{children}</div>
);
const idOf = (g: ProtoGame) => IDENTITY[g.slug] ?? { color: "#1F5BFF", Icon: SoccerBall };
const short = (g: ProtoGame) => g.title.replace(/^Football /i, "");
const KINDS = Object.keys(KIND_LABEL) as GameKind[];
const BY_PLAYS = [...GAMES].sort((a, b) => b.online - a.online);

function TierMark({ game, className }: { game: ProtoGame; className?: string }) {
  if (!game.tier) return null;
  const { Icon, color } = tierConfig[game.tier];
  return <Icon weight="fill" className={cn("size-3.5 shrink-0", color, className)} />;
}

function SearchBar({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <label className="flex h-11 items-center gap-2 rounded-full bg-brand-blue px-4">
      <Search className="size-4 text-white/70" />
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={`Search ${GAMES.length} games`} aria-label="Search games"
        className="font-poppins h-full w-full border-none bg-transparent text-[13px] font-semibold uppercase tracking-[0.06em] text-white outline-none placeholder:text-white/55" />
      {value && <button type="button" aria-label="Clear" onClick={() => onChange("")}><X className="size-4 text-white/70" /></button>}
    </label>
  );
}
const match = (g: ProtoGame, q: string) => !q.trim() || `${g.title} ${g.description}`.toLowerCase().includes(q.trim().toLowerCase());

/* ── 8 · Quick pair (lichess) ── one tap = ranked match in that game */
export function PlayQuickPair() {
  const name = useRankedName();
  const open = useOpenGame();
  const [queued, setQueued] = useState<string | null>(null);
  return (
    <Shell>
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-2xl uppercase text-white md:text-3xl" style={poppins}>Quick {name.toLowerCase()}</h1>
          <p className="font-poppins text-[11px] font-bold uppercase tracking-wide text-white/55">Tap a game · we find a real opponent</p>
        </div>
        <span className="inline-flex items-center gap-1 font-poppins text-[11px] font-bold uppercase text-brand-green-light"><Wifi className="size-3.5" />{GAMES.reduce((s, g) => s + g.online, 0).toLocaleString()} online</span>
      </div>
      <div className="grid grid-cols-3 gap-2 md:grid-cols-6 md:gap-3">
        {BY_PLAYS.map((g) => {
          const { Icon, color } = idOf(g);
          const on = queued === g.slug;
          return (
            <button key={g.slug} type="button" onClick={() => setQueued(on ? null : g.slug)}
              className={cn("relative flex aspect-square flex-col items-center justify-center gap-1.5 rounded-[12px] border p-2 text-center transition-colors", on ? "border-brand-yellow bg-brand-yellow/10" : "border-white/10 bg-white/[0.04] hover:bg-white/[0.08]")}>
              <Icon weight="fill" className="size-8 md:size-9" style={{ color }} />
              <span className="line-clamp-2 font-poppins text-[10px] font-bold uppercase leading-tight text-white md:text-[11px]">{short(g)}</span>
              <span className="font-poppins text-[9px] font-semibold text-white/40">{on ? <span className="text-brand-yellow">Searching…</span> : `${g.online.toLocaleString()} playing`}</span>
              {g.tier && <TierMark game={g} className="absolute right-1.5 top-1.5" />}
            </button>
          );
        })}
      </div>
      <div className="grid gap-2 md:grid-cols-3">
        {[{ Icon: Users, label: "Play a friend" }, { Icon: Bot, label: "Practice vs computer" }, { Icon: CoinIcon, label: `Today's dailies · ${DAILIES_DONE}/${GAMES.length}` }].map(({ Icon, label }) => (
          <button key={label} type="button" onClick={() => open(MY_GAMES[0].slug)} className="flex h-12 items-center gap-3 rounded-[10px] bg-white/[0.06] px-4 font-poppins text-[12px] font-bold uppercase text-white/85 hover:bg-white/[0.1]">
            <Icon size={18} className="size-[18px]" />{label}<ChevronRight className="ml-auto size-4 text-white/40" />
          </button>
        ))}
      </div>
    </Shell>
  );
}

/* ── 9 · Games hub (NYT Games) ── 3 big tiles for today, then every game as a colour tile with two buttons */
export function PlayHub() {
  const name = useRankedName();
  const open = useOpenGame();
  const today = GAMES.filter((g) => !g.dailyDone && g.mine).slice(0, 3);
  return (
    <Shell>
      <div className="rounded-[16px] p-4 md:p-8" style={{ backgroundColor: colors.blue.brand }}>
        <div className="mb-3 flex items-center justify-between md:mb-5">
          <h2 className="text-xl uppercase text-white md:text-3xl" style={poppins}>Today</h2>
          <span className="inline-flex items-center gap-1.5 font-poppins text-[11px] font-bold uppercase text-white"><Flame className="size-4 fill-brand-orange text-brand-orange" />{STREAK.current} day streak</span>
        </div>
        <div className="grid grid-cols-3 gap-2 md:gap-5">
          {today.map((g) => {
            const { Icon, color } = idOf(g);
            return (
              <button key={g.slug} type="button" onClick={() => open(g.slug)} className="flex flex-col items-center rounded-[10px] bg-white p-3 text-center shadow-xl shadow-black/20 md:p-6">
                <span className="flex size-12 items-center justify-center rounded-[12px] md:size-20" style={{ backgroundColor: color }}><Icon weight="fill" className="size-7 text-white md:size-11" /></span>
                <span className="mt-2 line-clamp-2 text-[12px] leading-tight text-black md:text-xl" style={poppins}>{short(g)}</span>
                <span className="mt-1 hidden font-poppins text-[11px] text-black/55 md:block">Daily · +{DAILY_COINS} coins</span>
              </button>
            );
          })}
        </div>
      </div>
      <div>
        <SectionHead title="All games" />
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
          {GAMES.map((g) => {
            const { Icon, color } = idOf(g);
            return (
              <div key={g.slug} className="overflow-hidden rounded-[12px] bg-surface-play-card">
                <button type="button" onClick={() => open(g.slug)} className="relative flex aspect-[5/3] w-full items-center justify-center" style={{ backgroundColor: color }}>
                  <Icon weight="fill" className="size-12 text-white drop-shadow md:size-14" />
                  {g.isNew && <span className="absolute left-2 top-2 rounded bg-black px-1.5 py-0.5 font-poppins text-[9px] font-black uppercase text-white">New</span>}
                </button>
                <div className="p-2.5 text-center">
                  <div className="truncate text-[13px] uppercase text-white md:text-[15px]" style={poppins}>{short(g)}</div>
                  <div className="mt-2 grid grid-cols-2 gap-1.5">
                    <button type="button" onClick={() => open(g.slug)} className="flex h-8 items-center justify-center gap-1 rounded-full border border-white/20 font-poppins text-[10px] font-bold uppercase text-white hover:bg-white/10"><Wifi className="size-3" />{name}</button>
                    <button type="button" onClick={() => open(g.slug)} className={cn("flex h-8 items-center justify-center gap-1 rounded-full font-poppins text-[10px] font-bold uppercase", g.dailyDone ? "bg-white/10 text-white/50" : "bg-brand-yellow text-black")}>
                      {g.dailyDone ? <><CheckCircle2 className="size-3" />Done</> : <><CoinIcon size={12} />Daily</>}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </Shell>
  );
}

/* ── 10 · Scoreboard + list (PlayFootball.games / Football Genius) ── */
export function PlayScoreboard() {
  const open = useOpenGame();
  const [q, setQ] = useState("");
  return (
    <Shell>
      <div className="mx-auto max-w-md rounded-[14px] border border-white/10 bg-black/40 p-3 md:p-4">
        <div className="grid grid-cols-3 items-center text-center">
          <div><div className="font-poppins text-[9px] font-black uppercase tracking-[0.2em] text-white/50">Streak</div><div className="mx-auto mt-1 w-14 rounded-md bg-surface-mode-trough py-1 font-mono text-3xl text-brand-orange">{STREAK.current}</div></div>
          <div><div className="font-poppins text-[9px] font-black uppercase tracking-[0.2em] text-white/50">New dailies in</div><div className="mt-1 font-mono text-2xl text-brand-yellow">07:12:40</div><div className="font-poppins text-[9px] font-bold uppercase text-white/45">{DAILIES_DONE}/{GAMES.length} played</div></div>
          <div><div className="font-poppins text-[9px] font-black uppercase tracking-[0.2em] text-white/50">Coins</div><div className="mx-auto mt-1 w-20 rounded-md py-1 font-mono text-2xl text-brand-yellow" style={{ backgroundColor: "#1a1500" }}>{COINS}</div></div>
        </div>
        <div className="mt-3 flex gap-0.5">{GAMES.map((g) => <span key={g.slug} className={cn("h-1.5 flex-1 rounded-sm", g.dailyDone ? "bg-brand-green" : "bg-white/10")} />)}</div>
      </div>
      <SearchBar value={q} onChange={setQ} />
      {KINDS.map((kind) => {
        const games = GAMES.filter((g) => g.kind === kind && match(g, q));
        if (!games.length) return null;
        return (
          <div key={kind}>
            <h2 className="mb-2 font-poppins text-[12px] font-black uppercase tracking-[0.14em] text-white/70">{KIND_LABEL[kind]}</h2>
            <div className="grid gap-2 md:grid-cols-2">
              {games.map((g) => (
                <button key={g.slug} type="button" onClick={() => open(g.slug)} className="flex items-center gap-3 rounded-[10px] border border-white/10 bg-surface-card-deeper p-2 text-left hover:border-white/25">
                  <span className="relative aspect-square w-14 shrink-0 overflow-hidden rounded-md"><DemoModeArt slug={g.slug} className="size-full" sizes="56px" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5 truncate font-poppins text-[12px] font-bold uppercase text-white md:text-sm">{g.title}{g.isNew && <span className="rounded bg-brand-green px-1 text-[8px] text-white">New</span>}</span>
                    <span className="line-clamp-1 font-poppins text-[10px] text-white/55 md:text-xs">{g.description}</span>
                  </span>
                  <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-full", g.dailyDone ? "bg-white/10 text-brand-green-light" : "bg-brand-green text-white")}>
                    {g.dailyDone ? <CheckCircle2 className="size-5" /> : <Play className="size-4 fill-current" />}
                  </span>
                </button>
              ))}
            </div>
          </div>
        );
      })}
    </Shell>
  );
}

/* ── 11 · Mosaic (Poki) ── mixed-size tiles: most-played big, everything visible at once */
export function PlayMosaic() {
  const open = useOpenGame();
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const games = filterGames(GAMES, filter, query).sort((a, b) => (a.mine ?? 99) - (b.mine ?? 99));
  const bigSet = new Set(filter === "all" && !query ? [MY_GAMES[0]?.slug, MY_GAMES[1]?.slug, GAMES.find((g) => g.isNew && !g.mine)?.slug] : []);
  return (
    <Shell wide>
      <Finder filter={filter} onFilter={setFilter} query={query} onQuery={setQuery} />
      <div className="grid grid-flow-dense grid-cols-3 gap-2 sm:grid-cols-5 md:gap-3 lg:grid-cols-8">
        {games.map((g) => {
          const big = bigSet.has(g.slug);
          return (
            <button key={g.slug} type="button" onClick={() => open(g.slug)}
              className={cn("group relative aspect-square overflow-hidden rounded-[14px] ring-1 ring-white/10 transition-transform hover:z-10 hover:scale-[1.04]", big && "col-span-2 row-span-2")}>
              <DemoModeArt slug={g.slug} className="absolute inset-0 size-full" sizes={big ? "400px" : "200px"} />
              <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent p-1.5 pt-6 text-left opacity-100 transition-opacity md:opacity-0 md:group-hover:opacity-100">
                <span className={cn("line-clamp-2 font-poppins font-bold uppercase leading-tight text-white", big ? "text-sm md:text-lg" : "text-[9px] md:text-[11px]")}>{g.title}</span>
              </span>
              {!g.dailyDone && <span className="absolute right-1.5 top-1.5 flex size-5 items-center justify-center rounded-full bg-brand-yellow"><CoinIcon size={12} /></span>}
              {g.isNew && <span className="absolute left-1.5 top-1.5 rounded bg-brand-green px-1 font-poppins text-[8px] font-black uppercase text-white">New</span>}
            </button>
          );
        })}
      </div>
    </Shell>
  );
}

/* ── 12 · Category rail (CrazyGames) ── coloured category tiles first, then rows; desktop gets a left rail */
export function PlayCategories() {
  const [cat, setCat] = useState<"all" | "mine" | GameKind>("all");
  const [q, setQ] = useState("");
  const catColor: Record<GameKind, string> = { h2h: "#E0322B", player: "#7B3FE4", lists: "#0891B2", numbers: "#E8A400", quiz: "#2FA84F", arcade: "#DB2777" };
  const cats = [{ id: "mine" as const, label: "My games", color: "#1F5BFF", art: MY_GAMES[0].slug }, ...KINDS.map((k) => ({ id: k, label: KIND_LABEL[k], color: catColor[k], art: GAMES.find((g) => g.kind === k)!.slug }))];
  const list = (c: typeof cat) => GAMES.filter((g) => (c === "all" ? true : c === "mine" ? g.mine : g.kind === c) && match(g, q));
  return (
    <Shell wide>
      <div className="lg:grid lg:grid-cols-[200px_1fr] lg:gap-6">
        <nav className="hidden lg:block">
          <div className="sticky top-24 space-y-1">
            {[{ id: "all" as const, label: "All games", color: "#334155" }, ...cats].map((c) => (
              <button key={c.id} type="button" onClick={() => setCat(c.id)} className={cn("flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left font-poppins text-[12px] font-bold uppercase", cat === c.id ? "bg-white/10 text-white" : "text-white/60 hover:bg-white/5")}>
                <span className="size-3 rounded-full" style={{ backgroundColor: c.color }} />{c.label}<span className="ml-auto text-white/35">{list(c.id).length}</span>
              </button>
            ))}
          </div>
        </nav>
        <div className="space-y-5">
          <SearchBar value={q} onChange={setQ} />
          <div className="-mx-4 flex gap-2 overflow-x-auto px-4 scrollbar-hide lg:hidden">
            {cats.map((c) => (
              <button key={c.id} type="button" onClick={() => setCat(cat === c.id ? "all" : c.id)}
                className={cn("relative flex h-16 w-36 shrink-0 items-end overflow-hidden rounded-[12px] p-2 text-left", cat === c.id && "ring-2 ring-white")} style={{ backgroundColor: c.color }}>
                <span className="absolute -right-3 -top-2 size-16 overflow-hidden rounded-[10px] rotate-12 opacity-90"><DemoModeArt slug={c.art} className="size-full" sizes="64px" /></span>
                <span className="relative font-poppins text-[11px] font-black uppercase leading-tight text-white drop-shadow">{c.label}</span>
              </button>
            ))}
          </div>
          {cat === "all" && !q ? cats.map((c) => (
            <div key={c.id}>
              <SectionHead title={c.label} right={<button type="button" onClick={() => setCat(c.id)} className="inline-flex items-center font-poppins text-[11px] font-bold uppercase text-white/55">All {list(c.id).length}<ChevronRight className="size-4" /></button>} />
              <div className="-mx-4 flex gap-2.5 overflow-x-auto px-4 scrollbar-hide lg:mx-0 lg:grid lg:grid-cols-5 lg:px-0">
                {list(c.id).slice(0, 5).map((g) => <div key={g.slug} className="w-40 shrink-0 lg:w-auto"><StyledGameCard game={g} className="w-full" /></div>)}
              </div>
            </div>
          )) : (
            <div className="grid grid-cols-2 gap-2.5 md:grid-cols-3 lg:grid-cols-4">{list(cat).map((g) => <StyledGameCard key={g.slug} game={g} />)}</div>
          )}
        </div>
      </div>
    </Shell>
  );
}

/* ── 13 · Daily checklist (Puzzmo) ── one card shows today's progress; then a plain list with status words */
export function PlayChecklist() {
  const open = useOpenGame();
  const [q, setQ] = useState("");
  return (
    <Shell>
      <div className="grid gap-5 md:grid-cols-[320px_1fr] md:items-start">
        <div className="overflow-hidden rounded-[14px] bg-surface-play-card md:sticky md:top-24">
          <div className="flex items-center justify-between px-4 py-3" style={{ backgroundColor: colors.blue.brand }}>
            <span className="text-lg uppercase text-white" style={poppins}>Daily run</span>
            <span className="inline-flex items-center gap-1 text-lg text-white" style={poppins}><Flame className="size-5 fill-brand-orange text-brand-orange" />{STREAK.current}</span>
          </div>
          <div className="space-y-2 p-4">
            {[3, 8, GAMES.length].map((n, i) => (
              <div key={n} className="flex items-center gap-2 rounded-lg bg-white/[0.04] px-3 py-2 font-poppins text-[11px] font-bold uppercase text-white/80">
                <span className={cn("flex size-6 items-center justify-center rounded-full text-[10px]", DAILIES_DONE >= n ? "bg-brand-green text-white" : "bg-white/10")}>{DAILIES_DONE >= n ? "✓" : i + 1}</span>
                Play {n === GAMES.length ? "all" : n} dailies
                <span className="ml-auto flex items-center gap-1 text-brand-yellow"><CoinIcon size={12} />+{[20, 60, 200][i]}</span>
              </div>
            ))}
            <div className="flex items-center gap-1.5 pt-1 font-poppins text-[10px] font-bold uppercase text-white/45"><Clock3 className="size-3.5" />Resets in 7h 12m · any 1 keeps the streak</div>
          </div>
        </div>
        <div className="space-y-3">
          <SearchBar value={q} onChange={setQ} />
          <div className="divide-y divide-white/[0.06] rounded-[14px] bg-white/[0.03]">
            {[...GAMES].sort((a, b) => Number(a.dailyDone) - Number(b.dailyDone)).filter((g) => match(g, q)).map((g) => {
              const { Icon, color } = idOf(g);
              return (
                <button key={g.slug} type="button" onClick={() => open(g.slug)} className="flex w-full items-center gap-3 px-3 py-2.5 text-left hover:bg-white/[0.03]">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-[9px]" style={{ backgroundColor: color }}><Icon weight="fill" className="size-5 text-white" /></span>
                  <span className="min-w-0 flex-1 truncate text-[14px] text-white md:text-base" style={poppins}>{g.title}</span>
                  {g.tier && <TierMark game={g} />}
                  <span className={cn("w-20 text-right font-poppins text-[10px] font-bold uppercase tracking-wide", g.dailyDone ? "text-brand-green-light" : "text-white/40")}>{g.dailyDone ? "Done" : "Unplayed"}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </Shell>
  );
}

/* ── 14 · Charts (Coolmath / app stores) ── Top 10 numbered, New this week, A–Z index */
export function PlayCharts() {
  const open = useOpenGame();
  const [letter, setLetter] = useState<string | null>(null);
  const az = [...GAMES].sort((a, b) => short(a).localeCompare(short(b)));
  const letters = Array.from(new Set(az.map((g) => short(g)[0].toUpperCase())));
  return (
    <Shell>
      <div className="grid gap-5 md:grid-cols-[1.4fr_1fr]">
        <div>
          <SectionHead title="Top 10 this week" />
          <div className="grid grid-cols-2 gap-x-3 gap-y-1.5">
            {BY_PLAYS.slice(0, 10).map((g, i) => (
              <button key={g.slug} type="button" onClick={() => open(g.slug)} className="flex items-center gap-2 rounded-lg p-1 text-left hover:bg-white/[0.05]">
                <span className="w-7 shrink-0 text-center text-2xl leading-none text-brand-yellow" style={poppins}>{i + 1}</span>
                <span className="aspect-square w-11 shrink-0 overflow-hidden rounded-lg"><DemoModeArt slug={g.slug} className="size-full" sizes="44px" /></span>
                <span className="min-w-0"><span className="block truncate font-poppins text-[11px] font-bold uppercase text-white md:text-xs">{short(g)}</span><span className="font-poppins text-[9px] text-white/45">{g.online.toLocaleString()} playing</span></span>
              </button>
            ))}
          </div>
        </div>
        <div>
          <SectionHead title="New this month" />
          <div className="space-y-2">
            {GAMES.filter((g) => g.isNew).map((g) => (
              <button key={g.slug} type="button" onClick={() => open(g.slug)} className="flex w-full items-center gap-3 rounded-[10px] bg-surface-play-card p-2 text-left">
                <span className="aspect-video w-24 shrink-0 overflow-hidden rounded-md"><DemoModeArt slug={g.slug} className="size-full" sizes="96px" /></span>
                <span className="min-w-0"><span className="block truncate font-poppins text-[12px] font-bold uppercase text-white">{g.title}</span><span className="line-clamp-2 font-poppins text-[10px] text-white/55">{g.description}</span></span>
              </button>
            ))}
          </div>
        </div>
      </div>
      <div>
        <SectionHead title="All games A–Z" />
        <div className="mb-3 flex flex-wrap gap-1">
          {letters.map((l) => <button key={l} type="button" onClick={() => setLetter(letter === l ? null : l)} className={cn("size-8 rounded-md font-poppins text-[12px] font-bold", letter === l ? "bg-brand-yellow text-black" : "bg-white/[0.06] text-white/70")}>{l}</button>)}
        </div>
        <div className="grid grid-cols-2 gap-x-4 gap-y-1 md:grid-cols-4">
          {az.filter((g) => !letter || short(g)[0].toUpperCase() === letter).map((g) => (
            <button key={g.slug} type="button" onClick={() => open(g.slug)} className="flex items-center gap-2 py-1 text-left font-poppins text-[12px] font-semibold uppercase text-white/80 hover:text-white">
              <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: idOf(g).color }} />{short(g)}{!g.dailyDone && <CoinIcon size={11} />}
            </button>
          ))}
        </div>
      </div>
    </Shell>
  );
}

/* ── 15 · Action first (chess.com) ── choose what you want to do, then the game */
export function PlayActionFirst() {
  const name = useRankedName();
  const [action, setAction] = useState<"ranked" | "daily" | "friend">("ranked");
  const actions = [
    { id: "ranked" as const, Icon: Wifi, title: `Play ${name.toLowerCase()}`, sub: "Real opponent · your rank moves", color: colors.green.base },
    { id: "daily" as const, Icon: CoinIcon, title: "Play daily", sub: `${GAMES.length - DAILIES_DONE} left · +${DAILY_COINS} each · streak ${STREAK.current}`, color: colors.blue.brand },
    { id: "friend" as const, Icon: Users, title: "Play a friend", sub: "Send a link, pick any game", color: "#6B2FB3" },
  ];
  const games = action === "daily" ? [...GAMES].sort((a, b) => Number(a.dailyDone) - Number(b.dailyDone)) : action === "ranked" ? [...MY_GAMES, ...GAMES.filter((g) => !g.mine)] : GAMES.filter((g) => g.kind === "h2h" || g.mine);
  return (
    <Shell>
      <div className="grid gap-2 md:grid-cols-3">
        {actions.map(({ id, Icon, title, sub, color }) => (
          <button key={id} type="button" onClick={() => setAction(id)} aria-pressed={action === id}
            className={cn("flex items-center gap-3 rounded-[12px] p-3 text-left transition md:flex-col md:items-start md:p-5", action === id ? "ring-2 ring-white" : "opacity-70 hover:opacity-100")} style={{ backgroundColor: color }}>
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-black/25 text-white"><Icon size={20} className="size-5" /></span>
            <span><span className="block text-lg uppercase leading-none text-white md:text-2xl" style={poppins}>{title}</span><span className="mt-1 block font-poppins text-[10px] font-bold uppercase tracking-wide text-white/80 md:text-xs">{sub}</span></span>
          </button>
        ))}
      </div>
      <div>
        <SectionHead title="Pick a game" hint={action === "ranked" ? "your games first" : action === "daily" ? "unplayed first" : "best with friends"} />
        <div className="grid grid-cols-2 gap-2.5 md:grid-cols-4 md:gap-4">{games.map((g) => <StyledGameCard key={g.slug} game={g} />)}</div>
      </div>
    </Shell>
  );
}
