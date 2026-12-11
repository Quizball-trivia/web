"use client";

import { useState } from "react";

import { CARD_WIDTH, CardScroller } from "@/features/play/CardScroller";
import { WeekendLeagueProgressExperimentRail } from "@/features/weekend-league/components/WeekendLeagueProgressExperimentRail";
import { GameArt as DemoModeArt } from "./GameArt";
import { colors } from "@/lib/colors";
import { cn } from "@/lib/utils";
import { StyledGameCard } from "./Cards";
import { GAMES, KIND_LABEL, MY_GAMES, type GameKind } from "./fixtures";
import { DailyPill, Finder, SectionHead, TierChip, TodayStrip, filterGames, poppins, useOpenGame, useRankedName, type Filter } from "./parts";

const Shell = ({ children }: { children: React.ReactNode }) => (
  <div className="mx-auto max-w-5xl space-y-4 px-4 py-3 font-fun md:space-y-6 md:py-6">{children}</div>
);

function Results({ filter, query, layout = "grid" }: { filter: Filter; query: string; layout?: "grid" | "rows" }) {
  const games = filterGames(GAMES, filter, query).sort((a, b) => (a.mine ?? 99) - (b.mine ?? 99));
  if (games.length === 0) {
    return <p className="py-10 text-center font-poppins text-sm uppercase tracking-wide text-white/50">No game matches “{query}”</p>;
  }
  return layout === "grid" ? (
    <div className="grid grid-cols-2 gap-2.5 md:grid-cols-3 md:gap-4">{games.map((g) => <StyledGameCard key={g.slug} game={g} />)}</div>
  ) : (
    <div className="grid gap-2 md:grid-cols-2 md:gap-3">{games.map((g) => <GameRow key={g.slug} slug={g.slug} />)}</div>
  );
}

/* ───────────── 1 · One grid ───────────── */
/** Ranked card stays on top but follows your games; everything else is one searchable grid. */
export function PlayOneGrid() {
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const name = useRankedName();
  const searching = Boolean(query) || filter !== "all";
  return (
    <Shell>
      <WeekendLeagueProgressExperimentRail />
      <TodayStrip />
      <Finder filter={filter} onFilter={setFilter} query={query} onQuery={setQuery} />
      <div>
        <SectionHead title={searching ? "Results" : "All games"} hint={<>Every game: daily for coins · {name.toLowerCase()} 1v1 · own table</>} />
        <Results filter={filter} query={query} />
      </div>
    </Shell>
  );
}

/* ───────────── 2 · Rows by type ───────────── */
/** Today's swipe rows, but grouped by kind of game instead of Daily vs Coins. */
export function PlayRows() {
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const name = useRankedName();
  const searching = Boolean(query) || filter !== "all";
  const kinds = Object.keys(KIND_LABEL) as GameKind[];
  return (
    <Shell>
      <WeekendLeagueProgressExperimentRail />
      <TodayStrip compact />
      <Finder filter={filter} onFilter={setFilter} query={query} onQuery={setQuery} />
      {searching ? (
        <div><SectionHead title="Results" /><Results filter={filter} query={query} /></div>
      ) : (
        <>
          <Row title="My games" hint={`Your ${name.toLowerCase()} and today's dailies`} games={MY_GAMES} />
          <Row title="New" hint="Released in the last 3 weeks" games={GAMES.filter((g) => g.isNew)} />
          {kinds.map((kind) => <Row key={kind} title={KIND_LABEL[kind]} games={GAMES.filter((g) => g.kind === kind)} />)}
        </>
      )}
    </Shell>
  );
}

function Row({ title, hint, games }: { title: string; hint?: string; games: typeof GAMES }) {
  if (games.length === 0) return null;
  return (
    <div>
      <SectionHead title={title} hint={hint} right={<span className="font-poppins text-[10px] font-bold uppercase tracking-wide text-white/45 md:text-xs">{games.length}</span>} />
      <CardScroller>
        {games.map((g) => <div key={g.slug} className={cn(CARD_WIDTH, "flex")}><StyledGameCard game={g} className="w-full" /></div>)}
      </CardScroller>
    </div>
  );
}

