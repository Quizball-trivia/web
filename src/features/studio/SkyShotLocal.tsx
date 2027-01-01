"use client";

import { PLAYERS } from "@/features/playground/fixtures/universe";
import { releaseDay } from "@/features/pistas/pistas.logic";
import { SkyShotGame } from "@/features/sky-shot/SkyShotGame";
import type { SkyShotKickResult, SkyShotPrompt, SkyShotResult, SkyShotState } from "@/features/sky-shot/skyShot.game";
import { normalizeGridAnswerText } from "@/lib/football-grid/typeahead";
import { useAnsweredCalls, type Answer } from "./answerCalls";

/**
 * Sky Shot's daily with no server: the real screen, with this page answering its calls. The rules and numbers mirror
 * the backend's sky-shot.rules.ts (KICKS_PER_DAY, KICK_MS, TIER_POINTS, WRONG_LOCK_MS); the prompts are invented.
 */
const KICKS = 7;
const KICK_MS = 25_000;
const LOCK_MS = 1_000;
const TIER_POINTS = [10, 30, 60, 85, 100];
const ASKS = ["scored in the first Aurora Cup", "played for Atlético Aurora", "captained Real Brisa", "wore number 10 for Deportivo Nube", "won Liga Aurora twice", "scored from the halfway line", "played in goal and up front"];

interface Prompt { view: SkyShotPrompt; answers: { name: string; tier: number }[] }
/** Questions of one's own, seven of them: each with its right answers, the best known first. */
export type SkyShotQuestions = ReadonlyArray<{ question: string; answers: readonly string[] }>;
const promptsOf = (questions: SkyShotQuestions): Prompt[] => questions.map(({ question, answers: names }) => ({
  view: { kind: "footballer", question: { en: question }, open: false },
  answers: names.map((name, k) => ({ name, tier: Math.floor((k / names.length) * TIER_POINTS.length) })),
}));
const makePrompts = (): Prompt[] => ASKS.map((ask, i) => {
  // Ten invented players answer each question, the first ones the best known.
  const names = Array.from({ length: 10 }, (_, k) => PLAYERS[(i * 3 + k) % PLAYERS.length] as string);
  return {
    view: { kind: "footballer", question: { en: `Name a player who ${ask}.` }, open: false },
    answers: names.map((name, k) => ({ name, tier: Math.floor(k / 2) })),
  };
});

function newRun(questions?: SkyShotQuestions) {
  const s = { version: 1, kick: 0, open: false, deadline: 0, lock: 0, attempt: 0, last: null as SkyShotState["last"], end: null as "found" | "time" | null, results: [] as SkyShotKickResult[] };
  const prompts = questions ? promptsOf(questions) : makePrompts();
  const used = () => new Set(s.results.map((r) => r.found));
  /** Nobody can know invented answers: the question names an easy and a rare one that were not said yet. */
  const hint = () => {
    const [p, said] = [prompts[s.kick], used()];
    const free = p.answers.filter((a) => !said.has(a.name)).map((a) => a.name);
    p.view = { ...p.view, question: { en: `${p.view.question.en} (Easy: ${free[0]}. Rare: ${free[free.length - 1]}.)` } };
  };
  const settle = (found: { name: string; tier: number } | null) => {
    const p = prompts[s.kick];
    const said = used();
    const easiest = p.answers.find((a) => !said.has(a.name));
    s.results.push({
      prompt: p.view, found: found?.name ?? null, tier: found?.tier ?? null, points: found ? TIER_POINTS[found.tier] : 0, total: p.answers.length,
      obvious: !easiest || easiest.name === found?.name ? null : easiest.name, rarest: p.answers.filter((a) => a.tier === 4 && a.name !== found?.name && !said.has(a.name)).map((a) => a.name),
    });
    s.open = false;
    s.end = found ? "found" : "time";
  };
  const expire = () => { if (s.open && Date.now() > s.deadline) settle(null); };
  const iso = (t: number) => new Date(t).toISOString();
  return {
    /** All kicks settled before this call: one that runs out only now is still to be shown. */
    finished: () => s.results.length >= KICKS,
    view(day: string): { run: { id: string; version: number }; state: SkyShotState } {
      expire();
      const started = s.open || s.end !== null;
      return { run: { id: "studio", version: s.version }, state: {
        day, kick: s.kick, totalKicks: KICKS, kickMs: KICK_MS, tierPoints: TIER_POINTS, maxScore: KICKS * TIER_POINTS[4], prompt: started ? prompts[s.kick].view : null,
        open: s.open, deadline: s.open ? iso(s.deadline) : null, lockedUntil: s.open && s.lock > Date.now() ? iso(s.lock) : null, checkingUntil: null, serverNow: iso(Date.now()),
        attempt: s.attempt, last: s.last, settled: s.end ? { ...s.results[s.results.length - 1], reason: s.end } : null, results: s.results,
        done: s.results.length >= KICKS, score: s.results.reduce((sum, r) => sum + r.points, 0), ranked: false,
      } };
    },
    next() {
      if (s.open || s.results.length >= KICKS) return;
      if (s.end) s.kick += 1;
      Object.assign(s, { version: s.version + 1, open: true, deadline: Date.now() + KICK_MS, lock: 0, attempt: 0, last: null, end: null });
      if (!questions) hint();
    },
    answer(text: string): SkyShotResult {
      expire();
      if (!s.open) return "late";
      if (Date.now() < s.lock) return "locked";
      const typed = normalizeGridAnswerText(text);
      const names = prompts[s.kick].answers.map((a) => ({ a, full: normalizeGridAnswerText(a.name) }));
      const bySurname = names.filter((n) => typed.length > 2 && n.full.split(" ").at(-1) === typed);
      // A surname two of them share names nobody.
      const hit = (names.find((n) => n.full === typed) ?? (bySurname.length === 1 ? bySurname[0] : undefined))?.a;
      const result = !hit ? "wrong" : used().has(hit.name) ? "used" : "ok";
      s.last = { n: s.attempt, kind: result, text: hit?.name ?? text };
      s.attempt += 1;
      s.version += 1;
      if (hit && result === "ok") settle(hit); else if (result === "wrong") s.lock = Date.now() + LOCK_MS;
      return result;
    },
  };
}

const answers = (questions?: SkyShotQuestions) => (): Answer => {
  const day = releaseDay();
  let run: ReturnType<typeof newRun> | null = null;
  return (path, _params, body) => {
    switch (path) {
      case "/boards": return { days: { [day]: 1 } };
      case "/current": return run ? run.view(day) : { run: null };
      // The page also starts to catch up with its run: only a finished one begins again.
      case "/start": if (!run || run.finished()) run = newRun(questions); return run.view(day);
      case "/next": run ??= newRun(questions); run.next(); return run.view(day);
      case "/answer": { run ??= newRun(questions); const result = run.answer(String(body.answer ?? "")); return { ...run.view(day), result }; }
      case "/leaderboard": return { day, players: 0, top: [], me: null };
      default: return null;
    }
  };
};

export function SkyShotLocal({ locale, onExit, questions }: { locale: string; onExit: () => void; questions?: SkyShotQuestions }) {
  return useAnsweredCalls("/api/v1/sky-shot", answers(questions)) ? <SkyShotGame locale={locale} onExit={onExit} /> : null;
}
