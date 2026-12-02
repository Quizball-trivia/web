"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, Flame, Gamepad2 } from "lucide-react";

import type { BoardKind, BoardScope, BoardView } from "@/lib/domain/leaderboard";
import { LeaderboardView } from "@/features/leaderboard/LeaderboardView";
import { LeaderboardSelect } from "@/features/leaderboard/components/LeaderboardSelect";
import { LeaderboardTable } from "@/features/leaderboard/components/LeaderboardTable";
import { CLUBS, GROUP_STANDING_COUNTS, ME, NATIONS } from "@/features/leaderboard/preview/fixtures";
import { GameArt as DemoModeArt } from "./GameArt";
import { tierConfig } from "@/utils/tierVisuals";
import { cn } from "@/lib/utils";
import { GAMES, MY_GAMES, STREAK, boardFor, myEntryFor } from "./fixtures";
import { SectionHead, TierChip, TierShield, poppins, useOpenGame, useRankedName } from "./parts";

const ORDERED = [...MY_GAMES, ...GAMES.filter((g) => !g.mine)];

/* ───────────── Tables ───────────── */

function GameStrip({ value, onChange }: { value: string; onChange: (slug: string) => void }) {
  return (
    <div className="-mx-4 flex gap-2.5 overflow-x-auto px-4 pb-2 scrollbar-hide sm:-mx-6 sm:px-6">
      {ORDERED.map((g) => {
        const on = g.slug === value;
        return (
          <button key={g.slug} type="button" onClick={() => onChange(g.slug)} aria-pressed={on} className="flex w-[68px] shrink-0 flex-col items-center gap-1.5 md:w-[84px]">
            <span className={cn("relative aspect-square w-full overflow-hidden rounded-[12px] bg-surface-play-card p-1.5 ring-2 ring-offset-2 ring-offset-surface-page transition", on ? "ring-brand-green-light" : "ring-transparent opacity-60 hover:opacity-100")}>
              <DemoModeArt slug={g.slug} className="size-full" sizes="92px" />
              {g.tier && <span className="absolute bottom-0.5 right-0.5 flex size-5 items-center justify-center rounded-full bg-black/70">{(() => { const { Icon, color } = tierConfig[g.tier]; return <Icon weight="fill" className={cn("size-3.5", color)} />; })()}</span>}
            </span>
            <span className={cn("line-clamp-2 text-center font-poppins text-[9px] font-bold uppercase leading-tight tracking-wide md:text-[10px]", on ? "text-white" : "text-white/50")}>{g.title}</span>
          </button>
        );
      })}
    </div>
  );
}

