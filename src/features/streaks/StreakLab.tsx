"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence } from "motion/react";
import { cn } from "@/lib/utils";
import type { StreakDayState, StreakState } from "@/features/rewards/rewards.api";
import { StreakMoment, type StreakMomentData, type StreakMomentKind } from "./StreakMoment";
import { StreakFlame } from "./StreakFlame";
import { StreakWeek } from "./StreakWeek";
import { StreakRiskCard } from "./StreakNotices";
import { StreakPanel } from "./StreakPanel";
import { AppShellCurrencyPills } from "@/components/layout/app-shell/AppShellCurrencyPills";
import { StreakSheetHost } from "./StreakSheet";
import { openStreakSheet, useStreakSheet } from "./streakSheetStore";

const MOMENTS: StreakMomentKind[] = ["extended", "milestone", "saved", "warning", "lost"];
const STATES = [...MOMENTS, "week"] as const;
type LabState = (typeof STATES)[number];

const MONDAY = "2026-11-30";
const TIERS = [{ from: 1, coins: 300 }, { from: 3, coins: 400 }, { from: 7, coins: 500 }, { from: 14, coins: 650 }, { from: 30, coins: 800 }, { from: 60, coins: 1000 }];
/** The streak's coins for a day count, as the server sends them. */
const payFor = (days: number) => {
  const coins = TIERS.reduce((at, tier) => (days >= tier.from ? tier.coins : at), 300);
  const next = TIERS.find((tier) => tier.from > days);
  return { coins, today: coins, todayDays: days, next: next ? { days: next.from, coins: next.coins, inDays: next.from - days } : null, tiers: TIERS };
};
const day = (i: number) => new Date(Date.parse(`${MONDAY}T00:00:00Z`) + i * 86_400_000).toISOString().slice(0, 10);
const week = (states: StreakDayState[]) => states.map((state, i) => ({ day: day(i), state }));

/** `freezes`: what the saved / warning moments say is left (0 shows their "buy a freeze" button). */
function fixture(kind: StreakMomentKind, freezes: number | null, days: number | null, pay: boolean): StreakMomentData {
  const inHours = (h: number) => new Date(Date.now() + h * 3_600_000 + 12 * 60_000).toISOString();
  switch (kind) {
    case "extended":
      return { kind, days: days ?? 12, rule: "sky_shot", week: week(days === 1 ? ["before", "before", "before", "before", "win", "future", "future"] : ["win", "win", "freeze", "win", "win", "future", "future"]), revealDay: day(4), freezes: 2, freezesMax: 3, pay: pay ? payFor(days ?? 12) : null };
    case "milestone":
      return { kind, days: days ?? 7, rule: "sky_shot", week: week(["win", "win", "win", "win", "win", "win", "win"]), revealDay: day(6), freezes: 3, freezesMax: 3, reward: { coins: pay ? 0 : 300, freeze: true }, pay: pay ? payFor(days ?? 7) : null };
    case "saved":
      return { kind, days: 9, rule: "sky_shot", week: week(["win", "win", "freeze", "today", "future", "future", "future"]), revealDay: day(2), freezes: freezes ?? 1, freezesMax: 3, freezeCoins: 500, savedCount: 1 };
    case "warning":
      return { kind, days: 12, rule: "sky_shot", week: week(["win", "win", "win", "today", "future", "future", "future"]), freezes: freezes ?? 0, freezesMax: 3, freezeCoins: 500, until: inHours(3) };
    case "lost":
      return { kind, days: 23, rule: "sky_shot", week: week(["win", "missed", "missed", "today", "future", "future", "future"]), freezes: 3, freezesMax: 3, until: inHours(30), lost: { canRepair: true, pending: false, repairCoins: 1000 } };
  }
}

const storeFixture = (): StreakState => ({
  rule: "sky_shot", days: 12, countedToday: false, best: 31, freezes: 0, freezesMax: 3, freezeCoins: 500,
  todayEndsAt: new Date(Date.now() + 3 * 3_600_000 + 12 * 60_000).toISOString(),
  week: week(["win", "win", "freeze", "win", "today", "future", "future"]), saved: null, lost: null, nextCelebration: 14,
  milestones: [], every: { days: 30, coins: 0 }, pay: payFor(13),
});

