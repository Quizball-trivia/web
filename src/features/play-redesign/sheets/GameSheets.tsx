"use client";

import Image from "next/image";
import { ChevronRight, Dumbbell, Flame, Play, Swords, Trophy, Users, Wifi, X } from "lucide-react";

import { CoinIcon } from "@/features/store/components/CoinIcon";
import { cn } from "@/lib/utils";
import { tierConfig, type TierName } from "@/utils/tierVisuals";
import { ArtPanel } from "../v2/ArtPanel";
import { SnippetStage } from "../v2/Snippets";

/* Prototype: four directions for the game dialog (sample data, invented players). */

const poppins = { fontFamily: "'Poppins', sans-serif", fontWeight: 700 } as const;

export interface SheetGame {
  slug: string;
  title: string;
  kind: string;
  kindColor: string;
  blurb: string;
  playing: number;
  rank: { tier: TierName; rp: number; next: number; nextTier: string; world: number } | null;
  daily: { coins: number; done: boolean } | null;
  helplines?: { name: string; coins: number }[];
  rules: string[];
}

export const SHEET_GAMES: Record<string, SheetGame> = {
  match: {
    slug: "match", title: "Quiz Match", kind: "Quick quiz", kindColor: "#FF9600",
    blurb: "Live 1v1 football quiz. Pick your categories, win the ball, score in the zones and finish with penalties.",
    playing: 1284,
    rank: { tier: "Rotation", rp: 1520, next: 1650, nextTier: "Starting XI", world: 1903 },
    daily: null,
    helplines: [{ name: "50/50", coins: 100 }, { name: "Swap", coins: 100 }, { name: "Fog", coins: 150 }],
    rules: ["10 rounds, 5 attacks each", "Answer right to win the ball and move up the pitch", "Level after 10? Penalties decide it"],
  },
  tenable: {
    slug: "tenable", title: "Football Tenable", kind: "Lists & grids", kindColor: "#E04242",
    blurb: "One hidden top 10. Name who is on it before the tower beats you.",
    playing: 530,
    rank: null,
    daily: { coins: 20, done: false },
    rules: ["A hidden top 10 list", "Name players on it, 3 lives", "Higher on the list = more points"],
  },
};

const TABLE = [["MARCO_10", 2841], ["TIKI_TAKA7", 2782], ["KOWAL_09", 2723], ["OKAFOR", 2690], ["PETRESCU", 2655]] as const;

function TierChip({ tier, className }: { tier: TierName; className?: string }) {
  const { Icon, color } = tierConfig[tier];
  return <span className={cn("inline-flex items-center gap-1 font-poppins text-[11px] font-bold uppercase", className)}><Icon weight="fill" className={cn("size-4", color)} />{tier === "Starting11" ? "Starting XI" : tier}</span>;
}

function RankStrip({ game, dark = true }: { game: SheetGame; dark?: boolean }) {
  if (!game.rank) {
    return (
      <div className={cn("rounded-[12px] px-3 py-2.5 font-poppins text-[12px] font-semibold", dark ? "bg-white/[0.06] text-white/70" : "bg-black/20 text-white")}>
        Play 3 ranked matches to get your rank in this game.
      </div>
    );
  }
  const { rp, next, nextTier, world, tier } = game.rank;
  const pct = Math.round(((rp - (next - 300)) / 300) * 100);
  return (
    <div className={cn("rounded-[12px] px-3 py-2.5", dark ? "bg-white/[0.06]" : "bg-black/20")}>
      <div className="flex items-center justify-between gap-2">
        <TierChip tier={tier} className="text-white" />
        <span className="font-poppins text-[11px] font-black tabular-nums text-white">#{world.toLocaleString()} <span className="text-white/50">world</span></span>
      </div>
      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-brand-yellow" style={{ width: `${pct}%` }} /></div>
      <div className="mt-1 flex justify-between font-poppins text-[10px] font-bold uppercase tracking-wide text-white/55">
        <span className="tabular-nums">{rp.toLocaleString()} RP</span><span>{next - rp} RP to {nextTier}</span>
      </div>
    </div>
  );
}

