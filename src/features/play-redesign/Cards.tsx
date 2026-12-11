"use client";

import { createContext, useContext } from "react";
import { Check } from "lucide-react";
import { SoccerBall } from "@phosphor-icons/react";

import { GameArt as DemoModeArt } from "./GameArt";
import { CoinIcon } from "@/features/store/components/CoinIcon";
import { tierConfig } from "@/utils/tierVisuals";
import { cn } from "@/lib/utils";
import { IDENTITY } from "./identity";
import { InkCard } from "./InkFinder";
import { DAILY_COINS, GAMES, KIND_LABEL, type ProtoGame } from "./fixtures";
import { GameCard, poppins, useOpenGame } from "./parts";

export type CardStyle = "current" | "clean" | "poster" | "ticket" | "scorebug" | "pitch" | "identity" | "artcolor" | "ink";

export const CARD_STYLES: { id: CardStyle; label: string; why: string }[] = [
  { id: "current", label: "Today", why: "Today's card with daily + rank added. Blue body, description, ribbon, two pills: a lot competing." },
  { id: "clean", label: "Clean", why: "App Store / Apple Arcade grid: art is the card, title and one quiet line under it on the page. Nothing boxed." },
  { id: "poster", label: "Poster", why: "Netflix / Steam capsule: taller full-bleed art, title over a dark fade, one round badge for the daily." },
  { id: "ticket", label: "Ticket", why: "Matchday ticket: art on top, a torn stub with two fields — Daily and Rank. Football, still calm." },
  { id: "scorebug", label: "Score bug", why: "TV score graphic along the bottom of the art: daily | game | rank. Reads like a broadcast." },
  { id: "ink", label: "Ink (ours)", why: "Today's Friendly / Tic-Tac-Toe card look: flat colour per game TYPE, one black ink drawing, star to pin. Calm, ours, football." },
  { id: "identity", label: "Identity", why: "No illustration: each game owns one colour + one big symbol (NYT Games, Apple Arcade icons). Fastest to tell apart; art lives on the game page." },
  { id: "artcolor", label: "Art + colour", why: "Keep our art, but each game gets its own colour frame and symbol badge, and the art is cropped tighter. Middle path." },
  { id: "pitch", label: "Pitch", why: "Dark green card with faint pitch lines; art framed like a stadium screen, two small chips below." },
];

export const CardStyleContext = createContext<CardStyle>("current");

const tierLabel = (game: ProtoGame) => (game.tier === "Starting11" ? "Starting XI" : game.tier);

function TierMark({ game, className }: { game: ProtoGame; className?: string }) {
  if (!game.tier) return null;
  const { Icon, color } = tierConfig[game.tier];
  return <Icon weight="fill" className={cn("size-3.5 shrink-0", color, className)} />;
}

/** Round, icon-only daily state: coin = not played, tick = done. */
function DailyDot({ game, className }: { game: ProtoGame; className?: string }) {
  return game.dailyDone ? (
    <span title="Daily done" className={cn("flex size-7 items-center justify-center rounded-full bg-black/55 text-brand-green-light ring-1 ring-white/15 backdrop-blur", className)}><Check className="size-4" strokeWidth={3} /></span>
  ) : (
    <span title={`Daily: +${DAILY_COINS} coins`} className={cn("flex h-7 items-center gap-1 rounded-full bg-brand-yellow pl-1 pr-2 font-poppins text-[11px] font-bold text-black shadow-md shadow-black/40", className)}><CoinIcon size={16} />{DAILY_COINS}</span>
  );
}

const Btn = ({ game, className, children }: { game: ProtoGame; className?: string; children: React.ReactNode }) => {
  const open = useOpenGame();
  return (
    <button type="button" onClick={() => open(game.slug)} aria-label={game.title}
      className={cn("group relative text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70", className)}>
      {children}
    </button>
  );
};

function CleanCard({ game, className }: { game: ProtoGame; className?: string }) {
  return (
    <Btn game={game} className={cn("flex flex-col", className)}>
      <span className="relative block aspect-video overflow-hidden rounded-[14px] ring-1 ring-white/10">
        <DemoModeArt slug={game.slug} className="size-full transition-transform duration-300 group-hover:" />
        <DailyDot game={game} className="absolute right-2 top-2" />
        {game.isNew && <span className="absolute left-2 top-2 rounded-md bg-white px-1.5 py-0.5 font-poppins text-[9px] font-black uppercase tracking-wider text-black">New</span>}
      </span>
      <span className="mt-2 block truncate font-poppins text-[13px] font-semibold uppercase text-white md:text-[15px]">{game.title}</span>
      <span className="mt-0.5 flex items-center gap-1.5 font-poppins text-[10px] font-semibold uppercase tracking-wide text-white/50 md:text-[11px]">
        {game.tier ? <><TierMark game={game} />{tierLabel(game)} · <span className="tabular-nums">{game.rp.toLocaleString()} RP</span></> : KIND_LABEL[game.kind]}
      </span>
    </Btn>
  );
}

