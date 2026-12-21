"use client";

import { useEffect, useMemo, useRef } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ChevronDown, ChevronUp, Crown, FastForward } from "lucide-react";
import { cn } from "@/lib/utils";
import { QuietButton, poppins } from "@/features/wordgames/ui";
import { draftCopy, type DraftText } from "./draft.copy";
import { Confetti, DraftPitch, surname } from "./DraftViews";
import { DraftMatchCanvas } from "./DraftMatchCanvas";
import { MINUTES, useMatchMinute } from "./draft.clock";
import { isBigMatch, matchGoals, type MatchResult, type Pick, type SeasonResult, type Slot, type Variant } from "./draft.rules";

function FormStrip({ season, played, live }: { season: SeasonResult; played: number; live: number | null }) {
  return (
    <div aria-hidden className="grid gap-1" style={{ gridTemplateColumns: `repeat(${Math.ceil(season.games / 2)}, minmax(0, 1fr))` }}>
      {season.matches.map((m, i) => (
        <span key={m.round} className={cn("h-1.5 rounded-sm transition-colors", i < played ? (m.gf > m.ga ? "bg-brand-green" : m.gf === m.ga ? "bg-white/55" : "bg-brand-red-soft") : i === live ? "animate-pulse bg-brand-yellow" : "bg-white/10")} />
      ))}
    </div>
  );
}

