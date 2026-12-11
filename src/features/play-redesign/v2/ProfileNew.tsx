"use client";

import { ChevronRight, Flame, Pencil } from "lucide-react";

import { CountryFlag } from "@/components/CountryFlag";
import { RankFrameCard } from "@/features/profile/components/RankFrameCard";
import { ME } from "@/features/leaderboard/preview/fixtures";
import { cn } from "@/lib/utils";
import { tierConfig, type TierName } from "@/utils/tierVisuals";
import { GAMES, GAME_BY_SLUG, STREAK, type ProtoGame } from "../fixtures";
import { nextTierOf, poppins, useOpenGame } from "../parts";
import { ArtPanel } from "./ArtPanel";
import { BadgesSection, TitleChip } from "./Badges";
import { PROTO_AVATAR } from "./CurrentProfile";

/* ───────────── sample data (invented) ───────────── */

const LADDER: TierName[] = ["Academy", "Youth Prospect", "Reserve", "Bench", "Rotation", "Starting11", "Key Player", "Captain", "World-Class", "Legend", "GOAT"];
const tierIndex = (t: TierName) => LADDER.indexOf(t);
const tierLabel = (t: TierName) => (t === "Starting11" ? "Starting XI" : t);

const RANKED = GAMES.filter((g) => g.tier).sort((a, b) => tierIndex(b.tier!) - tierIndex(a.tier!) || a.rank - b.rank);
const BEST = RANKED[0];
const UNRANKED = GAMES.length - RANKED.length;

const SEASON = {
  name: "Season 3", endsIn: "12 days", played: 64, w: 38, d: 6, l: 20,
  peak: { tier: "Key Player" as TierName, slug: "football-draft" },
  past: [
    { name: "Season 2", tier: "Starting11" as TierName, slug: "match" },
    { name: "Season 1", tier: "Rotation" as TierName, slug: "match" },
  ],
};

const STATS = [
  { label: "Matches", value: "412" },
  { label: "Win rate", value: "56%" },
  { label: "Correct", value: "76%" },
  { label: "Best streak", value: `${STREAK.best}` },
];

type Result = "W" | "D" | "L";
const RECENT: { r: Result; slug: string; vs: string; score: string; rp: number; when: string }[] = [
  { r: "W", slug: "football-draft", vs: "TIKI_TAKA7", score: "3 – 1", rp: 21, when: "2h" },
  { r: "W", slug: "match", vs: "KOWAL_09", score: "5 – 4", rp: 18, when: "3h" },
  { r: "L", slug: "football-darts-501", vs: "OKAFOR", score: "0 – 1", rp: -14, when: "5h" },
  { r: "W", slug: "mini-football-grid", vs: "PETRESCU", score: "2 – 1", rp: 16, when: "Yesterday" },
  { r: "D", slug: "match", vs: "HADDAD_10", score: "4 – 4", rp: 2, when: "Yesterday" },
  { r: "W", slug: "conexiones-futboleras", vs: "SØRBY", score: "4 – 2", rp: 12, when: "2 days" },
];
const FORM = RECENT.map((m) => m.r);

/* ───────────── shared pieces ───────────── */

const card = "rounded-[16px] bg-surface-play-card";
const RESULT_COLOR: Record<Result, string> = { W: "bg-brand-green", D: "bg-white/30", L: "bg-brand-red" };

function Label({ children, right }: { children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <div className="mb-2.5 flex items-baseline justify-between gap-3">
      <h2 className="text-[15px] uppercase text-white md:text-base" style={poppins}>{children}</h2>
      {right}
    </div>
  );
}

function SeeAll({ children = "See all" }: { children?: React.ReactNode }) {
  return <button type="button" className="inline-flex items-center font-poppins text-[11px] font-bold uppercase tracking-wide text-white/50 hover:text-white">{children}<ChevronRight className="size-3.5" /></button>;
}

