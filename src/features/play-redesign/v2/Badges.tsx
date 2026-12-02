"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import {
  Award, CalendarCheck, ChevronLeft, ChevronRight, Compass, Crown, Flame, Footprints, Heart, Layers, Lock, Medal,
  Rocket, ShieldCheck, Star, Swords, Target, Trophy, Zap,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { poppins } from "../parts";

/*
 * Badge system (prototype). Six families, each with its own colour; progress badges come in
 * bronze / silver / gold; "status" badges are live: recomputed every month and can be lost.
 * Sample data only.
 */

export type Family = "status" | "streak" | "skill" | "milestone" | "mastery" | "event";
type Metal = "bronze" | "silver" | "gold" | "live";

export const FAMILY: Record<Family, { label: string; color: string; why: string }> = {
  status: { label: "Status", color: "#E04242", why: "Live titles like Top Fan. Checked every month, so you keep them by playing." },
  streak: { label: "Streaks", color: "#FF9600", why: "Daily streaks and win streaks." },
  skill: { label: "Big moments", color: "#8B3FE0", why: "One great match: a perfect game, a comeback, a giant killed." },
  milestone: { label: "Milestones", color: "#1645FF", why: "Matches and wins over time." },
  mastery: { label: "All-rounder", color: "#2D950B", why: "Playing and ranking across many games." },
  event: { label: "Events", color: "#C9A646", why: "Weekend League, World Cup and season finishes." },
};

const RIM: Record<Metal, [string, string]> = {
  bronze: ["#E0A06A", "#8A4F22"],
  silver: ["#F1F5F8", "#8C9AA4"],
  gold: ["#FFE68A", "#C7901A"],
  live: ["#FF8A8A", "#B31E1E"],
};

export type Badge = {
  id: string; name: string; desc: string; family: Family; metal: Metal; Icon: typeof Star;
  earned?: string; progress?: [number, number]; rarity: number; game?: string;
};

export const BADGES: Badge[] = [
  { id: "top-fan-draft", name: "Top Fan", game: "Football Draft", desc: "Top 1% most active Football Draft players this month.", family: "status", metal: "live", Icon: Heart, earned: "Nov 2026", rarity: 1 },
  { id: "top100-draft", name: "Top 100", game: "Football Draft", desc: "In the world top 100 of a game's table.", family: "status", metal: "live", Icon: Crown, earned: "Nov 12", rarity: 0.4 },
  { id: "country10-match", name: "Georgia Top 10", game: "Quiz Match", desc: "In your country's top 10 of a game's table.", family: "status", metal: "live", Icon: ShieldCheck, earned: "Nov 3", rarity: 2 },
  { id: "streak-7", name: "On Fire", desc: "Play your daily 7 days in a row.", family: "streak", metal: "bronze", Icon: Flame, earned: "Oct 30", rarity: 22 },
  { id: "streak-30", name: "Month of Football", desc: "Play your daily 30 days in a row.", family: "streak", metal: "silver", Icon: Flame, progress: [23, 30], rarity: 6 },
  { id: "streak-100", name: "Iron Man", desc: "Play your daily 100 days in a row.", family: "streak", metal: "gold", Icon: Flame, progress: [23, 100], rarity: 0.8 },
  { id: "win-5", name: "Winning Run", desc: "Win 5 ranked matches in a row.", family: "streak", metal: "bronze", Icon: Zap, earned: "Oct 21", rarity: 14 },
  { id: "win-10", name: "Unbeaten", desc: "Win 10 ranked matches in a row.", family: "streak", metal: "silver", Icon: Zap, progress: [4, 10], rarity: 3 },
  { id: "perfect", name: "Hat-Trick Hero", desc: "Finish a match with every answer right.", family: "skill", metal: "gold", Icon: Star, earned: "Nov 8", rarity: 4 },
  { id: "giant", name: "Giant Killer", desc: "Beat a player two ranks above you.", family: "skill", metal: "silver", Icon: Swords, earned: "Nov 14", rarity: 9 },
  { id: "comeback", name: "Comeback King", desc: "Win after being 3 points behind.", family: "skill", metal: "silver", Icon: Rocket, rarity: 7 },
  { id: "lightning", name: "Lightning", desc: "Answer right in under 2 seconds.", family: "skill", metal: "bronze", Icon: Zap, earned: "Sep 2", rarity: 31 },
  { id: "debut", name: "Debut", desc: "Play your first match.", family: "milestone", metal: "bronze", Icon: Footprints, earned: "Jun 4", rarity: 96 },
  { id: "matches-100", name: "Regular", desc: "Play 100 matches.", family: "milestone", metal: "silver", Icon: CalendarCheck, earned: "Aug 19", rarity: 18 },
  { id: "matches-1000", name: "Club Legend", desc: "Play 1,000 matches.", family: "milestone", metal: "gold", Icon: CalendarCheck, progress: [412, 1000], rarity: 1.5 },
  { id: "wins-250", name: "Silverware", desc: "Win 250 matches.", family: "milestone", metal: "silver", Icon: Trophy, progress: [231, 250], rarity: 4 },
  { id: "ranked-5", name: "All-Rounder", desc: "Get a rank in 5 different games.", family: "mastery", metal: "bronze", Icon: Layers, earned: "Nov 10", rarity: 8 },
  { id: "ranked-10", name: "Utility Player", desc: "Get a rank in 10 different games.", family: "mastery", metal: "silver", Icon: Layers, progress: [5, 10], rarity: 2 },
  { id: "explorer", name: "Explorer", desc: "Play every game at least once.", family: "mastery", metal: "gold", Icon: Compass, progress: [19, 26], rarity: 3 },
  { id: "keyplayer-draft", name: "Key Player", game: "Football Draft", desc: "Reach Key Player in any game.", family: "mastery", metal: "gold", Icon: Target, earned: "Nov 15", rarity: 5 },
  { id: "wl-winner", name: "Weekend League Winner", desc: "Win a Weekend League.", family: "event", metal: "gold", Icon: Award, earned: "Week 42", rarity: 0.3 },
  { id: "season-2", name: "Season 2 · Starting XI", desc: "Finish a season at Starting XI or higher.", family: "event", metal: "silver", Icon: Medal, earned: "Oct 31", rarity: 11 },
  { id: "wc-medal", name: "World Cup Medal", desc: "Finish top 3 in a World Cup event.", family: "event", metal: "gold", Icon: Trophy, rarity: 0.1 },
];

