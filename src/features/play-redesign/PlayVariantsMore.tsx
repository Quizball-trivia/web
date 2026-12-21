"use client";

import { useRef, useState } from "react";
import { CheckCircle2, ChevronLeft, ChevronRight, Flame, Search, Wifi, X } from "lucide-react";

import { WeekendLeagueProgressExperimentRail } from "@/features/weekend-league/components/WeekendLeagueProgressExperimentRail";
import { GameArt as DemoModeArt } from "./GameArt";
import { CoinIcon } from "@/features/store/components/CoinIcon";
import { tierConfig } from "@/utils/tierVisuals";
import { colors } from "@/lib/colors";
import { cn } from "@/lib/utils";
import { StyledGameCard } from "./Cards";
import { COINS, DAILIES_DONE, DAILY_COINS, GAMES, KIND_LABEL, MY_GAMES, STREAK, type GameKind, type ProtoGame } from "./fixtures";
import { DailyPill, Finder, GameDetailBody, RpProgressBar, SectionHead, TierChip, filterGames, nextTierOf, poppins, useOpenGame, useRankedName, type Filter } from "./parts";

const Shell = ({ children, wide = false }: { children: React.ReactNode; wide?: boolean }) => (
  <div className={cn("mx-auto space-y-4 px-4 py-3 font-fun md:space-y-6 md:py-6", wide ? "max-w-7xl" : "max-w-5xl")}>{children}</div>
);

function TierIcon({ game, className }: { game: ProtoGame; className?: string }) {
  if (!game.tier) return null;
  const { Icon, color } = tierConfig[game.tier];
  return <Icon weight="fill" className={cn("size-3.5", color, className)} />;
}

/* ───────────── 4 · Tabs: Daily / Ranked / All ───────────── */
/** Three jobs, three tabs. Daily = checklist for coins + streak, Ranked = your ladder in each game, All = catalogue. */
export function PlayTabs() {
  const name = useRankedName();
  const [tab, setTab] = useState<"daily" | "ranked" | "all">("daily");
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const tabs = [
    { id: "daily" as const, label: "Daily", badge: `${GAMES.length - DAILIES_DONE}` },
    { id: "ranked" as const, label: name, badge: `${MY_GAMES.length}` },
    { id: "all" as const, label: "All games", badge: `${GAMES.length}` },
  ];
  return (
    <Shell>
      <WeekendLeagueProgressExperimentRail />
      <div className="sticky top-[74px] z-30 -mx-4 bg-surface-page/90 px-4 py-2 backdrop-blur md:static md:mx-0 md:bg-transparent md:p-0">
        <div className="grid grid-cols-3 gap-1 rounded-full bg-white/[0.07] p-1">
          {tabs.map((t) => (
            <button key={t.id} type="button" onClick={() => setTab(t.id)} aria-pressed={tab === t.id}
              className={cn("flex h-9 items-center justify-center gap-1.5 rounded-full font-poppins text-[11px] font-bold uppercase tracking-wide transition-colors md:h-11 md:text-sm", tab === t.id ? "bg-brand-yellow text-black" : "text-white/65 hover:text-white")}>
              {t.label}<span className={tab === t.id ? "text-black/45" : "text-white/35"}>{t.badge}</span>
            </button>
          ))}
        </div>
      </div>

      {tab === "daily" && <DailyChecklist />}
      {tab === "ranked" && <RankedLadder />}
      {tab === "all" && (
        <>
          <Finder filter={filter} onFilter={setFilter} query={query} onQuery={setQuery} alwaysOpen />
          <div className="grid grid-cols-2 gap-2.5 md:grid-cols-3 md:gap-4">{filterGames(GAMES, filter, query).map((g) => <StyledGameCard key={g.slug} game={g} />)}</div>
        </>
      )}
    </Shell>
  );
}

