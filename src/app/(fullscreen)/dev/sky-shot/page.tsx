"use client";

import dynamic from "next/dynamic";
import { notFound, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { usePlayerAvatar } from "@/hooks/usePlayerAvatar";
import { cn } from "@/lib/utils";
import { formatAltitude, GEAR_LEVELS, gearLevelAt, heightOfScore, MAX_SCORE, metresAt } from "@/features/sky-shot/skyShot.logic";
import type { SkyShotKick } from "@/features/sky-shot/SkyShotScene";
import { BALL_STYLES, type BallStyle } from "@/features/zone-match/zoneMatch.ballSkin";

const SkyShotScene = dynamic(() => import("@/features/sky-shot/SkyShotScene").then((m) => m.SkyShotScene), { ssr: false });

/** What one answer of each rarity tier is worth (backend sky-shot.rules). */
const TIER_POINTS = [10, 30, 60, 85, 100];
/** Whole runs to watch from the grass: seven kicks each, 0 is a miss. */
const RUNS: ReadonlyArray<{ name: string; kicks: number[] }> = [
  { name: "Perfect · 700", kicks: [100, 100, 100, 100, 100, 100, 100] },
  { name: "Great · 520", kicks: [85, 100, 60, 100, 30, 85, 60] },
  { name: "Decent · 285", kicks: [30, 60, 10, 85, 10, 60, 30] },
  { name: "Obvious · 70", kicks: [10, 10, 10, 10, 10, 10, 10] },
  { name: "Two misses · 200", kicks: [60, 0, 10, 0, 60, 30, 40] },
];
/** How long the ball hangs after a kick lands before a run's next one. */
const BETWEEN_KICKS_MS = 2_200;
const COVERS = [{ name: "No panel", value: 0 }, { name: "Result panel", value: 0.47 }, { name: "End panel", value: 0.6 }] as const;

const CHIP = "h-10 rounded-full bg-white/10 px-3 text-xs font-bold hover:bg-white/20 disabled:opacity-40";
const ON = "bg-brand-yellow text-black hover:bg-brand-yellow";

/**
 * The Sky Shot scene on its own (development only): every height, kick, outfit and ball without a server run.
 * `?rest=N` starts with N points banked, `?tools=0` starts with the tools hidden, `?points=N` (0: a miss) fires that kick a moment after load,
 * `?bar=0` shows the scene alone (Game Studio), `?ball=<id>` shows a shop ball instead of yours, `?flag=<code>` plants that country on the Moon (`?flag=` none: ours).
 */
function Lab() {
  const params = useSearchParams();
  const auto = params.get("points");
  const bare = params.get("bar") === "0";
  const { avatarCustomization } = usePlayerAvatar();
  // null: your own equipped ball, as the game plays it.
  const [ball, setBall] = useState<BallStyle | null>(() => BALL_STYLES.find((s) => s.id === params.get("ball"))?.id ?? null);
  const flagParam = params.get("flag");
  const [cover, setCover] = useState(0);
  const [rest, setRest] = useState(() => Math.max(0, Math.min(MAX_SCORE, Number(params.get("rest")) || 0)));
  const [kick, setKick] = useState<SkyShotKick | null>(null);
  const [apex, setApex] = useState<string | null>(null);
  const [queue, setQueue] = useState<number[]>([]);
  const [open, setOpen] = useState(() => !bare && params.get("tools") !== "0");
  const altitude = useRef<HTMLSpanElement>(null);
  const onAltitude = useCallback((metres: number) => { if (altitude.current) altitude.current.textContent = formatAltitude(metres); }, []);

  const score = Math.min(MAX_SCORE, rest + (kick?.points ?? 0));
  const landed = kick !== null && apex === kick.key;
  // A new kick banks the one before it, as the game does when the next prompt opens.
  const fire = useCallback((points: number, from?: number) => {
    setRest((banked) => from ?? Math.min(MAX_SCORE, banked + (kick?.points ?? 0)));
    setKick({ key: `lab-${Date.now()}`, points });
  }, [kick]);
  const jump = (to: number) => { setQueue([]); setKick(null); setRest(to); };
  const fireRef = useRef(fire);
  useEffect(() => { fireRef.current = fire; });
  useEffect(() => {
    if (auto === null) return;
    const timer = window.setTimeout(() => fireRef.current(Math.max(0, Number(auto) || 0)), 1_500);
    return () => window.clearTimeout(timer);
  }, [auto]);

  // A whole run: the next kick goes once the last one has landed and hung for a moment.
  const waiting = queue.length > 0 && (kick === null || landed);
  useEffect(() => {
    if (!waiting) return;
    const timer = window.setTimeout(() => {
      fireRef.current(queue[0]);
      setQueue((left) => left.slice(1));
    }, kick === null ? 600 : BETWEEN_KICKS_MS);
    return () => window.clearTimeout(timer);
  }, [waiting, queue, kick]);

  const level = gearLevelAt(heightOfScore(score));
  const zone = score === 0 ? "kit only" : ["jetpack", "jetpack + goggles + scarf", "jetpack + goggles + scarf + hot-air balloon", "jetpack + goggles + scarf + wings", "jetpack + wings + helmet", "jetpack + wings + helmet + saucer", "jetpack + wings + helmet + saucer with boosters", "jetpack + helmet + rocket to ride", "on the Moon: space suit + flag"][level];
  return (
    <main className="fixed inset-0 overflow-hidden bg-skyshot-deep text-white">
      <SkyShotScene className="absolute inset-0" customization={avatarCustomization} seed={7} rest={rest} kick={kick} cover={open ? Math.max(cover, 0.46) : cover} ball={ball ?? undefined} flag={flagParam === null ? undefined : flagParam || null} onAltitude={onAltitude} onApex={setApex} />
      {cover > 0 && <div className="pointer-events-none absolute inset-x-0 bottom-0 rounded-t-[32px] border-t border-white/15 bg-skyshot-night/80" style={{ height: `${cover * 100}%` }} />}

      {!bare && <div className="pointer-events-none absolute left-3 top-3 rounded-2xl bg-black/60 px-3 py-2 text-xs font-bold tabular-nums">
        <p className="text-2xl font-black"><span ref={altitude} data-sky-shot-altitude>{formatAltitude(metresAt(heightOfScore(rest)))}</span></p>
        <p>score {score} / {MAX_SCORE} · banked {rest}</p>
        <p>gear: {zone}</p>
        <p>{kick ? `kick ${kick.points === 0 ? "miss" : `+${kick.points}`}${landed ? " (landed)" : ""}` : "waiting"}</p>
        {queue.length > 0 && <p>run: {queue.length} kick{queue.length === 1 ? "" : "s"} to go</p>}
      </div>}
      {!bare && <button type="button" className={cn(CHIP, "absolute right-3 top-3 bg-black/60")} onClick={() => setOpen((was) => !was)}>{open ? "Hide tools" : "Tools"}</button>}

      {open && (
        <div className="absolute inset-x-0 bottom-0 max-h-[46%] space-y-3 overflow-y-auto rounded-t-3xl border-t border-white/15 bg-black/75 p-3 backdrop-blur-md" data-sky-shot-lab>
          <section>
            <p className="mb-1 text-[10px] font-black uppercase tracking-widest text-white/60">Go to a height (points banked: {rest})</p>
            <input type="range" min={0} max={MAX_SCORE} step={5} value={rest} onChange={(e) => jump(Number(e.target.value))} className="w-full" aria-label="Points banked" />
            <div className="mt-1 flex flex-wrap gap-1.5">
              <button type="button" className={CHIP} onClick={() => jump(0)}>⚽ Pitch · 0</button>
              <button type="button" className={CHIP} onClick={() => jump(20)}>Jetpack · 20</button>
              {GEAR_LEVELS.map((level) => <button key={level.id} type="button" className={CHIP} onClick={() => jump(level.score)}>+ {level.id} · {level.score} · {formatAltitude(metresAt(heightOfScore(level.score)))}</button>)}
            </div>
          </section>
          <section>
            <p className="mb-1 text-[10px] font-black uppercase tracking-widest text-white/60">Kick from here</p>
            {score >= MAX_SCORE && <p className="mb-2 rounded-xl bg-brand-yellow/15 px-3 py-2 text-xs font-bold text-brand-yellow" data-sky-shot-lab-top>This is the top: {MAX_SCORE} points is a perfect run (seven kicks, the rarest answer every time), so a real game never goes past here. Pick a lower height to kick again.</p>}
            <div className="flex flex-wrap gap-1.5">
              {TIER_POINTS.map((points, tier) => <button key={points} type="button" className={CHIP} disabled={score >= MAX_SCORE} onClick={() => { setQueue([]); fire(points); }}>Tier {tier + 1} · +{points}</button>)}
              <button type="button" className={CHIP} onClick={() => { setQueue([]); fire(0); }}>Miss</button>
            </div>
          </section>
          <section>
            <p className="mb-1 text-[10px] font-black uppercase tracking-widest text-white/60">Watch a whole run from the grass</p>
            <div className="flex flex-wrap gap-1.5">
              {RUNS.map((run) => <button key={run.name} type="button" className={CHIP} onClick={() => { setKick(null); setRest(0); setQueue(run.kicks); }}>{run.name}</button>)}
              <button type="button" className={CHIP} disabled={score === 0} onClick={() => { setQueue([]); fire(score, 0); }}>End-screen replay · {score}</button>
            </div>
          </section>
          <section className="flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] font-black uppercase tracking-widest text-white/60">Ball</span>
            <select value={ball ?? ""} onChange={(e) => setBall((e.target.value || null) as BallStyle | null)} className={cn(CHIP, "text-white")} aria-label="Ball">
              <option value="">Your equipped ball</option>
              {BALL_STYLES.map((b) => <option key={b.id} value={b.id}>{b.label}</option>)}
            </select>
          </section>
          <section className="flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] font-black uppercase tracking-widest text-white/60">Framing</span>
            {COVERS.map((each) => <button key={each.name} type="button" className={cn(CHIP, each.value === cover && ON)} onClick={() => setCover(each.value)}>{each.name}</button>)}
          </section>
        </div>
      )}
    </main>
  );
}

export default function SkyShotLabPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <Suspense>
      <Lab />
    </Suspense>
  );
}
