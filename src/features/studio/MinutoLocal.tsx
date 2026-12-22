"use client";

import { MinutoGame } from "@/features/minuto/MinutoGame";
import { addDays, GOALS_PER_DAY, releaseDay, type GoalResult, type MinuteValue, type MinutoGoalCard } from "@/features/minuto/minuto.logic";
import type { MinutoRun } from "@/lib/repositories/minuto.repo";
import { CLUB, PLAYERS } from "@/features/playground/fixtures/universe";
import type { Locale } from "@/lib/i18n/locale";
import { useAnsweredCalls, type Answer } from "./answerCalls";

/** What Minute?'s daily with no server. The points mirror the backend's minuto.goal.ts (soloPoints); the matches are invented. */
const points = (minutesOff: number) => (minutesOff === 0 ? 3 : minutesOff <= 2 ? 2 : minutesOff <= 5 ? 1 : 0);

const same = (text: string) => ({ es: text, en: text, ka: text, tr: text });
const CLUBS = [CLUB.aurora, CLUB.brisa, CLUB.nube];
const MINUTES: MinuteValue[] = [[23, 0], [90, 3], [67, 0], [45, 1], [8, 0], [78, 0], [54, 0], [116, 0], [31, 0], [88, 0]].map(([base, added]) => ({ base, added }));

const cards: MinutoGoalCard[] = MINUTES.slice(0, GOALS_PER_DAY).map((m, i) => {
  const late = m.base > 90;
  return {
    id: `invented-${i + 1}`, tier: i < 4 ? "easy" : i < 7 ? "medium" : "hard", comp: "CL", year: 2001 + i, date: `${2001 + i}-05-20`, stage: i % 3 ? "semi" : "final", group: null, leg: null,
    home: { kind: "club", crest: null, name: same(CLUBS[i % 3]) }, away: { kind: "club", crest: null, name: same(CLUBS[(i + 1) % 3]) },
    score: [2, 1], aet: late, pens: null, side: i % 2 ? "away" : "home", scorer: { name: same(PLAYERS[(i * 3) % PLAYERS.length] as string), photo: null }, penalty: i === 5,
    scoreAfter: i % 2 ? [1, 1] : [2, 1], image: null,
  };
});

function answers(): Answer {
  const today = releaseDay();
  const yesterday = addDays(today, -1);
  let version = 1;
  let round = 0;
  let results: GoalResult[] = [];
  let started = false;
  const view = (day: string): MinutoRun => ({
    run: { id: `studio-${day}`, version },
    state: {
      day, round, totalRounds: cards.length, goal: cards[round], settled: results[round] ?? null, results, done: results.length >= cards.length,
      score: results.reduce((sum, r) => sum + r.points, 0), exact: results.filter((r) => r.diff === 0).length, ranked: false,
    },
  });
  let day = yesterday;
  return (path, params, body) => {
    switch (path) {
      // Guests play the day before: the real page keeps today's goals for people with an account.
      case "/boards": return { days: { [today]: 1, [yesterday]: 1 } };
      case "/current": return started && params.get("day") === day ? view(day) : { run: null };
      case "/start":
        // The page also starts to catch up with its run: only a finished one, or another day, begins again.
        if (started && body.day === day && results.length < cards.length) return view(day);
        day = String(body.day ?? day);
        [started, version, round, results] = [true, version + 1, 0, []];
        return view(day);
      case "/guess": {
        const answer = MINUTES[round];
        const diff = Math.abs(Number(body.minute) - answer.base - answer.added);
        if (!results[round]) results = [...results, { goal: cards[round].id, guess: Number(body.minute), answer, diff, points: points(diff) }];
        version += 1;
        return view(day);
      }
      case "/next":
        if (results[round] && round < cards.length - 1) round += 1;
        version += 1;
        return view(day);
      case "/review": return { day, goals: cards.map((goal, i) => ({ number: i + 1, goal, minute: MINUTES[i] })) };
      case "/leaderboard": return { day, players: 0, top: [], me: null };
      default: return null;
    }
  };
}

export function MinutoLocal({ locale, onExit }: { locale: string; onExit: () => void }) {
  return useAnsweredCalls("/api/v1/minuto", answers) ? <MinutoGame locale={locale as Locale} onExit={onExit} /> : null;
}
