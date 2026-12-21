"use client";

import { createContext, useContext, useEffect, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "motion/react";
import { CheckCircle2, Clock3, Flame, Play, Search, Users, Wifi, X } from "lucide-react";

import { GameArt as DemoModeArt } from "./GameArt";
import { CoinIcon } from "@/features/store/components/CoinIcon";
import { LeaderboardTable } from "@/features/leaderboard/components/LeaderboardTable";
import { getTierFrameSrc, tierConfig, type TierName } from "@/utils/tierVisuals";
import { colors } from "@/lib/colors";
import { cn } from "@/lib/utils";
import { COINS, DAILIES_DONE, DAILY_COINS, GAMES, KIND_LABEL, STREAK, boardFor, myEntryFor, type GameKind, type ProtoGame } from "./fixtures";

export const poppins = { fontFamily: "'Poppins', sans-serif", fontWeight: 600 } as const;

/** What the prototype calls the competitive mode; switchable from the dev bar. */
export const RankedNameContext = createContext("Ranked");
export const useRankedName = () => useContext(RankedNameContext);

/** Opens the game sheet from any card. */
export const OpenGameContext = createContext<(slug: string) => void>(() => {});
export const useOpenGame = () => useContext(OpenGameContext);

export function TierChip({ game, className }: { game: ProtoGame; className?: string }) {
  if (!game.tier) {
    return <span className={cn("inline-flex items-center gap-1 font-poppins text-[9px] font-bold uppercase tracking-wide text-white/45 md:text-[10px]", className)}>Not ranked yet</span>;
  }
  const { Icon, color } = tierConfig[game.tier];
  return (
    <span className={cn("inline-flex items-center gap-1 font-poppins text-[9px] font-bold uppercase tracking-wide text-white md:text-[10px]", className)}>
      <Icon weight="fill" className={cn("size-3.5 md:size-4", color)} />
      {game.tier === "Starting11" ? "Starting XI" : game.tier}
      <span className="text-brand-yellow tabular-nums">{game.rp.toLocaleString()} RP</span>
    </span>
  );
}

/** Daily state, in the spot the format pill has on today's cards. */
export function DailyPill({ game, className }: { game: ProtoGame; className?: string }) {
  return game.dailyDone ? (
    <span className={cn("inline-flex items-center gap-1 rounded-full bg-brand-green px-2 py-1 font-poppins text-[10px] font-bold uppercase leading-none tracking-wide text-white shadow-md shadow-black/30 md:px-2.5 md:text-[11px]", className)}>
      <CheckCircle2 className="size-3" /> Daily done
    </span>
  ) : (
    <span className={cn("inline-flex items-center gap-1 rounded-full bg-brand-yellow px-2 py-1 font-poppins text-[10px] font-bold uppercase leading-none tracking-wide text-black shadow-md shadow-black/30 md:px-2.5 md:text-[11px]", className)}>
      <CoinIcon size={13} /> +{DAILY_COINS}
    </span>
  );
}

function NewRibbon() {
  return (
    <span className="pointer-events-none absolute -right-10 top-3 z-[6] w-32 rotate-45 bg-brand-green py-1 text-center font-poppins text-[9px] font-black uppercase tracking-[0.2em] text-white shadow-md shadow-black/40 md:-right-9 md:top-4 md:text-[11px]">
      New
    </span>
  );
}

/** Today's Play card (AllGamesGrid GameCard): art on top, blue body. Adds daily state + the player's tier. */
export function GameCard({ game, className }: { game: ProtoGame; className?: string }) {
  const open = useOpenGame();
  return (
    <button
      type="button"
      onClick={() => open(game.slug)}
      className={cn("group relative flex flex-col overflow-hidden rounded-xl bg-brand-blue text-left transition-transform hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60", className)}
    >
      <div className="relative aspect-video w-full overflow-hidden">
        <DemoModeArt slug={game.slug} className="size-full transition-transform duration-300 group-hover:" />
        <span className="absolute left-2 top-2 z-[7]"><DailyPill game={game} /></span>
        {game.isNew && <NewRibbon />}
        <div className="absolute inset-0 flex items-center justify-center bg-black/45 opacity-0 transition-opacity group-hover:opacity-100">
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3.5 py-1.5 font-poppins text-[11px] font-bold uppercase text-black md:text-xs">
            <Play className="size-3 fill-current" /> Play
          </span>
        </div>
      </div>
      <div className="flex flex-1 flex-col p-2.5 md:p-3">
        <h3 className="line-clamp-2 font-poppins text-[12px] font-semibold uppercase text-white md:text-[15px]">{game.title}</h3>
        <p className="mt-1 line-clamp-2 font-poppins text-[10px] leading-snug text-white/70 md:text-[12px]">{game.description}</p>
        <div className="mt-auto pt-2"><TierChip game={game} /></div>
      </div>
    </button>
  );
}

export type Filter = "all" | "mine" | "new" | GameKind;

export function filterGames(games: ProtoGame[], filter: Filter, query: string): ProtoGame[] {
  const q = query.trim().toLowerCase();
  return games.filter((game) => {
    if (q && !`${game.title} ${game.description}`.toLowerCase().includes(q)) return false;
    if (filter === "all") return true;
    if (filter === "mine") return Boolean(game.mine);
    if (filter === "new") return Boolean(game.isNew);
    return game.kind === filter;
  });
}

/** Today's finder (search circle + yellow pills), with type filters instead of Daily/Coins. */
export function Finder({ filter, onFilter, query, onQuery, alwaysOpen = false }: { filter: Filter; onFilter: (f: Filter) => void; query: string; onQuery: (q: string) => void; alwaysOpen?: boolean }) {
  const [open, setOpen] = useState(alwaysOpen);
  const pills: { id: Filter; label: string }[] = [
    { id: "all", label: "All" },
    { id: "mine", label: "My games" },
    { id: "new", label: "New" },
    ...(Object.keys(KIND_LABEL) as GameKind[]).map((id) => ({ id, label: KIND_LABEL[id] })),
  ];
  return (
    <div className="space-y-2.5">
      {alwaysOpen && (
        <label className="flex h-11 items-center gap-2 rounded-full bg-brand-blue px-4" style={{ boxShadow: "0 1.76px 6.334px 1.32px rgba(22, 69, 255, 0.25)" }}>
          <Search className="size-4 text-white/70" />
          <input value={query} onChange={(e) => onQuery(e.target.value)} placeholder={`Search ${GAMES.length} games`} aria-label="Search games"
            className="font-poppins h-full w-full border-none bg-transparent text-[13px] font-semibold uppercase tracking-[0.06em] text-white outline-none placeholder:text-white/55" />
          {query && <button type="button" aria-label="Clear" onClick={() => onQuery("")}><X className="size-4 text-white/70" /></button>}
        </label>
      )}
      <div className="-mx-4 flex items-center gap-2 overflow-x-auto px-4 scrollbar-hide md:mx-0 md:flex-wrap md:px-0">
        {!alwaysOpen && (
          <div className="flex shrink-0 items-center">
            <button type="button" aria-label="Search games" aria-expanded={open}
              onClick={() => { if (open) { onQuery(""); setOpen(false); } else setOpen(true); }}
              className={`relative z-10 flex size-9 items-center justify-center rounded-full transition-colors ${open ? "bg-brand-yellow text-black" : "bg-white/[0.07] text-white/70 hover:bg-white/[0.12]"}`}>
              {open ? <X className="size-4" /> : <Search className="size-4" />}
            </button>
            <AnimatePresence initial={false}>
              {open && (
                <motion.div initial={{ width: 0, opacity: 0 }} animate={{ width: "min(240px, 55vw)", opacity: 1 }} exit={{ width: 0, opacity: 0 }} className="overflow-hidden">
                  <input autoFocus value={query} onChange={(e) => onQuery(e.target.value)} placeholder="Search games" aria-label="Search games"
                    className="font-poppins ml-2 h-9 w-full rounded-full border-none bg-brand-blue px-4 text-[13px] font-semibold uppercase tracking-[0.06em] text-white outline-none placeholder:text-white/55"
                    style={{ boxShadow: "0 1.76px 6.334px 1.32px rgba(22, 69, 255, 0.25)" }} />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
        {pills.map((pill) => {
          const count = filterGames(GAMES, pill.id, "").length;
          const on = filter === pill.id;
          return (
            <button key={pill.id} type="button" aria-pressed={on} onClick={() => onFilter(pill.id)}
              className={`font-poppins inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-bold uppercase tracking-wide transition-colors md:text-xs ${on ? "bg-brand-yellow text-black" : "bg-white/[0.07] text-white/60 hover:bg-white/[0.12]"}`}>
              {pill.label}
              <span className={on ? "text-black/50" : "text-white/35"}>{count}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function SectionHead({ title, hint, right }: { title: string; hint?: React.ReactNode; right?: React.ReactNode }) {
  return (
    <div className="mb-2.5 flex items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-2">
        <h2 className="truncate text-base uppercase text-white md:text-xl" style={poppins}>{title}</h2>
        {hint && <span className="hidden items-center gap-1 font-poppins text-[10px] font-bold uppercase tracking-wide text-white/55 sm:inline-flex md:text-[11px]">{hint}</span>}
      </div>
      {right}
    </div>
  );
}

export function RpProgressBar({ current, target }: { current: number; target: number }) {
  const pct = target > 0 ? Math.min(100, Math.round((current / target) * 100)) : 0;
  return (
    <div className="h-3.5 w-full overflow-hidden rounded-[5px] md:h-[18px]" style={{ backgroundColor: "#195006" }}>
      <div className="h-full rounded-[5px] bg-brand-yellow" style={{ width: `${pct}%` }} />
    </div>
  );
}

/** Today's green Ranked card, now for any game: title = game, RP and tier progress are that game's. */
export function RankedCard({ game, eyebrow, below }: { game: ProtoGame; eyebrow?: string; below?: React.ReactNode }) {
  const name = useRankedName();
  const open = useOpenGame();
  const placed = Boolean(game.tier);
  const nextTier = game.tier ? nextTierOf(game.tier) : null;
  return (
    <div role="button" tabIndex={0} onClick={() => open(game.slug)} onKeyDown={(e) => { if (e.key === "Enter") open(game.slug); }}
      className="@container relative cursor-pointer overflow-hidden rounded-[10px] transition-all focus-visible:outline-none focus-visible:ring-2 active:translate-y-[2px]"
      style={{ backgroundColor: colors.green.base }}>
      <div className="pointer-events-none absolute inset-y-0 right-0 hidden w-[46%] @[760px]:block">
        <DemoModeArt slug={game.slug} className="size-full opacity-90 [mask-image:linear-gradient(90deg,transparent,black_35%)]" />
      </div>
      <div className="relative z-10 flex flex-col gap-4 p-4 @[460px]:flex-row @[460px]:items-start @[460px]:justify-between @[460px]:gap-3 @[620px]:p-7">
        <div className="min-w-0 flex-1">
          {eyebrow && <div className="mb-1 font-poppins text-[10px] font-black uppercase tracking-[0.16em] text-black/60 @[620px]:text-xs">{eyebrow}</div>}
          <h2 className="text-[1.45rem] uppercase leading-[1.05] text-white @[620px]:text-[2.2rem] @[900px]:text-[2.6rem]" style={poppins}>{game.title}</h2>
          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] uppercase tracking-wide text-white/90 @[620px]:text-base" style={poppins}>
            <span>{name} · 1v1 online</span>
            <span className="inline-flex items-center gap-1 rounded-full bg-black/25 px-2 py-0.5 text-[10px] @[620px]:text-xs"><Wifi className="size-3" />{game.online.toLocaleString()} playing</span>
          </div>
          <div className="mt-4 flex h-[44px] w-[132px] items-center justify-center rounded-[8px] bg-surface-page text-[15px] uppercase tracking-wide text-white @[620px]:h-[52px] @[620px]:w-[170px] @[620px]:text-lg" style={poppins}>
            Play
          </div>
        </div>
        <div className="w-full shrink-0 @[460px]:w-[180px] @[460px]:text-right @[620px]:w-[220px] @[760px]:mr-[38%]">
          {placed ? (
            <>
              <div className="text-[1.3rem] leading-none text-brand-yellow drop-shadow-[0_2px_12px_rgba(255,229,0,0.25)] @[620px]:text-3xl" style={poppins}>{game.rp.toLocaleString()}/{game.nextRp.toLocaleString()} RP</div>
              <div className="mt-2"><RpProgressBar current={game.rp - (game.nextRp - 300)} target={300} /></div>
              <div className="mt-1.5 text-[11px] uppercase leading-snug tracking-wide text-white @[620px]:text-sm" style={poppins}>
                {nextTier ? <>{game.nextRp - game.rp} RP to <span className="text-brand-yellow">{nextTier}</span></> : "Top tier"}
              </div>
              <div className="mt-1 text-[10px] uppercase tracking-wide text-white/80 @[620px]:text-xs" style={poppins}>#{game.rank.toLocaleString()} world</div>
            </>
          ) : (
            <>
              <div className="text-[1.3rem] leading-none text-brand-yellow @[620px]:text-3xl" style={poppins}>0/3</div>
              <div className="mt-2"><RpProgressBar current={0} target={3} /></div>
              <div className="mt-1.5 text-[11px] uppercase leading-snug tracking-wide text-white @[620px]:text-sm" style={poppins}>3 matches to your rank</div>
            </>
          )}
        </div>
      </div>
      {below && <div className="relative z-10 px-4 pb-4 md:px-7 md:pb-6">{below}</div>}
    </div>
  );
}

const LADDER: TierName[] = ["Academy", "Youth Prospect", "Reserve", "Bench", "Rotation", "Starting11", "Key Player", "Captain", "World-Class", "Legend", "GOAT"];
export function nextTierOf(tier: TierName): string | null {
  const next = LADDER[LADDER.indexOf(tier) + 1];
  return next ? (next === "Starting11" ? "Starting XI" : next) : null;
}

/** Streak + coins + today's dailies: replaces the separate Daily Challenges row. */
export function TodayStrip({ compact = false }: { compact?: boolean }) {
  const pct = Math.round((DAILIES_DONE / GAMES.length) * 100);
  return (
    <div className="flex items-center gap-3 rounded-[10px] bg-surface-card-deeper p-3 md:gap-5 md:p-4">
      <div className="flex shrink-0 items-center gap-1.5">
        <Flame className="size-7 fill-brand-orange text-brand-orange md:size-8" />
        <div>
          <div className="text-xl leading-none text-white md:text-2xl" style={poppins}>{STREAK.current}</div>
          <div className="font-poppins text-[9px] font-bold uppercase tracking-wide text-white/55 md:text-[10px]">day streak</div>
        </div>
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between font-poppins text-[10px] font-bold uppercase tracking-wide text-white/80 md:text-xs">
          <span>Today&apos;s dailies</span>
          <span className="tabular-nums text-brand-yellow">{DAILIES_DONE}/{GAMES.length}</span>
        </div>
        <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-surface-mode-trough md:h-3">
          <div className="h-full rounded-full bg-gradient-to-r from-brand-green to-brand-green-bright" style={{ width: `${pct}%` }} />
        </div>
        {!compact && (
          <div className="mt-1.5 flex items-center gap-1 font-poppins text-[9px] font-semibold uppercase tracking-wide text-white/55 md:text-[10px]">
            <CoinIcon size={11} /> {(GAMES.length - DAILIES_DONE) * DAILY_COINS} coins left today · any daily keeps your streak
          </div>
        )}
      </div>
      <div className="hidden shrink-0 items-center gap-1.5 rounded-full bg-white/[0.07] px-3 py-1.5 sm:flex">
        <CoinIcon size={16} /><span className="text-sm tabular-nums text-white" style={poppins}>{COINS.toLocaleString()}</span>
      </div>
    </div>
  );
}

/** The game page as a sheet (phone) / dialog (desktop): Daily, Ranked, Table. */
export function GameSheet({ slug, onClose }: { slug: string | null; onClose: () => void }) {
  const game = slug ? GAMES.find((g) => g.slug === slug) ?? null : null;
  useEffect(() => {
    if (!game) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [game, onClose]);
  return (
    <AnimatePresence>
      {game && (
        <motion.div key="scrim" className="fixed inset-0 z-[80] flex items-end justify-center bg-black/70 md:items-center md:p-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
          <motion.div role="dialog" aria-label={game.title} onClick={(e) => e.stopPropagation()}
            initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 40, opacity: 0 }} transition={{ type: "spring", stiffness: 380, damping: 34 }}
            className="relative max-h-[92dvh] w-full overflow-y-auto rounded-t-[20px] bg-surface-page pb-[max(1rem,env(safe-area-inset-bottom))] md:max-w-3xl md:rounded-[20px]">
            <div className="relative aspect-[16/7] w-full overflow-hidden md:aspect-[16/6]">
              <DemoModeArt slug={game.slug} className="size-full" />
              <div className="absolute inset-0 bg-gradient-to-t from-surface-page via-surface-page/30 to-transparent" />
              <button type="button" onClick={onClose} aria-label="Close" className="absolute right-3 top-3 flex size-9 items-center justify-center rounded-full bg-black/60 text-white"><X className="size-5" /></button>
              <div className="absolute inset-x-4 bottom-3 md:inset-x-6">
                <h2 className="text-2xl uppercase leading-none text-white md:text-4xl" style={poppins}>{game.title}</h2>
                <p className="mt-1 line-clamp-1 font-poppins text-[11px] text-white/75 md:text-sm">{game.description}</p>
              </div>
            </div>
            <div className="px-4 pt-2 md:px-6"><GameDetailBody game={game} /></div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}


/** Daily + ranked + friend + table for one game: used by the sheet and the library pane. */
export function GameDetailBody({ game, stack = false }: { game: ProtoGame; stack?: boolean }) {
  const name = useRankedName();
  return (
    <div className="space-y-3 md:space-y-4">
              <div className={cn("grid gap-3 md:gap-4", !stack && "md:grid-cols-[1fr_1.5fr]")}>
                {/* Daily — the blue Play card colour */}
                <div className="flex flex-col rounded-[10px] bg-brand-blue p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-lg uppercase text-white md:text-xl" style={poppins}>Daily</span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-white/[0.12] px-2.5 py-1 font-poppins text-[10px] font-bold uppercase tracking-wide tabular-nums text-white/85"><Clock3 className="size-3 text-brand-yellow" />7h 12m</span>
                  </div>
                  <p className="mt-1.5 font-poppins text-[11px] uppercase tracking-wide text-white/80 md:text-xs">
                    {game.dailyDone ? "Done today · streak safe" : `One round · +${DAILY_COINS} coins · keeps your ${STREAK.current}-day streak`}
                  </p>
                  <div className={cn("mt-4 flex h-11 items-center justify-center gap-1.5 rounded-[8px] text-sm uppercase tracking-wide md:mt-auto", game.dailyDone ? "bg-black/30 text-white/70" : "bg-black text-white")} style={poppins}>
                    {game.dailyDone ? <><CheckCircle2 className="size-4 text-brand-green-light" />See results</> : <><CoinIcon size={16} />Play daily</>}
                  </div>
                </div>
                <RankedCard game={game} eyebrow={name} />
              </div>
              <div className="flex gap-2">
                <div className="flex h-11 flex-1 items-center justify-center gap-1.5 rounded-[8px] border-2 border-brand-green-light text-xs uppercase tracking-wide text-white" style={poppins}><Users className="size-4" />Play a friend</div>
                <div className="flex h-11 flex-1 items-center justify-center rounded-[8px] bg-white/[0.07] text-xs uppercase tracking-wide text-white/80" style={poppins}>How to play</div>
              </div>
              <div>
                <SectionHead title={`${game.title} table`} right={<button type="button" data-full-table className="font-poppins text-[11px] font-bold uppercase tracking-wide text-brand-yellow">Full table ›</button>} />
                <LeaderboardTable entries={boardFor(game).slice(0, 5)} pointsLabel="RP" compact />
                {myEntryFor(game) && <div className="mt-1"><LeaderboardTable entries={[myEntryFor(game)!]} currentUserId="me" pointsLabel="RP" compact /></div>}
              </div>
                </div>
  );
}

/** Tier shield art (the profile rank frame) with the game on top: for profile + table pickers. */
export function TierShield({ game, size = 64 }: { game: ProtoGame; size?: number }) {
  return (
    <div className="relative shrink-0" style={{ width: size, height: size * 1.6 }}>
      <Image src={getTierFrameSrc(game.tier ?? "Academy")} alt="" fill sizes={`${size}px`} className={cn("object-contain", !game.tier && "opacity-30 grayscale")} />
      <div className="absolute left-1/2 top-[22%] aspect-square w-[52%] -translate-x-1/2 overflow-hidden rounded-full bg-surface-play-card p-1 ring-2 ring-black/40">
        <DemoModeArt slug={game.slug} className="size-full" sizes={`${size}px`} />
      </div>
    </div>
  );
}
