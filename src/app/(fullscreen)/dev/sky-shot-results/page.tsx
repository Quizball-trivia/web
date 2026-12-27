"use client";

import dynamic from "next/dynamic";
import { notFound, useSearchParams } from "next/navigation";
import { Suspense, useMemo, useState } from "react";
import { usePlayerAvatar } from "@/hooks/usePlayerAvatar";
import { cn } from "@/lib/utils";
import type { WordBoard, WordBoardRow } from "@/features/wordgames/daily/wordDaily.api";
import { wordDailyCopy } from "@/features/wordgames/copy";
import { SkyShotEnd, useWideScreen } from "@/features/sky-shot/SkyShotEnd";
import type { SkyShotKickResult, SkyShotPrompt } from "@/features/sky-shot/skyShot.game";

/** What the streak pays at a day count, as the server sends it (the real ladder). */
const PAY_TIERS = [{ from: 1, coins: 300 }, { from: 3, coins: 400 }, { from: 7, coins: 500 }, { from: 14, coins: 650 }, { from: 30, coins: 800 }, { from: 60, coins: 1000 }];
function payFor(days: number) {
  const next = PAY_TIERS.find((tier) => tier.from > days);
  return { today: PAY_TIERS.reduce((coins, tier) => (days >= tier.from ? tier.coins : coins), 300), todayDays: days, next: next ? { days: next.from, coins: next.coins, inDays: next.from - days } : null, tiers: PAY_TIERS };
}

const SkyShotScene = dynamic(() => import("@/features/sky-shot/SkyShotScene").then((m) => m.SkyShotScene), { ssr: false });

// Invented-universe fixtures only (no real questions, answers or players: the web repo is public).
const prompt = (en: string): SkyShotPrompt => ({ kind: "open", question: { en }, open: true });
const KICKS: ReadonlyArray<Omit<SkyShotKickResult, "points" | "tier" | "found"> & { answers: ReadonlyArray<string | null> }> = [
  { prompt: prompt("Name a striker who scored in a Northvale Cup final"), total: 41, obvious: "Elias Brennhart", rarest: ["Odo Kvaratz", "Pim Lauwen", "Sergei Tamm"], answers: ["Elias Brennhart", "Marko Ilvesi", "Dario Vossberg", "Tobin Okafe", "Pim Lauwen"] },
  { prompt: prompt("Name a club that has played in the Eastmere Super League"), total: 63, obvious: "Harbour City", rarest: ["FC Old Mill", "Graywater Athletic", "Kestrel Town"], answers: ["Harbour City", "Ashford Lions", "Copper Vale", "Kestrel Town", "FC Old Mill"] },
  { prompt: prompt("Name a goalkeeper who saved a penalty in a shoot-out final"), total: 28, obvious: "Rasmus Deyn", rarest: ["Ivo Stellan", "Juri Paakko"], answers: ["Rasmus Deyn", "Leon Marquet", "Ivo Stellan", null, "Juri Paakko"] },
  { prompt: prompt("Name a stadium with a roof that opens"), total: 19, obvious: "Silverdome Arena", rarest: ["Parc Lumen"], answers: ["Silverdome Arena", "North Bowl", "Parc Lumen", "Old Quay Ground", "Parc Lumen"] },
  { prompt: prompt("Name a manager who won the league in his first season"), total: 35, obvious: "Gus Halloran", rarest: ["Bram Ostijn", "Theo Valk", "Nils Ardent"], answers: ["Gus Halloran", "Adrien Moss", "Bram Ostijn", "Theo Valk", null] },
  { prompt: prompt("Name a country that has hosted the Continental Cup twice"), total: 12, obvious: "Valdoria", rarest: ["Ostrava Isles"], answers: ["Valdoria", "Merania", "Ostrava Isles", null, "Ostrava Isles"] },
  { prompt: prompt("Name a defender who captained the national team at 21"), total: 22, obvious: "Kai Lindqvist", rarest: ["Matteo Rion", "Sven Arlo"], answers: ["Kai Lindqvist", "Rui Delmar", "Matteo Rion", "Sven Arlo", null] },
];
const POINTS = [10, 30, 60, 85, 100];
/** Whole runs: the rarity tier of each kick (null: a miss). */
const RUNS = {
  great: [4, 3, 2, 4, 1, 3, 2],
  perfect: [4, 4, 4, 4, 4, 4, 4],
  decent: [1, 2, 0, 3, 0, 2, 1],
  misses: [2, null, 0, null, 2, 1, null],
} as const satisfies Record<string, ReadonlyArray<number | null>>;
type RunName = keyof typeof RUNS;

const NAMES = ["NIGHTOWL", "goalhunter_88", "Tiki_Taka", "LunaVerde", "KoKo", "redstripe", "Panenka9", "ULTRA_K", "milo.b", "Zizou_fan", "SANTI", "bluewave", "Atlas", "pressing_mon"];
const COUNTRIES = ["GE", "BR", "MX", "ES", "AR", "TR", "IT", "FR", "DE", "ID", "SA", "GR", "PT", "RU"];
function boardOf(players: number, myScore: number, ranked: boolean): WordBoard {
  const scores = Array.from({ length: Math.min(players, 14) }, (_, i) => Math.max(40, 690 - i * 37 - (i % 3) * 9));
  const row = (rank: number, username: string, score: number, i: number): WordBoardRow => ({ rank, userId: `u-${username}`, username, avatarUrl: null, avatarCustomization: null, country: COUNTRIES[i % COUNTRIES.length], tier: null, score });
  const top = scores.map((score, i) => row(i + 1, NAMES[i % NAMES.length], score, i));
  if (!ranked) return { day: "2026-12-21", players, top, me: null };
  const myRank = players === 1 ? 1 : Math.max(1, Math.min(players, scores.filter((s) => s > myScore).length + 1));
  const me = row(myRank, "TEST111", myScore, 0);
  const withMe = myRank <= top.length ? [...top.slice(0, myRank - 1), me, ...top.slice(myRank - 1)].slice(0, 14).map((r, i) => ({ ...r, rank: i + 1 })) : top;
  return { day: "2026-12-21", players, top: withMe, me };
}