/** Your place in the league, week by week: the line climbs or slides as the season is played. */
function LeagueClimb({ season, played }: { season: SeasonResult; played: number }) {
  const reduce = useReducedMotion();
  const race = season.race ?? [];
  if (race.length < season.games) return null;
  const W = 300, H = 100, n = season.games, last = Math.max(2, season.teams);
  const x = (i: number) => (i / (n - 1)) * W, y = (p: number) => 6 + ((p - 1) / (last - 1)) * (H - 12);
  const steps = race.slice(0, played);
  const now = steps[steps.length - 1] ?? null, before = steps[steps.length - 2] ?? null;
  const moved = now && before ? before.position - now.position : 0;
  const line = steps.map((s, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(s.position).toFixed(1)}`).join("");
  const at = now ? { left: `${(x(steps.length - 1) / W) * 100}%`, top: `${(y(now.position) / H) * 100}%` } : null;
  return (
    <div className="flex items-stretch gap-2 rounded-2xl bg-surface-card p-2" data-draft-climb={now?.position ?? 0}>
      <div className="flex w-12 shrink-0 flex-col items-center justify-center">
        <motion.span key={now?.position ?? 0} initial={reduce ? false : { scale: 1.5 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 500, damping: 18 }}
          className={cn("text-3xl font-black leading-none tabular-nums", now?.position === 1 ? "text-brand-yellow" : "text-white")} style={poppins}>{now?.position ?? "–"}</motion.span>
        <span className="flex h-4 items-center">{moved > 0 ? <ChevronUp className="size-4 text-brand-green-light" strokeWidth={4} aria-hidden /> : moved < 0 ? <ChevronDown className="size-4 text-brand-red-light" strokeWidth={4} aria-hidden /> : null}</span>
      </div>
      <div className="relative h-[4.75rem] min-w-0 flex-1 lg:h-28" aria-hidden>
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible">
          <rect x="0" y="0" width={W} height={y(1.5)} className="fill-brand-yellow/25" />
          <rect x="0" y={y(1.5)} width={W} height={y(Math.min(5, last / 3) + 0.5) - y(1.5)} className="fill-brand-blue/30" />
          <rect x="0" y={y(last - 2.5)} width={W} height={H - y(last - 2.5)} className="fill-brand-red-soft/25" />
          {steps.length > 1 && <path d={line} fill="none" className="stroke-white" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />}
        </svg>
        {at && <motion.span initial={false} animate={at} transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 260, damping: 24 }} className={cn("absolute -ml-2 -mt-2 size-4 rounded-full ring-[3px] ring-white", now?.position === 1 ? "bg-brand-yellow" : "bg-brand-green")} />}
      </div>
    </div>
  );
}

/** Your top scorers so far, reordering as the goals go in. */
function ScorerRace({ tally, nameOf }: { tally: [string, number][]; nameOf: (slotId: string | null) => string }) {
  return (
    <ol className="flex gap-1.5">
      {tally.slice(0, 3).map(([slotId, goals], i) => (
        <motion.li layout key={slotId} transition={{ type: "spring", stiffness: 420, damping: 30 }} className={cn("flex min-w-0 flex-1 items-center gap-1.5 rounded-xl px-2 py-1.5", i === 0 ? "bg-brand-yellow text-surface-page" : "bg-surface-card")}>
          <span className="min-w-0 flex-1 truncate text-[11px] font-bold">{nameOf(slotId)}</span>
          <motion.span key={goals} initial={{ scale: 1.6 }} animate={{ scale: 1 }} className="text-sm font-black tabular-nums" style={poppins}>{goals}</motion.span>
        </motion.li>
      ))}
    </ol>
  );
}

/** How the season ended, over the last match. */
function FinalStamp({ c, season }: { c: DraftText; season: SeasonResult }) {
  const reduce = useReducedMotion();
  const title = season.finish === "perfect" || season.finish === "champions";
  return (
    <motion.div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-1 bg-black/60" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.2 }} data-draft-final={season.finish}>
      {title && <Confetti />}
      {title && (
        <motion.div className="relative flex min-h-0 items-center justify-center" initial={reduce ? false : { y: 90, scale: 0.5 }} animate={{ y: 0, scale: 1 }} transition={{ type: "spring", stiffness: 160, damping: 13 }}>
          {!reduce && <motion.span aria-hidden className="absolute size-72 rounded-full" style={{ background: "repeating-conic-gradient(rgba(255,229,0,0.35) 0 10deg, transparent 10deg 26deg)", maskImage: "radial-gradient(circle, #000 15%, transparent 68%)", WebkitMaskImage: "radial-gradient(circle, #000 15%, transparent 68%)" }} animate={{ rotate: 360 }} transition={{ duration: 14, repeat: Infinity, ease: "linear" }} />}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/assets/brand/result-trophy.webp" alt="" aria-hidden className="relative h-20 w-auto object-contain drop-shadow-xl lg:h-36" />
        </motion.div>
      )}
      <motion.p initial={reduce ? false : { scale: 2.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: title ? 0.35 : 0.1, type: "spring", stiffness: 380, damping: 20 }}
        className={cn("relative inline-flex max-w-[92%] items-center gap-2 rounded-full px-4 py-1.5 text-center text-lg font-black uppercase leading-tight", title ? "bg-brand-yellow text-surface-page" : season.finish === "relegation" ? "bg-brand-red-soft text-white" : season.finish === "europe" ? "bg-brand-green text-white" : "bg-white text-surface-page")} style={poppins}>
        {title && <Crown className="size-5 shrink-0" aria-hidden />}{c.finish[season.finish]}
      </motion.p>
    </motion.div>
  );
}

export function SeasonTicker({ locale, seed, season, slots, picks, variant, upTo, matchTime, holding = false, fast = false, onFast, onGoal, onSkip }: {
  locale: string; seed: string; season: SeasonResult; slots: Slot[]; picks: (Pick | null)[]; variant: Variant; upTo: number;
  /** How long the match on screen lasts. */
  matchTime: number;
  /** Stay on the match that just ended the perfect run. */
  holding?: boolean;
  /** Double speed, from the next match on. */
  fast?: boolean; onFast?: () => void;
  onGoal?: (mine: boolean) => void;
  onSkip: () => void;
}) {
  const c = draftCopy(locale);
  const reduce = useReducedMotion();
  const over = upTo >= season.games;
  const final = holding || over;
  const shown = final ? Math.max(0, upTo - 1) : upTo;
  const live = season.matches[shown];
  const big = isBigMatch(season, shown);
  const minute = useMatchMinute(live.round, matchTime, final);
  const everyGoal = useMemo(() => season.matches.map((m) => matchGoals(seed, m, slots, picks)), [seed, season, slots, picks]);
  const allGoals = everyGoal[shown];
  const goals = allGoals.filter((g) => g.minute <= minute);
  const mine = goals.filter((g) => g.mine), theirs = goals.filter((g) => !g.mine);
  const heard = useRef({ round: 0, count: 0 });
  useEffect(() => {
    if (final) return;
    if (heard.current.round !== live.round) heard.current = { round: live.round, count: 0 };
    for (const g of goals.slice(heard.current.count)) onGoal?.(g.mine);
    heard.current.count = goals.length;
  }, [goals, live.round, final, onGoal]);
  const badges: Record<string, number> = {};
  for (const g of mine) if (g.slotId) badges[g.slotId] = g.minute;
  const nameOf = (slotId: string | null) => {
    const p = picks[slots.findIndex((x) => x.id === slotId)];
    return !p || p.academy ? c.academy : surname(p.player.name);
  };
  const counts = new Map<string, number>();
  for (const g of [...everyGoal.slice(0, shown).flat(), ...goals]) if (g.mine && g.slotId) counts.set(g.slotId, (counts.get(g.slotId) ?? 0) + 1);
  const tally = [...counts].sort((a, b) => b[1] - a[1]);
  const played = season.matches.slice(0, upTo);
  const w = played.filter((m) => m.gf > m.ga).length, d = played.filter((m) => m.gf === m.ga).length, l = played.length - w - d;
  const firstDrop = season.matches.find((m) => m.gf <= m.ga);
  const dropped = firstDrop && upTo >= firstDrop.round ? firstDrop : null;
  const whistle = minute >= MINUTES;
  const race = season.race?.[Math.min(upTo, season.games) - 1];
  const lastGoal = goals[goals.length - 1];
  return (
    <div className="flex flex-1 flex-col gap-2 lg:grid lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:items-start lg:gap-6 lg:pt-4">
      <div className="flex min-w-0 flex-col gap-2 lg:gap-3">
        <div className="flex items-center justify-between gap-3 rounded-2xl bg-gradient-to-br from-brand-blue to-surface-card px-4 py-2">
          <p className="min-w-0 text-[11px] font-black uppercase leading-tight tracking-wide text-white/80 tabular-nums" style={poppins}>{c.matchweek(live.round, season.games)}</p>
          <div className="flex shrink-0 items-baseline gap-3 tabular-nums" style={poppins}>
            {([[w, c.w, "text-brand-green-light"], [d, c.d, "text-white"], [l, c.l, "text-brand-red-light"]] as const).map(([v, label, tone]) => (
              <span key={label} className={cn("text-2xl font-black leading-none", tone)}><motion.span key={v} className="inline-block" initial={reduce ? false : { scale: 1.45 }} animate={{ scale: 1 }}>{v}</motion.span><span className="ml-0.5 text-[10px] font-bold text-white/60">{label}</span></span>
            ))}
            <span className="text-sm font-black text-white/80">{w * 3 + d} {c.pts}</span>
          </div>
        </div>
        <FormStrip season={season} played={upTo} live={final ? null : upTo} />
        <div className={cn("relative overflow-hidden rounded-2xl bg-surface-card ring-2 transition-shadow duration-300", big ? "shadow-[0_0_28px_rgba(255,229,0,0.35)] ring-brand-yellow" : "ring-transparent")} data-draft-big={big || undefined}>
          <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 px-3 py-2">
            <p className="flex min-w-0 items-center gap-2 text-sm font-black" style={poppins}><span aria-hidden className="size-2.5 shrink-0 rounded-full bg-brand-green ring-1 ring-white" /><span className="truncate">{c.you}</span></p>
            <div className="text-center">
              <p className="scoreline flex items-center justify-center gap-1 text-3xl font-black leading-none tabular-nums lg:text-4xl" style={poppins}>
                {[mine.length, theirs.length].map((v, i) => (
                  <span key={i} className="contents">{i === 1 && <span className="opacity-50">–</span>}<motion.span key={v} className="inline-block" initial={reduce || v === 0 ? false : { scale: 1.9, color: i === 0 ? "#FFE500" : "#FF4B4B" }} animate={{ scale: 1, color: "#ffffff" }} transition={{ duration: 0.35 }}>{v}</motion.span></span>
                ))}
              </p>
              <p className={cn("mt-1 inline-block rounded px-1.5 text-[10px] font-black tabular-nums", whistle ? "bg-white/15 text-white" : "bg-brand-green-light text-surface-page")} style={poppins}>{whistle ? c.ft : `${minute}'`}</p>
            </div>
            <p className="flex min-w-0 items-center justify-end gap-2 text-right text-sm font-bold leading-tight text-white/85"><span className="line-clamp-2 min-w-0">{live.home ? c.vs : "@"} {live.opponent.name}</span><span aria-hidden className="size-2.5 shrink-0 rounded-full bg-brand-red-soft ring-1 ring-white" /></p>
          </div>
          <div className="relative">
            <DraftMatchCanvas seed={seed} round={live.round} goals={allGoals} slots={slots} ms={matchTime} final={final} big={big} className="h-36 lg:h-72 [@media(max-height:720px)_and_(max-width:1023px)]:h-28" />
            <div className="pointer-events-none absolute inset-x-2 bottom-2 flex justify-center">
              <AnimatePresence mode="popLayout">
                {lastGoal && !over && (
                  <motion.p key={`${live.round}|${lastGoal.minute}`} initial={reduce ? false : { y: 18, scale: 0.7, opacity: 0 }} animate={{ y: 0, scale: 1, opacity: 1 }} exit={{ opacity: 0 }} transition={{ type: "spring", stiffness: 560, damping: 24 }}
                    className={cn("flex max-w-full items-center gap-1.5 rounded-full px-3 py-1 text-xs font-black shadow-lg tabular-nums", lastGoal.mine ? "bg-brand-yellow text-surface-page" : "bg-brand-red-soft text-white")} style={poppins}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src="/assets/brand/ball.webp" alt="" aria-hidden className="size-4 shrink-0" />
                    <span className="truncate">{lastGoal.mine ? nameOf(lastGoal.slotId) : live.opponent.name}</span><span className="opacity-70">{lastGoal.minute}&apos;</span>
                  </motion.p>
                )}
              </AnimatePresence>
            </div>
          </div>
          {over && <FinalStamp c={c} season={season} />}
        </div>
        <div aria-live="polite" className="flex min-h-6 justify-center">
          {played.length > 0 && (holding && dropped
            ? <motion.p key="ended" initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="max-w-full rounded-2xl bg-brand-red-soft px-3 py-1 text-center text-xs font-black text-white" style={poppins}>{c.runEnded(dropped.round, `${dropped.gf}–${dropped.ga}`, `${dropped.home ? c.vs : "@"} ${dropped.opponent.name}`)}</motion.p>
            : !dropped
              ? <p className="max-w-full rounded-2xl bg-brand-yellow px-3 py-1 text-center text-xs font-black text-surface-page tabular-nums" style={poppins}>{c.stillPerfect(played.length)}</p>
              : race && <p className={cn("max-w-full rounded-2xl px-3 py-1 text-center text-xs font-black tabular-nums", race.position === 1 ? "bg-brand-green text-white" : "bg-surface-card text-white")} style={poppins}>{race.position === 1 ? c.raceTop(race.gap, race.leader) : c.raceOff(race.position, race.gap, race.leader)}</p>)}
        </div>
        <LeagueClimb season={season} played={upTo} />
        {tally.length > 0 && <ScorerRace tally={tally} nameOf={nameOf} />}
      </div>
      <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-2 lg:flex-none lg:gap-3">
        <DraftPitch slots={slots} picks={picks} hideRatings={variant === "knowledge"} academy={c.academy} goals={badges} className="min-h-[13rem] flex-1 lg:aspect-[3/3] lg:flex-none [@media(max-height:760px)_and_(max-width:1023px)]:hidden" />
        <ol className="hidden space-y-1 text-sm lg:block">
          {played.slice(-3).reverse().map((m) => <SeasonRow key={m.round} c={c} m={m} />)}
        </ol>
        <div className="mt-auto flex gap-2">
          {onFast && (
            <button type="button" onClick={onFast} aria-pressed={fast} aria-label="2×" className={cn("flex h-12 w-20 shrink-0 items-center justify-center gap-1 rounded-2xl text-sm font-black transition-colors", fast ? "bg-brand-yellow text-surface-page" : "bg-white/10 text-white hover:bg-white/15")} style={poppins}><FastForward className="size-4 fill-current" aria-hidden />2×</button>
          )}
          <QuietButton onClick={onSkip} className="min-w-0 flex-1">{c.skip}</QuietButton>
        </div>
      </div>
    </div>
  );
}

function SeasonRow({ c, m }: { c: DraftText; m: MatchResult }) {
  return (
    <motion.li initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.15 }} className="flex items-center gap-2 rounded-xl bg-surface-card/80 px-3 py-1.5">
      <span className={cn("flex size-5 items-center justify-center rounded text-[10px] font-black", m.gf > m.ga ? "bg-brand-green text-surface-page" : m.gf === m.ga ? "bg-white/20" : "bg-brand-red-soft text-surface-page")} style={poppins}>{m.gf > m.ga ? c.w : m.gf === m.ga ? c.d : c.l}</span>
      <span className="min-w-0 flex-1 truncate">{m.home ? c.vs : "@"} {m.opponent.name}</span>
      <span className="font-black tabular-nums" style={poppins}>{m.gf}–{m.ga}</span>
    </motion.li>
  );
}