function Thumb({ slug, className }: { slug: string; className?: string }) {
  return <ArtPanel slug={slug} className={cn("shrink-0 rounded-[10px]", className)} artClassName="size-[78%]" sizes="64px" />;
}

function Tier({ tier, className, size = "size-4" }: { tier: TierName; className?: string; size?: string }) {
  const { Icon, color } = tierConfig[tier];
  return (
    <span className={cn("inline-flex items-center gap-1.5 font-poppins text-[11px] font-bold uppercase tracking-wide text-white", className)}>
      <Icon weight="fill" className={cn(size, color)} />{tierLabel(tier)}
    </span>
  );
}

function progressOf(g: ProtoGame) {
  const floor = g.nextRp - 300;
  return Math.max(0, Math.min(100, Math.round(((g.rp - floor) / 300) * 100)));
}

function Progress({ pct, className }: { pct: number; className?: string }) {
  return <div className={cn("h-1.5 overflow-hidden rounded-full bg-white/10", className)}><div className="h-full rounded-full bg-brand-yellow" style={{ width: `${pct}%` }} /></div>;
}

function FormDots({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex gap-1", className)} aria-label={`Last ${FORM.length}: ${FORM.join(" ")}`}>
      {FORM.map((r, i) => <span key={i} className={cn("flex size-5 items-center justify-center rounded-[5px] font-poppins text-[10px] font-black text-white", RESULT_COLOR[r])}>{r}</span>)}
    </span>
  );
}

function WdlBar() {
  const { w, d, l, played } = SEASON;
  return (
    <div>
      <div className="flex h-2 overflow-hidden rounded-full">
        <span className="bg-brand-green" style={{ width: `${(w / played) * 100}%` }} />
        <span className="bg-white/30" style={{ width: `${(d / played) * 100}%` }} />
        <span className="bg-brand-red" style={{ width: `${(l / played) * 100}%` }} />
      </div>
      <div className="mt-1.5 flex justify-between font-poppins text-[11px] font-bold uppercase tracking-wide">
        <span className="text-brand-green-light">{w} W</span><span className="text-white/55">{d} D</span><span className="text-brand-red-light">{l} L</span>
      </div>
    </div>
  );
}

function Sparkline({ slug, className }: { slug: string; className?: string }) {
  const seed = [...slug].reduce((a, c) => a + c.charCodeAt(0), 0);
  const pts = Array.from({ length: 12 }, (_, i) => 20 + i * 2.6 + Math.sin(seed + i * 1.7) * 6);
  const min = Math.min(...pts), max = Math.max(...pts);
  const d = pts.map((p, i) => `${(i / 11) * 100},${28 - ((p - min) / (max - min || 1)) * 24}`).join(" ");
  return (
    <svg viewBox="0 0 100 30" preserveAspectRatio="none" className={cn("h-7 w-full", className)} aria-hidden>
      <polyline points={d} fill="none" stroke="#38B60E" strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
    </svg>
  );
}

function Avatar({ className, caption = "Best rank" }: { className?: string; caption?: string }) {
  return (
    <RankFrameCard tier={BEST.tier!} caption={caption} tierLabel={tierLabel(BEST.tier!)} rpLabel={`${BEST.rp}RP`} customization={PROTO_AVATAR}
      className={cn("shrink-0", className)} sizes="(min-width: 768px) 160px, 112px" />
  );
}

function NameBlock({ center = false }: { center?: boolean }) {
  return (
    <div className={cn("min-w-0", center && "text-center")}>
      <div className={cn("flex items-center gap-2", center && "justify-center")}>
        <h1 className="truncate text-[26px] uppercase leading-none text-white md:text-[40px]" style={poppins}>{ME.username}</h1>
        <button type="button" aria-label="Edit profile" className="flex size-8 shrink-0 items-center justify-center rounded-full bg-white/[0.07] text-white/60 hover:text-white"><Pencil className="size-3.5" /></button>
      </div>
      <div className={cn("mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 font-poppins text-[12px] font-semibold text-white/60", center && "justify-center")}>
        <span className="inline-flex items-center gap-1.5"><CountryFlag code={ME.country} className="h-3 w-[18px] rounded-[2px]" />Georgia</span>
        <span>FC Barcelona</span>
        <span>Level 34</span>
      </div>
      <TitleChip className="mt-2" />
    </div>
  );
}

