/**
 * The 3D Tic-Tac-Toe prototype's local mock of the game (pure): a series of boards, each a 3×3 of row × column
 * categories; on your turn you name a footballer who fits a square (invented universe, ttt3d.fixtures) and the square is
 * yours, a wrong name loses the turn. Turn clock, skip, draw offers and the series score follow today's game
 * (football-grid). Every change the 3D scene should play out is appended to `events`.
 */

import { GRID_WIN_LINES } from '@/features/football-grid/winLine';
import { findFootballer, fits, tttContent, type TttBoard } from './ttt3d.fixtures';

export type Seat = 'you' | 'rival';
export const otherSeat = (s: Seat): Seat => (s === 'you' ? 'rival' : 'you');

export interface Claim {
  by: Seat;
  name: string;
}

export type SceneEvent =
  | { id: number; kind: 'intro' }
  | { id: number; kind: 'claim'; cell: number; by: Seat; name: string }
  /** `name`: the footballer a wrong answer named, when the game knows him; `typed`: what was typed. */
  | { id: number; kind: 'miss'; by: Seat; cell: number | null; name?: string | null; typed?: string }
  | { id: number; kind: 'win'; by: Seat; line: readonly number[] }
  | { id: number; kind: 'drawn' }
  | { id: number; kind: 'reset' }
  | { id: number; kind: 'celebrate'; by: Seat };

type NewEvent = SceneEvent extends infer E ? (E extends SceneEvent ? Omit<E, 'id'> : never) : never;

/** The live game's default (`FOOTBALL_GRID_DEFAULT_TURN_MS`). */
export const TURN_MS = 40_000;
/** A claim plays out (run, kick, the ball lands) before the next turn's clock starts. */
export const CLAIM_LOCK_MS = 2_900;
/** A miss: the groan. */
export const MISS_LOCK_MS = 1_300;
/** The walk-on: your tifo forms on the far stand, the players come out, the board builds. */
export const INTRO_MS = 4_600;
export const NEXT_BOARD_MS = 1_600;
/** First to this many games takes the series (best of three). */
export const SERIES_WINS = 2;
export const SERIES_GAMES = 3;
/** How long each beat locks the board: the 3D board plays a run and a kick; the staged 2D board only a hop. */
export type NoteCode = 'unknown' | 'used' | 'wrong' | 'locked' | 'skip' | 'timeout' | 'drawRequested' | 'drawAgreed' | 'drawDeclined';

export interface TttTiming {
  introMs: number;
  claimLockMs: number;
  /** A seat whose claims take longer to play out (its kicks are street tricks, which land later). */
  claimLockBySeat?: Partial<Record<Seat, number>>;
  missLockMs: number;
  nextBoardMs: number;
  /** Playground: no turn clock. */
  clockless?: boolean;
}
const claimLock = (s: TttState, who: Seat) => s.timing.claimLockBySeat?.[who] ?? s.timing.claimLockMs;
export const BOARD_TIMING: TttTiming = { introMs: INTRO_MS, claimLockMs: CLAIM_LOCK_MS, missLockMs: MISS_LOCK_MS, nextBoardMs: NEXT_BOARD_MS };

/** A declined draw can't be asked for again for this many turns. */
const DRAW_COOLDOWN_TURNS = 4;

export interface TttState {
  boardNo: number;
  cells: (Claim | null)[];
  turn: Seat;
  opener: Seat;
  status: 'intro' | 'play' | 'won' | 'drawn';
  winner: Seat | null;
  line: readonly number[] | null;
  /** No input until then; the turn clock starts then. */
  lockedUntil: number;
  /** Counts the games shown (a new board or a new series): the board remounts and builds in again on each. */
  round: number;
  turnNumber: number;
  series: { you: number; rival: number; draws: number; game: number; over: boolean };
  draw: { pending: Seat | null; cooldownUntilTurn: number; /** The turn clock left when the offer paused it (ms). */ left: number };
  /** `code` + `by`: what happened, for a screen that says it in its own language (`text` is the English). */
  note: { text: string; code: NoteCode; by: Seat; tone: 'info' | 'bad' | 'good'; at: number } | null;
  events: SceneEvent[];
  nextId: number;
  timing: TttTiming;
}

export type TttAction =
  | { type: 'start'; now: number }
  | { type: 'answer'; cell: number; name: string; now: number }
  | { type: 'skip'; now: number }
  /** `force`: the playground runs the clock out on a press. */
  | { type: 'timeout'; now: number; force?: boolean }
  | { type: 'requestDraw'; now: number }
  | { type: 'answerDraw'; accept: boolean; now: number }
  | { type: 'next'; now: number }
  | { type: 'preview'; what: 'celebrate' | 'intro'; by?: Seat }
  /** The beats change (the staged board switched between flat and lying on the pitch). */
  | { type: 'timing'; timing: TttTiming };