function Primary({ children, className }: { children: React.ReactNode; className?: string }) {
  return <button type="button" className={cn("flex h-12 w-full items-center justify-center gap-2 rounded-[12px] bg-brand-yellow text-[15px] uppercase tracking-wide text-black", className)} style={poppins}>{children}</button>;
}

function Secondary({ icon: Icon, children }: { icon: typeof Play; children: React.ReactNode }) {
  return <button type="button" className="flex h-11 flex-1 items-center justify-center gap-1.5 rounded-[12px] bg-white/[0.08] text-[12px] uppercase tracking-wide text-white" style={poppins}><Icon className="size-4" />{children}</button>;
}

function Close({ className }: { className?: string }) {
  return <button type="button" aria-label="Close" className={cn("flex size-9 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-sm", className)}><X className="size-4" /></button>;
}

function Playing({ n }: { n: number }) {
  return <span className="inline-flex items-center gap-1 font-poppins text-[10px] font-bold uppercase tracking-wide text-white/60"><Wifi className="size-3 text-brand-green-light" />{n.toLocaleString()} playing</span>;
}

/* A · Clean card: art on top, your rank, one big button. */
export function SheetA({ game }: { game: SheetGame }) {
  return (
    <div className="relative w-full overflow-hidden rounded-[22px] bg-surface-play-card ring-1 ring-white/10">
      <ArtPanel slug={game.slug} className="aspect-[16/8] w-full" artClassName="size-[62%]" sizes="440px" />
      <Close className="absolute right-3 top-3" />
      <div className="p-5">
        <div className="flex items-center justify-between"><span className="font-poppins text-[10px] font-black uppercase tracking-[0.14em]" style={{ color: game.kindColor }}>{game.kind}</span><Playing n={game.playing} /></div>
        <h2 className="mt-1 text-[28px] uppercase leading-none text-white" style={poppins}>{game.title}</h2>
        <p className="mt-2 font-poppins text-[13px] leading-snug text-white/65">{game.blurb}</p>
        <div className="mt-4"><RankStrip game={game} /></div>
        <Primary className="mt-4"><Swords className="size-5" />Find opponent</Primary>
        <div className="mt-2 flex gap-2">
          <Secondary icon={Dumbbell}>Training</Secondary>
          <Secondary icon={Users}>Play a friend</Secondary>
        </div>
        {game.daily && (
          <button type="button" className="mt-2 flex h-11 w-full items-center justify-between rounded-[12px] bg-brand-blue px-4 text-[12px] uppercase tracking-wide text-white" style={poppins}>
            <span className="inline-flex items-center gap-2"><Play className="size-4 fill-current" />Today&apos;s daily</span><span className="inline-flex items-center gap-1"><CoinIcon size={14} />+{game.daily.coins}</span>
          </button>
        )}
        <div className="mt-4 flex justify-center gap-6 font-poppins text-[11px] font-bold uppercase tracking-wide text-white/50">
          <span>How to play</span><span className="inline-flex items-center">Table<ChevronRight className="size-3.5" /></span>
        </div>
      </div>
    </div>
  );
}

