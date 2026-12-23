"use client";

import { BuscaminasGame } from "@/features/buscaminas/BuscaminasGame";
import { addDays, dailyRoundsFor, isDailyDone, PERFECT_BONUS, releaseDay, ROUNDS_PER_DAY, TARGETS_PER_ROUND, type BuscaminasDay, type RoundResult } from "@/features/buscaminas/buscaminas.logic";
import type { BuscaminasRun } from "@/lib/repositories/buscaminas.repo";
import { CLUB, NO_PORTRAIT, PLAYERS } from "@/features/playground/fixtures/universe";
import type { Locale } from "@/lib/i18n/locale";
import { useAnsweredCalls, type Answer } from "./answerCalls";

/** Minesweeper's daily with no server. Rules mirror the backend's buscaminas.rules.ts; clubs, players and mines are invented. */
const CLUBS = Object.values(CLUB);
const PROMPTS = [
  (club: string) => ({ es: `Jugaron en el ${club}`, en: `Played for ${club}` }),
  (club: string) => ({ es: `Marcaron un gol con el ${club}`, en: `Scored for ${club}` }),
  (club: string) => ({ es: `Fueron capitanes del ${club}`, en: `Captained ${club}` }),
];
const boardOf = (day: string): BuscaminasDay => ({
  day, number: 1, contentVersion: 1,
  rounds: Array.from({ length: ROUNDS_PER_DAY }, (_, r) => ({
    id: `round-${r + 1}`, difficulty: r < 2 ? "easy" as const : r < 4 ? "medium" as const : "hard" as const, prompt: PROMPTS[r % PROMPTS.length](CLUBS[r % CLUBS.length]),
    cards: PLAYERS.map((_name, i) => { const at = (i + r * 5) % PLAYERS.length; return { id: `c${at}`, name: PLAYERS[at], img: NO_PORTRAIT }; }),
  })),
});
/** Four of the sixteen, different ones each round. */
const isMine = (round: number, cardId: string) => (Number(cardId.slice(1)) * 7 + round * 3) % 4 === 1;

function answers(): Answer {
  const today = releaseDay();
  // Guests play the day before: the real page keeps today's for people with an account.
  let day = addDays(today, -1);
  const fresh = () => ({ on: false, version: 1, round: 0, picked: [] as string[], mine: null as string | null, settled: null as RoundResult | null, results: [] as RoundResult[], done: false });
  let s = fresh();
  const found = () => s.picked.filter((id) => id !== s.mine).length;
  const view = (): BuscaminasRun => {
    const cards = boardOf(day).rounds[s.round].cards.map((c) => c.id);
    const daily = dailyRoundsFor(day);
    const sum = (rounds: RoundResult[]) => rounds.reduce((total, r) => total + r.points, 0);
    const played = s.settled ? [...s.results, s.settled] : s.results;
    const state = {
      day, round: s.round, picked: s.picked, found: found(), mine: s.mine,
      settled: s.settled && { ...s.settled, reveal: { ok: cards.filter((id) => !isMine(s.round, id)), mines: cards.filter((id) => isMine(s.round, id)) } },
      results: s.results, done: s.done, score: sum(played), dailyRounds: daily, dailyScore: sum(played.slice(0, daily)), ranked: false,
    };
    return { run: { id: `studio-${day}`, version: s.version }, state: { ...state, dailyDone: isDailyDone(state) } };
  };
  return (path, _params, body) => {
    if (path.startsWith("/boards/")) return boardOf(path.slice("/boards/".length));
    if (path === "/boards") return { days: { [today]: 1, [addDays(today, -1)]: 1 } };
    if (path === "/leaderboard") return { day, players: 0, top: [], me: null };
    if (path === "/start") {
      // The page also starts to catch up with its run: only a finished one, or another day, begins again.
      if (!s.on || s.done || body.day !== day) s = { ...fresh(), on: true };
      day = String(body.day ?? day);
      return view();
    }
    s = { ...s, version: s.version + 1 };
    if (path === "/tap" && !s.settled) {
      const id = String(body.cardId);
      const mine = isMine(s.round, id);
      s = { ...s, picked: s.picked.includes(id) ? s.picked : [...s.picked, id], mine: mine ? id : null };
      if (mine) s.settled = { outcome: "mine", found: found(), points: 0 };
      else if (found() >= TARGETS_PER_ROUND) s.settled = { outcome: "perfect", found: found(), points: TARGETS_PER_ROUND + PERFECT_BONUS };
      return { ...view(), ok: !mine };
    }
    if (path === "/bank" && !s.settled) s.settled = { outcome: "banked", found: found(), points: found() };
    if (path === "/next" && s.settled) {
      const results = [...s.results, s.settled];
      const done = results.length >= ROUNDS_PER_DAY;
      s = { ...s, results, done, settled: null, picked: [], mine: null, round: done ? s.round : s.round + 1 };
    }
    return view();
  };
}

export function BuscaminasLocal({ locale, onExit }: { locale: string; onExit: () => void }) {
  return useAnsweredCalls("/api/v1/buscaminas", answers) ? <BuscaminasGame locale={locale as Locale} onExit={onExit} /> : null;
}
