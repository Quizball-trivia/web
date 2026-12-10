"use client";

import dynamic from "next/dynamic";
import { notFound, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { BALL_SKINS, formatAltitude, TIER_FLIGHTS } from "@/features/sky-shot/skyShot.logic";
import type { SkyShotKick } from "@/features/sky-shot/SkyShotScene";

const SkyShotScene = dynamic(() => import("@/features/sky-shot/SkyShotScene").then((m) => m.SkyShotScene), { ssr: false });

/**
 * The Sky Shot scene on its own (development only): fire a kick of any rarity tier without a server run.
 * `?tier=0..4|miss` fires that kick a moment after load; `?ball=flame|gold|ice|galaxy` picks the streak ball.
 */
function Lab() {
  const params = useSearchParams();
  const auto = params.get("tier");
  const skin = BALL_SKINS.find((s) => s.id === params.get("ball")) ?? BALL_SKINS[0];
  const [kick, setKick] = useState<SkyShotKick | null>(null);
  const [apex, setApex] = useState<string | null>(null);
  const altitude = useRef<HTMLSpanElement>(null);
  const onAltitude = useCallback((metres: number) => { if (altitude.current) altitude.current.textContent = formatAltitude(metres); }, []);
  const fire = useCallback((tier: number | null) => setKick({ key: `lab-${Date.now()}`, tier }), []);
  useEffect(() => {
    if (auto === null) return;
    const timer = window.setTimeout(() => fire(auto === "miss" ? null : Math.max(0, Math.min(4, Number(auto) || 0))), 1_500);
    return () => window.clearTimeout(timer);
  }, [auto, fire]);
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-3 bg-surface-page p-4 text-white">
      <div className="relative h-[60vh] overflow-hidden rounded-3xl">
        <SkyShotScene className="absolute inset-0" customization={null} seed={7} kick={kick} skin={skin} onAltitude={onAltitude} onApex={setApex} />
        <p className="pointer-events-none absolute left-3 top-3 rounded-xl bg-black/50 px-3 py-1 text-lg font-black tabular-nums"><span ref={altitude} data-sky-shot-altitude>0 m</span></p>
        {kick && apex === kick.key && <p className="pointer-events-none absolute inset-x-0 bottom-3 text-center text-lg font-black" data-sky-shot-apex>{kick.tier === null ? "miss" : `${TIER_FLIGHTS[kick.tier].emoji} tier ${kick.tier}`}</p>}
      </div>
      <div className="grid grid-cols-4 gap-2 text-sm font-bold">
        {TIER_FLIGHTS.map((flight, tier) => <button key={tier} type="button" className="h-11 rounded-full bg-white/10" onClick={() => fire(tier)}>{flight.emoji} {tier}</button>)}
        <button type="button" className="h-11 rounded-full bg-white/10" onClick={() => fire(null)}>miss</button>
        <button type="button" className="col-span-2 h-11 rounded-full bg-white/10" onClick={() => setKick(null)}>reset</button>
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