/* B · Matchday: stadium, you vs the next opponent, the helplines you'll have. */
export function SheetB({ game }: { game: SheetGame }) {
  return (
    <div className="relative w-full overflow-hidden rounded-[22px] ring-1 ring-white/10">
      <Image src="/assets/stadium-green.webp" alt="" fill sizes="440px" className="object-cover" />
      <div className="absolute inset-0 bg-gradient-to-b from-black/20 via-black/45 to-surface-card-deep" />
      <Close className="absolute right-3 top-3 z-10" />
      <div className="relative px-5 pb-5 pt-6 text-center">
        <span className="font-poppins text-[10px] font-black uppercase tracking-[0.2em] text-brand-yellow">Matchday · {game.kind}</span>
        <h2 className="mt-1 text-[34px] uppercase leading-none text-white drop-shadow" style={poppins}>{game.title}</h2>
        <div className="mx-auto mt-5 flex max-w-[300px] items-center justify-between">
          <div className="flex w-[110px] flex-col items-center rounded-[14px] bg-black/45 px-2 py-3 backdrop-blur-sm">
            <span className="flex size-12 items-center justify-center rounded-full bg-brand-blue text-[15px] text-white" style={poppins}>NT</span>
            <span className="mt-1.5 text-[12px] uppercase text-white" style={poppins}>You</span>
            {game.rank ? <TierChip tier={game.rank.tier} className="mt-0.5 text-[10px] text-white/80" /> : <span className="mt-0.5 font-poppins text-[10px] font-bold uppercase text-white/60">Unranked</span>}
          </div>
          <span className="text-[22px] text-white/80" style={poppins}>VS</span>
          <div className="flex w-[110px] flex-col items-center rounded-[14px] border-2 border-dashed border-white/30 bg-black/30 px-2 py-3">
            <span className="flex size-12 items-center justify-center rounded-full bg-white/10 text-[22px] text-white/70" style={poppins}>?</span>
            <span className="mt-1.5 text-[12px] uppercase text-white/70" style={poppins}>Opponent</span>
            <Playing n={game.playing} />
          </div>
        </div>
        {game.helplines && (
          <div className="mt-4 flex justify-center gap-1.5">
            {game.helplines.map((h) => (
              <span key={h.name} className="inline-flex items-center gap-1 rounded-full bg-black/45 px-2.5 py-1 font-poppins text-[10px] font-bold uppercase text-white">{h.name}<CoinIcon size={11} />{h.coins}</span>
            ))}
          </div>
        )}
        <Primary className="mt-5"><Swords className="size-5" />Kick off</Primary>
        <div className="mt-3 flex justify-center gap-5 font-poppins text-[11px] font-bold uppercase tracking-wide text-white/60">
          <span className="inline-flex items-center gap-1"><Dumbbell className="size-3.5" />Training</span>
          <span className="inline-flex items-center gap-1"><Users className="size-3.5" />Play a friend</span>
          {game.daily && <span className="inline-flex items-center gap-1 text-brand-yellow"><CoinIcon size={12} />Daily +{game.daily.coins}</span>}
        </div>
      </div>
    </div>
  );
}