/* ───────────── 3 · Search-first list ───────────── */
/** Search always open, your games as big coloured cards, then every game as a compact row. */
export function PlaySearchList() {
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const searching = Boolean(query) || filter !== "all";
  const tileColors = [colors.green.base, colors.blue.brand, colors.red.mid, "#6B2FB3", colors.green.shadow];
  return (
    <Shell>
      <Finder filter={filter} onFilter={setFilter} query={query} onQuery={setQuery} alwaysOpen />
      {!searching && (
        <>
          <WeekendLeagueProgressExperimentRail />
          <div>
            <SectionHead title="My games" right={<TodayMini />} />
            <CardScroller>
              {MY_GAMES.map((g, i) => <div key={g.slug} className={cn(CARD_WIDTH, "flex")}><MyGameCard slug={g.slug} bg={tileColors[i % tileColors.length]} /></div>)}
            </CardScroller>
          </div>
        </>
      )}
      <div>
        <SectionHead title={searching ? "Results" : "All games A–Z"} />
        <Results filter={filter} query={query} layout="rows" />
      </div>
    </Shell>
  );
}

function TodayMini() {
  const done = GAMES.filter((g) => g.dailyDone).length;
  return <span className="font-poppins text-[10px] font-bold uppercase tracking-wide text-white/60 md:text-xs">Dailies <span className="text-brand-yellow">{done}/{GAMES.length}</span></span>;
}

/** Today's coloured mode card (Friendly / Tic-Tac-Toe / Codenames) with the game's tier and RP. */
function MyGameCard({ slug, bg }: { slug: string; bg: string }) {
  const game = GAMES.find((g) => g.slug === slug)!;
  const open = useOpenGame();
  return (
    <button type="button" onClick={() => open(slug)} className="relative flex min-h-[230px] w-full flex-col overflow-hidden rounded-[10px] p-3.5 text-left transition-all active:translate-y-[2px] md:min-h-[270px] md:p-6" style={{ backgroundColor: bg }}>
      <span className="absolute right-2 top-2 z-10"><DailyPill game={game} /></span>
      <h3 className="pr-16 text-[min(1rem,11cqi)] uppercase leading-[1.12] text-white md:text-[clamp(1.2rem,2vw,1.7rem)]" style={poppins}>{game.title}</h3>
      <div className="mt-1.5"><TierChip game={game} /></div>
      <div className="relative mt-2 flex-1 overflow-hidden rounded-[8px]">
        <DemoModeArt slug={slug} className="absolute inset-0 size-full" />
      </div>
      <div className="mt-2 flex h-9 w-full items-center justify-center rounded-[8px] bg-black text-[12px] uppercase tracking-wide text-white md:h-11 md:text-base" style={poppins}>Play</div>
    </button>
  );
}

function GameRow({ slug }: { slug: string }) {
  const game = GAMES.find((g) => g.slug === slug)!;
  const open = useOpenGame();
  return (
    <button type="button" onClick={() => open(slug)} className="group flex w-full items-center gap-3 overflow-hidden rounded-xl bg-brand-blue p-1.5 pr-3 text-left transition-colors hover:bg-brand-blue/85">
      <div className="relative aspect-video w-28 shrink-0 overflow-hidden rounded-lg md:w-36">
        <DemoModeArt slug={slug} className="size-full" sizes="144px" />
        {game.isNew && <span className="absolute left-1 top-1 rounded-full bg-brand-yellow px-1.5 py-0.5 font-poppins text-[8px] font-black uppercase text-black">New</span>}
      </div>
      <div className="min-w-0 flex-1">
        <h3 className="truncate font-poppins text-[12px] font-semibold uppercase text-white md:text-sm">{game.title}</h3>
        <p className="mt-0.5 line-clamp-1 font-poppins text-[10px] text-white/65 md:text-xs">{game.description}</p>
        <div className="mt-1.5 flex flex-wrap items-center gap-2"><DailyPill game={game} className="px-1.5 py-0.5 text-[9px] shadow-none md:text-[10px]" /><TierChip game={game} /></div>
      </div>
    </button>
  );
}
