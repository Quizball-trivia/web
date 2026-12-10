"use client";

import dynamic from "next/dynamic";
import { notFound, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { BALL_SKINS, formatAltitude, MAX_SCORE } from "@/features/sky-shot/skyShot.logic";
import type { SkyShotKick } from "@/features/sky-shot/SkyShotScene";

const SkyShotScene = dynamic(() => import("@/features/sky-shot/SkyShotScene").then((m) => m.SkyShotScene), { ssr: false });

/**
 * The Sky Shot scene on its own (development only): climb kick by kick without a server run.
 * `?rest=N` starts with N points banked; `?points=N` (0: a miss) fires that kick a moment after load;
 * `?ball=flame|gold|ice|galaxy` picks the streak ball.
 */
function Lab() {
  const params = useSearchParams();
  const auto = params.get("points");
  const skin = BALL_SKINS.find((s) => s.id === params.get("ball")) ?? BALL_SKINS[0];
  const [rest, setRest] = useState(() => Math.max(0, Math.min(MAX_SCORE, Number(params.get("rest")) || 0)));
  const [kick, setKick] = useState<SkyShotKick | null>(null);
  const [apex, setApex] = useState<string | null>(null);
  const altitude = useRef<HTMLSpanElement>(null);
  const onAltitude = useCallback((metres: number) => { if (altitude.current) altitude.current.textContent = formatAltitude(metres); }, []);
  // A new kick banks the one before it, as the game does when the next prompt opens.
  const fire = (points: number) => { setRest((banked) => Math.min(MAX_SCORE, banked + (kick?.points ?? 0))); setKick({ key: `lab-${Date.now()}`, points }); };
  const fireRef = useRef(fire);
  useEffect(() => { fireRef.current = fire; });
  useEffect(() => {
    if (auto === null) return;
    const timer = window.setTimeout(() => fireRef.current(Math.max(0, Number(auto) || 0)), 1_500);
    return () => window.clearTimeout(timer);
  }, [auto]);
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-3 bg-surface-page p-4 text-white">
      <div className="relative h-[60vh] overflow-hidden rounded-3xl">
        <SkyShotScene className="absolute inset-0" customization={null} seed={7} rest={rest} kick={kick} skin={skin} onAltitude={onAltitude} onApex={setApex} />
        <p className="pointer-events-none absolute left-3 top-3 rounded-xl bg-black/50 px-3 py-1 text-lg font-black tabular-nums"><span ref={altitude} data-sky-shot-altitude>0 m</span></p>
        {kick && apex === kick.key && <p className="pointer-events-none absolute inset-x-0 bottom-3 text-center text-lg font-black" data-sky-shot-apex>+{kick.points} → {Math.min(MAX_SCORE, rest + kick.points)}</p>}
      </div>
      <div className="grid grid-cols-4 gap-2 text-sm font-bold">
        {[10, 30, 60, 85, 100].map((points) => <button key={points} type="button" className="h-11 rounded-full bg-white/10" onClick={() => fire(points)}>+{points}</button>)}
        <button type="button" className="h-11 rounded-full bg-white/10" onClick={() => fire(0)}>miss</button>
        <button type="button" className="col-span-2 h-11 rounded-full bg-white/10" onClick={() => { setKick(null); setRest(0); }}>reset</button>
      </div>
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