const EARNED = BADGES.filter((b) => b.earned);
/** The player picks up to 3 to show next to their name. */
export const SHOWCASE = ["top-fan-draft", "perfect", "wl-winner"].map((id) => BADGES.find((b) => b.id === id)!);
const NEXT_UP = BADGES.filter((b) => !b.earned && b.progress).sort((a, b) => b.progress![0] / b.progress![1] - a.progress![0] / a.progress![1]).slice(0, 3);

/** Hexagon medal: metal rim (tier), family-colour face, one white icon. */
export function BadgeIcon({ badge, size = 56, locked = false, className }: { badge: Badge; size?: number; locked?: boolean; className?: string }) {
  const [a, b] = RIM[badge.metal];
  const face = FAMILY[badge.family].color;
  const gid = `rim-${badge.id}`;
  return (
    <span className={cn("relative inline-flex shrink-0 items-center justify-center", locked && "opacity-35 grayscale", className)} style={{ width: size, height: size }}>
      <svg viewBox="0 0 100 100" className="absolute inset-0 size-full drop-shadow-[0_4px_8px_rgba(0,0,0,0.35)]" aria-hidden>
        <defs><linearGradient id={gid} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={a} /><stop offset="1" stopColor={b} /></linearGradient></defs>
        <path d="M50 3 L91 26.5 V73.5 L50 97 L9 73.5 V26.5 Z" fill={`url(#${gid})`} />
        <path d="M50 13 L82.5 31.5 V68.5 L50 87 L17.5 68.5 V31.5 Z" fill={face} />
        <path d="M50 13 L82.5 31.5 V50 L17.5 50 V31.5 Z" fill="#fff" opacity="0.12" />
      </svg>
      <badge.Icon className="relative text-white" style={{ width: size * 0.36, height: size * 0.36 }} strokeWidth={2.4} />
      {badge.metal === "live" && !locked && <span className="absolute -right-0.5 top-[8%] size-[22%] rounded-full bg-brand-red ring-2 ring-surface-play-card"><span className="absolute inset-0 animate-ping rounded-full bg-brand-red/60" /></span>}
      {locked && <Lock className="absolute bottom-0 right-0 rounded-full bg-black p-0.5 text-white" style={{ width: size * 0.3, height: size * 0.3 }} />}
    </span>
  );
}

function rarityText(r: number) {
  return r < 1 ? `${r}% of players` : `${Math.round(r)}% of players`;
}

