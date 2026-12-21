/**
 * How a 2D game talks to the match stage behind it (docs/season3/GAMES-IN-3D.md): it calls `onCorrect(seat)`,
 * `onScore(seat)`, `onWin(seat)`, `onTurn(seat)`… when those things happen in the game, and the stage plays them out.
 * Calls only append to a short queue the scene reads every frame — they never re-render the game or the scene — and
 * the few things that are state rather than moments (whose turn it is, a held prop, the scoreboard) are kept so a
 * remounted scene (a tier switch) starts from the game as it is.
 */

import { useState } from 'react';
import type { KickKind } from './kicks';

export type StageEventKind = 'intro' | 'turn' | 'correct' | 'miss' | 'score' | 'kick' | 'shoot' | 'win' | 'draw' | 'celebrate' | 'lineup' | 'reset' | 'board';

/** Something a figure can hold up: a bidder's paddle (in its owner's tifo) or a trophy. */
export type StageProp = 'paddle' | 'trophy';

export interface StageEvent {
  id: number;
  kind: StageEventKind;
  /** Index into the stage's seats (null: nobody, or everybody). */
  seat: number | null;
  /** performance.now() when the game called it. */
  at: number;
  /** A kick's target: a point on screen (px in the stage's box) over the ground board, where the ball lands. */
  target?: { x: number; y: number };
  /** A shot at the game's own set: the world point it is aimed at, and whether it goes in or comes back off it. */
  point?: { x: number; y: number; z: number };
  off?: boolean;
  /** A short shot from where the seat stands (no run-up). */
  quick?: boolean;
  /** A kick that wins the game (the overhead kick). */
  finisher?: boolean;
  /** Struck with this kick, not one the stage picks (/dev/game-lab). */
  kick?: KickKind;
}

type Listener = (e: StageEvent) => void;

export interface StageCue {
  /** The walk-on: the players come out and the first seat's tifo goes up. */
  onIntro(): void;
  /** Whose turn it is (null: nobody's, e.g. a reveal both are watching). The camera leans towards them. */
  onTurn(seat: number | null): void;
  /** A right answer / a claim: a small celebration and that half of the stands in its colour. */
  onCorrect(seat: number): void;
  /** A wrong answer, a bust, a timeout: a groan. */
  onMiss(seat: number): void;
  /** Points on the board (a goal, a checkout, a buy): a strike with the seat's ball and the stands going up. */
  onScore(seat: number): void;
  /**
   * With a board lying on the pitch (MatchStage `ground`): the seat runs to it and kicks their ball onto that screen
   * point (groundTarget(cell) gives a cell's), landing after KICK_LAND_MS.
   */
  onKick(seat: number, target: { x: number; y: number }, opts?: { finisher?: boolean }): void;
  /**
   * With a set on the stage (MatchStage `set`): the seat kicks their ball at a point of it. It lands KICK_LAND_MS after
   * the cue (`quick`: QUICK_SHOT_LAND_MS) and, when `off`, bounces back out.
   */
  onShoot(seat: number, point: { x: number; y: number; z: number }, opts?: { off?: boolean; quick?: boolean; finisher?: boolean; kick?: KickKind }): void;
  /** The match is won (null: a draw). The winner's tifo, the winner's celebration, the loser's groan. */
  onWin(seat: number | null): void;
  /** Just the celebration (a preview, a title). */
  onCelebrate(seat: number): void;
  /** The seat's team walks out and lines up beside them (a locked XI). */
  onLineup(seat: number): void;
  /** A new board / round: everyone back to their spots, the stands settle. */
  onReset(): void;
  /** What a seat holds up until told otherwise (null: nothing). */
  setProp(seat: number, prop: StageProp | null): void;
  /** The stadium scoreboard's line (null: dark). Text the game already shows; the board only repeats it. */
  setBoard(text: string | null): void;

  readonly events: readonly StageEvent[];
  readonly active: number | null;
  readonly props: ReadonlyMap<number, StageProp>;
  readonly board: string | null;
  /** For DOM effects outside the canvas (the colour swell); returns the unsubscribe. */
  subscribe(fn: Listener): () => void;
}

const MAX_EVENTS = 32;

export function createStageCue(now: () => number = () => performance.now()): StageCue {
  let nextId = 1;
  let events: StageEvent[] = [];
  let active: number | null = null;
  const props = new Map<number, StageProp>();
  let board: string | null = null;
  const listeners = new Set<Listener>();
  const push = (kind: StageEventKind, seat: number | null, target?: StageEvent['target'], finisher?: boolean, more?: Partial<StageEvent>) => {
    const e: StageEvent = { id: nextId++, kind, seat, at: now(), ...(target ? { target } : {}), ...(finisher ? { finisher } : {}), ...more };
    events = [...events, e].slice(-MAX_EVENTS);
    listeners.forEach((fn) => fn(e));
  };
  return {
    onIntro: () => push('intro', null),
    onTurn(seat) {
      if (seat === active) return;
      active = seat;
      push('turn', seat);
    },
    onCorrect: (seat) => push('correct', seat),
    onMiss: (seat) => push('miss', seat),
    onScore: (seat) => push('score', seat),
    onKick: (seat, target, opts) => push('kick', seat, target, opts?.finisher),
    onShoot: (seat, point, opts) => push('shoot', seat, undefined, opts?.finisher, { point, off: opts?.off, quick: opts?.quick, ...(opts?.kick ? { kick: opts.kick } : {}) }),
    onWin(seat) {
      active = null;
      push(seat === null ? 'draw' : 'win', seat);
    },
    onCelebrate: (seat) => push('celebrate', seat),
    onLineup: (seat) => push('lineup', seat),
    onReset() {
      active = null;
      props.clear();
      push('reset', null);
    },
    setProp(seat, prop) {
      if (prop) props.set(seat, prop);
      else props.delete(seat);
    },
    setBoard(text) {
      if (text === board) return;
      board = text;
      // Listeners only (the scoreboard is DOM): the scene's queue never sees it.
      const e: StageEvent = { id: 0, kind: 'board', seat: null, at: now() };
      listeners.forEach((fn) => fn(e));
    },
    get events() {
      return events;
    },
    get active() {
      return active;
    },
    get props() {
      return props;
    },
    get board() {
      return board;
    },
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
  };
}

/** One cue for the life of the screen (stable: safe in effect deps). */
export function useStageCue(): StageCue {
  const [cue] = useState(() => createStageCue());
  return cue;
}
