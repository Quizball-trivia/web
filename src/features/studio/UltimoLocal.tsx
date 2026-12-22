"use client";

import { PLAYERS } from "@/features/playground/fixtures/universe";
import { TITLES } from "@/features/playground/fixtures/ultimo-solo";
import { UltimoGame } from "@/features/ultimo/UltimoGame";
import { addDays, CATEGORIES_PER_DAY, COMPLETE_BONUS, MAX_MISSES, releaseDay, REVEAL_MS, type CategoryResult, type EndReason, type LocalizedText } from "@/features/ultimo/ultimo.logic";
import type { UltimoAnswerResult, UltimoRun } from "@/lib/repositories/ultimo.repo";
import type { Locale } from "@/lib/i18n/locale";
import { useAnsweredCalls, type Answer } from "./answerCalls";

/**
 * Last Answer Standing's daily with no server. Rules and clocks mirror the backend's ultimo.rules.ts. The lists are
 * invented, so nobody can know them: any first and last name counts, a single word is a miss.
 */
const TOTALS = [5, 8, 11, 11, 11];
const GRACE_MS = 1_500;
const turnMs = (said: number) => Math.max(6_000, 20_000 - 2_000 * Math.floor(said / 2));
const same = (text: string): LocalizedText => ({ es: text, en: text, ka: text, tr: text });
const plain = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/\s+/g, " ");
const fullName = (text: string) => /\p{L}{2,}\s+\p{L}{2,}/u.test(text);
const unsaid = (said: string[]) => PLAYERS.filter((p) => !said.some((n) => plain(n) === plain(p)));

function answers(): Answer {
  const today = releaseDay();
  // Guests play the day before: the real page keeps today's for people with an account.
  let day = addDays(today, -1);
  const fresh = () => ({ on: false, version: 1, category: 0, open: false, said: [] as string[], misses: 0, deadline: 0, end: null as EndReason | null, results: [] as CategoryResult[] });
  let s = fresh();
  const kept: string[][] = [];
  const done = () => s.results.length >= CATEGORIES_PER_DAY;
  const settle = (reason: EndReason) => {
    const complete = reason === "complete";
    kept[s.category] = s.said;
    s = { ...s, open: false, end: reason, results: [...s.results, { named: s.said.length, complete, reason, points: s.said.length + (complete ? COMPLETE_BONUS : 0), title: TITLES[s.category], total: TOTALS[s.category] }] };
  };
  const view = (): UltimoRun => {
    if (s.open && Date.now() > s.deadline + GRACE_MS) settle("time");
    const shown = s.open || s.end !== null;
    const left = TOTALS[s.category] - s.said.length;
    return {
      run: { id: `studio-${day}`, version: s.version },
      state: {
        day, category: s.category, totalCategories: CATEGORIES_PER_DAY, title: shown ? TITLES[s.category] : null, hint: null, total: shown ? TOTALS[s.category] : null,
        open: s.open, deadline: s.open ? new Date(s.deadline).toISOString() : null, serverNow: new Date().toISOString(), turnMs: turnMs(s.said.length), said: shown ? s.said.map(same) : [], misses: s.misses,
        settled: s.end ? { ...s.results[s.results.length - 1], reason: s.end, missing: unsaid(s.said).slice(0, left).map(same), missingCount: left } : null,
        results: s.results, done: done(), score: s.results.reduce((sum, r) => sum + r.points, 0), answers: s.results.reduce((sum, r) => sum + r.named, 0), ranked: false,
      },
    };
  };
  const say = (text: string): UltimoAnswerResult => {
    if (!s.open) return "late";
    const repeat = s.said.some((n) => plain(n) === plain(text));
    s = { ...s, version: s.version + 1 };
    if (fullName(text) && !repeat) {
      const said = [...s.said, text];
      s = { ...s, said, misses: 0, deadline: Date.now() + turnMs(said.length) };
      if (said.length >= TOTALS[s.category]) settle("complete");
      return "ok";
    }
    s = { ...s, misses: s.misses + 1 };
    if (s.misses >= MAX_MISSES) settle("misses");
    return repeat ? "repeat" : "wrong";
  };
  return (path, params, body) => {
    switch (path) {
      case "/boards": return { days: { [today]: 1, [addDays(today, -1)]: 1 } };
      case "/current": return s.on && params.get("day") === day ? view() : { run: null };
      case "/start":
        // The page also starts to catch up with its run: only a finished one, or another day, begins again.
        if (!s.on || done() || body.day !== day) s = { ...fresh(), on: true };
        day = String(body.day ?? day);
        return view();
      case "/begin":
        view();
        if (!s.open && !s.end) s = { ...s, version: s.version + 1, open: true, deadline: Date.now() + REVEAL_MS + turnMs(0) };
        return view();
      case "/answer": {
        view();
        const result = say(String(body.answer ?? "").trim());
        return { ...view(), result };
      }
      case "/next":
        view();
        if (s.end && !done()) s = { ...fresh(), on: true, version: s.version + 1, category: s.category + 1, results: s.results };
        return view();
      case "/review": return { day, categories: TITLES.map((title, i) => ({ number: i + 1, title, hint: same(""), answers: [...(kept[i] ?? []), ...unsaid(kept[i] ?? [])].slice(0, TOTALS[i]).map(same) })) };
      case "/leaderboard": return { day, players: 0, top: [], me: null };
      default: return null;
    }
  };
}

export function UltimoLocal({ locale, onExit }: { locale: string; onExit: () => void }) {
  return useAnsweredCalls("/api/v1/ultimo", answers) ? <UltimoGame locale={locale as Locale} onExit={onExit} /> : null;
}