/**
 * Dev only: every streak moment and surface on invented data, `?state=…&replay=1` loops the animation, `&freezes=0`
 * shows the saved moment with none left (its buy button). `&pay=1` shows extended / milestone as Longshot plays them
 * (the day's coins and the ladder; `&days=N` picks the streak length, `&over=scene` the in-game backdrop). `?state=week&sheet=view|freeze|full|repair` opens the sheet.
 */
export function StreakLab() {
  const params = useSearchParams();
  const router = useRouter();
  const state = (STATES as readonly string[]).includes(params.get("state") ?? "") ? (params.get("state") as LabState) : "extended";
  const replay = params.get("replay") === "1";
  const freezesParam = params.get("freezes");
  const freezes = freezesParam != null && Number.isFinite(Number(freezesParam)) ? Number(freezesParam) : null;
  const withPay = params.get("pay") === "1";
  const daysParam = Number(params.get("days"));
  const labDays = Number.isInteger(daysParam) && daysParam > 0 ? daysParam : null;
  const over = params.get("over") === "scene" ? "scene" : "page";
  const [sheetStreak] = useState(storeFixture);
  const [repairUntil] = useState(() => new Date(Date.now() + 30 * 3_600_000).toISOString());
  const variants = useMemo(() => ({
    view: { ...sheetStreak },
    freeze: { ...sheetStreak, freezes: 0 },
    full: { ...sheetStreak, freezes: 3 },
    repair: { ...sheetStreak, days: 0, freezes: 3, lost: { days: 23, lostDay: day(1), canRepair: true, pending: false, repairCoins: 1000, repairUntil } },
  }), [sheetStreak, repairUntil]);
  const sheetParam = params.get("sheet");
  const [sheetVariant, setSheetVariant] = useState<keyof typeof variants>(() => (sheetParam && ["view", "freeze", "full", "repair"].includes(sheetParam) ? sheetParam as keyof typeof variants : "view"));
  const openSheet = (variant: keyof typeof variants) => {
    setSheetVariant(variant);
    openStreakSheet(variant === "freeze" ? "freeze" : "view");
  };
  // The evening card opens the freeze purchase itself: show it on the no-freeze streak that card stands for.
  const liveSheet = useStreakSheet();
  useEffect(() => {
    if (state === "week" && sheetParam && sheetParam in variants) openStreakSheet(sheetParam === "freeze" ? "freeze" : "view");
  }, [state, sheetParam]); // eslint-disable-line react-hooks/exhaustive-deps
  const [run, setRun] = useState(0);
  const [closed, setClosed] = useState(false);
  const data = useMemo(() => (state === "week" ? null : fixture(state, freezes, labDays, withPay)), [state, run, freezes, labDays, withPay]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!replay || state === "week") return;
    const timer = setInterval(() => { setRun((n) => n + 1); setClosed(false); }, 5_500);
    return () => clearInterval(timer);
  }, [replay, state]);

  const go = (next: LabState) => {
    setClosed(false);
    router.replace(`/dev/streak?state=${next}${replay ? "&replay=1" : ""}${freezes != null ? `&freezes=${freezes}` : ""}${withPay ? "&pay=1" : ""}${labDays ? `&days=${labDays}` : ""}${over === "scene" ? "&over=scene" : ""}`);
  };

  return (
    <div className="min-h-dvh bg-surface-page text-white">
      {state === "week" && (
        <div className="mx-auto flex max-w-4xl justify-end gap-1 px-4 pt-6">
          {(["desktop", "mobile"] as const).map(variant => (
            <div key={variant} className={variant === "desktop" ? "hidden xl:flex" : "flex gap-1 xl:hidden"}>
              <AppShellCurrencyPills variant={variant} coins={1200} />
            </div>
          ))}
        </div>
      )}
      {state === "week" ? <Surfaces streak={sheetStreak} onSheet={openSheet} /> : (
        <AnimatePresence mode="wait">
          {data && !closed && (
            <StreakMoment
              key={`${state}:${run}`} data={data} over={over} onClose={() => setClosed(true)} onRepair={() => setClosed(true)} onPlay={() => setClosed(true)}
              onBuyFreeze={() => { setClosed(true); openSheet("freeze"); }}
            />
          )}
        </AnimatePresence>
      )}
      <StreakSheetHost demo streak={liveSheet?.mode === "freeze" ? variants.freeze : variants[sheetVariant]} coins={1200} />
      {closed && (
        <div className="flex min-h-dvh items-center justify-center">
          <button type="button" className="rounded-full bg-white/10 px-5 py-2.5 font-poppins text-sm font-bold" onClick={() => { setRun((n) => n + 1); setClosed(false); }}>Replay</button>
        </div>
      )}
      <nav className="fixed left-1/2 top-12 z-[100] flex max-w-[calc(100vw-16px)] -translate-x-1/2 flex-wrap justify-center gap-1 rounded-full bg-black/60 px-1.5 py-1 backdrop-blur" data-streak-lab-nav>
        {STATES.map((s) => (
          <button key={s} type="button" onClick={() => go(s)} className={cn("rounded-full px-2 py-0.5 font-poppins text-[10px] font-bold uppercase", s === state ? "bg-brand-yellow text-black" : "bg-white/10 text-white/70")}>{s}</button>
        ))}
        <button type="button" onClick={() => { setRun((n) => n + 1); setClosed(false); }} className="rounded-full bg-white/10 px-2 py-0.5 font-poppins text-[10px] font-bold uppercase text-white/70">↻</button>
      </nav>
    </div>
  );
}

