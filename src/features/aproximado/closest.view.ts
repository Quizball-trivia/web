import type { StatSniperQuestion } from "@/lib/domain/dailyChallenge";
import type { AproximadoRoomView } from "./aproximado.views";

/** What the show set needs of a "closest number wins" round, whether it is a match or the daily's slider. */
export interface ClosestSetView {
  phase: "wait" | "guess" | "reveal" | "over";
  round: number;
  totalRounds: number;
  unit: string;
  precision: number;
  /** The ends of the scale; null while nothing may be told about where the answer is. */
  scale: { lo: number; hi: number } | null;
  /** Guesses on the scale. While guessing only your own (the daily's slider). */
  marks: Array<{ seat: number; value: number }>;
  answer: number | null;
  /** This round's points by seat, once revealed. */
  points: Array<{ seat: number; points: number; exact: boolean }>;
  winners: number[];
  scores: Array<{ seat: number; score: number; answered: boolean }>;
  maxScore: number;
  mySeat: number;
  /** The match's sole winner, once it is over. */
  champion: number | null;
  final: boolean;
  deadline: string | null;
}

/** The scale around an answer that keeps the ordinary guesses apart (a wild one is pinned at its end). */
export function closestScale(value: number, guesses: readonly number[], kind?: string): { lo: number; hi: number } {
  const diffs = guesses.map((g) => Math.abs(g - value)).sort((a, b) => a - b);
  const typical = diffs.length ? diffs[Math.floor((diffs.length - 1) / 2)] : 0;
  // Five percent of a year is a century: there one year off and eight off would stand at the same place.
  const least = kind === "year" ? 5 : Math.abs(value) * 0.05;
  const reach = Math.max(typical * 3, ...diffs.filter((d) => d <= typical * 3), least, 1);
  return { lo: value - reach, hi: value + reach };
}

/** 0–1 along the scale; what lies outside stands at its end. */
export const onScale = (value: number, { lo, hi }: { lo: number; hi: number }) => (hi > lo ? Math.min(1, Math.max(0, (value - lo) / (hi - lo))) : 0.5);

export function roomClosestView(view: AproximadoRoomView, deadline: string | null): ClosestSetView {
  const r = view.phase === "guess" || view.phase === "intro" ? null : view.reveal ?? view.results.at(-1) ?? null;
  const marks = (r?.entries ?? []).filter((e) => e.guess !== null).map((e) => ({ seat: e.seat, value: e.guess! }));
  const firsts = (view.standings ?? []).filter((s) => s.place === 1);
  return {
    phase: view.phase === "intro" ? "wait" : view.phase, round: view.round, totalRounds: view.totalRounds, unit: view.question.unit, precision: view.question.precision,
    scale: r && closestScale(r.value, marks.map((m) => m.value), view.question.kind), marks, answer: r?.value ?? null,
    points: (r?.entries ?? []).map((e) => ({ seat: e.seat, points: e.points, exact: e.exact })), winners: r?.winners ?? [],
    scores: view.seats.map((s) => ({ seat: s.seat, score: s.score, answered: s.answered })), maxScore: view.totalRounds * 2, mySeat: view.mySeat,
    champion: view.phase === "over" && firsts.length === 1 ? firsts[0].seat : null, final: view.round + 1 >= view.totalRounds, deadline: view.phase === "guess" ? deadline : null,
  };
}

/** The daily's slider: your needle moves with it, and the score is the running average the results show. */
export function soloClosestView(run: { q: StatSniperQuestion; index: number; questions: number; guess: number; last: { points: number; guess: number | null } | null; total: number; deadline: string | null }): ClosestSetView {
  const { q, last } = run;
  const step = String(q.step).split(".")[1]?.length ?? 0;
  return {
    phase: last ? "reveal" : "guess", round: run.index, totalRounds: run.questions, unit: q.unit, precision: step, scale: { lo: q.min, hi: q.max },
    marks: last && last.guess === null ? [] : [{ seat: 0, value: last?.guess ?? run.guess }], answer: last ? q.value : null, points: last ? [{ seat: 0, points: last.points, exact: last.points >= 100 }] : [], winners: last && last.points >= 60 ? [0] : [],
    scores: [{ seat: 0, score: run.total, answered: last !== null }], maxScore: run.questions * 100, mySeat: 0, champion: null, final: run.index + 1 >= run.questions, deadline: last ? null : run.deadline,
  };
}
