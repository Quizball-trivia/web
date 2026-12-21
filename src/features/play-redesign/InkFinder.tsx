"use client";

import { createContext, useContext, useState } from "react";
import { Check, Search, Star, X } from "lucide-react";
import { SoccerBall } from "@phosphor-icons/react";

import { CoinIcon } from "@/features/store/components/CoinIcon";
import { tierConfig } from "@/utils/tierVisuals";
import { colors } from "@/lib/colors";
import { cn } from "@/lib/utils";
import { IDENTITY } from "./identity";
import { DAILIES_DONE, DAILY_COINS, GAMES, KIND_LABEL, MY_GAMES, STREAK, type GameKind, type ProtoGame } from "./fixtures";
import { poppins, useOpenGame } from "./parts";
import { CleanCard, cleanGridClass, type CleanStyle } from "./CleanCards";

export const FinderStyleContext = createContext<CleanStyle | "ink">("art");

/* ── Favourites (prototype: this browser only) ── */
type Favs = { favs: string[]; toggle: (slug: string) => void };
export const FavContext = createContext<Favs>({ favs: [], toggle: () => {} });
export const useFavs = () => useContext(FavContext);
const FAV_KEY = "qb-proto-favs";

export function useFavState(): Favs {
  const [favs, setFavs] = useState<string[]>(() => {
    try {
      const saved = typeof window === "undefined" ? null : window.localStorage.getItem(FAV_KEY);
      if (saved) return JSON.parse(saved) as string[];
    } catch { /* storage blocked: keep defaults */ }
    return ["football-draft", "mini-football-grid"];
  });
  const toggle = (slug: string) => setFavs((prev) => {
    const next = prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug];
    try { window.localStorage.setItem(FAV_KEY, JSON.stringify(next)); } catch { /* ignore */ }
    return next;
  });
  return { favs, toggle };
}

/* ── Our in-house look: flat brand colour + black ink drawing (today's Friendly / Tic-Tac-Toe / Codenames cards) ── */
/** Prototype kind colours (the real page has its own in features/play/season3/gameKinds.ts). */
export const KIND_COLOR: Record<GameKind, string> = {
  h2h: colors.green.base,
  player: colors.blue.brand,
  lists: colors.red.mid,
  numbers: colors.purple.base,
  quiz: colors.orange.base,
  arcade: colors.blue.base,
};

/** Existing hand-drawn ink icons; the rest fall back to a bold symbol in the same black. */
const INK: Record<string, string> = {
  match: "/assets/ranked-icon.webp",
  "mini-football-grid": "/assets/tictactoe-card-icon-v2.png",
  "football-codenames": "/assets/codenames-card-icon.webp",
  auction: "/assets/auction-card-icon.webp",
  "mini-final-third": "/assets/free-kicks-card-icon.png",
  "mini-guess-the-goal": "/assets/guess-the-goal-card-icon.png",
  "mini-squad-spin": "/assets/minigames-card-icon-v2.png",
};

function InkArt({ game, className }: { game: ProtoGame; className?: string }) {
  const src = INK[game.slug];
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt="" className={cn("object-contain", className)} />;
  }
  const { Icon } = IDENTITY[game.slug] ?? { Icon: SoccerBall };
  return <Icon weight="bold" className={cn("text-black/90", className)} />;
}

const short = (g: ProtoGame) => g.title.replace(/^Football /i, "");

function TierMark({ game }: { game: ProtoGame }) {
  if (!game.tier) return null;
  const { Icon } = tierConfig[game.tier];
  return <Icon weight="fill" className="size-3.5 shrink-0" />;
}

export function FavStar({ game, className }: { game: ProtoGame; className?: string }) {
  const { favs, toggle } = useFavs();
  const on = favs.includes(game.slug);
  return (
    <button type="button" aria-pressed={on} aria-label={on ? `Unpin ${game.title}` : `Pin ${game.title}`} onClick={(e) => { e.stopPropagation(); toggle(game.slug); }}
      className={cn("z-10 flex size-8 items-center justify-center rounded-full transition-colors", on ? "bg-black/25 text-brand-yellow" : "bg-black/15 text-black/45 hover:text-black/80", className)}>
      <Star className={cn("size-4", on && "fill-current")} strokeWidth={2.5} />
    </button>
  );
}

