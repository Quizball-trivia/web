"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Star } from "lucide-react";
import { cn } from "@/lib/utils";
import { poppins } from "@/features/wordgames/ui";
import type { DraftText } from "./draft.copy";
import type { ClubSeason, League } from "./draft.rules";

/** The club stops first and the season keeps rolling a beat longer: the second stop is the one that gets watched. */
export const REEL_STOP_MS = { club: 480, season: 1050 } as const;
/** Which reels a press rolls: a new season keeps the club standing still. */
export type Rolling = boolean | "season";
/** 0 both rolling, 1 the club has stopped, 2 both have. */
export type ReelStage = 0 | 1 | 2;

/** Follows the reels past the moment the draw is known, until the last one stands still. `onStop` fires at each stop. */
export function useReels(spinning: Rolling, onStop?: () => void): ReelStage {
  const reduce = useReducedMotion();
  const [stage, setStage] = useState<ReelStage>(spinning ? 0 : 2);
  const [seasonOnly, setSeasonOnly] = useState(spinning === "season");
  if (spinning && stage !== 0) setStage(0);
  if (spinning && seasonOnly !== (spinning === "season")) setSeasonOnly(spinning === "season");
  const stopped = useRef(onStop);
  useEffect(() => { stopped.current = onStop; });
  const rolling = !!spinning;
  const waiting = stage < 2 && !rolling;
  useEffect(() => {
    if (!waiting) return;
    const stop = (at: ReelStage) => { setStage(at); stopped.current?.(); };
    const timers = reduce ? [setTimeout(() => stop(2), 0)]
      : seasonOnly ? [setTimeout(() => stop(2), REEL_STOP_MS.club)]
      : [setTimeout(() => stop(1), REEL_STOP_MS.club), setTimeout(() => stop(2), REEL_STOP_MS.season)];
    return () => timers.forEach(clearTimeout);
    // One set of timers per spin: the first stop must not restart the second.
  }, [waiting, seasonOnly, reduce]);
  return stage;
}

const SEASONS = Array.from({ length: 31 }, (_, i) => { const y = 1995 + ((i * 7) % 31); return `${y}/${String((y + 1) % 100).padStart(2, "0")}`; });

/** A slot machine: two reels of names in one lit cabinet. Before the press they creep; they blur past, brake, and lock. */
export function SpinCard({ c, spin, league, spinning = false, stage = 2, armed, pool = [], tight }: {
  c: DraftText; spin: ClubSeason; league: League; spinning?: Rolling; stage?: ReelStage; armed?: boolean; pool?: string[]; tight?: boolean;
}) {
  const reduce = useReducedMotion();
  const live = !armed && stage < 2;
  const clubRolls = live && spinning !== "season" && stage < 1;
  // The club of a season-only roll never moved; `held` remembers that once the press is over.
  const [held, setHeld] = useState(false);
  if (spinning && held !== (spinning === "season")) setHeld(spinning === "season");
  const legend = !armed && stage === 2 && spin.legend;
  return (
    <div className={cn("relative rounded-[20px] p-[7px] shadow-xl transition-colors duration-300", legend ? "bg-brand-yellow" : "bg-surface-card")} data-draft-reels={armed ? "armed" : live ? "rolling" : "stopped"}>
      <Bulbs live={live} lit={!armed} dark={legend} />
      <div className="relative grid grid-cols-[1fr_auto] items-stretch gap-1.5">
        <Reel label={c.club} value={spin.club} names={pool} rolling={clubRolls && !held} known={!spinning} stopMs={REEL_STOP_MS.club} armed={armed} sub={league.name} tone="blue" tight={tight} />
        <Reel label={c.season} value={spin.season} names={SEASONS} rolling={live} known={!spinning} stopMs={held ? REEL_STOP_MS.club : REEL_STOP_MS.season} armed={armed} sub={!armed && spin.legend ? c.legendTag : undefined} tone="yellow" tight={tight} />
        {!reduce && !armed && stage === 2 && spin.id && (
          <span key={`${spin.id}|${spin.season}`} aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl">
            <motion.span className="absolute inset-y-0 w-1/3 -skew-x-12 bg-white/45 blur-md" initial={{ left: "-40%" }} animate={{ left: "130%" }} transition={{ duration: 0.55, ease: "easeOut" }} />
          </span>
        )}
      </div>
      {legend && !reduce && <motion.span aria-hidden className="pointer-events-none absolute inset-0 rounded-[20px] ring-4 ring-brand-yellow" initial={{ scale: 1, opacity: 0.9 }} animate={{ scale: 1.14, opacity: 0 }} transition={{ duration: 0.8, ease: "easeOut" }} />}
      <p className="sr-only" aria-live="polite">{!armed && stage === 2 && spin.id ? `${spin.club} ${spin.season}${spin.legend ? ` · ${c.legendTag}` : ""}` : ""}</p>
    </div>
  );
}