function BestLine({ center = false }: { center?: boolean }) {
  const open = useOpenGame();
  return (
    <button type="button" onClick={() => open(BEST.slug)} className={cn("mt-3 inline-flex max-w-full items-center gap-2.5 rounded-full bg-white/[0.07] py-1.5 pl-1.5 pr-3.5 text-left transition-colors hover:bg-white/[0.11]", center && "mx-auto")}>
      <Thumb slug={BEST.slug} className="size-7 rounded-full" />
      <span className="min-w-0 truncate font-poppins text-[12px] font-bold uppercase tracking-wide text-white">
        <Tier tier={BEST.tier!} size="size-3.5" /> <span className="text-white/45">in</span> {BEST.title}
      </span>
      <span className="shrink-0 font-poppins text-[12px] font-black text-brand-yellow">#{BEST.rank}</span>
    </button>
  );
}

function RankRow({ game }: { game: ProtoGame }) {
  const open = useOpenGame();
  const next = nextTierOf(game.tier!);
  return (
    <button type="button" onClick={() => open(game.slug)} className="flex w-full items-center gap-3 rounded-[12px] px-2 py-2.5 text-left transition-colors hover:bg-white/[0.04] md:gap-4 md:px-3">
      <Thumb slug={game.slug} className="size-12 md:size-14" />
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-2">
          <span className="truncate font-poppins text-[13px] font-bold uppercase text-white md:text-[14px]">{game.title}</span>
          <span className="shrink-0 font-poppins text-[12px] font-black tabular-nums text-white">#{game.rank.toLocaleString()}</span>
        </div>
        <div className="mt-1 flex items-center justify-between gap-2">
          <Tier tier={game.tier!} className="text-[10px] text-white/80" size="size-3.5" />
          <span className="shrink-0 font-poppins text-[10px] font-bold uppercase tracking-wide text-white/45 tabular-nums">{game.rp.toLocaleString()} RP</span>
        </div>
        <Progress pct={progressOf(game)} className="mt-1.5" />
        {next && <div className="mt-1 hidden font-poppins text-[10px] font-semibold text-white/40 md:block">{game.nextRp - game.rp} RP to {next}</div>}
      </div>
    </button>
  );
}

function UnrankedRow() {
  return (
    <button type="button" className="flex w-full items-center justify-between rounded-[12px] border border-dashed border-white/12 px-3 py-3 text-left font-poppins text-[12px] font-semibold text-white/55 hover:border-white/25 hover:text-white">
      <span>{UNRANKED} more games · play 3 matches in one to get its rank</span><ChevronRight className="size-4 shrink-0" />
    </button>
  );
}

function RecentRow({ m }: { m: (typeof RECENT)[number] }) {
  const game = GAME_BY_SLUG.get(m.slug)!;
  return (
    <div className="relative flex items-center gap-3 overflow-hidden rounded-[12px] bg-white/[0.035] py-2.5 pl-4 pr-3">
      <span className={cn("absolute inset-y-0 left-0 w-1", RESULT_COLOR[m.r])} />
      <Thumb slug={m.slug} className="size-9 rounded-[8px]" />
      <div className="min-w-0 flex-1">
        <div className="truncate font-poppins text-[12px] font-bold uppercase text-white">vs {m.vs}</div>
        <div className="truncate font-poppins text-[10px] font-semibold uppercase tracking-wide text-white/45">{game.title} · {m.when}</div>
      </div>
      <span className="shrink-0 text-[15px] tabular-nums text-white" style={poppins}>{m.score}</span>
      <span className={cn("w-11 shrink-0 text-right font-poppins text-[12px] font-black tabular-nums", m.rp > 0 ? "text-brand-green-light" : m.rp < 0 ? "text-brand-red-light" : "text-white/50")}>{m.rp > 0 ? `+${m.rp}` : m.rp}</span>
    </div>
  );
}