/** The quiet surfaces: flame moods, the form-guide week in every state, the evening card and the streak panel / sheet. */
function Surfaces({ streak, onSheet }: { streak: StreakState; onSheet: (variant: "view" | "freeze" | "full" | "repair") => void }) {
  const all: StreakDayState[] = ["win", "freeze", "repair", "missed", "pending", "today", "future"];
  return (
    <div className="mx-auto max-w-4xl space-y-10 px-4 pb-24 pt-8">
      <section>
        <h2 className="mb-4 font-poppins text-sm font-bold uppercase tracking-widest text-white/50">Flame moods</h2>
        <div className="flex flex-wrap items-end gap-8">
          {(["lit", "dim", "frozen", "gold", "out"] as const).map((m) => (
            <div key={m} className="flex flex-col items-center gap-2"><StreakFlame mood={m} size={72} /><span className="text-[11px] uppercase text-white/50">{m}</span></div>
          ))}
        </div>
      </section>
      <section>
        <h2 className="mb-4 font-poppins text-sm font-bold uppercase tracking-widest text-white/50">Week (form guide)</h2>
        <div className="space-y-4">
          <StreakWeek week={week(all)} size="lg" />
          <StreakWeek week={week(["win", "win", "win", "today", "future", "future", "future"])} atRisk />
          <StreakWeek week={week(["before", "before", "win", "win", "freeze", "win", "today"])} size="sm" />
        </div>
      </section>
      <section>
        <h2 className="mb-4 font-poppins text-sm font-bold uppercase tracking-widest text-white/50">Evening card (Play page)</h2>
        <div className="max-w-2xl space-y-2" data-streak-lab-risk>
          <StreakRiskCard streak={streak} />
          <StreakRiskCard streak={{ ...streak, freezes: 0 }} />
        </div>
      </section>
      <section>
        <h2 className="mb-4 font-poppins text-sm font-bold uppercase tracking-widest text-white/50">Your streak (sheet from the Play page flame)</h2>
        <div className="mb-4 flex flex-wrap gap-2">
          {(["view", "full", "repair", "freeze"] as const).map((v) => (
            <button key={v} type="button" onClick={() => onSheet(v)} className="rounded-full bg-white/10 px-4 py-2 font-poppins text-[12px] font-bold uppercase" data-streak-lab-sheet={v}>Open sheet: {v}</button>
          ))}
        </div>
        <div className="max-w-md rounded-[24px] border border-white/10 bg-brand-blue p-4"><StreakPanel streak={streak} coins={1200} demo /></div>
      </section>
    </div>
  );
}