export const boardOf = (s: Pick<TttState, 'boardNo'>): TttBoard => tttContent.boards[s.boardNo % tttContent.boards.length];
/** No deadline in the playground (`timing.clockless`): turns wait for a press. */
export const turnDeadline = (s: TttState) => (s.timing.clockless ? Infinity : s.lockedUntil + TURN_MS);
export const canAct = (s: TttState, now: number) => s.status === 'play' && now >= s.lockedUntil && !s.draw.pending;
export const usedNames = (s: TttState) => new Set(s.cells.flatMap((c) => (c ? [c.name] : [])));

/** Keep the scene's queue short: it only needs what it hasn't played yet. */
const MAX_EVENTS = 24;
function emit(s: TttState, ...events: NewEvent[]): TttState {
  let id = s.nextId;
  const added = events.map((e) => ({ ...e, id: id++ }) as SceneEvent);
  return { ...s, events: [...s.events, ...added].slice(-MAX_EVENTS), nextId: id };
}

/** `firstId`: event ids keep counting across a new series (the scene skips ids it has already played). */
export function initialState(now: number, firstId = 1, timing: TttTiming = BOARD_TIMING, round = 0): TttState {
  const s: TttState = {
    boardNo: 0,
    cells: Array(9).fill(null),
    turn: 'you',
    opener: 'you',
    status: 'intro',
    winner: null,
    line: null,
    lockedUntil: now + timing.introMs,
    round,
    turnNumber: 0,
    series: { you: 0, rival: 0, draws: 0, game: 1, over: false },
    draw: { pending: null, cooldownUntilTurn: 0, left: TURN_MS },
    note: null,
    events: [],
    nextId: firstId,
    timing,
  };
  return emit(s, { kind: 'intro' });
}

/** Once the intro / a claim has played out, the board is live (called on every tick). */
export function settle(s: TttState, now: number): TttState {
  return s.status === 'intro' && now >= s.lockedUntil ? { ...s, status: 'play' } : s;
}

function passTurn(s: TttState, now: number, lock: number): TttState {
  return { ...s, turn: otherSeat(s.turn), turnNumber: s.turnNumber + 1, lockedUntil: now + lock };
}

function finish(s: TttState, winner: Seat | null): TttState {
  const series = { ...s.series };
  if (winner) series[winner] += 1;
  else series.draws += 1;
  series.over = series.you >= SERIES_WINS || series.rival >= SERIES_WINS || series.game >= SERIES_GAMES;
  return { ...s, series, draw: { ...s.draw, pending: null } };
}

export function winningLine(cells: TttState['cells'], by: Seat): readonly number[] | null {
  return GRID_WIN_LINES.find((line) => line.every((i) => cells[i]?.by === by)) ?? null;
}

/** Lines `by` can still complete. */
const openLines = (cells: TttState['cells'], by: Seat) => GRID_WIN_LINES.filter((line) => line.every((i) => !cells[i] || cells[i]!.by === by)).length;

/** No line can be completed by anyone any more. */
export const deadBoard = (cells: TttState['cells']) => openLines(cells, 'you') === 0 && openLines(cells, 'rival') === 0;

