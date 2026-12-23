"use client";

import { PistasGame } from "@/features/pistas/PistasGame";
import { addDays, CLUES_PER_ROUND, pointsFor, releaseDay, ROUNDS_PER_DAY, type LocalizedText, type PistasClue, type RoundResult } from "@/features/pistas/pistas.logic";
import type { PistasRun } from "@/lib/repositories/pistas.repo";
import { CLUB, PLAYERS } from "@/features/playground/fixtures/universe";
import type { Locale } from "@/lib/i18n/locale";
import { useAnsweredCalls, type Answer } from "./answerCalls";

/**
 * Football Clues' daily with no server. Rules mirror the backend's pistas.rules.ts (the first miss opens a last chance of
 * three clues). The footballers are invented, so nobody can know them: any first and last name counts, a single word is a miss.
 */
const LAST_CHANCE_CLUES = 3;
const same = (text: string): LocalizedText => ({ es: text, en: text });
const CLUBS = Object.values(CLUB);
const cluesOf = (round: number): PistasClue[] => {
  const club = CLUBS[round % CLUBS.length];
  const next = CLUBS[(round + 1) % CLUBS.length];
  return [
    { kind: "confed", icon: "CONMEBOL", text: { es: "Sudamericano", en: "South American" } },
    { kind: "position", icon: "MF", text: { es: "Mediocampista", en: "Midfielder" } },
    { kind: "decade", icon: "2030", text: { es: "Debutó en los 2030", en: "Made his debut in the 2030s" } },
    { kind: "foot", icon: "L", text: { es: "Zurdo", en: "Left-footed" } },
    { kind: "fact", icon: null, text: { es: `Empezó en el ${next}`, en: `Started out at ${next}` } },
    { kind: "fact", icon: null, text: { es: `Fue capitán del ${club} en su primer ascenso`, en: `Captained ${club} to their first promotion` } },
    { kind: "fact", icon: null, text: { es: "Marcó en tres finales seguidas", en: "Scored in three finals in a row" } },
    { kind: "fact", icon: null, text: { es: "Llevó el número 8", en: "Wore the number 8 shirt" } },
    { kind: "fact", icon: null, text: { es: `Volvió al ${next} para retirarse`, en: `Went back to ${next} to retire` } },
    { kind: "fact", icon: null, text: { es: "Hoy dirige a los juveniles del club", en: "Now coaches the club's youth side" } },
  ];
};

function answers(): Answer {
  const today = releaseDay();
  // Guests play the day before: the real page keeps today's for people with an account.
  let day = addDays(today, -1);
  const fresh = () => ({ on: false, version: 1, round: 0, revealed: 1, wrong: 0, ceiling: null as number | null, settled: null as RoundResult | null, answer: "", results: [] as RoundResult[] });
  let s = fresh();
  const done = () => s.results.length >= ROUNDS_PER_DAY;
  const canReveal = () => !s.settled && s.revealed < CLUES_PER_ROUND && (s.ceiling === null || s.revealed < s.ceiling);
  const settle = (result: RoundResult, answer: string = PLAYERS[s.round % PLAYERS.length]) => { s = { ...s, settled: result, answer, results: [...s.results, result] }; };
  const view = (): PistasRun => ({
    run: { id: `studio-${day}`, version: s.version },
    state: {
      day, round: s.round, totalRounds: ROUNDS_PER_DAY, clues: cluesOf(s.round).slice(0, s.revealed), revealed: s.revealed, pointsInPlay: pointsFor(s.revealed), wrongGuesses: s.wrong, ceiling: s.ceiling, canReveal: canReveal(),
      settled: s.settled && { ...s.settled, answer: { display: same(s.answer) } }, results: s.results, done: done(),
      score: s.results.reduce((sum, r) => sum + r.points, 0), solved: s.results.filter((r) => r.outcome === "solved").length, ranked: false,
    },
  });
  return (path, params, body) => {
    switch (path) {
      case "/boards": return { days: { [today]: 1, [addDays(today, -1)]: 1 } };
      case "/current": return s.on && params.get("day") === day ? view() : { run: null };
      case "/leaderboard": return { day, players: 0, top: [], me: null };
      case "/review": return { day, rounds: Array.from({ length: ROUNDS_PER_DAY }, (_, i) => ({ number: i + 1, answer: { display: same(PLAYERS[i % PLAYERS.length]) }, clues: cluesOf(i) })) };
      case "/start":
        // The page also starts to catch up with its run: only a finished one, or another day, begins again.
        if (!s.on || done() || body.day !== day) s = { ...fresh(), on: true };
        day = String(body.day ?? day);
        return view();
      default: break;
    }
    s = { ...s, version: s.version + 1 };
    const missed: RoundResult = { outcome: "missed", clues: s.revealed, points: 0 };
    if (path === "/reveal" && canReveal()) s.revealed += 1;
    if (path === "/giveup" && !s.settled) settle(missed);
    if (path === "/next" && s.settled && !done()) s = { ...fresh(), on: true, version: s.version, round: s.round + 1, results: s.results };
    if (path === "/guess" && !s.settled) {
      const guess = String(body.guess ?? "").trim();
      const correct = /\p{L}{2,}\s+\p{L}{2,}/u.test(guess);
      if (correct) settle({ outcome: "solved", clues: s.revealed, points: pointsFor(s.revealed) }, guess);
      else if (s.wrong > 0) settle(missed);
      else s = { ...s, wrong: 1, ceiling: Math.min(CLUES_PER_ROUND, s.revealed + LAST_CHANCE_CLUES) };
      return { ...view(), correct };
    }
    return view();
  };
}

export function PistasLocal({ locale, onExit }: { locale: string; onExit: () => void }) {
  return useAnsweredCalls("/api/v1/pistas", answers) ? <PistasGame locale={locale as Locale} onExit={onExit} /> : null;
}