export function TablesView({ switcher, initialSlug, onBack }: { switcher: "strip" | "select" | "back"; initialSlug?: string; onBack?: () => void }) {
  const name = useRankedName();
  const [slug, setSlug] = useState(initialSlug ?? MY_GAMES[0].slug);
  const [scope, setScope] = useState<BoardScope>({ kind: "global" });
  const [view, setView] = useState<BoardView>("players");
  const game = GAMES.find((g) => g.slug === slug)!;
  const userEntry = myEntryFor(game);

  const tabs = switcher === "back" ? (
    <button type="button" onClick={onBack} className="mb-3 inline-flex items-center gap-1 rounded-full bg-white/[0.07] px-3 py-1.5 font-poppins text-[11px] font-bold uppercase tracking-wide text-white/80 hover:bg-white/[0.12]">
      <ChevronLeft className="size-4" />All tables
    </button>
  ) : switcher === "strip" ? (
    <GameStrip value={slug} onChange={setSlug} />
  ) : (
    <div className="flex flex-wrap items-center gap-2 pb-3">
      <LeaderboardSelect
        eyebrow="Game"
        icon={Gamepad2}
        ariaLabel="Choose a game"
        options={ORDERED.map((g) => ({ value: g.slug, label: g.mine ? `${g.title} · #${g.rank.toLocaleString()}` : g.title }))}
        value={slug}
        onChange={setSlug}
      />
      {MY_GAMES.slice(0, 4).map((g) => (
        <button key={g.slug} type="button" onClick={() => setSlug(g.slug)}
          className={cn("font-poppins inline-flex items-center gap-1.5 rounded-full py-1 pl-1 pr-3 text-[10px] font-bold uppercase tracking-wide md:text-[11px]", g.slug === slug ? "bg-brand-orange text-black" : "bg-white/[0.07] text-white/60 hover:bg-white/[0.12]")}>
          <span className="size-5 overflow-hidden rounded-full"><DemoModeArt slug={g.slug} className="size-full" sizes="20px" /></span>{g.title}
        </button>
      ))}
    </div>
  );

  return (
    <LeaderboardView
      key={slug}
      mode="ranked"
      onModeChange={() => {}}
      modeTabs={tabs}
      title={game.title}
      subtitle={`${name} table · season 3 · every game has its own`}
      seasonOptions={[{ value: "current", label: "Season 3" }, { value: "s2", label: "Season 2" }]}
      seasonValue="current"
      onSeasonChange={() => {}}
      isArchivedView={false}
      scope={scope}
      view={view}
      countryChoice={ME.country}
      clubChoice={ME.club}
      myCountry={ME.country}
      myClub={ME.club}
      onSelectKind={(kind: BoardKind) => setScope(kind === "global" ? { kind } : kind === "country" ? { kind, country: ME.country } : { kind, club: ME.club })}
      onSelectGroup={() => {}}
      onViewChange={setView}
      pickerKind={null}
      onOpenPicker={() => {}}
      onClosePicker={() => {}}
      pickerStandings={NATIONS}
      standings={scope.kind === "club" ? CLUBS : NATIONS}
      standingsLoading={false}
      entries={boardFor(game)}
      isError={false}
      userEntry={userEntry}
      boardStanding={userEntry ? { rank: game.rank, total: 48210, nextTarget: { username: "Nueve9", rank: game.rank - 1, gap: 14 }, topTenSlot: null, topTenGap: null } : null}
      groupStanding={GROUP_STANDING_COUNTS}
      currentPlayerId={ME.id}
      onEntryClick={() => {}}
      isEventMode={false}
    />
  );
}