function PosterCard({ game, className }: { game: ProtoGame; className?: string }) {
  return (
    <Btn game={game} className={cn("block aspect-[4/5] overflow-hidden rounded-[16px] ring-1 ring-white/10", className)}>
      <DemoModeArt slug={game.slug} className="absolute inset-0 size-full transition-transform duration-500 group-hover:" />
      <span className="absolute inset-x-0 bottom-0 h-3/4 bg-gradient-to-t from-black via-black/60 to-transparent" />
      <DailyDot game={game} className="absolute right-2.5 top-2.5" />
      {game.isNew && <span className="absolute left-2.5 top-2.5 rounded-md bg-brand-green px-1.5 py-1 font-poppins text-[9px] font-black uppercase tracking-wider text-white">New</span>}
      <span className="absolute inset-x-3 bottom-3">
        <span className="line-clamp-2 text-[15px] uppercase leading-[1.1] text-white md:text-lg" style={poppins}>{game.title}</span>
        <span className="mt-1.5 flex items-center gap-1.5 font-poppins text-[10px] font-bold uppercase tracking-wide text-white/65">
          {game.tier ? <><TierMark game={game} />{tierLabel(game)}<span className="text-brand-yellow tabular-nums">{game.rp.toLocaleString()}</span></> : <>{KIND_LABEL[game.kind]}</>}
        </span>
      </span>
    </Btn>
  );
}

function TicketCard({ game, className }: { game: ProtoGame; className?: string }) {
  return (
    <Btn game={game} className={cn("flex flex-col overflow-hidden rounded-[14px] bg-surface-play-card transition-colors hover:bg-surface-play-card-hover", className)}>
      <span className="relative block aspect-video overflow-hidden">
        <DemoModeArt slug={game.slug} className="size-full transition-transform duration-300 group-hover:" />
        {game.isNew && <span className="absolute left-2 top-2 rounded-md bg-brand-green px-1.5 py-0.5 font-poppins text-[9px] font-black uppercase tracking-wider text-white">New</span>}
      </span>
      <span className="px-3 pb-2 pt-2.5">
        <span className="block truncate font-poppins text-[13px] font-semibold uppercase text-white md:text-[15px]">{game.title}</span>
        <span className="block truncate font-poppins text-[10px] font-semibold uppercase tracking-wide text-white/40">{KIND_LABEL[game.kind]}</span>
      </span>
      {/* the tear line */}
      <span className="relative mx-0 block h-3">
        <span className="absolute -left-1.5 top-0 size-3 rounded-full bg-surface-page" />
        <span className="absolute -right-1.5 top-0 size-3 rounded-full bg-surface-page" />
        <span className="absolute inset-x-3 top-1/2 border-t border-dashed border-white/15" />
      </span>
      <span className="grid grid-cols-2 divide-x divide-white/10 px-1 pb-2.5 pt-1">
        <span className="px-2">
          <span className="block font-poppins text-[8px] font-black uppercase tracking-[0.18em] text-white/35">Daily</span>
          {game.dailyDone
            ? <span className="mt-0.5 flex items-center gap-1 font-poppins text-[11px] font-bold uppercase text-brand-green-light"><Check className="size-3.5" strokeWidth={3} />Done</span>
            : <span className="mt-0.5 flex items-center gap-1 font-poppins text-[11px] font-bold text-brand-yellow"><CoinIcon size={13} />+{DAILY_COINS}</span>}
        </span>
        <span className="min-w-0 px-2">
          <span className="block font-poppins text-[8px] font-black uppercase tracking-[0.18em] text-white/35">Rank</span>
          {game.tier
            ? <span className="mt-0.5 flex items-center gap-1 font-poppins text-[11px] font-bold tabular-nums text-white" title={tierLabel(game) ?? ""}><TierMark game={game} />{game.rp.toLocaleString()}<span className="hidden text-white/45 sm:inline">RP</span></span>
            : <span className="mt-0.5 block font-poppins text-[11px] font-bold uppercase text-white/40">—</span>}
        </span>
      </span>
    </Btn>
  );
}