const CHIP = "h-9 rounded-full bg-white/10 px-3 text-xs font-bold hover:bg-white/20";
const ON = "bg-brand-yellow text-black hover:bg-brand-yellow";

/**
 * Sky Shot's result screen on its own (development only), with invented data: every run, signed in or guest, a small
 * or crowded board. Resize the window for the phone and the wide-screen layouts. `?locale=ka`, `?bar=0` without the lab, `?run=perfect`.
 */
function Lab() {
  const params = useSearchParams();
  const locale = params.get("locale") ?? "en";
  const d = wordDailyCopy(locale);
  const { avatarCustomization } = usePlayerAvatar();
  const wide = useWideScreen();
  const [runName, setRunName] = useState<RunName>(() => (Object.keys(RUNS) as RunName[]).find((name) => name === params.get("run")) ?? "great");
  const [member, setMember] = useState(() => params.get("guest") !== "1");
  const [players, setPlayers] = useState(240);
  const [streak, setStreak] = useState(5);
  const [countdown, setCountdown] = useState(true);
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const results = useMemo<SkyShotKickResult[]>(() => RUNS[runName].map((tier, i) => {
    const kick = KICKS[i];
    const found = tier === null ? null : kick.answers[tier] ?? kick.answers[0];
    return { prompt: kick.prompt, total: kick.total, obvious: kick.obvious, rarest: kick.rarest, found, tier, points: tier === null ? 0 : POINTS[tier] };
  }), [runName]);
  const score = results.reduce((sum, r) => sum + r.points, 0);
  const board = useMemo(() => boardOf(players, score, member), [players, score, member]);
  const state = { results, score, maxScore: 700, ranked: member, rank: member ? board.me?.rank : undefined };
  const kick = useMemo(() => ({ key: `end-${runName}`, points: score }), [runName, score]);

  return (
    <div className="fixed inset-0 z-40 select-none overflow-hidden bg-skyshot-deep text-white">
      <SkyShotScene className="absolute inset-0" customization={avatarCustomization} seed={7} rest={0} kick={kick} cover={wide ? 0.1 : 0.6} />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-black/55 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-72 bg-gradient-to-t from-black/70 to-transparent" />
      <div className="pointer-events-none absolute inset-0">
        <div className="relative mx-auto flex h-full max-w-lg flex-col px-4 pb-4 pt-3">
          <SkyShotEnd locale={locale} state={state} number={9} board={board} boardTitle={d.board.title} countdown={countdown ? "09:41:27" : null}
            member={member} streak={member ? { current: streak, best: Math.max(streak, 9), playedToday: true } : null} pay={member ? payFor(Math.max(1, streak)) : null} practiceNote={d.practice}
            signIn={(_placement, className, label) => <a href="#" className={className}>{label}</a>} copied={copied} promptText={(p) => (p ? p.question.en : "")}
            onShare={() => { setCopied(true); window.setTimeout(() => setCopied(false), 1500); }} onArchive={() => undefined} onExit={() => undefined} exitLabel="Close" />
        </div>
      </div>

      {params.get("bar") !== "0" && <div className="absolute bottom-4 left-1/2 z-[60] max-w-[22rem] -translate-x-1/2 rounded-2xl border border-white/15 bg-black/80 p-3 text-white backdrop-blur-md">
        <button type="button" className="text-xs font-black uppercase tracking-[0.18em] text-white/70" onClick={() => setOpen((o) => !o)}>Result lab {open ? "▾" : "▸"}</button>
        {open && (
          <div className="mt-2 space-y-2">
            <div className="flex flex-wrap gap-1.5">{(Object.keys(RUNS) as RunName[]).map((name) => <button key={name} type="button" className={cn(CHIP, runName === name && ON)} onClick={() => setRunName(name)}>{name}</button>)}</div>
            <div className="flex flex-wrap gap-1.5">
              <button type="button" className={cn(CHIP, member && ON)} onClick={() => setMember(true)}>Signed in</button>
              <button type="button" className={cn(CHIP, !member && ON)} onClick={() => setMember(false)}>Guest</button>
              <button type="button" className={cn(CHIP, countdown && ON)} onClick={() => setCountdown((c) => !c)}>Countdown</button>
            </div>
            <div className="flex flex-wrap gap-1.5">{[1, 12, 240].map((n) => <button key={n} type="button" className={cn(CHIP, players === n && ON)} onClick={() => setPlayers(n)}>{n} {n === 1 ? "player" : "players"}</button>)}</div>
            <div className="flex flex-wrap gap-1.5">{[0, 1, 5, 30].map((n) => <button key={n} type="button" className={cn(CHIP, streak === n && ON)} onClick={() => setStreak(n)}>streak {n}</button>)}</div>
          </div>
        )}
      </div>}
    </div>
  );
}

export default function SkyShotResultsLab() {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <Suspense>
      <Lab />
    </Suspense>
  );
}