/** Small pill next to a username: the first showcase badge, like a "Top Fan" label. */
export function TitleChip({ className }: { className?: string }) {
  const b = SHOWCASE[0];
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full bg-brand-red/15 py-0.5 pl-0.5 pr-2 font-poppins text-[10px] font-black uppercase tracking-wide text-brand-red-pale", className)}>
      <BadgeIcon badge={b} size={18} />{b.name}{b.game && <span className="font-bold text-brand-red-pale/70">· {b.game.replace(/^Football /, "")}</span>}
    </span>
  );
}

/** Profile section: showcase + count + what is closest to unlocking. */
export function BadgesSection({ onAll, className }: { onAll: () => void; className?: string }) {
  return (
    <section className={className}>
      <div className="mb-2.5 flex items-baseline justify-between gap-3">
        <h2 className="text-[15px] uppercase text-white md:text-base" style={poppins}>Badges <span className="font-poppins text-xs text-white/35">{EARNED.length}/{BADGES.length}</span></h2>
        <button type="button" onClick={onAll} className="inline-flex items-center font-poppins text-[11px] font-bold uppercase tracking-wide text-white/50 hover:text-white">All badges<ChevronRight className="size-3.5" /></button>
      </div>
      <div className="rounded-[16px] bg-surface-play-card p-4">
        <div className="grid grid-cols-3 gap-2">
          {SHOWCASE.map((b) => (
            <button key={b.id} type="button" onClick={onAll} className="flex min-w-0 flex-col items-center rounded-[12px] px-1 py-2 text-center hover:bg-white/[0.04]">
              <BadgeIcon badge={b} size={52} />
              <span className="mt-1.5 line-clamp-2 font-poppins text-[11px] font-bold uppercase leading-tight text-white">{b.name}</span>
              <span className="line-clamp-1 font-poppins text-[9px] font-semibold uppercase tracking-wide text-white/40">{b.game ?? rarityText(b.rarity)}</span>
            </button>
          ))}
        </div>
        <div className="mt-3 space-y-2.5 border-t border-white/[0.07] pt-3">
          <div className="font-poppins text-[10px] font-bold uppercase tracking-wide text-white/45">Almost there</div>
          {NEXT_UP.map((b) => {
            const [n, t] = b.progress!;
            return (
              <div key={b.id} className="flex items-center gap-3">
                <BadgeIcon badge={b} size={34} locked />
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="truncate font-poppins text-[12px] font-bold uppercase text-white">{b.name}</span>
                    <span className="shrink-0 font-poppins text-[10px] font-bold tabular-nums text-white/50">{n}/{t}</span>
                  </div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full" style={{ width: `${(n / t) * 100}%`, backgroundColor: FAMILY[b.family].color }} /></div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/** Full collection page. */
export function BadgesPage({ onBack }: { onBack: () => void }) {
  const [family, setFamily] = useState<Family | "all">("all");
  const [open, setOpen] = useState<Badge | null>(null);
  const families = Object.keys(FAMILY) as Family[];
  return (
    <div className="mx-auto max-w-5xl px-4 pt-3 md:px-6 lg:pt-8">
      <button type="button" onClick={onBack} className="inline-flex h-8 items-center gap-1 rounded-full bg-white/[0.07] pl-1.5 pr-3 font-poppins text-[11px] font-bold uppercase tracking-wide text-white/80 hover:bg-white/[0.12]">
        <ChevronLeft className="size-4" />Profile
      </button>
      <div className="mt-4 flex items-end justify-between gap-4">
        <div>
          <h1 className="text-[28px] uppercase leading-none text-white md:text-[40px]" style={poppins}>Badges</h1>
          <p className="mt-1.5 font-poppins text-[12px] font-semibold text-white/55">{EARNED.length} of {BADGES.length} earned · pick 3 to show next to your name</p>
        </div>
      </div>

      <div className="-mx-4 mt-4 flex gap-1.5 overflow-x-auto px-4 pb-1 scrollbar-hide md:mx-0 md:flex-wrap md:px-0">
        {[{ id: "all" as const, label: "All", color: null as string | null }, ...families.map((f) => ({ id: f, label: FAMILY[f].label, color: FAMILY[f].color }))].map((c) => (
          <button key={c.id} type="button" onClick={() => setFamily(c.id)} aria-pressed={family === c.id}
            className={cn("inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3 font-poppins text-[11px] font-bold uppercase tracking-wide", family === c.id ? "bg-brand-yellow text-black" : "bg-white/[0.07] text-white/60 hover:bg-white/[0.12]")}>
            {c.color && <span className="size-2 rounded-full" style={{ backgroundColor: c.color }} />}{c.label}
          </button>
        ))}
      </div>

      <div className="mt-5 space-y-7">
        {families.filter((f) => family === "all" || family === f).map((f) => {
          const list = BADGES.filter((b) => b.family === f);
          return (
            <section key={f}>
              <div className="mb-2.5 flex items-baseline gap-2">
                <h2 className="flex items-center gap-2 text-[15px] uppercase text-white md:text-base" style={poppins}><span className="size-2.5 rounded-full" style={{ backgroundColor: FAMILY[f].color }} />{FAMILY[f].label}</h2>
                <span className="font-poppins text-xs text-white/35">{list.filter((b) => b.earned).length}/{list.length}</span>
              </div>
              <p className="-mt-1.5 mb-3 font-poppins text-[11px] text-white/45">{FAMILY[f].why}</p>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
                {list.map((b) => {
                  const locked = !b.earned;
                  return (
                    <button key={b.id} type="button" onClick={() => setOpen(b)} className="flex min-w-0 flex-col items-center rounded-[16px] bg-surface-play-card px-3 pb-3.5 pt-4 text-center transition-colors hover:bg-surface-play-card-hover">
                      <BadgeIcon badge={b} size={60} locked={locked} />
                      <span className={cn("mt-2.5 line-clamp-1 font-poppins text-[12px] font-bold uppercase", locked ? "text-white/55" : "text-white")}>{b.name}</span>
                      {b.game && <span className="line-clamp-1 font-poppins text-[10px] font-semibold uppercase text-white/45">{b.game}</span>}
                      {b.progress && locked ? (
                        <div className="mt-2 w-full">
                          <div className="h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full" style={{ width: `${(b.progress[0] / b.progress[1]) * 100}%`, backgroundColor: FAMILY[b.family].color }} /></div>
                          <div className="mt-1 font-poppins text-[10px] font-bold tabular-nums text-white/45">{b.progress[0]}/{b.progress[1]}</div>
                        </div>
                      ) : (
                        <span className="mt-1.5 font-poppins text-[10px] font-semibold uppercase tracking-wide text-white/40">{b.earned ? (b.metal === "live" ? `Live · ${b.earned}` : b.earned) : "Locked"}</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>

      {open && createPortal(
        <div className="fixed inset-0 z-[100] flex items-end justify-center sm:items-center" role="dialog" aria-modal="true" aria-label={open.name}>
          <button type="button" aria-label="Close" onClick={() => setOpen(null)} className="absolute inset-0 bg-black/65" />
          <div className="relative w-full max-w-sm rounded-t-[22px] bg-surface-play-card px-5 pb-[max(20px,env(safe-area-inset-bottom))] pt-6 text-center sm:rounded-[22px] sm:pb-6">
            <BadgeIcon badge={open} size={96} locked={!open.earned} className="mx-auto" />
            <div className="mt-3 font-poppins text-[10px] font-black uppercase tracking-[0.14em]" style={{ color: FAMILY[open.family].color }}>{FAMILY[open.family].label} · {open.metal === "live" ? "live title" : open.metal}</div>
            <h3 className="mt-1 text-[22px] uppercase leading-tight text-white" style={poppins}>{open.name}</h3>
            {open.game && <div className="font-poppins text-[12px] font-bold uppercase text-white/55">{open.game}</div>}
            <p className="mt-2 font-poppins text-[13px] text-white/70">{open.desc}</p>
            {open.metal === "live" && <p className="mt-2 font-poppins text-[11px] text-white/45">Checked on the 1st of every month. Keep playing to keep it.</p>}
            <div className="mt-3 inline-flex rounded-full bg-white/[0.07] px-3 py-1 font-poppins text-[11px] font-bold text-white/70">{rarityText(open.rarity)} have it</div>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <button type="button" onClick={() => setOpen(null)} className="h-10 rounded-[10px] bg-white/[0.08] font-poppins text-[12px] font-bold uppercase text-white/80">Close</button>
              <button type="button" disabled={!open.earned} className="h-10 rounded-[10px] bg-brand-green font-poppins text-[12px] font-bold uppercase text-white disabled:opacity-30">Show on profile</button>
            </div>
          </div>
        </div>,
        document.body,
      )}
    </div>
  );
}