/** Two sets of bulbs round the cabinet's edge, taking turns: slowly while it waits, fast while it rolls, all on when it lands. */
function Bulbs({ live, lit, dark }: { live: boolean; lit: boolean; dark: boolean }) {
  const reduce = useReducedMotion();
  const dot = dark ? "#07111d" : "#FFE500";
  const layer = (shift: number) => ({ backgroundImage: `radial-gradient(circle, ${dot} 1.3px, transparent 2px)`, backgroundSize: "16px 7px", backgroundPosition: `${shift}px 0` });
  const blink = (first: boolean) => (reduce || (lit && !live) ? { opacity: 1 } : { opacity: first ? [1, 1, 0.2, 0.2] : [0.2, 0.2, 1, 1] });
  return (
    <span aria-hidden className="pointer-events-none absolute inset-x-3 inset-y-0">
      {(["top-0", "bottom-0"] as const).map((edge) => [0, 8].map((shift) => (
        <motion.span key={`${edge}${shift}${live}${lit}`} className={cn("absolute inset-x-0 h-[7px]", edge)} style={layer(shift)} animate={blink(shift === 0)}
          transition={reduce || (lit && !live) ? { duration: 0.1 } : { duration: live ? 0.22 : 1.2, times: [0, 0.49, 0.5, 1], repeat: Infinity, ease: "linear" }} />
      )))}
    </span>
  );
}

/** A long club name steps down a size, because one long word cannot wrap and would be cut off on a small phone. */
const reelSize = (value: string) => {
  const longestWord = Math.max(...value.split(" ").map((word) => word.length));
  return longestWord >= 13 ? "text-sm lg:text-xl" : value.length > 20 ? "text-base lg:text-xl" : "text-lg lg:text-3xl";
};

/** Brakes to a stop with a small overshoot, like a reel catching its notch. */
const brake = (t: number) => { const u = t - 1; return 1 + 2.1 * u * u * u + 1.1 * u * u; };

function Reel({ label, value, names, rolling, known, stopMs, armed, sub, tone, tight }: {
  label: string; value: string; names: string[]; rolling: boolean; /** The draw is in: brake onto it. */ known: boolean; stopMs: number; armed?: boolean; sub?: string; tone: "blue" | "yellow"; tight?: boolean;
}) {
  const blue = tone === "blue";
  const reduce = useReducedMotion();
  const strip = useRef<HTMLDivElement>(null);
  const pos = useRef(0);
  const moving = !reduce && (rolling || !!armed);
  const target = useRef(value);
  useLayoutEffect(() => { target.current = value; });
  const list = names.length >= 4 ? names : ["· · ·"];
  const reel = useRef(list);
  useLayoutEffect(() => { reel.current = list; });

  useEffect(() => {
    const el = strip.current;
    if (!moving || !el) return;
    const rows = Array.from(el.children) as HTMLElement[];
    const braking = !armed && known;
    const from = pos.current;
    const pitch = rows[0]?.offsetHeight || 30;
    // The distance that makes the brake start at the rolling speed, so the reel never jerks.
    const speed = blue ? 24 : 30;
    const stop = Math.ceil(from + (speed * (stopMs / 1000)) / 4.1) + 1;
    const start = performance.now();
    let last = start, frame = 0;
    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (braking) pos.current = from + (stop - from) * brake(Math.min(1, (now - start) / stopMs));
      else pos.current += dt * (armed ? 1.1 : speed);
      const at = Math.round(pos.current);
      const n = reel.current.length;
      rows.forEach((row, i) => {
        const index = at + i - 2;
        const text = braking && index === stop ? target.current : reel.current[((index % n) + n) % n];
        if (row.textContent !== text) row.textContent = text;
        row.style.transform = `translateY(${(pos.current - index) * pitch}px)`;
      });
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [moving, armed, known, stopMs, blue]);

  return (
    <div className={cn("relative min-w-0 overflow-hidden rounded-2xl px-3 shadow-inner", tight ? "h-10" : "h-[4.6rem] lg:h-28", blue ? "bg-brand-blue text-white" : "min-w-[6.5rem] lg:min-w-[9.5rem] bg-brand-yellow text-surface-page")}>
      {/* The drum: darker where it curves away, a highlight across the middle. */}
      <span aria-hidden className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-b from-black/35 via-transparent to-black/35" />
      {moving ? (
        <div ref={strip} aria-hidden className={cn("absolute inset-x-3 top-1/2 -mt-[15px] lg:-mt-6", armed ? "opacity-45" : !known && "blur-[0.8px]")}>
          {Array.from({ length: 5 }, (_, i) => <span key={i} className="absolute inset-x-0 block h-[30px] truncate text-lg font-black leading-[30px] lg:h-12 lg:text-3xl lg:leading-[3rem]" style={poppins} />)}
        </div>
      ) : (
        <motion.div key={value} initial={reduce ? false : { scale: 1.08 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 600, damping: 16 }} className="relative flex h-full flex-col justify-center" aria-hidden>
          {!tight && <p className={cn("text-[10px] font-bold uppercase leading-tight tracking-[0.12em]", blue ? "text-white/70" : "text-surface-page/70")} style={poppins}>{label}</p>}
          <p className={cn("line-clamp-2 break-words font-black leading-tight", reduce && (rolling || armed) ? "text-lg" : reelSize(value))} style={poppins}>{reduce && (rolling || armed) ? "?" : value}</p>
          {sub && !tight && <p className={cn("flex items-center gap-1 truncate text-[11px] font-semibold leading-tight", blue ? "text-white/75" : "text-surface-page/80")}>{!blue && <Star className="size-3 shrink-0 fill-current" />}<span className="truncate">{sub}</span></p>}
        </motion.div>
      )}
    </div>
  );
}