/* C · Game hub with tabs: Play · How it plays · Table. */
export function SheetC({ game, tab = "play" }: { game: SheetGame; tab?: "play" | "how" | "table" }) {
  return (
    <div className="relative w-full overflow-hidden rounded-[22px] bg-surface-play-card ring-1 ring-white/10">
      <div className="flex items-center gap-3 p-4 pb-3">
        <ArtPanel slug={game.slug} className="size-14 shrink-0 rounded-[14px]" artClassName="size-[80%]" sizes="56px" />
        <div className="min-w-0 flex-1">
          <span className="font-poppins text-[10px] font-black uppercase tracking-[0.14em]" style={{ color: game.kindColor }}>{game.kind}</span>
          <h2 className="truncate text-[22px] uppercase leading-none text-white" style={poppins}>{game.title}</h2>
        </div>
        <Close />
      </div>
      <div className="mx-4 grid grid-cols-3 rounded-full bg-white/[0.06] p-1">
        {(["play", "how", "table"] as const).map((id) => (
          <span key={id} className={cn("rounded-full py-1.5 text-center font-poppins text-[11px] font-bold uppercase tracking-wide", tab === id ? "bg-brand-yellow text-black" : "text-white/55")}>
            {id === "play" ? "Play" : id === "how" ? "How it plays" : "Table"}
          </span>
        ))}
      </div>
      <div className="p-4">
        {tab === "play" && (
          <>
            <RankStrip game={game} />
            <Primary className="mt-3"><Swords className="size-5" />Find opponent</Primary>
            <div className="mt-2 flex gap-2"><Secondary icon={Dumbbell}>Training</Secondary><Secondary icon={Users}>Friend</Secondary></div>
            {game.daily && <div className="mt-2"><Secondary icon={Play}>Daily · +{game.daily.coins}</Secondary></div>}
          </>
        )}
        {tab === "how" && (
          <>
            <div className="overflow-hidden rounded-[14px]"><SnippetStage slug={game.slug} glow={game.kindColor} /></div>
            <ul className="mt-3 space-y-1.5">{game.rules.map((r) => <li key={r} className="flex gap-2 font-poppins text-[12px] text-white/75"><span className="text-brand-yellow">•</span>{r}</li>)}</ul>
          </>
        )}
        {tab === "table" && (
          <div className="space-y-1">
            {TABLE.map(([name, rp], i) => (
              <div key={name} className="flex items-center gap-3 rounded-[10px] bg-white/[0.04] px-3 py-2 font-poppins text-[12px] font-bold text-white">
                <span className="w-5 text-white/50">{i + 1}</span><span className="flex-1">{name}</span><span className="tabular-nums">{rp.toLocaleString()}</span>
              </div>
            ))}
            {game.rank && (
              <div className="flex items-center gap-3 rounded-[10px] bg-brand-yellow/15 px-3 py-2 font-poppins text-[12px] font-bold text-brand-yellow">
                <span className="w-5">#{game.rank.world}</span><span className="flex-1">You</span><span className="tabular-nums">{game.rank.rp.toLocaleString()}</span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function Row({ icon: Icon, title, sub, right, tone }: { icon: typeof Play; title: string; sub: string; right?: React.ReactNode; tone: string }) {
  return (
    <button type="button" className={cn("flex w-full items-center gap-3 rounded-[14px] px-3 py-3 text-left", tone)}>
      <span className="flex size-10 shrink-0 items-center justify-center rounded-[10px] bg-black/20"><Icon className="size-5" /></span>
      <span className="min-w-0 flex-1"><span className="block text-[14px] uppercase leading-tight" style={poppins}>{title}</span><span className="block font-poppins text-[11px] opacity-75">{sub}</span></span>
      {right ?? <ChevronRight className="size-5 opacity-60" />}
    </button>
  );
}

/* D · Mode list: one row per way to play, the ranked row first and loudest. */
export function SheetD({ game }: { game: SheetGame }) {
  return (
    <div className="relative w-full overflow-hidden rounded-[22px] bg-surface-play-card p-4 ring-1 ring-white/10">
      <div className="flex items-center gap-3">
        <ArtPanel slug={game.slug} className="size-16 shrink-0 rounded-[16px]" artClassName="size-[80%]" sizes="64px" />
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-[22px] uppercase leading-none text-white" style={poppins}>{game.title}</h2>
          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            {game.rank ? <TierChip tier={game.rank.tier} className="text-white/85" /> : <span className="font-poppins text-[11px] font-bold uppercase text-white/50">Unranked</span>}
            <Playing n={game.playing} />
          </div>
        </div>
        <Close />
      </div>
      <div className="mt-4 space-y-2 text-white">
        <Row icon={Trophy} title="Ranked" sub={game.rank ? `${game.rank.next - game.rank.rp} RP to ${game.rank.nextTier} · #${game.rank.world.toLocaleString()} world` : "3 matches to get your rank"} tone="bg-brand-yellow text-black" right={<Swords className="size-5" />} />
        {game.daily && <Row icon={Flame} title="Today's daily" sub="One a day · keeps your streak" tone="bg-brand-blue" right={<span className="inline-flex items-center gap-1 text-[13px]" style={poppins}><CoinIcon size={14} />+{game.daily.coins}</span>} />}
        <Row icon={Users} title="Play a friend" sub="Send a code or a link" tone="bg-white/[0.07]" />
        <Row icon={Dumbbell} title="Training" sub="Practise against a bot, no RP" tone="bg-white/[0.07]" />
      </div>
      <div className="mt-3 flex justify-center gap-6 font-poppins text-[11px] font-bold uppercase tracking-wide text-white/50">
        <span>How to play</span><span className="inline-flex items-center">Table<ChevronRight className="size-3.5" /></span>
      </div>
    </div>
  );
}
