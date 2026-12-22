"use client";

import { chainLetters } from "@/features/name-chain/chainLetter";
import { NameChainDaily, type NameChainDailyState } from "@/features/name-chain/NameChainDaily";
import { CLUB, PLAYERS } from "@/features/playground/fixtures/universe";
import { SharedPlayerDaily, type SharedPlayerDailyState } from "@/features/shared-player/SharedPlayerDaily";
import { releaseDay } from "@/features/pistas/pistas.logic";
import { addDays } from "@/features/minuto/minuto.logic";
import type { PracticeStepResponse } from "@/features/name-chain/nameChainPractice.logic";
import { useAnsweredCalls, type Answer } from "./answerCalls";

/**
 * The dailies of Played for Both and Name Chain with no server. Rules and numbers mirror the backend's
 * shared-player-daily.rules.ts and name-chain-daily.rules.ts. Clubs and players are invented, so nobody can know the
 * answers: any first and last name counts (Name Chain: on the right letter), a single word does not.
 */
/** Guests play the day before: the real pages keep today's for people with an account. */
const boards = () => { const today = releaseDay(); return { days: { [today]: 1, [addDays(today, -1)]: 1 } }; };
const iso = (t: number) => new Date(t).toISOString();
const fullName = (text: string) => /\p{L}{2,}\s+\p{L}{2,}/u.test(text);
const plain = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
const player = (i: number) => PLAYERS[i % PLAYERS.length] as string;

const PAIRS = 10;
const RACE_MS = 20_000;
const WRONG_LOCK_MS = 1_000;
const CLUBS = [...Object.values(CLUB), "Union Falkmar", "Sporting Lomada"].map((name) => ({ key: name, name: { es: name, en: name, ka: name, tr: name }, crest: `club:${name}` }));

function sharedPlayerAnswers(): Answer {
  let day = addDays(releaseDay(), -1);
  const pairs = Array.from({ length: PAIRS }, (_, i) => [CLUBS[i % CLUBS.length], CLUBS[(i + 1 + (i % 3)) % CLUBS.length]] as [typeof CLUBS[number], typeof CLUBS[number]]);
  const fresh = () => ({ on: false, version: 1, pair: 0, open: false, deadline: 0, lock: 0, attempt: 0, last: null as SharedPlayerDailyState["last"], end: null as "found" | "time" | null, results: [] as SharedPlayerDailyState["results"] });
  let s = fresh();
  const settle = (found: string | null) => {
    s.results = [...s.results, { clubs: pairs[s.pair], found, total: 12, examples: null, others: [0, 1, 2, 3, 4].map((k) => player(s.pair * 5 + k)) }];
    [s.open, s.end] = [false, found ? "found" : "time"];
  };
  const view = () => {
    if (s.open && Date.now() > s.deadline) settle(null);
    const state: SharedPlayerDailyState = {
      day, pair: s.pair, totalPairs: PAIRS, raceMs: RACE_MS, clubs: s.open || s.end ? pairs[s.pair] : null, open: s.open, deadline: s.open ? iso(s.deadline) : null,
      lockedUntil: s.open && s.lock > Date.now() ? iso(s.lock) : null, serverNow: iso(Date.now()), attempt: s.attempt, last: s.last,
      settled: s.end ? { ...s.results[s.results.length - 1], reason: s.end } : null, results: s.results,
      done: s.results.length >= PAIRS, score: s.results.filter((r) => r.found).length, ranked: false,
    };
    return { run: { id: "studio", version: s.version }, state };
  };
  return (path, params, body) => {
    switch (path) {
      case "/boards": return boards();
      case "/current": return s.on && params.get("day") === day ? view() : { run: null };
      case "/start":
        // The page also starts to catch up with its run: only a finished one, or another day, begins again.
        if (!s.on || s.results.length >= PAIRS || body.day !== day) s = { ...fresh(), on: true };
        day = String(body.day ?? day);
        return view();
      case "/next":
        view();
        if (!s.open && s.results.length < PAIRS) s = { ...s, version: s.version + 1, pair: s.end ? s.pair + 1 : s.pair, open: true, deadline: Date.now() + RACE_MS, lock: 0, attempt: 0, last: null, end: null };
        return view();
      case "/answer": {
        const text = String(body.answer ?? "").trim();
        view();
        if (!s.open) return { ...view(), result: "late" };
        if (Date.now() < s.lock) return { ...view(), result: "locked" };
        const ok = fullName(text);
        s = { ...s, version: s.version + 1, attempt: s.attempt + 1, last: { n: s.attempt, kind: ok ? "ok" : "wrong", text } };
        if (ok) settle(text); else s.lock = Date.now() + WRONG_LOCK_MS;
        return { ...view(), result: ok ? "ok" : "wrong" };
      }
      case "/leaderboard": return { day, players: 0, top: [], me: null };
      default: return null;
    }
  };
}

const chainLetter = (name: string) => { const { letters, at } = chainLetters(name); return plain(letters[at] ?? "").toUpperCase(); };
const startsWith = (name: string, letter: string) => name.split(/\s+/).some((w) => plain(w).startsWith(letter.toLowerCase()));
/** What a typed name is worth on this letter. */
function judge(text: string, letter: string, used: (name: string) => boolean): "ok" | "unknown" | "letter" | "repeat" {
  if (!fullName(text)) return "unknown";
  if (!startsWith(text, letter)) return "letter";
  return used(plain(text)) ? "repeat" : "ok";
}
const initials = (name: string) => name.split(/\s+/).map((w) => plain(w)[0]?.toUpperCase() ?? "");