function StreakCard({ className }: { className?: string }) {
  return (
    <div className={cn(card, "p-4", className)}>
      <div className="flex items-center gap-3">
        <span className="flex size-11 items-center justify-center rounded-full bg-brand-orange/15"><Flame className="size-6 fill-brand-orange text-brand-orange" /></span>
        <div>
          <div className="text-[22px] leading-none text-white" style={poppins}>{STREAK.current} days</div>
          <div className="mt-1 font-poppins text-[10px] font-bold uppercase tracking-wide text-white/45">Daily streak · best {STREAK.best}</div>
        </div>
      </div>
      <div className="mt-3 grid grid-cols-[repeat(14,minmax(0,1fr))] gap-1">
        {STREAK.lastDays.map((on, i) => <span key={i} className={cn("h-5 rounded-[4px]", on ? "bg-brand-orange" : "bg-white/[0.08]", i === STREAK.lastDays.length - 1 && "ring-2 ring-white/80")} />)}
      </div>
    </div>
  );
}

function StatGrid({ className, cols = "grid-cols-2" }: { className?: string; cols?: string }) {
  return (
    <div className={cn("grid gap-2", cols, className)}>
      {STATS.map((s) => (
        <div key={s.label} className="rounded-[12px] bg-white/[0.04] px-3 py-2.5">
          <div className="text-[20px] leading-none tabular-nums text-white" style={poppins}>{s.value}</div>
          <div className="mt-1 font-poppins text-[10px] font-bold uppercase tracking-wide text-white/45">{s.label}</div>
        </div>
      ))}
    </div>
  );
}

function SeasonCard({ className }: { className?: string }) {
  return (
    <div className={cn(card, "p-4", className)}>
      <div className="flex items-baseline justify-between">
        <span className="text-[15px] uppercase text-white" style={poppins}>{SEASON.name}</span>
        <span className="font-poppins text-[10px] font-bold uppercase tracking-wide text-brand-yellow">Ends in {SEASON.endsIn}</span>
      </div>
      <div className="mt-3 flex items-center justify-between gap-3">
        <div>
          <div className="font-poppins text-[10px] font-bold uppercase tracking-wide text-white/45">Peak rank</div>
          <Tier tier={SEASON.peak.tier} className="mt-1 text-[13px]" />
        </div>
        <div className="text-right">
          <div className="font-poppins text-[10px] font-bold uppercase tracking-wide text-white/45">Played</div>
          <div className="mt-0.5 text-[18px] leading-none text-white" style={poppins}>{SEASON.played}</div>
        </div>
      </div>
      <div className="mt-3"><WdlBar /></div>
    </div>
  );
}

/* ───────────── A · Ranks list (chess.com) ───────────── */