/** Calm card: one flat colour per game type, one black ink drawing, name, a quiet status line. */
export function InkCard({ game, size = "md", className }: { game: ProtoGame; size?: "sm" | "md"; className?: string }) {
  const open = useOpenGame();
  const color = KIND_COLOR[game.kind];
  const sm = size === "sm";
  return (
    <div className={cn("relative", className)}>
      <button type="button" onClick={() => open(game.slug)}
        className={cn("flex w-full flex-col overflow-hidden rounded-[10px] text-left transition-transform active:translate-y-[2px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white", sm ? "p-2.5" : "p-3 md:p-4")}
        style={{ backgroundColor: color }}>
        <span className={cn("relative mx-auto flex w-full items-center justify-center", sm ? "h-16 md:h-20" : "h-24 md:h-32")}>
          <InkArt game={game} className={sm ? "h-14 w-14 md:h-[72px] md:w-[72px]" : "h-20 w-20 md:h-28 md:w-28"} />
        </span>
        <span className={cn("mt-2 block uppercase leading-[1.1] text-white", sm ? "line-clamp-2 min-h-[2.2em] text-[11px] md:text-[13px]" : "truncate text-[15px] md:text-lg")} style={poppins}>{short(game)}</span>
        <span className={cn("mt-1.5 flex items-center gap-1.5 font-poppins font-bold uppercase", sm ? "text-[9px]" : "text-[10px] md:text-[11px]")}>
          {game.dailyDone
            ? <span className="inline-flex items-center gap-0.5 text-white/85"><Check className="size-3" strokeWidth={3} />Daily</span>
            : <span className="inline-flex items-center gap-0.5 rounded-full bg-black/80 px-1.5 py-0.5 text-brand-yellow"><CoinIcon size={11} />{DAILY_COINS}</span>}
          {game.tier && <span className="inline-flex min-w-0 items-center gap-0.5 text-black/70"><TierMark game={game} /><span className="truncate">{sm ? "" : game.tier === "Starting11" ? "Starting XI" : game.tier}</span></span>}
          {game.isNew && <span className="ml-auto rounded-full bg-white px-1.5 py-0.5 text-[8px] text-black">New</span>}
        </span>
      </button>
      <FavStar game={game} className={cn("absolute", sm ? "right-1 top-1 size-7" : "right-2 top-2")} />
    </div>
  );
}

