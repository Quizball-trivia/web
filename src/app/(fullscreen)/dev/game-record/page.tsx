"use client";

import { notFound, useSearchParams } from "next/navigation";
import { Suspense, useState, useSyncExternalStore } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import { GameRecord } from "@/features/play/season3/gamePage/GameRecord";
import { type GameHistory, type HistoryMode, type HistoryPlayer, type VersusHistoryEntry } from "@/features/play/season3/playApi";

/** Invented players and results: "Your record" on a game page, without a session (the query is read from the cache). */
const day = (n: number) => new Date(Date.now() - n * 86_400_000 - 3_600_000).toISOString();
const who = (name: string | null, points: number | null = null, place: number | null = null, jersey = "jersey_blue"): HistoryPlayer => ({ id: name, name, deleted: false, avatarUrl: null, avatarCustomization: name ? { jersey } : null, points, place });
const match = (id: string, n: number, outcome: VersusHistoryEntry["outcome"], points: number, opponents: HistoryPlayer[], extra: Partial<VersusHistoryEntry> = {}): VersusHistoryEntry =>
  ({ id, at: day(n), outcome, walkedOut: false, place: outcome === "win" ? 1 : 2, seats: opponents.length + 1, points, opponents, ...extra });

const PAIRS = [9, 10, 7, 9, 8, 7, 8, 5, 7, 6, 6, 4];
const FIXTURES: Record<string, { modes: HistoryMode[]; history: GameHistory }> = {
  "shared-player": {
    modes: ["solo", "online", "friends"],
    history: {
      game: "shared-player", supports: ["solo", "online", "friends"], modes: ["solo", "friends"], stat: null,
      solo: { plays: 12, average: 7.1, best: 10, max: 10, successes: 1, bestStat: null, last: PAIRS.slice(0, 10).reverse(), trend: 2, recent: PAIRS.map((v, i) => ({ at: day(i), day: null, value: v, max: 10, stat: null, success: v >= 10 })) },
      online: null,
      friends: {
        plays: 7, wins: 4, draws: 0, losses: 3, winRate: 57, currentStreak: 2, bestStreak: 2, last: ["L", "W", "L", "W", "L", "W", "W"],
        recent: [
          match("a", 0, "win", 3, [who("Westport Rio", 2)]),
          match("b", 1, "win", 3, [who("Vale Mika", 1, null, "jersey_red")]),
          match("c", 2, "loss", 14, [who("Oldmere Ana", 19, 1), who("Westport Rio", 11, 3), who("Baytown Leo", 6, 4)], { place: 2 }),
          match("d", 3, "win", 3, [who("Westport Rio", 1)]),
          match("e", 4, "loss", 1, [who("Westport Rio", 3)]),
        ],
        rival: { player: who("Westport Rio"), wins: 2, draws: 0, losses: 1 },
      },
      capped: [],
    },
  },
  "football-darts-501": {
    modes: ["solo", "online"],
    history: {
      game: "football-darts-501", supports: ["solo", "online", "friends"], modes: ["solo", "online"], stat: { key: "darts", better: "low" },
      solo: {
        plays: 6, average: 476.5, best: 501, max: 501, successes: 3, bestStat: 7, last: [389, 501, 460, 501, 470, 501], trend: null,
        recent: [
          { at: day(0), day: null, value: 501, max: 501, stat: 7, success: true },
          { at: day(1), day: null, value: 501, max: 501, stat: 9, success: true },
          { at: day(2), day: null, value: 460, max: 501, stat: 10, success: false },
          { at: day(3), day: null, value: 501, max: 501, stat: 8, success: true },
        ],
      },
      online: {
        plays: 3, wins: 1, draws: 1, losses: 1, winRate: 33, currentStreak: 0, bestStreak: 1, last: ["W", "D", "L"],
        recent: [match("f", 0, "loss", 0, [who("Hillford Teo", 0)], { walkedOut: true }), match("g", 2, "draw", 0, [who("Pine Kai", 0)]), match("h", 5, "win", 0, [{ ...who(null, 0), deleted: true }])],
      },
      friends: null,
      capped: ["online"],
    },
  },
  "football-horserace": {
    modes: ["solo"],
    history: {
      game: "football-horserace", supports: ["solo", "online", "friends"], modes: ["solo"], stat: { key: "picks", better: "low" },
      solo: { plays: 4, average: null, best: null, max: null, successes: 2, bestStat: 11, last: [null, null, null, null], trend: null, recent: [true, false, true, false].map((won, i) => ({ at: day(i * 2), day: null, value: null, max: null, stat: 11 + i, success: won })) },
      online: null, friends: null, capped: [],
    },
  },
  empty: { modes: ["solo", "online"], history: { game: "empty", supports: ["solo", "online"], modes: [], stat: null, solo: null, online: null, friends: null, capped: [] } },
};

export default function GameRecordPreview() {
  if (process.env.NODE_ENV === "production") notFound();
  return <Suspense><ClientOnly /></Suspense>;
}

const noSubscribe = () => () => {};

/** The real page loads the record in the browser only (it needs the session); so does this one. */
function ClientOnly() {
  const browser = useSyncExternalStore(noSubscribe, () => true, () => false);
  return browser ? <Preview /> : null;
}

function Preview() {
  const slug = useSearchParams().get("g") ?? "shared-player";
  const fixture = FIXTURES[slug] ?? FIXTURES["shared-player"]!;
  const [client] = useState(() => new QueryClient());
  return (
    <QueryClientProvider client={client}>
      <div className="min-h-dvh bg-surface-page-alt px-4 py-6 md:px-6">
        <nav className="mx-auto mb-6 flex max-w-[1040px] flex-wrap gap-2 font-poppins text-[12px] text-white/60">
          {Object.keys(FIXTURES).map((key) => <a key={key} href={`?g=${key}`} className={key === slug ? "text-white underline" : "hover:text-white"}>{key}</a>)}
        </nav>
        <div className="mx-auto max-w-[1040px]"><GameRecord key={slug} slug={fixture.history.game} modes={fixture.modes} preview={fixture.history} /></div>
      </div>
    </QueryClientProvider>
  );
}
