"use client";

import dynamic from "next/dynamic";
import { notFound, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { usePlayerAvatar } from "@/hooks/usePlayerAvatar";
import { cn } from "@/lib/utils";
import type { CareerKick } from "@/features/sky-shot/career/CareerShotScene";
import { MAX_SCORE, STEP, VENUES } from "@/features/sky-shot/career/careerShot.logic";

const CareerShotScene = dynamic(() => import("@/features/sky-shot/career/CareerShotScene").then((m) => m.CareerShotScene), { ssr: false });

const TIER_POINTS = [10, 30, 60, 85, 100];
const RUNS: ReadonlyArray<{ name: string; kicks: number[] }> = [
  { name: "Perfect · 700 (Golden Ball gala)", kicks: [100, 100, 100, 100, 100, 100, 100] },
  { name: "Great · 520", kicks: [85, 100, 60, 100, 30, 85, 60] },
  { name: "Decent · 285", kicks: [30, 60, 10, 85, 10, 60, 30] },
  { name: "Obvious · 70", kicks: [10, 10, 10, 10, 10, 10, 10] },
];
const BETWEEN_KICKS_MS = 1_600;

const CHIP = "h-10 rounded-full bg-white/10 px-3 text-xs font-bold hover:bg-white/20 disabled:opacity-40";

/**
 * Career Shot prototype (development only): Sky Shot played forward, from the backyard to the World Cup final.
 * `?rest=N` starts with N points banked, `?tools=0` hides the tools, `?points=N` fires that kick a moment after load,
 * `?run=0..3` plays a whole run.
 */
function Lab() {
  const params = useSearchParams();
  const { avatarCustomization } = usePlayerAvatar();
  const [rest, setRest] = useState(() => Math.max(0, Math.min(MAX_SCORE, Number(params.get("rest")) || 0)));
  const [kick, setKick] = useState<CareerKick | null>(null);
  const [landed, setLanded] = useState<string | null>(null);
  const [queue, setQueue] = useState<number[]>([]);
  const [open, setOpen] = useState(() => params.get("tools") !== "0");
  const [banner, setBanner] = useState<{ index: number; key: number } | null>(null);
  const [won, setWon] = useState(false);

  const score = Math.min(MAX_SCORE, rest + (kick?.points ?? 0));
  const done = kick !== null && landed === kick.key;
  const fire = useCallback((points: number) => {
    setRest((banked) => Math.min(MAX_SCORE, banked + (kick?.points ?? 0)));
    setKick({ key: `career-${Date.now()}`, points });
  }, [kick]);
  const jump = (to: number) => { setQueue([]); setKick(null); setWon(false); setRest(to); };
  const fireRef = useRef(fire);
  useEffect(() => { fireRef.current = fire; });

  useEffect(() => {
    const auto = params.get("points");
    const run = params.get("run");
    const timer = window.setTimeout(() => {
      if (auto !== null) fireRef.current(Math.max(0, Number(auto) || 0));
      else if (run !== null && RUNS[Number(run)]) setQueue(RUNS[Number(run)].kicks);
    }, 1_500);
    return () => window.clearTimeout(timer);
  }, [params]);

  const waiting = queue.length > 0 && (kick === null || done);
  useEffect(() => {
    if (!waiting) return;
    const timer = window.setTimeout(() => {
      fireRef.current(queue[0]);
      setQueue((left) => left.slice(1));
    }, kick === null ? 500 : BETWEEN_KICKS_MS);
    return () => window.clearTimeout(timer);
  }, [waiting, queue, kick]);

  const onVenue = useCallback((index: number) => setBanner({ index, key: Date.now() }), []);
  useEffect(() => {
    if (!banner) return;
    const timer = window.setTimeout(() => setBanner(null), 2_600);
    return () => window.clearTimeout(timer);
  }, [banner]);

  const venue = VENUES[Math.min(VENUES.length - 1, Math.floor(score / STEP))];
  return (
    <main className="fixed inset-0 overflow-hidden bg-black text-white">
      <CareerShotScene className="absolute inset-0" customization={avatarCustomization} seed={7} rest={rest} kick={kick} onVenue={onVenue} onLanded={setLanded} onWin={() => setWon(true)} />

      {/* Progress: the eight chapters, the ones you have reached lit. */}
      <div className="pointer-events-none absolute inset-x-0 top-3 flex justify-center">
        <div className="flex items-center gap-1.5 rounded-full bg-black/55 px-3 py-2 backdrop-blur" data-career-progress>
          {VENUES.map((v, i) => (
            <span key={v.id} className={cn("h-2 w-7 rounded-full", i * STEP <= score ? "bg-brand-yellow" : "bg-white/20")} title={v.name} />
          ))}
          <span className="ml-2 text-xs font-black tabular-nums">{score}</span>
        </div>
      </div>

      {banner && !won && (
        <div key={banner.key} className="pointer-events-none absolute inset-x-0 top-[18%] flex justify-center" data-career-banner>
          <div className="animate-in fade-in zoom-in-95 rounded-2xl bg-black/60 px-6 py-3 text-center backdrop-blur duration-500">
            <p className="text-[11px] font-black uppercase tracking-[0.3em] text-brand-yellow">Stage {banner.index + 1} of {VENUES.length}</p>
            <p className="text-3xl font-black">{VENUES[banner.index].name}</p>
          </div>
        </div>
      )}
      {won && (
        <div className="pointer-events-none absolute inset-x-0 top-[14%] flex justify-center" data-career-won>
          <div className="animate-in fade-in zoom-in-90 rounded-3xl bg-black/55 px-8 py-4 text-center backdrop-blur duration-700">
            <p className="text-[11px] font-black uppercase tracking-[0.35em] text-brand-yellow">700 · perfect run</p>
            <p className="text-4xl font-black">Golden Ball winner</p>
          </div>
        </div>
      )}

      <div className="pointer-events-none absolute left-3 top-14 rounded-2xl bg-black/55 px-3 py-2 text-xs font-bold tabular-nums">
        <p className="text-base font-black">{venue.name}</p>
        <p>score {score} / {MAX_SCORE} · banked {rest}</p>
        <p>{kick ? `kick ${kick.points === 0 ? "miss" : `+${kick.points}`}${done ? " (landed)" : ""}` : "waiting"}</p>
        {queue.length > 0 && <p>run: {queue.length} to go</p>}
      </div>
      <button type="button" className={cn(CHIP, "absolute right-3 top-3 bg-black/60")} onClick={() => setOpen((was) => !was)}>{open ? "Hide tools" : "Tools"}</button>

      {open && (
        <div className="absolute inset-x-0 bottom-0 max-h-[44%] space-y-3 overflow-y-auto rounded-t-3xl border-t border-white/15 bg-black/75 p-3 backdrop-blur-md" data-career-lab>
          <section>
            <p className="mb-1 text-[10px] font-black uppercase tracking-widest text-white/60">Go to a ground</p>
            <div className="flex flex-wrap gap-1.5">
              {VENUES.map((v, i) => <button key={v.id} type="button" className={CHIP} onClick={() => jump(i * STEP)}>{i + 1}. {v.name} · {i * STEP}</button>)}
            </div>
          </section>
          <section>
            <p className="mb-1 text-[10px] font-black uppercase tracking-widest text-white/60">Kick from here</p>
            <div className="flex flex-wrap gap-1.5">
              {TIER_POINTS.map((points, tier) => <button key={points} type="button" className={CHIP} disabled={score >= MAX_SCORE} onClick={() => { setQueue([]); fire(points); }}>Tier {tier + 1} · +{points}</button>)}
              <button type="button" className={CHIP} onClick={() => { setQueue([]); fire(0); }}>Miss</button>
            </div>
          </section>
          <section>
            <p className="mb-1 text-[10px] font-black uppercase tracking-widest text-white/60">Watch a whole run from the backyard</p>
            <div className="flex flex-wrap gap-1.5">
              {RUNS.map((run) => <button key={run.name} type="button" className={CHIP} onClick={() => { setKick(null); setWon(false); setRest(0); setQueue(run.kicks); }}>{run.name}</button>)}
            </div>
          </section>
        </div>
      )}
    </main>
  );
}

export default function CareerShotLabPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <Suspense>
      <Lab />
    </Suspense>
  );
}
