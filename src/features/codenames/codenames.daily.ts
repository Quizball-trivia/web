import { createDailyGameCall } from "@/lib/repositories/dailyGameApi";
import { createWordDailyApi, type WordBoard, type WordBoardRow, type WordRun, type WordRunStateBase } from "@/features/wordgames/daily/wordDaily.api";
import type { WordDailyGame } from "@/features/wordgames/daily/wordDaily.games";
import type { WordDailyCalendar } from "@/features/wordgames/daily/wordDaily.logic";
import { codenamesCopy } from "./codenames.copy";
import type { CardKind, CodenamesSoloState } from "./codenames.view";

/** The first day with a word board (the picture dailies before it are gone); the backend's CODENAMES_WORDS_START. */
export const WORDS_START = process.env.NEXT_PUBLIC_CODENAMES_WORDS_START || "2026-12-26";
/** Same calendar as the backend (codenames.days.ts); open-ended, a day exists once it is stored. */
export const CODENAMES_CALENDAR: WordDailyCalendar = { contentStart: WORDS_START, rankedStart: WORDS_START, publishedDays: "open" };

export const codenamesDailyGame = (locale: string): WordDailyGame => {
  const c = codenamesCopy(locale);
  return { modeId: "codenames", route: "/codenames", roomGame: "codenames", brand: c.brand, art: "football-codenames", calendar: CODENAMES_CALENDAR, tag: c.words.tag, lines: c.words.lines };
};

/** Server-held run state (backend codenames.word-daily PublicWordRunState); the board has no clock, so it is never `open`. */
export interface CodenamesDailyState extends WordRunStateBase {
  /** The language the run was started in: its words stay in it. */
  lang: string;
  /** `kind` once flipped; every kind and both meanings once the run is over. */
  cards: Array<{ id: string; word: string; kind: CardKind | null; football?: string; other?: string }>;
  clues: Array<{ word: string; count: number; cards?: Array<{ id: string; why: string }> }>;
  totalClues: number;
  clue: number;
  guessesLeft: number;
  flips: Array<{ card: number; kind: CardKind; clue: number }>;
  end: "complete" | "owngoal" | "clues" | null;
  found: number;
  total: number;
  misses: number;
}
type ServerState = Omit<CodenamesDailyState, "open" | "deadline" | "serverNow">;

const BASE = "/api/v1/codenames/words/daily";
export type CodenamesMove = "flip" | "stop";
const base = createWordDailyApi<CodenamesDailyState, CodenamesMove, unknown>(BASE);
const request = createDailyGameCall(BASE);
const clockless = <R extends { state: ServerState }>(r: R) => ({ ...r, state: { ...r.state, open: false, deadline: null, serverNow: new Date().toISOString() } });
const withRun = (data: WordRun<CodenamesDailyState> | { run: null }) => ("state" in data ? clockless(data as unknown as { run: { id: string; version: number }; state: ServerState }) : data);

/**
 * The shared word-daily client with the board's own moves (no clock, no next, no pass): a flip (the card's board
 * position as the answer), or, with `{ move: "stop" }`, the end of the current clue.
 */
export const codenamesDailyApi: typeof base = {
  ...base,
  current: (day, locale) => base.current(day, locale).then(withRun),
  start: (day, contentVersion, locale, timeoutMs) => base.start(day, contentVersion, locale, timeoutMs).then((r) => clockless(r as unknown as { run: WordRun<CodenamesDailyState>["run"]; state: ServerState })),
  answer: (run, value, locale, extra) => {
    const move: CodenamesMove = extra?.move === "stop" ? "stop" : "flip";
    const body = { runId: run.run.id, version: run.run.version, ...(move === "flip" ? { card: Number(value) } : {}) };
    return request<{ run: WordRun<CodenamesDailyState>["run"]; state: ServerState }>(`/${move}`, "POST", body, locale, { timeoutMs: 8_000 }).then((r) => ({ ...clockless(r), result: move }));
  },
  next: () => Promise.reject(new Error("unsupported")),
  pass: () => Promise.reject(new Error("unsupported")),
};

/** The day's board in words found (the server orders by found, then fewer misses). */
export const loadCodenamesBoard = (day: string, locale: string): Promise<WordBoard> => codenamesDailyApi.leaderboard(day, locale).then((board) => {
  const found = (row: WordBoardRow) => ({ ...row, score: Math.floor(row.score / 100) });
  return { ...board, top: board.top.map(found), me: board.me && found(board.me) };
});

/** The server run in the screens' shape. */
export function toSoloState(s: CodenamesDailyState): CodenamesSoloState {
  return {
    day: s.day,
    cards: s.cards.map((c) => ({ id: c.id, word: c.word, kind: c.kind })),
    clues: s.clues,
    totalClues: s.totalClues,
    total: s.total,
    clue: Math.min(s.clue, Math.max(0, s.clues.length - 1)),
    guessesLeft: s.guessesLeft,
    flips: s.flips.map((f) => ({ cardId: s.cards[f.card]?.id ?? "", kind: f.kind, clue: f.clue })),
    status: s.done ? "done" : "playing",
    endReason: s.end,
    ranked: s.ranked,
    rank: s.rank,
  };
}

/** Both meanings of every word, once the run is over (an older run without its board has none). */
export const meaningsOf = (s: CodenamesDailyState) =>
  s.cards.flatMap((c) => (s.done && c.kind && c.football && c.other ? [{ id: c.id, word: c.word, kind: c.kind, football: c.football, other: c.other }] : []));