function StreakHero() {
  const left = GAMES.length - DAILIES_DONE;
  return (
    <div className="relative overflow-hidden rounded-[10px] p-4 md:p-6" style={{ backgroundColor: colors.blue.brand }}>
      <div className="flex items-center gap-3 md:gap-5">
        <Flame className="size-12 shrink-0 fill-brand-orange text-brand-orange md:size-16" />
        <div className="min-w-0 flex-1">
          <div className="text-3xl leading-none text-white md:text-5xl" style={poppins}>{STREAK.current}<span className="ml-2 text-sm uppercase text-white/80 md:text-lg">day streak</span></div>
          <p className="mt-1 font-poppins text-[10px] font-bold uppercase tracking-wide text-white/75 md:text-xs">{DAILIES_DONE > 0 ? "Streak safe today" : "Play any daily to keep it"} · best {STREAK.best}</p>
        </div>
        <div className="shrink-0 text-right">
          <div className="flex items-center justify-end gap-1 text-xl text-brand-yellow md:text-3xl" style={poppins}><CoinIcon size={20} />{left * DAILY_COINS}</div>
          <div className="font-poppins text-[9px] font-bold uppercase tracking-wide text-white/70 md:text-[11px]">left today</div>
        </div>
      </div>
      <div className="mt-3 flex gap-1">
        {GAMES.map((g) => <span key={g.slug} className={cn("h-1.5 flex-1 rounded-full", g.dailyDone ? "bg-brand-yellow" : "bg-black/30")} />)}
      </div>
    </div>
  );
}

function DailyChecklist() {
  const open = useOpenGame();
  const todo = GAMES.filter((g) => !g.dailyDone).sort((a, b) => (a.mine ?? 99) - (b.mine ?? 99));
  const done = GAMES.filter((g) => g.dailyDone);
  return (
    <>
      <StreakHero />
      <div>
        <SectionHead title="To play" hint={`+${DAILY_COINS} coins each · one round`} right={<span className="font-poppins text-[11px] font-bold uppercase text-white/45">{todo.length}</span>} />
        <div className="grid gap-2 md:grid-cols-2">
          {todo.map((g) => (
            <button key={g.slug} type="button" onClick={() => open(g.slug)} className="flex items-center gap-3 rounded-xl bg-surface-card-deeper p-1.5 pr-2 text-left hover:bg-surface-play-card">
              <span className="aspect-video w-20 shrink-0 overflow-hidden rounded-lg md:w-24"><DemoModeArt slug={g.slug} className="size-full" sizes="96px" /></span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-poppins text-[12px] font-semibold uppercase text-white md:text-sm">{g.title}</span>
                <span className="font-poppins text-[10px] font-bold uppercase tracking-wide text-white/45">{KIND_LABEL[g.kind]}</span>
              </span>
              <span className="flex h-9 shrink-0 items-center gap-1 rounded-[8px] bg-brand-yellow px-3 text-[12px] uppercase text-black" style={poppins}><CoinIcon size={14} />+{DAILY_COINS}</span>
            </button>
          ))}
        </div>
      </div>
      <div>
        <SectionHead title="Done today" right={<span className="font-poppins text-[11px] font-bold uppercase text-white/45">{done.length}</span>} />
        <div className="flex flex-wrap gap-2">
          {done.map((g) => (
            <button key={g.slug} type="button" onClick={() => open(g.slug)} className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.06] py-1 pl-1 pr-3 font-poppins text-[10px] font-bold uppercase tracking-wide text-white/70">
              <span className="size-6 overflow-hidden rounded-full"><DemoModeArt slug={g.slug} className="size-full" sizes="24px" /></span>{g.title}<CheckCircle2 className="size-3.5 text-brand-green-light" />
            </button>
          ))}
        </div>
      </div>
    </>
  );
}