/* ── 16 · Finder: PlayFootball.games scoreboard + Futbol11 grid, search + favourites first ── */
export function PlayFinder() {
  const style = useContext(FinderStyleContext);
  const card = (g: ProtoGame, big = false) => style === "ink" ? <InkCard key={g.slug} game={g} size={big ? "md" : "sm"} /> : <CleanCard key={g.slug} style={style} game={g} />;
  const grid = (big = false) => style === "ink" ? (big ? "grid grid-cols-2 gap-2.5 md:grid-cols-4 md:gap-3" : "grid grid-cols-3 gap-2 sm:grid-cols-4 md:gap-3 lg:grid-cols-6") : cleanGridClass(style);
  const { favs } = useFavs();
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState<"all" | "fav" | GameKind>("all");
  const q = query.trim().toLowerCase();
  const hit = (g: ProtoGame) => (!q || `${g.title} ${g.description} ${KIND_LABEL[g.kind]}`.toLowerCase().includes(q)) && (kind === "all" || (kind === "fav" ? favs.includes(g.slug) : g.kind === kind));
  const favGames = favs.map((slug) => GAMES.find((g) => g.slug === slug)).filter((g): g is ProtoGame => Boolean(g));
  const kinds = Object.keys(KIND_LABEL) as GameKind[];
  const filtering = Boolean(q) || kind !== "all";
  const results = GAMES.filter(hit);

  return (
    <div className="mx-auto max-w-6xl space-y-5 px-4 py-3 font-fun md:space-y-6 md:py-6">
      {/* scoreboard */}
      <div className="flex items-center justify-between gap-3 rounded-[12px] bg-surface-card-deeper px-3 py-2.5 md:px-5">
        <div className="flex items-center gap-2">
          <span className="rounded-md bg-black px-2 py-0.5 font-mono text-2xl leading-none text-brand-orange">{STREAK.current}</span>
          <span className="font-poppins text-[9px] font-black uppercase leading-tight tracking-wide text-white/55">day<br />streak</span>
        </div>
        <div className="text-center">
          <div className="font-mono text-xl leading-none text-brand-yellow md:text-2xl">07:12:40</div>
          <div className="font-poppins text-[9px] font-bold uppercase tracking-wide text-white/50">new dailies in</div>
        </div>
        <div className="flex items-center gap-2">
          <span className="font-poppins text-[9px] font-black uppercase leading-tight tracking-wide text-white/55 text-right">dailies<br />played</span>
          <span className="rounded-md bg-black px-2 py-0.5 font-mono text-2xl leading-none text-brand-green-light">{DAILIES_DONE}<span className="text-white/35">/{GAMES.length}</span></span>
        </div>
      </div>

      {/* search + filters, sticky so it's always one tap away */}
      <div className="sticky top-[74px] z-30 -mx-4 space-y-2 bg-surface-page/95 px-4 py-2 backdrop-blur md:top-[60px]">
        <label className="flex h-12 items-center gap-2 rounded-full bg-white px-4">
          <Search className="size-5 text-black/50" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={`Find a game — ${GAMES.length} games`} aria-label="Find a game"
            className="font-poppins h-full w-full border-none bg-transparent text-[14px] font-semibold text-black outline-none placeholder:text-black/40" />
          {query && <button type="button" aria-label="Clear" onClick={() => setQuery("")}><X className="size-5 text-black/50" /></button>}
        </label>
        <div className="-mx-4 flex gap-1.5 overflow-x-auto px-4 scrollbar-hide md:mx-0 md:flex-wrap md:px-0">
          {[{ id: "all" as const, label: "All", color: "#ffffff" }, { id: "fav" as const, label: "★ My favourites", color: colors.yellow.base }, ...kinds.map((k) => ({ id: k, label: KIND_LABEL[k], color: KIND_COLOR[k] }))].map((p) => {
            const on = kind === p.id;
            return (
              <button key={p.id} type="button" onClick={() => setKind(on ? "all" : p.id)} aria-pressed={on}
                className={cn("flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 font-poppins text-[11px] font-bold uppercase tracking-wide transition-colors md:text-xs", on ? "bg-white text-black" : "bg-white/[0.07] text-white/70 hover:bg-white/[0.12]")}>
                {p.id !== "all" && p.id !== "fav" && <span className="size-2.5 rounded-full" style={{ backgroundColor: p.color }} />}
                {p.label}
              </button>
            );
          })}
        </div>
      </div>

      {filtering ? (
        <section>
          <h2 className="mb-2 text-base uppercase text-white md:text-xl" style={poppins}>{results.length} {results.length === 1 ? "game" : "games"}</h2>
          {results.length ? (
            <div className={grid()}>{results.map((g) => card(g))}</div>
          ) : (
            <p className="rounded-[12px] bg-white/[0.04] py-10 text-center font-poppins text-sm text-white/55">{kind === "fav" ? "No favourites yet — tap ☆ on any game." : `No game matches “${query}”.`}</p>
          )}
        </section>
      ) : (
        <>
          <section>
            <div className="mb-2 flex items-baseline justify-between">
              <h2 className="text-base uppercase text-white md:text-xl" style={poppins}>★ My favourites</h2>
              <span className="font-poppins text-[10px] font-bold uppercase text-white/45">Tap ☆ on any game to pin it</span>
            </div>
            {favGames.length ? (
              <div className={grid(true)}>{favGames.map((g) => card(g, true))}</div>
            ) : (
              <p className="rounded-[12px] border border-dashed border-white/15 py-6 text-center font-poppins text-xs text-white/50">Nothing pinned yet — tap ☆ on any game below.</p>
            )}
          </section>
          <section>
            <h2 className="mb-2 text-base uppercase text-white md:text-xl" style={poppins}>Recently played</h2>
            {style === "ink" ? (
              <div className="-mx-4 flex gap-2 overflow-x-auto px-4 scrollbar-hide md:mx-0 md:grid md:grid-cols-6 md:px-0">
                {MY_GAMES.map((g) => <InkCard key={g.slug} game={g} size="sm" className="w-[31%] shrink-0 md:w-auto" />)}
              </div>
            ) : <div className={grid()}>{MY_GAMES.slice(0, style === "fixture" || style === "thumb" ? 3 : style === "art" ? 6 : 4).map((g) => card(g))}</div>}
          </section>
          {kinds.map((k) => {
            const games = GAMES.filter((g) => g.kind === k);
            return (
              <section key={k}>
                <h2 className="mb-2 flex items-center gap-2 text-base uppercase text-white md:text-xl" style={poppins}>
                  <span className="size-3 rounded-full" style={{ backgroundColor: KIND_COLOR[k] }} />{KIND_LABEL[k]}<span className="font-poppins text-xs text-white/40">{games.length}</span>
                </h2>
                <div className={grid()}>{games.map((g) => card(g))}</div>
              </section>
            );
          })}
        </>
      )}
    </div>
  );
}
