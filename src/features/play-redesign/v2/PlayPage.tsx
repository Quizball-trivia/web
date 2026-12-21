"use client";

import { useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Flame, Search, X } from "lucide-react";

import { CoinIcon } from "@/features/store/components/CoinIcon";
import { colors } from "@/lib/colors";
import { cn } from "@/lib/utils";
import { CleanCard, cleanGridClass } from "../CleanCards";
import { DAILIES_DONE, DAILY_COINS, GAMES, STREAK, KIND_LABEL, type GameKind, type ProtoGame } from "../fixtures";
import { KIND_COLOR, useFavs } from "../InkFinder";
import { poppins } from "../parts";

const GRID = cleanGridClass("art");
const card = (g: ProtoGame) => <CleanCard key={g.slug} style="art" game={g} />;

function Heading({ children, count, dot, right }: { children: React.ReactNode; count?: number; dot?: string; right?: React.ReactNode }) {
  return (
    <div className="mb-2.5 flex items-baseline justify-between gap-3">
      <h2 className="flex items-center gap-2 text-[15px] uppercase text-white md:text-lg" style={poppins}>
        {dot && <span className="size-2.5 rounded-full" style={{ backgroundColor: dot }} />}
        {children}
        {count !== undefined && <span className="font-poppins text-xs text-white/35">{count}</span>}
      </h2>
      {right}
    </div>
  );
}

/** Phone only: the sidebar holds this on desktop. */
function TodayBar() {
  const pct = Math.round((DAILIES_DONE / GAMES.length) * 100);
  return (
    <div className="flex items-center gap-3 rounded-[12px] bg-white/[0.05] px-3 py-2.5 lg:hidden">
      <div className="flex shrink-0 items-center gap-1 border-r border-white/10 pr-3" title={`${STREAK.current}-day streak`}>
        <Flame className="size-5 fill-brand-orange text-brand-orange" />
        <span className="text-lg leading-none text-white" style={poppins}>{STREAK.current}</span>
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between font-poppins text-[10px] font-bold uppercase tracking-wide">
          <span className="text-white/80">Today&apos;s dailies <span className="text-white">{DAILIES_DONE}/{GAMES.length}</span></span>
          <span className="inline-flex items-center gap-0.5 text-white/55"><CoinIcon size={11} />{(GAMES.length - DAILIES_DONE) * DAILY_COINS} left</span>
        </div>
        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-brand-green" style={{ width: `${pct}%` }} /></div>
      </div>
      <div className="shrink-0 text-right">
        <div className="font-mono text-sm leading-none text-brand-yellow">07:12:40</div>
        <div className="font-poppins text-[8px] font-bold uppercase tracking-wide text-white/45">new in</div>
      </div>
    </div>
  );
}