function ScorebugCard({ game, className }: { game: ProtoGame; className?: string }) {
  return (
    <Btn game={game} className={cn("block overflow-hidden rounded-[12px] ring-1 ring-white/10", className)}>
      <span className="relative block aspect-[16/10] overflow-hidden">
        <DemoModeArt slug={game.slug} className="size-full transition-transform duration-300 group-hover:" />
        {game.isNew && <span className="absolute right-2 top-2 rounded-sm bg-brand-orange px-1.5 py-0.5 font-poppins text-[9px] font-black uppercase tracking-wider text-black">New</span>}
      </span>
      <span className="flex h-9 items-stretch md:h-10">
        <span className={cn("flex w-9 shrink-0 items-center justify-center font-poppins text-[10px] font-black md:w-12 md:text-[11px]", game.dailyDone ? "bg-brand-green text-white" : "bg-brand-yellow text-black")}>
          {game.dailyDone ? <Check className="size-4" strokeWidth={3} /> : <span className="flex items-center gap-0.5"><CoinIcon size={12} /><span className="hidden md:inline">{DAILY_COINS}</span></span>}
        </span>
        <span className="flex min-w-0 flex-1 items-center bg-surface-page px-2">
          <span className="line-clamp-2 font-poppins text-[10px] font-bold uppercase leading-tight text-white md:text-[13px]">{game.title}</span>
        </span>
        <span className={cn("flex shrink-0 items-center gap-1 px-1.5 font-poppins text-[11px] font-black tabular-nums md:px-2", game.tier ? "bg-white text-black" : "bg-surface-input text-white/35")}>
          {game.tier ? <><TierMark game={game} className="drop-shadow-[0_0_1px_rgba(0,0,0,0.6)]" /><span className="hidden md:inline">{game.rp.toLocaleString()}</span></> : "—"}
        </span>
      </span>
    </Btn>
  );
}

function PitchLines() {
  return (
    <svg viewBox="0 0 200 260" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 size-full text-white/[0.07]" aria-hidden>
      <g fill="none" stroke="currentColor" strokeWidth="1.5">
        <rect x="8" y="8" width="184" height="244" rx="2" />
        <line x1="8" y1="130" x2="192" y2="130" />
        <circle cx="100" cy="130" r="26" />
        <rect x="55" y="8" width="90" height="34" />
        <rect x="55" y="218" width="90" height="34" />
      </g>
    </svg>
  );
}

function PitchCard({ game, className }: { game: ProtoGame; className?: string }) {
  return (
    <Btn game={game} className={cn("flex flex-col overflow-hidden rounded-[16px] p-2 transition-[filter] hover:brightness-110", className)}>
      <span className="absolute inset-0" style={{ backgroundImage: "linear-gradient(to bottom, #1e5a1a, #123a10)" }} />
      <PitchLines />
      <span className="relative block aspect-video overflow-hidden rounded-[10px] ring-1 ring-black/30">
        <DemoModeArt slug={game.slug} className="size-full transition-transform duration-300 group-hover:" />
        {game.isNew && <span className="absolute left-1.5 top-1.5 rounded-md bg-white px-1.5 py-0.5 font-poppins text-[9px] font-black uppercase tracking-wider text-black">New</span>}
      </span>
      <span className="relative mt-2 block truncate px-1 text-[13px] uppercase text-white md:text-[15px]" style={poppins}>{game.title}</span>
      <span className="relative mt-1.5 flex items-center gap-1.5 px-1 pb-1">
        {game.dailyDone
          ? <span className="inline-flex items-center gap-1 rounded-full bg-black/30 px-2 py-0.5 font-poppins text-[10px] font-bold uppercase text-brand-green-light"><Check className="size-3" strokeWidth={3} />Daily</span>
          : <span className="inline-flex items-center gap-1 rounded-full bg-brand-yellow px-2 py-0.5 font-poppins text-[10px] font-bold text-black"><CoinIcon size={12} />+{DAILY_COINS}</span>}
        {game.tier
          ? <span className="inline-flex min-w-0 items-center gap-1 rounded-full bg-black/30 px-2 py-0.5 font-poppins text-[10px] font-bold uppercase text-white"><TierMark game={game} className="size-3" /><span className="tabular-nums">{game.rp.toLocaleString()}</span></span>
          : <span className="rounded-full bg-black/20 px-2 py-0.5 font-poppins text-[10px] font-bold uppercase text-white/45">Unranked</span>}
      </span>
    </Btn>
  );
}

const idOf = (game: ProtoGame) => IDENTITY[game.slug] ?? { color: "#1F5BFF", Icon: SoccerBall };