function ProfileA({ onBadges }: { onBadges: () => void }) {
  return (
    <div className="mx-auto max-w-6xl px-4 pt-3 md:px-6 lg:pt-8">
      <div className="flex items-center gap-4 md:gap-7">
        <Avatar className="w-[104px] md:w-[150px]" />
        <div className="min-w-0 flex-1">
          <NameBlock />
          <div className="hidden md:block"><BestLine /></div>
        </div>
      </div>
      <div className="md:hidden"><BestLine /></div>

      <div className="mt-6 grid gap-6 lg:mt-8 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-8">
        <div className="space-y-6">
          <SeasonCard className="lg:hidden" />
          <section>
            <Label right={<span className="font-poppins text-[11px] font-bold uppercase tracking-wide text-white/40">{RANKED.length} ranked</span>}>My ranks</Label>
            <div className={cn(card, "p-1.5 md:p-2")}>
              {RANKED.map((g) => <RankRow key={g.slug} game={g} />)}
              <div className="p-1.5"><UnrankedRow /></div>
            </div>
          </section>
          <StreakCard className="lg:hidden" />
          <BadgesSection onAll={onBadges} className="lg:hidden" />
          <section>
            <Label right={<FormDots />}>Recent matches</Label>
            <div className="space-y-1.5">{RECENT.slice(0, 5).map((m, i) => <RecentRow key={i} m={m} />)}</div>
            <div className="mt-2 text-center"><SeeAll>All matches</SeeAll></div>
          </section>
        </div>
        <aside className="space-y-4 lg:pt-[34px]">
          <SeasonCard className="hidden lg:block" />
          <StreakCard className="hidden lg:block" />
          <section>
            <Label>Stats</Label>
            <StatGrid />
          </section>
          <BadgesSection onAll={onBadges} className="hidden lg:block" />
        </aside>
      </div>
    </div>
  );
}

/* ───────────── B · Season card (Valorant / FotMob) ───────────── */