export function reduce(s: TttState, a: TttAction): TttState {
  switch (a.type) {
    case 'start':
      return initialState(a.now, s.nextId, s.timing, s.round + 1);
    case 'timing':
      return { ...s, timing: a.timing };
    case 'preview':
      return a.what === 'intro' ? emit(s, { kind: 'intro' }) : emit(s, { kind: 'celebrate', by: a.by ?? 'you' });
    case 'answer': {
      if (!canAct(s, a.now) || s.cells[a.cell] || a.now > turnDeadline(s)) return s;
      const board = boardOf(s);
      const who = s.turn;
      const used = usedNames(s);
      const f = findFootballer(a.name, (x) => !used.has(x.name) && fits(x, board, a.cell));
      if (!f || used.has(f.name) || !fits(f, board, a.cell)) {
        const code: NoteCode = !f ? 'unknown' : used.has(f.name) ? 'used' : 'wrong';
        const text = !f ? 'Not a player we know' : used.has(f.name) ? `${f.name} is already on the board` : `${f.name} doesn't fit that square`;
        const missed = emit(s, { kind: 'miss', by: who, cell: a.cell, name: f && !used.has(f.name) ? f.name : null, typed: a.name });
        return { ...passTurn(missed, a.now, s.timing.missLockMs), note: { text: who === 'you' ? text : `Rival missed: ${text.toLowerCase()}`, code, by: who, tone: who === 'you' ? 'bad' : 'good', at: a.now } };
      }
      const cells = s.cells.slice();
      cells[a.cell] = { by: who, name: f.name };
      let next: TttState = emit({ ...s, cells, note: null }, { kind: 'claim', cell: a.cell, by: who, name: f.name });
      const line = winningLine(cells, who);
      if (line) {
        next = emit({ ...next, status: 'won', winner: who, line, lockedUntil: a.now + claimLock(s, who) }, { kind: 'win', by: who, line });
        return finish(next, who);
      }
      // As live: a board nobody can win any more ends at once, full or not.
      if (cells.every(Boolean) || deadBoard(cells)) {
        next = emit({ ...next, status: 'drawn', lockedUntil: a.now + claimLock(s, who), note: { text: 'Grid locked', code: 'locked', by: who, tone: 'info', at: a.now } }, { kind: 'drawn' });
        return finish(next, null);
      }
      return passTurn(next, a.now, claimLock(s, who));
    }
    case 'skip':
      if (!canAct(s, a.now)) return s;
      return { ...passTurn(s, a.now, 400), note: { text: s.turn === 'you' ? 'You skipped' : 'Rival skipped', code: 'skip', by: s.turn, tone: 'info', at: a.now } };
    case 'timeout':
      if (!canAct(s, a.now) || (!a.force && a.now < turnDeadline(s))) return s;
      return { ...passTurn(emit(s, { kind: 'miss', by: s.turn, cell: null }), a.now, s.timing.missLockMs), note: { text: s.turn === 'you' ? "Time's up — turn passed" : 'Rival ran out of time', code: 'timeout', by: s.turn, tone: s.turn === 'you' ? 'bad' : 'good', at: a.now } };
    case 'requestDraw':
      if (!canAct(s, a.now) || s.turn !== 'you' || s.turnNumber < s.draw.cooldownUntilTurn) return s;
      return { ...s, draw: { ...s.draw, pending: 'you', left: Math.min(TURN_MS, Math.max(0, turnDeadline(s) - a.now)) }, note: { text: 'Draw requested…', code: 'drawRequested', by: 'you', tone: 'info', at: a.now } };
    case 'answerDraw': {
      if (!s.draw.pending) return s;
      if (a.accept) {
        const drawn = emit({ ...s, status: 'drawn', lockedUntil: a.now, note: { text: 'Draw agreed', code: 'drawAgreed', by: 'rival', tone: 'info', at: a.now } }, { kind: 'drawn' });
        return finish(drawn, null);
      }
      // The turn the offer paused carries on with the time it had left.
      return { ...s, lockedUntil: a.now - (TURN_MS - s.draw.left), draw: { pending: null, cooldownUntilTurn: s.turnNumber + DRAW_COOLDOWN_TURNS, left: TURN_MS }, note: { text: 'Draw declined', code: 'drawDeclined', by: 'rival', tone: 'bad', at: a.now } };
    }
    case 'next': {
      if (s.status !== 'won' && s.status !== 'drawn') return s;
      if (s.series.over) return initialState(a.now, s.nextId, s.timing, s.round + 1);
      const opener = otherSeat(s.opener);
      const next: TttState = {
        ...s,
        boardNo: s.boardNo + 1,
        round: s.round + 1,
        cells: Array(9).fill(null),
        turn: opener,
        opener,
        status: 'intro',
        winner: null,
        line: null,
        // Each board opens with its own walk-on (owner QA 12-09), so the turn waits for it.
        lockedUntil: a.now + Math.max(s.timing.nextBoardMs, s.timing.introMs),
        turnNumber: 0,
        series: { ...s.series, game: s.series.game + 1 },
        draw: { pending: null, cooldownUntilTurn: 0, left: TURN_MS },
        note: null,
      };
      return emit(next, { kind: 'reset' }, { kind: 'intro' });
    }
  }
}

/* ── the mock rival (and the demo's autopilot for you) ───────────────── */

const PREFERENCE = [4, 0, 2, 6, 8, 1, 3, 5, 7];

/** Where `seat` plays: a winning square, else a block, else the centre, the corners, the edges. */
export function pickCell(cells: TttState['cells'], seat: Seat): number {
  const free = (i: number) => !cells[i];
  for (const who of [seat, otherSeat(seat)]) {
    for (const line of GRID_WIN_LINES) {
      const mine = line.filter((i) => cells[i]?.by === who).length;
      const open = line.filter(free);
      if (mine === 2 && open.length === 1) return open[0];
    }
  }
  return PREFERENCE.find(free) ?? 0;
}

/** The name `seat` gives: usually one who fits (and isn't used), sometimes a wrong one. */
export function pickName(s: TttState, cell: number, rand: () => number, accuracy = 0.82): string {
  const board = boardOf(s);
  const used = usedNames(s);
  const right = tttContent.footballers.filter((f) => !used.has(f.name) && fits(f, board, cell));
  const wrong = tttContent.footballers.filter((f) => !used.has(f.name) && !fits(f, board, cell));
  const pool = right.length && (rand() < accuracy || !wrong.length) ? right : wrong;
  return pool[Math.floor(rand() * pool.length)]?.name ?? '';
}

/** The rival's answer to your draw offer, by the live bot's rule (`footballGridBotShouldAcceptDraw`). */
export function rivalTakesDraw(s: TttState): boolean {
  const rival = openLines(s.cells, 'rival');
  const you = openLines(s.cells, 'you');
  if (rival === 0) return true;
  if (you === 0) return false;
  return you === rival ? s.cells.filter(Boolean).length >= 6 : you > rival;
}