function IdentityCard({ game, className }: { game: ProtoGame; className?: string }) {
  const { color, Icon } = idOf(game);
  return (
    <Btn game={game} className={cn("flex aspect-[4/5] flex-col overflow-hidden rounded-[18px] p-3 transition-transform hover:-translate-y-0.5 md:p-4", className)}>
      <span className="absolute inset-0" style={{ background: `radial-gradient(120% 90% at 30% 20%, ${color} 0%, ${color} 45%, color-mix(in srgb, ${color} 55%, black) 100%)` }} />
      <Icon weight="fill" className="pointer-events-none absolute -bottom-6 -right-6 size-[70%] text-white/10" />
      <span className="relative flex items-start justify-between">
        <span className="flex size-11 items-center justify-center rounded-[12px] bg-white/95 shadow-lg shadow-black/25 md:size-12"><Icon weight="fill" className="size-6 md:size-7" style={{ color }} /></span>
        <DailyDot game={game} />
      </span>
      <span className="relative mt-auto">
        {game.isNew && <span className="mb-1.5 inline-block rounded-md bg-black/25 px-1.5 py-0.5 font-poppins text-[9px] font-black uppercase tracking-wider text-white">New</span>}
        <span className="block text-[17px] uppercase leading-[1.05] text-white md:text-xl" style={poppins}>{game.title.replace(/^Football /i, "")}</span>
        <span className="mt-1.5 flex items-center gap-1.5 font-poppins text-[10px] font-bold uppercase tracking-wide text-white/75">
          {game.tier ? <><TierMark game={game} className="text-white" />{tierLabel(game)}</> : KIND_LABEL[game.kind]}
        </span>
      </span>
    </Btn>
  );
}

function ArtColorCard({ game, className }: { game: ProtoGame; className?: string }) {
  const { color, Icon } = idOf(game);
  return (
    <Btn game={game} className={cn("flex flex-col overflow-hidden rounded-[16px] p-1.5 transition-transform hover:-translate-y-0.5", className)}>
      <span className="absolute inset-0" style={{ backgroundColor: color }} />
      <span className="relative block aspect-[4/3] overflow-hidden rounded-[11px]">
        <DemoModeArt slug={game.slug} className="size-full transition-transform duration-300 group-hover:" />
        <DailyDot game={game} className="absolute right-1.5 top-1.5" />
        {game.isNew && <span className="absolute left-1.5 top-1.5 rounded-md bg-white px-1.5 py-0.5 font-poppins text-[9px] font-black uppercase tracking-wider text-black">New</span>}
      </span>
      <span className="relative flex items-center gap-2 px-1.5 pb-1 pt-2">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-[9px] bg-white"><Icon weight="fill" className="size-5" style={{ color }} /></span>
        <span className="min-w-0">
          <span className="block truncate text-[13px] uppercase leading-tight text-white md:text-[15px]" style={poppins}>{game.title.replace(/^Football /i, "")}</span>
          <span className="flex items-center gap-1 font-poppins text-[9px] font-bold uppercase tracking-wide text-white/75 md:text-[10px]">
            {game.tier ? <><TierMark game={game} className="size-3 text-white" />{tierLabel(game)}</> : KIND_LABEL[game.kind]}
          </span>
        </span>
      </span>
    </Btn>
  );
}

/** The card every Play variant renders; style follows the dev bar's Card toggle. */
export function StyledGameCard({ game, className }: { game: ProtoGame; className?: string }) {
  const style = useContext(CardStyleContext);
  switch (style) {
    case "clean": return <CleanCard game={game} className={className} />;
    case "poster": return <PosterCard game={game} className={className} />;
    case "ticket": return <TicketCard game={game} className={className} />;
    case "scorebug": return <ScorebugCard game={game} className={className} />;
    case "pitch": return <PitchCard game={game} className={className} />;
    case "ink": return <InkCard game={game} className={className} />;
    case "identity": return <IdentityCard game={game} className={className} />;
    case "artcolor": return <ArtColorCard game={game} className={className} />;
    default: return <GameCard game={game} className={className} />;
  }
}

/** Side-by-side lab: each card style on the same four games (ranked+done, ranked+new, unranked, unranked+done). */
export function CardLab() {
  const pick = ["match", "football-draft", "auction", "minuto"].map((slug) => GAMES.find((g) => g.slug === slug)!);
  const many = GAMES.slice(0, 12);
  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-4 font-fun md:py-8">
      <div>
        <h1 className="text-2xl uppercase text-white md:text-4xl" style={poppins}>Game card</h1>
        <p className="mt-1 max-w-2xl font-poppins text-[12px] text-white/60 md:text-sm">
          Same four games in every style. Rules used: the art is the hero · one status badge, not two pills · no description on the card (it&apos;s on the game page) · the whole card is the button · rank shown as the tier mark, quietly.
          Pick one with the <b className="text-white">Card</b> toggle and it applies to every Play variant.
        </p>
      </div>
      {CARD_STYLES.map((style) => (
        <section key={style.id}>
          <div className="mb-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <h2 className="text-lg uppercase text-white md:text-xl" style={poppins}>{style.label}</h2>
            <p className="font-poppins text-[11px] text-white/55 md:text-xs">{style.why}</p>
          </div>
          <CardStyleContext.Provider value={style.id}>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
              {(style.id === "identity" || style.id === "artcolor" || style.id === "current" ? many : pick).map((g) => <StyledGameCard key={g.slug} game={g} />)}
            </div>
          </CardStyleContext.Provider>
        </section>
      ))}
    </div>
  );
}