function ProfileB({ onBadges }: { onBadges: () => void }) {
  const open = useOpenGame();
  return (
    <div className="mx-auto max-w-6xl px-4 pt-3 md:px-6 lg:pt-8">
      <div className="relative overflow-hidden rounded-[22px] p-4 md:p-7" style={{ backgroundImage: "linear-gradient(to bottom right, hsl(var(--brand-blue)), #1238c9, #0b1f6e)" }}>
        <div className="pointer-events-none absolute -right-16 -top-16 size-72 rounded-full border-[28px] border-white/[0.06]" aria-hidden />
        <div className="relative flex items-center gap-4 md:gap-7">
          <Avatar className="w-[100px] md:w-[150px]" />
          <div className="min-w-0 flex-1">
            <NameBlock />
            <div className="mt-3 inline-flex items-center gap-2 rounded-full bg-black/25 py-1 pl-1 pr-3">
              <span className="flex size-6 items-center justify-center rounded-full bg-brand-orange"><Flame className="size-3.5 fill-white text-white" /></span>
              <span className="font-poppins text-[11px] font-bold uppercase tracking-wide text-white">{STREAK.current}-day streak</span>
            </div>
          </div>
        </div>
        <div className="relative mt-5 grid grid-cols-4 gap-2 border-t border-white/15 pt-4">
          {STATS.map((s) => (
            <div key={s.label} className="min-w-0 text-center">
              <div className="text-[18px] leading-none tabular-nums text-white md:text-[26px]" style={poppins}>{s.value}</div>
              <div className="mt-1 truncate font-poppins text-[9px] font-bold uppercase tracking-wide text-white/60 md:text-[11px]">{s.label}</div>
            </div>
          ))}
        </div>
      </div>

      <section className="mt-6 md:mt-8">
        <Label right={<span className="font-poppins text-[11px] font-bold uppercase tracking-wide text-brand-yellow">Ends in {SEASON.endsIn}</span>}>{SEASON.name}</Label>
        <div className={cn(card, "grid gap-4 p-4 md:grid-cols-[1.2fr_1fr_1fr] md:items-center md:gap-6 md:p-5")}>
          <div className="flex items-center gap-3">
            <Thumb slug={SEASON.peak.slug} className="size-14" />
            <div className="min-w-0">
              <div className="font-poppins text-[10px] font-bold uppercase tracking-wide text-white/45">Season peak</div>
              <Tier tier={SEASON.peak.tier} className="mt-1 text-[14px]" size="size-5" />
              <div className="mt-0.5 truncate font-poppins text-[11px] font-semibold text-white/50">{GAME_BY_SLUG.get(SEASON.peak.slug)?.title}</div>
            </div>
          </div>
          <div>
            <div className="mb-1.5 font-poppins text-[10px] font-bold uppercase tracking-wide text-white/45">{SEASON.played} matches</div>
            <WdlBar />
          </div>
          <div className="flex gap-2 md:justify-end">
            {SEASON.past.map((p) => (
              <div key={p.name} className="flex-1 rounded-[10px] bg-white/[0.04] px-3 py-2 md:flex-none">
                <div className="font-poppins text-[9px] font-bold uppercase tracking-wide text-white/40">{p.name}</div>
                <Tier tier={p.tier} className="mt-0.5 text-[10px]" size="size-3.5" />
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mt-6 md:mt-8">
        <Label right={<span className="font-poppins text-[11px] font-bold uppercase tracking-wide text-white/40">{RANKED.length} of {GAMES.length} games</span>}>My ranks</Label>
        <div className="grid grid-cols-2 gap-2.5 md:grid-cols-3 md:gap-3 xl:grid-cols-5">
          {RANKED.map((g) => (
            <button key={g.slug} type="button" onClick={() => open(g.slug)} className={cn(card, "flex min-w-0 flex-col p-3 text-left transition-colors hover:bg-surface-play-card-hover")}>
              <div className="flex items-center gap-2">
                <Thumb slug={g.slug} className="size-9 rounded-[8px]" />
                <span className="line-clamp-2 min-w-0 font-poppins text-[11px] font-bold uppercase leading-tight text-white">{g.title}</span>
              </div>
              <Tier tier={g.tier!} className="mt-3 text-[11px]" />
              <div className="mt-1 flex items-baseline justify-between">
                <span className="text-[20px] leading-none tabular-nums text-white" style={poppins}>{g.rp.toLocaleString()}</span>
                <span className="font-poppins text-[11px] font-black tabular-nums text-white/55">#{g.rank.toLocaleString()}</span>
              </div>
              <Sparkline slug={g.slug} className="mt-2" />
            </button>
          ))}
        </div>
        <div className="mt-2.5"><UnrankedRow /></div>
      </section>

      <BadgesSection onAll={onBadges} className="mt-6 md:mt-8" />

      <section className="mt-6 md:mt-8">
        <Label right={<SeeAll>All matches</SeeAll>}>Recent matches</Label>
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 scrollbar-hide md:mx-0 md:grid md:grid-cols-6 md:px-0">
          {RECENT.map((m, i) => {
            const g = GAME_BY_SLUG.get(m.slug)!;
            return (
              <div key={i} className={cn(card, "relative w-[132px] shrink-0 overflow-hidden p-3 md:w-auto")}>
                <span className={cn("absolute inset-x-0 bottom-0 h-1", RESULT_COLOR[m.r])} />
                <div className="flex items-center justify-between font-poppins text-[9px] font-bold uppercase tracking-wide text-white/45"><span>{m.when}</span><span className={m.rp > 0 ? "text-brand-green-light" : m.rp < 0 ? "text-brand-red-light" : ""}>{m.rp > 0 ? `+${m.rp}` : m.rp} RP</span></div>
                <div className="mt-1.5 text-[22px] leading-none tabular-nums text-white" style={poppins}>{m.score}</div>
                <div className="mt-1.5 truncate font-poppins text-[10px] font-bold uppercase text-white/70">vs {m.vs}</div>
                <div className="truncate font-poppins text-[9px] font-semibold uppercase text-white/40">{g.title}</div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

/* ───────────── C · Minimal (one column) ───────────── */

function ProfileC({ onBadges }: { onBadges: () => void }) {
  const open = useOpenGame();
  return (
    <div className="mx-auto max-w-xl px-4 pt-4 md:pt-10">
      <div className="flex flex-col items-center">
        <Avatar className="w-[128px] md:w-[150px]" />
        <div className="mt-4 w-full"><NameBlock center /></div>
        <BestLine center />
      </div>

      <div className="mt-6 grid grid-cols-3 divide-x divide-white/10 rounded-[16px] bg-surface-play-card py-3">
        {[
          { v: <span className="inline-flex items-center gap-1"><Flame className="size-5 fill-brand-orange text-brand-orange" />{STREAK.current}</span>, l: "Day streak" },
          { v: "412", l: "Matches" },
          { v: "56%", l: "Win rate" },
        ].map((s) => (
          <div key={s.l} className="text-center">
            <div className="text-[20px] leading-none text-white" style={poppins}>{s.v}</div>
            <div className="mt-1 font-poppins text-[10px] font-bold uppercase tracking-wide text-white/45">{s.l}</div>
          </div>
        ))}
      </div>

      <section className="mt-7">
        <Label right={<span className="font-poppins text-[10px] font-bold uppercase tracking-wide text-brand-yellow">{SEASON.name} · {SEASON.endsIn} left</span>}>My ranks</Label>
        <div className="divide-y divide-white/[0.06]">
          {RANKED.map((g) => (
            <button key={g.slug} type="button" onClick={() => open(g.slug)} className="flex w-full items-center gap-3 py-2.5 text-left">
              <Thumb slug={g.slug} className="size-10 rounded-[9px]" />
              <span className="min-w-0 flex-1 truncate font-poppins text-[13px] font-bold uppercase text-white">{g.title}</span>
              <Tier tier={g.tier!} className="hidden text-[10px] text-white/80 sm:inline-flex" size="size-3.5" />
              <span className="sm:hidden">{(() => { const { Icon, color } = tierConfig[g.tier!]; return <Icon weight="fill" className={cn("size-4", color)} />; })()}</span>
              <span className="w-14 shrink-0 text-right font-poppins text-[12px] font-black tabular-nums text-white">#{g.rank.toLocaleString()}</span>
              <ChevronRight className="size-4 shrink-0 text-white/30" />
            </button>
          ))}
        </div>
        <p className="mt-2 font-poppins text-[11px] font-semibold text-white/40">{UNRANKED} more games not ranked yet.</p>
      </section>

      <section className="mt-7">
        <Label right={<FormDots />}>Recent</Label>
        <div className="divide-y divide-white/[0.06]">
          {RECENT.slice(0, 5).map((m, i) => {
            const g = GAME_BY_SLUG.get(m.slug)!;
            return (
              <div key={i} className="flex items-center gap-3 py-2.5">
                <span className={cn("flex size-6 shrink-0 items-center justify-center rounded-[6px] font-poppins text-[11px] font-black text-white", RESULT_COLOR[m.r])}>{m.r}</span>
                <div className="min-w-0 flex-1">
                  <div className="truncate font-poppins text-[12px] font-bold uppercase text-white">vs {m.vs}</div>
                  <div className="truncate font-poppins text-[10px] font-semibold uppercase text-white/40">{g.title} · {m.when}</div>
                </div>
                <span className="text-[14px] tabular-nums text-white" style={poppins}>{m.score}</span>
                <span className={cn("w-10 text-right font-poppins text-[12px] font-black tabular-nums", m.rp > 0 ? "text-brand-green-light" : m.rp < 0 ? "text-brand-red-light" : "text-white/50")}>{m.rp > 0 ? `+${m.rp}` : m.rp}</span>
              </div>
            );
          })}
        </div>
        <div className="mt-3 flex justify-center gap-5"><SeeAll>All matches</SeeAll><SeeAll>All stats</SeeAll></div>
      </section>

      <BadgesSection onAll={onBadges} className="mt-7" />
    </div>
  );
}

/* ───────────── switcher ───────────── */

export const PROFILE_VERSIONS = [
  { id: "a", label: "A · Ranks list" },
  { id: "b", label: "B · Season card" },
  { id: "c", label: "C · Minimal" },
  { id: "now", label: "Today" },
] as const;

export function ProfileNew({ version, onBadges }: { version: string; onBadges: () => void }) {
  if (version === "b") return <ProfileB onBadges={onBadges} />;
  if (version === "c") return <ProfileC onBadges={onBadges} />;
  return <ProfileA onBadges={onBadges} />;
}