/** One step of the untimed practice, as POST /practice answers it. The page itself holds the chain. */
function practice(body: Record<string, unknown>): PracticeStepResponse {
  const used = (body.used as string[] | undefined) ?? [];
  const base = { alphabet: "latin" as const, result: null, links: [], last: null, could: [], exhausted: false };
  if (body.op === "start") {
    const name = PLAYERS.find((p) => !used.includes(plain(p)));
    if (!name) return { ...base, letter: "", exhausted: true };
    return { ...base, links: [{ pid: plain(name), name, game: name, given: true }], letter: chainLetter(name) };
  }
  const letter = chainLetter(String(body.tail ?? ""));
  if (body.op === "pass") return { ...base, letter, could: PLAYERS.filter((p) => startsWith(p, letter)).slice(0, 5) };
  const text = String(body.answer ?? "").trim();
  const result = judge(text, letter, (n) => used.includes(n));
  const link = { pid: plain(text), name: text, game: text, given: false };
  return { ...base, result, links: result === "ok" ? [link] : [], letter: result === "ok" ? chainLetter(text) : letter, last: { kind: result, text, name: result === "unknown" ? null : text, starts: initials(text) } };
}

const CHAINS = 3;
const CHAIN_CAP = 30;
const turnMs = (named: number) => Math.max(6_000, 10_000 - Math.floor(named / 5) * 1_000);

function nameChainAnswers(): Answer {
  let day = addDays(releaseDay(), -1);
  type Links = NameChainDailyState["links"];
  const fresh = () => ({ on: false, version: 1, chain: 0, open: false, deadline: 0, links: [] as Links, used: new Set<string>(), attempt: 0, last: null as NameChainDailyState["last"], end: null as "time" | "pass" | "cap" | null, results: [] as number[] });
  let s = fresh();
  const named = () => s.links.filter((l) => !l.given).length;
  const letter = () => chainLetter(s.links.at(-1)?.game ?? "");
  const settle = (end: "time" | "pass" | "cap") => { s = { ...s, open: false, end, results: [...s.results, named()] }; };
  const view = () => {
    if (s.open && Date.now() > s.deadline) settle("time");
    const on = letter();
    const state: NameChainDailyState = {
      day, chain: s.chain, totalChains: CHAINS, chainCap: CHAIN_CAP, links: s.links, letter: on, alphabet: "latin", open: s.open, deadline: s.open ? iso(s.deadline) : null, serverNow: iso(Date.now()),
      turnMs: turnMs(named()), attempt: s.attempt, last: s.last,
      settled: s.end ? { reason: s.end, named: s.results[s.results.length - 1], could: PLAYERS.filter((p) => startsWith(p, on)).slice(0, 5) } : null,
      results: s.results, done: s.results.length >= CHAINS, score: s.results.reduce((a, b) => a + b, 0), longest: Math.max(0, ...s.results), ranked: false,
    };
    return { run: { id: "studio", version: s.version }, state };
  };
  return (path, params, body) => {
    switch (path) {
      case "/boards": return boards();
      case "/current": return s.on && params.get("day") === day ? view() : { run: null };
      case "/start":
        if (!s.on || s.results.length >= CHAINS || body.day !== day) s = { ...fresh(), on: true };
        day = String(body.day ?? day);
        return view();
      case "/next": {
        view();
        if (s.open || s.results.length >= CHAINS) return view();
        const chain = s.end ? s.chain + 1 : s.chain;
        const start = player(chain * 5);
        s = { ...s, version: s.version + 1, chain, open: true, deadline: Date.now() + turnMs(0), links: [{ name: start, game: start, given: true }], used: new Set([...s.used, plain(start)]), attempt: 0, last: null, end: null };
        return view();
      }
      case "/practice": return practice(body);
      case "/pass": view(); if (s.open) settle("pass"); return view();
      case "/answer": {
        const text = String(body.answer ?? "").trim();
        view();
        if (!s.open) return { ...view(), result: "late" };
        const verdict = judge(text, letter(), (n) => s.used.has(n));
        s = { ...s, version: s.version + 1, attempt: s.attempt + 1, last: { n: s.attempt, kind: verdict, text, name: verdict === "unknown" ? null : text, starts: initials(text) } };
        if (verdict === "ok") {
          s = { ...s, attempt: 0, links: [...s.links, { name: text, game: text, given: false }], used: new Set([...s.used, plain(text)]) };
          if (named() >= CHAIN_CAP) settle("cap"); else s.deadline = Date.now() + turnMs(named());
        }
        return { ...view(), result: verdict };
      }
      case "/leaderboard": return { day, players: 0, top: [], me: null };
      default: return null;
    }
  };
}

export function SharedPlayerLocal({ locale, onExit }: { locale: string; onExit: () => void }) {
  return useAnsweredCalls("/api/v1/shared-player", sharedPlayerAnswers) ? <SharedPlayerDaily locale={locale} onExit={onExit} /> : null;
}

export function NameChainLocal({ locale, onExit }: { locale: string; onExit: () => void }) {
  return useAnsweredCalls("/api/v1/name-chain", nameChainAnswers) ? <NameChainDaily locale={locale} onExit={onExit} /> : null;
}