function RankedLadder() {
  const name = useRankedName();
  const open = useOpenGame();
  const unranked = GAMES.filter((g) => !g.tier);
  return (
    <>
      <div>
        <SectionHead title={`Your ${name.toLowerCase()}`} hint="1v1 online vs a real player · each game has its own rank" />
        <div className="grid gap-2.5 md:grid-cols-2">
          {MY_GAMES.map((g) => {
            const next = g.tier ? nextTierOf(g.tier) : null;
            return (
              <div key={g.slug} className="overflow-hidden rounded-[10px]" style={{ backgroundColor: colors.green.base }}>
                <button type="button" onClick={() => open(g.slug)} className="flex w-full items-center gap-3 p-3 text-left">
                  <span className="aspect-video w-24 shrink-0 overflow-hidden rounded-lg md:w-28"><DemoModeArt slug={g.slug} className="size-full" sizes="112px" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] uppercase text-white md:text-lg" style={poppins}>{g.title}</span>
                    <TierChip game={g} />
                    <span className="mt-1.5 block"><RpProgressBar current={g.rp - (g.nextRp - 300)} target={300} /></span>
                    <span className="mt-1 block font-poppins text-[9px] font-bold uppercase tracking-wide text-white/80 md:text-[10px]">{next ? `${g.nextRp - g.rp} RP to ${next}` : "Top tier"} · #{g.rank.toLocaleString()} world</span>
                  </span>
                </button>
                <div className="flex items-center justify-between bg-black/20 px-3 py-2">
                  <span className="inline-flex items-center gap-1 font-poppins text-[10px] font-bold uppercase tracking-wide text-white/85"><Wifi className="size-3" />{g.online.toLocaleString()} playing</span>
                  <span className="flex h-8 items-center rounded-[8px] bg-surface-page px-4 text-[12px] uppercase text-white" style={poppins}>Find match</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
      <div>
        <SectionHead title="Get ranked" hint="3 matches and you get a rank" right={<span className="font-poppins text-[11px] font-bold uppercase text-white/45">{unranked.length}</span>} />
        <div className="grid grid-cols-3 gap-2 md:grid-cols-6">
          {unranked.map((g) => (
            <button key={g.slug} type="button" onClick={() => open(g.slug)} className="overflow-hidden rounded-lg bg-brand-blue text-left">
              <span className="block aspect-video"><DemoModeArt slug={g.slug} className="size-full" sizes="160px" /></span>
              <span className="block truncate px-2 py-1.5 font-poppins text-[9px] font-bold uppercase text-white md:text-[10px]">{g.title}</span>
            </button>
          ))}
        </div>
      </div>
    </>
  );
}

/* ───────────── 5 · Stories + spotlight ───────────── */
/** Dailies as story circles (ring = not played), a swipeable spotlight, then the grid. */
export function PlayStories() {
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const searching = Boolean(query) || filter !== "all";
  return (
    <Shell>
      <DailyStories />
      {!searching && <Spotlight />}
      <WeekendLeagueProgressExperimentRail />
      <Finder filter={filter} onFilter={setFilter} query={query} onQuery={setQuery} />
      <div className="grid grid-cols-2 gap-2.5 md:grid-cols-4 md:gap-4">{filterGames(GAMES, filter, query).map((g) => <StyledGameCard key={g.slug} game={g} />)}</div>
    </Shell>
  );
}

function DailyStories() {
  const open = useOpenGame();
  const ordered = [...GAMES.filter((g) => !g.dailyDone), ...GAMES.filter((g) => g.dailyDone)];
  return (
    <div className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-1 scrollbar-hide md:mx-0 md:px-0">
      <div className="flex w-[64px] shrink-0 flex-col items-center gap-1 md:w-[76px]">
        <span className="flex size-[60px] flex-col items-center justify-center rounded-full bg-surface-card-deeper ring-2 ring-brand-orange md:size-[72px]">
          <Flame className="size-5 fill-brand-orange text-brand-orange" />
          <span className="text-base leading-none text-white" style={poppins}>{STREAK.current}</span>
        </span>
        <span className="font-poppins text-[9px] font-bold uppercase text-brand-orange">Streak</span>
      </div>
      {ordered.map((g) => (
        <button key={g.slug} type="button" onClick={() => open(g.slug)} className="flex w-[64px] shrink-0 flex-col items-center gap-1 md:w-[76px]">
          <span className={cn("relative rounded-full p-[3px]", g.dailyDone ? "bg-white/15" : "bg-gradient-to-tr from-brand-orange to-brand-yellow")}>
            <span className="block size-[54px] overflow-hidden rounded-full border-2 border-surface-page md:size-[66px]">
              <DemoModeArt slug={g.slug} className={cn("size-full", g.dailyDone && "opacity-50")} sizes="72px" />
            </span>
            {g.dailyDone && <CheckCircle2 className="absolute -bottom-0.5 -right-0.5 size-5 rounded-full bg-surface-page fill-brand-green text-surface-page" />}
          </span>
          <span className={cn("line-clamp-1 w-full text-center font-poppins text-[9px] font-bold uppercase", g.dailyDone ? "text-white/40" : "text-white")}>{g.title}</span>
        </button>
      ))}
    </div>
  );
}

function Spotlight() {
  const name = useRankedName();
  const open = useOpenGame();
  const ref = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const items = GAMES.filter((g) => g.isNew).map((game) => ({ game, label: "New game" }));
  const scrollTo = (i: number) => {
    const el = ref.current;
    if (!el) return;
    el.scrollTo({ left: i * el.clientWidth, behavior: "smooth" });
  };
  return (
    <div className="relative">
      <div ref={ref} onScroll={(e) => setIndex(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
        className="flex snap-x snap-mandatory overflow-x-auto rounded-[12px] scrollbar-hide">
        {items.map(({ game, label }) => (
          <div key={game.slug} className="relative aspect-[16/10] w-full shrink-0 snap-center md:aspect-[21/8]">
            <DemoModeArt slug={game.slug} className="absolute inset-0 size-full" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent md:bg-gradient-to-r" />
            <div className="absolute inset-x-4 bottom-4 md:inset-x-8 md:bottom-auto md:top-1/2 md:max-w-md md:-translate-y-1/2">
              <span className="inline-block rounded-full bg-brand-yellow px-2 py-0.5 font-poppins text-[10px] font-black uppercase tracking-wide text-black">{label}</span>
              <h2 className="mt-2 text-2xl uppercase leading-none text-white md:text-4xl" style={poppins}>{game.title}</h2>
              <p className="mt-1 line-clamp-2 font-poppins text-[11px] text-white/80 md:text-sm">{game.description}</p>
              <div className="mt-3 flex gap-2">
                <button type="button" onClick={() => open(game.slug)} className="flex h-10 items-center gap-1.5 rounded-[8px] px-4 text-[13px] uppercase text-white md:h-11" style={{ ...poppins, backgroundColor: colors.green.base }}><Wifi className="size-4" />{name}</button>
                <button type="button" onClick={() => open(game.slug)} className={cn("flex h-10 items-center gap-1.5 rounded-[8px] px-4 text-[13px] uppercase md:h-11", game.dailyDone ? "bg-white/15 text-white/80" : "bg-brand-yellow text-black")} style={poppins}>
                  {game.dailyDone ? <><CheckCircle2 className="size-4" />Daily done</> : <><CoinIcon size={15} />Daily +{DAILY_COINS}</>}
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
      <button type="button" aria-label="Previous" onClick={() => scrollTo(Math.max(0, index - 1))} className="absolute left-2 top-1/2 hidden size-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/60 text-white md:flex"><ChevronLeft className="size-5" /></button>
      <button type="button" aria-label="Next" onClick={() => scrollTo(Math.min(items.length - 1, index + 1))} className="absolute right-2 top-1/2 hidden size-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/60 text-white md:flex"><ChevronRight className="size-5" /></button>
      <div className="mt-2 flex justify-center gap-1.5">
        {items.map((item, i) => <button key={item.game.slug} type="button" aria-label={`Slide ${i + 1}`} onClick={() => scrollTo(i)} className={cn("h-1.5 rounded-full transition-all", i === index ? "w-5 bg-brand-yellow" : "w-1.5 bg-white/25")} />)}
      </div>
    </div>
  );
}

/* ───────────── 6 · Icon grid ───────────── */
/** Like a phone home screen: every game is a square icon, 26 games fit on one or two screens. */
export function PlayIcons() {
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const searching = Boolean(query) || filter !== "all";
  const kinds = Object.keys(KIND_LABEL) as GameKind[];
  return (
    <Shell>
      <Finder filter={filter} onFilter={setFilter} query={query} onQuery={setQuery} alwaysOpen />
      <MiniStatus />
      {searching ? (
        <IconGrid games={filterGames(GAMES, filter, query)} />
      ) : (
        <>
          <div><SectionHead title="My games" /><IconGrid games={MY_GAMES} /></div>
          {kinds.map((kind) => {
            const games = GAMES.filter((g) => g.kind === kind && !g.mine);
            return games.length ? <div key={kind}><SectionHead title={KIND_LABEL[kind]} /><IconGrid games={games} /></div> : null;
          })}
        </>
      )}
      <WeekendLeagueProgressExperimentRail />
    </Shell>
  );
}

function MiniStatus() {
  return (
    <div className="flex items-center gap-2 font-poppins text-[10px] font-bold uppercase tracking-wide md:text-xs">
      <span className="inline-flex items-center gap-1 rounded-full bg-white/[0.07] px-2.5 py-1 text-white"><Flame className="size-3.5 fill-brand-orange text-brand-orange" />{STREAK.current} days</span>
      <span className="inline-flex items-center gap-1 rounded-full bg-white/[0.07] px-2.5 py-1 text-white/80">Dailies <span className="text-brand-yellow">{DAILIES_DONE}/{GAMES.length}</span></span>
      <span className="inline-flex items-center gap-1 rounded-full bg-white/[0.07] px-2.5 py-1 text-white"><CoinIcon size={13} />{COINS.toLocaleString()}</span>
      <span className="ml-auto hidden items-center gap-1 text-white/45 sm:inline-flex"><span className="size-2 rounded-full bg-brand-yellow" />= daily not played</span>
    </div>
  );
}

function IconGrid({ games }: { games: ProtoGame[] }) {
  const open = useOpenGame();
  if (!games.length) return <p className="py-8 text-center font-poppins text-sm uppercase text-white/50">No game matches</p>;
  return (
    <div className="grid grid-cols-4 gap-x-3 gap-y-4 sm:grid-cols-6 lg:grid-cols-8">
      {games.map((g) => (
        <button key={g.slug} type="button" onClick={() => open(g.slug)} className="group flex flex-col items-center gap-1.5">
          <span className="relative aspect-square w-full">
            <span className="block size-full overflow-hidden rounded-[18px] shadow-lg shadow-black/40 transition-transform group-hover:-translate-y-0.5 md:rounded-[22px]">
              <DemoModeArt slug={g.slug} className="size-full" sizes="120px" />
            </span>
            {!g.dailyDone && <span className="absolute -right-1 -top-1 flex size-5 items-center justify-center rounded-full bg-brand-yellow ring-2 ring-surface-page"><CoinIcon size={11} /></span>}
            {g.tier && <span className="absolute -bottom-1 -left-1 flex size-5 items-center justify-center rounded-full bg-black ring-2 ring-surface-page"><TierIcon game={g} className="size-3" /></span>}
            {g.isNew && <span className="absolute bottom-1 right-1 rounded bg-brand-green px-1 font-poppins text-[7px] font-black uppercase text-white">New</span>}
          </span>
          <span className="line-clamp-2 text-center font-poppins text-[9px] font-semibold uppercase leading-tight text-white md:text-[11px]">{g.title}</span>
        </button>
      ))}
    </div>
  );
}

/* ───────────── 7 · Library (split view on web) ───────────── */
/** Web: list on the left, the chosen game on the right (Steam / Spotify library). Phone: the list, tap opens the game. */
export function PlayLibrary() {
  const open = useOpenGame();
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(MY_GAMES[0].slug);
  const game = GAMES.find((g) => g.slug === selected)!;
  const q = query.trim().toLowerCase();
  const match = (g: ProtoGame) => !q || g.title.toLowerCase().includes(q);
  const groups: { title: string; games: ProtoGame[] }[] = [
    { title: "My games", games: MY_GAMES.filter(match) },
    ...(Object.keys(KIND_LABEL) as GameKind[]).map((kind) => ({ title: KIND_LABEL[kind], games: GAMES.filter((g) => g.kind === kind && !g.mine && match(g)) })),
  ].filter((group) => group.games.length);
  const pick = (slug: string) => {
    if (window.matchMedia("(min-width: 1024px)").matches) setSelected(slug);
    else open(slug);
  };
  return (
    <Shell wide>
      <WeekendLeagueProgressExperimentRail />
      <div className="lg:grid lg:grid-cols-[360px_1fr] lg:gap-6">
        <aside className="lg:sticky lg:top-24 lg:max-h-[calc(100dvh-7rem)] lg:overflow-y-auto lg:pr-1 scrollbar-hide">
          <label className="mb-3 flex h-11 items-center gap-2 rounded-full bg-brand-blue px-4">
            <Search className="size-4 text-white/70" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={`Search ${GAMES.length} games`} aria-label="Search games"
              className="font-poppins h-full w-full border-none bg-transparent text-[13px] font-semibold uppercase tracking-[0.06em] text-white outline-none placeholder:text-white/55" />
            {query && <button type="button" aria-label="Clear" onClick={() => setQuery("")}><X className="size-4 text-white/70" /></button>}
          </label>
          <div className="space-y-4">
            {groups.map((group) => (
              <div key={group.title}>
                <div className="mb-1 px-1 font-poppins text-[10px] font-black uppercase tracking-[0.14em] text-white/45">{group.title} · {group.games.length}</div>
                <div className="space-y-1">
                  {group.games.map((g) => (
                    <button key={g.slug} type="button" onClick={() => pick(g.slug)}
                      className={cn("flex w-full items-center gap-2.5 rounded-lg p-1.5 pr-2.5 text-left transition-colors", g.slug === selected ? "lg:bg-brand-blue" : "hover:bg-white/[0.05]")}>
                      <span className="aspect-video w-16 shrink-0 overflow-hidden rounded-md"><DemoModeArt slug={g.slug} className="size-full" sizes="64px" /></span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-poppins text-[12px] font-semibold uppercase text-white">{g.title}</span>
                        <span className="flex items-center gap-1.5 font-poppins text-[9px] font-bold uppercase tracking-wide text-white/50">
                          {g.tier ? <><TierIcon game={g} />{g.tier === "Starting11" ? "Starting XI" : g.tier}</> : "Not ranked"}
                        </span>
                      </span>
                      {g.dailyDone ? <CheckCircle2 className="size-4 shrink-0 text-brand-green-light" /> : <span className="flex shrink-0 items-center gap-0.5 font-poppins text-[10px] font-bold text-brand-yellow"><CoinIcon size={12} />{DAILY_COINS}</span>}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </aside>
        <section className="hidden lg:block">
          <div className="relative aspect-[21/8] overflow-hidden rounded-[14px]">
            <DemoModeArt slug={game.slug} className="size-full" />
            <div className="absolute inset-0 bg-gradient-to-t from-surface-page via-surface-page/20 to-transparent" />
            <div className="absolute inset-x-6 bottom-4">
              <span className="font-poppins text-[11px] font-black uppercase tracking-[0.14em] text-white/60">{KIND_LABEL[game.kind]}</span>
              <h2 className="text-4xl uppercase leading-none text-white" style={poppins}>{game.title}</h2>
              <p className="mt-1 font-poppins text-sm text-white/75">{game.description}</p>
            </div>
            <span className="absolute right-4 top-4"><DailyPill game={game} /></span>
          </div>
          <div className="mt-4"><GameDetailBody game={game} stack /></div>
        </section>
      </div>
    </Shell>
  );
}