export function PlayPage() {
  const { favs } = useFavs();
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const closeSearch = () => { setQuery(""); setSearchOpen(false); };
  const [kind, setKind] = useState<"all" | "fav" | GameKind>("all");
  const q = query.trim().toLowerCase();
  const kinds = Object.keys(KIND_LABEL) as GameKind[];
  const favGames = favs.map((slug) => GAMES.find((g) => g.slug === slug)).filter((g): g is ProtoGame => Boolean(g));
  const filtering = Boolean(q) || kind !== "all";
  const results = GAMES.filter((g) =>
    (!q || `${g.title} ${g.description} ${KIND_LABEL[g.kind]}`.toLowerCase().includes(q)) &&
    (kind === "all" || (kind === "fav" ? favs.includes(g.slug) : g.kind === kind)));

  const chips = [
    { id: "all" as const, label: "All", color: null },
    { id: "fav" as const, label: "★ Favourites", color: null },
    ...kinds.map((k) => ({ id: k, label: KIND_LABEL[k], color: KIND_COLOR[k] })),
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 pt-2 md:px-6 lg:pt-6">
      <TodayBar />

      {/* today's Play-page finder: a search icon that slides open, next to the filter pills */}
      <div className="sticky top-0 z-30 -mx-4 mt-2 flex items-center gap-2 bg-surface-page-alt/80 px-4 py-2 backdrop-blur-md md:-mx-6 md:px-6 lg:top-16 lg:mt-0">
        <div className="flex shrink-0 items-center">
          <button type="button" aria-label="Search games" aria-expanded={searchOpen}
            onClick={() => { if (searchOpen) closeSearch(); else { setSearchOpen(true); requestAnimationFrame(() => inputRef.current?.focus()); } }}
            className={cn("relative z-10 flex size-9 items-center justify-center rounded-full transition-colors", searchOpen ? "bg-brand-yellow text-black" : "bg-white/[0.07] text-white/70 hover:bg-white/[0.12]")}>
            {searchOpen ? <X className="size-4" /> : <Search className="size-4" />}
          </button>
          <AnimatePresence initial={false}>
            {searchOpen && (
              <motion.div key="field" initial={{ width: 0, opacity: 0 }} animate={{ width: "min(260px, 60vw)", opacity: 1 }} exit={{ width: 0, opacity: 0 }} transition={{ type: "spring", stiffness: 420, damping: 36 }} className="overflow-hidden">
                <input ref={inputRef} value={query} onChange={(e) => setQuery(e.target.value)} onKeyDown={(e) => { if (e.key === "Escape") closeSearch(); }}
                  placeholder="Search games" aria-label="Search games"
                  className="ml-2 h-9 w-full rounded-full border-none bg-brand-blue px-4 font-poppins text-[13px] font-semibold uppercase tracking-[0.06em] text-white outline-none placeholder:text-white/55"
                  style={{ boxShadow: "0 1.76px 6.334px 1.32px rgba(22, 69, 255, 0.25)" }} />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        <div className="-mr-4 flex min-w-0 flex-1 gap-1.5 overflow-x-auto pr-4 scrollbar-hide md:mr-0 md:pr-0">
          {chips.map((c) => {
            const on = kind === c.id;
            const count = c.id === "all" ? GAMES.length : c.id === "fav" ? favs.length : GAMES.filter((g) => g.kind === c.id).length;
            return (
              <button key={c.id} type="button" onClick={() => setKind(on && c.id !== "all" ? "all" : c.id)} aria-pressed={on}
                className={cn("inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3 font-poppins text-[11px] font-bold uppercase tracking-wide transition-colors md:text-xs", on ? "bg-brand-yellow text-black" : "bg-white/[0.07] text-white/60 hover:bg-white/[0.12]")}>
                {c.color && <span className="size-2 rounded-full" style={{ backgroundColor: c.color }} />}
                {c.id === "fav" ? <><span style={{ color: on ? undefined : colors.yellow.base }}>★</span> Favourites</> : c.label}
                <span className={on ? "text-black/50" : "text-white/35"}>{count}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-3 space-y-6 md:space-y-8">
        {filtering ? (
          <section>
            <Heading count={results.length}>{q ? "Results" : kind === "fav" ? "Favourites" : KIND_LABEL[kind as GameKind]}</Heading>
            {results.length ? <div className={GRID}>{results.map(card)}</div> : (
              <p className="rounded-[12px] bg-white/[0.04] py-10 text-center font-poppins text-sm text-white/55">
                {kind === "fav" && !q ? "No favourites yet. Tap ☆ on any game." : `No game matches “${query}”.`}
              </p>
            )}
          </section>
        ) : (
          <>
            <section>
              <Heading right={<span className="font-poppins text-[10px] font-bold uppercase tracking-wide text-white/40">☆ to pin</span>}>★ Favourites</Heading>
              {favGames.length ? <div className={GRID}>{favGames.map(card)}</div> : (
                <p className="rounded-[12px] border border-dashed border-white/15 py-5 text-center font-poppins text-xs text-white/50">Tap ☆ on any game to keep it here.</p>
              )}
            </section>
            {kinds.map((k) => {
              const games = GAMES.filter((g) => g.kind === k);
              return (
                <section key={k}>
                  <Heading dot={KIND_COLOR[k]} count={games.length}>{KIND_LABEL[k]}</Heading>
                  <div className={GRID}>{games.map(card)}</div>
                </section>
              );
            })}
          </>
        )}
      </div>
    </div>
  );
}