/** C: start from an overview of every table you're in, open one to see it in full. */
export function TablesOverview() {
  const name = useRankedName();
  const [slug, setSlug] = useState<string | null>(null);
  if (slug) return <TablesView switcher="back" initialSlug={slug} onBack={() => setSlug(null)} />;
  const unranked = GAMES.filter((g) => !g.tier);
  return (
    <div className="mx-auto max-w-5xl space-y-5 px-4 py-4 font-fun md:py-8">
      <div>
        <h1 className="text-2xl uppercase text-white md:text-4xl" style={poppins}>Tables</h1>
        <p className="mt-1 font-poppins text-[11px] font-bold uppercase tracking-wide text-white/55">Every game has its own {name.toLowerCase()} table · season 3</p>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        {MY_GAMES.map((g) => (
          <button key={g.slug} type="button" onClick={() => setSlug(g.slug)} className="overflow-hidden rounded-[16px] bg-surface-card/40 text-left transition-colors hover:bg-surface-card/60">
            <div className="flex items-center gap-3 p-3">
              <span className="aspect-video w-20 shrink-0 overflow-hidden rounded-lg"><DemoModeArt slug={g.slug} className="size-full" sizes="80px" /></span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-poppins text-[13px] font-semibold uppercase text-white">{g.title}</span>
                <TierChip game={g} />
              </span>
              <span className="text-right">
                <span className="block text-xl leading-none tabular-nums text-brand-yellow" style={poppins}>#{g.rank.toLocaleString()}</span>
                <span className="font-poppins text-[9px] font-bold uppercase tracking-wide text-white/45">you</span>
              </span>
              <ChevronRight className="size-4 shrink-0 text-white/40" />
            </div>
            <div className="px-2 pb-2"><LeaderboardTable entries={boardFor(g).slice(0, 3)} pointsLabel="RP" compact /></div>
          </button>
        ))}
      </div>
      <div>
        <SectionHead title="Other tables" hint="Play 3 matches to get on one" />
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
          {unranked.map((g) => (
            <button key={g.slug} type="button" onClick={() => setSlug(g.slug)} className="flex items-center gap-2 rounded-lg bg-white/[0.05] p-1.5 text-left hover:bg-white/[0.08]">
              <span className="aspect-video w-12 shrink-0 overflow-hidden rounded"><DemoModeArt slug={g.slug} className="size-full" sizes="48px" /></span>
              <span className="line-clamp-2 font-poppins text-[10px] font-bold uppercase leading-tight text-white/75">{g.title}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ───────────── Profile ───────────── */

function StreakCard() {
  return (
    <div className="rounded-[20px] bg-surface-card/40 p-4 backdrop-blur-sm md:p-5">
      <div className="flex items-center gap-3">
        <Flame className="size-10 shrink-0 fill-brand-orange text-brand-orange" />
        <div className="min-w-0 flex-1">
          <div className="text-3xl leading-none text-white" style={poppins}>{STREAK.current}<span className="ml-1.5 text-sm uppercase text-white/70">day streak</span></div>
          <p className="mt-1 font-poppins text-[10px] font-bold uppercase tracking-wide text-white/55 md:text-[11px]">Play any game&apos;s daily to keep it</p>
        </div>
        <div className="text-right">
          <div className="font-poppins text-[10px] font-bold uppercase tracking-wide text-white/55">Best</div>
          <div className="text-2xl leading-none text-brand-yellow" style={poppins}>{STREAK.best}</div>
        </div>
      </div>
      <div className="mt-4 grid grid-cols-14 gap-1" style={{ gridTemplateColumns: "repeat(14, minmax(0, 1fr))" }}>
        {STREAK.lastDays.map((on, i) => (
          <span key={i} className={cn("h-4 rounded-[4px] md:h-5", on ? "bg-brand-orange" : "bg-white/[0.08]", i === STREAK.lastDays.length - 1 && "ring-2 ring-white ring-offset-1 ring-offset-surface-page")} />
        ))}
      </div>
    </div>
  );
}

function ProfileHeader() {
  return (
    <div className="flex items-center gap-3">
      <div className="flex size-16 items-center justify-center rounded-full bg-brand-blue text-xl text-white ring-4 ring-white/10 md:size-20" style={poppins}>NQ</div>
      <div>
        <h1 className="text-2xl uppercase leading-none text-white md:text-4xl" style={poppins}>{ME.username}</h1>
        <p className="mt-1 font-poppins text-[11px] font-bold uppercase tracking-wide text-white/55">Georgia · FC Barcelona · Level 34</p>
      </div>
    </div>
  );
}

/** A: rank shields in a swipe row (the profile's rank frame, one per game). */
export function ProfileShields() {
  const name = useRankedName();
  const open = useOpenGame();
  const ranked = GAMES.filter((g) => g.tier);
  return (
    <div className="mx-auto max-w-5xl space-y-5 px-4 py-4 font-fun md:py-8">
      <ProfileHeader />
      <StreakCard />
      <div>
        <SectionHead title={`My ${name.toLowerCase()}`} hint={`${ranked.length} of ${GAMES.length} games`} right={<span className="font-poppins text-[11px] font-bold uppercase tracking-wide text-brand-yellow">All tables ›</span>} />
        <div className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-1 scrollbar-hide md:grid md:grid-cols-5 md:overflow-visible">
          {ranked.map((g) => (
            <button key={g.slug} type="button" onClick={() => open(g.slug)} className="flex w-[118px] shrink-0 flex-col items-center rounded-[16px] bg-surface-card/40 p-3 text-center md:w-auto">
              <TierShield game={g} size={72} />
              <span className="mt-2 line-clamp-2 font-poppins text-[11px] font-semibold uppercase leading-tight text-white">{g.title}</span>
              <TierChip game={g} className="mt-1 flex-wrap justify-center" />
              <span className="mt-1 font-poppins text-[10px] font-bold uppercase tracking-wide text-white/55">#{g.rank.toLocaleString()} world</span>
            </button>
          ))}
        </div>
      </div>
      <ProfileStatsNote />
    </div>
  );
}

/** B: one table of ranks, like a stats sheet; unranked games listed underneath. */
export function ProfileList() {
  const name = useRankedName();
  const open = useOpenGame();
  const ranked = GAMES.filter((g) => g.tier);
  const unranked = GAMES.filter((g) => !g.tier);
  return (
    <div className="mx-auto max-w-5xl space-y-5 px-4 py-4 font-fun md:py-8">
      <div className="grid gap-4 md:grid-cols-[1fr_1fr] md:items-center">
        <ProfileHeader />
        <StreakCard />
      </div>
      <div className="overflow-hidden rounded-[20px] bg-surface-card/40">
        <div className="flex items-center justify-between px-4 pt-4 md:px-5">
          <h2 className="text-base uppercase text-white md:text-xl" style={poppins}>{name} by game</h2>
          <span className="font-poppins text-[10px] font-bold uppercase tracking-wide text-white/45">Season 3</span>
        </div>
        <div className="mt-2 divide-y divide-white/[0.06]">
          {ranked.map((g) => (
            <button key={g.slug} type="button" onClick={() => open(g.slug)} className="flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-white/[0.03] md:px-5">
              <span className="aspect-video w-16 shrink-0 overflow-hidden rounded-md md:w-20"><DemoModeArt slug={g.slug} className="size-full" sizes="80px" /></span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-poppins text-[12px] font-semibold uppercase text-white md:text-sm">{g.title}</span>
                <TierChip game={g} />
              </span>
              <span className="text-right">
                <span className="block text-base leading-none tabular-nums text-white md:text-lg" style={poppins}>#{g.rank.toLocaleString()}</span>
                <span className="font-poppins text-[9px] font-bold uppercase tracking-wide text-white/45">world</span>
              </span>
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-1.5 px-4 pb-4 pt-3 md:px-5">
          <span className="mr-1 self-center font-poppins text-[10px] font-bold uppercase tracking-wide text-white/45">Not ranked yet</span>
          {unranked.slice(0, 8).map((g) => <span key={g.slug} className="rounded-full bg-white/[0.06] px-2.5 py-1 font-poppins text-[10px] font-bold uppercase tracking-wide text-white/60">{g.title}</span>)}
          <span className="rounded-full bg-white/[0.06] px-2.5 py-1 font-poppins text-[10px] font-bold uppercase tracking-wide text-white/40">+{unranked.length - 8}</span>
        </div>
      </div>
      <ProfileStatsNote />
    </div>
  );
}

/** C: everything in the header — streak next to the name, a badge per ranked game; best rank as the feature. */
export function ProfileBadges() {
  const name = useRankedName();
  const open = useOpenGame();
  const ranked = GAMES.filter((g) => g.tier).sort((a, b) => a.rank - b.rank);
  const best = ranked[0];
  const month = Array.from({ length: 35 }, (_, i) => (i < 12 ? (i * 7) % 5 !== 0 : true) && i !== 30);
  return (
    <div className="mx-auto max-w-5xl space-y-5 px-4 py-4 font-fun md:py-8">
      <div className="rounded-[20px] bg-surface-card/40 p-4 md:p-6">
        <div className="flex items-center gap-3">
          <div className="flex size-16 items-center justify-center rounded-full bg-brand-blue text-xl text-white ring-4 ring-white/10 md:size-20" style={poppins}>NQ</div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl uppercase leading-none text-white md:text-4xl" style={poppins}>{ME.username}</h1>
              <span className="inline-flex items-center gap-1 rounded-full bg-brand-orange/15 px-2.5 py-1 text-sm text-brand-orange" style={poppins}><Flame className="size-4 fill-brand-orange" />{STREAK.current}</span>
            </div>
            <p className="mt-1 font-poppins text-[11px] font-bold uppercase tracking-wide text-white/55">Georgia · FC Barcelona · Level 34</p>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {ranked.map((g) => {
            const { Icon, color } = tierConfig[g.tier!];
            return (
              <button key={g.slug} type="button" onClick={() => open(g.slug)} title={`${g.title} · ${g.tier}`} className="relative">
                <span className="block size-11 overflow-hidden rounded-[12px] bg-surface-play-card p-1 ring-1 ring-white/10 md:size-12"><DemoModeArt slug={g.slug} className="size-full" sizes="48px" /></span>
                <span className="absolute -bottom-1 -right-1 flex size-5 items-center justify-center rounded-full bg-black ring-2 ring-surface-page"><Icon weight="fill" className={cn("size-3", color)} /></span>
              </button>
            );
          })}
          <span className="ml-1 font-poppins text-[10px] font-bold uppercase tracking-wide text-white/45">{ranked.length} {name.toLowerCase()} games</span>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <button type="button" onClick={() => open(best.slug)} className="relative overflow-hidden rounded-[20px] p-4 text-left md:p-5" style={{ backgroundColor: "#0F1F26" }}>
          <div className="flex items-center gap-4">
            <TierShield game={best} size={70} />
            <div className="min-w-0">
              <div className="font-poppins text-[10px] font-black uppercase tracking-[0.14em] text-brand-yellow">Best {name.toLowerCase()}</div>
              <div className="mt-1 truncate text-xl uppercase leading-none text-white md:text-2xl" style={poppins}>{best.title}</div>
              <div className="mt-1.5"><TierChip game={best} /></div>
              <div className="mt-2 text-3xl leading-none tabular-nums text-white" style={poppins}>#{best.rank}<span className="ml-1.5 text-xs uppercase text-white/55">world</span></div>
            </div>
          </div>
        </button>
        <div className="rounded-[20px] bg-surface-card/40 p-4 md:p-5">
          <div className="flex items-center justify-between">
            <span className="text-base uppercase text-white" style={poppins}>November</span>
            <span className="font-poppins text-[10px] font-bold uppercase tracking-wide text-white/55">Best streak {STREAK.best}</span>
          </div>
          <div className="mt-3 grid grid-cols-7 gap-1">
            {month.map((on, i) => <span key={i} className={cn("h-6 rounded-[4px] md:h-7", i > 12 ? "bg-white/[0.04]" : on ? "bg-brand-orange" : "bg-white/[0.08]", i === 12 && "ring-2 ring-white")} />)}
          </div>
        </div>
      </div>

      <div className="space-y-1.5">
        {ranked.slice(1).map((g) => (
          <button key={g.slug} type="button" onClick={() => open(g.slug)} className="flex w-full items-center gap-3 rounded-xl bg-white/[0.04] p-2 pr-3 text-left hover:bg-white/[0.07]">
            <span className="aspect-video w-14 shrink-0 overflow-hidden rounded-md"><DemoModeArt slug={g.slug} className="size-full" sizes="56px" /></span>
            <span className="min-w-0 flex-1 truncate font-poppins text-[12px] font-semibold uppercase text-white">{g.title}</span>
            <TierChip game={g} />
            <span className="w-16 text-right text-sm tabular-nums text-white" style={poppins}>#{g.rank.toLocaleString()}</span>
          </button>
        ))}
      </div>
      <ProfileStatsNote />
    </div>
  );
}

function ProfileStatsNote() {
  return (
    <p className="rounded-[12px] border border-dashed border-white/15 px-4 py-3 font-poppins text-[11px] uppercase tracking-wide text-white/45">
      The rest of today&apos;s profile stays as it is below this (rank card, win/draw/loss, recent matches, trophies).
    </p>
  );
}
