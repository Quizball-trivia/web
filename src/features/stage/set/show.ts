/**
 * The shared show set: one stage in the stadium (an arch with light beams, a tower per player that fills with their
 * progress, score plates, a clock strip, the same hit / miss / big / win moments) that Darts, Football Draft, Football
 * Clues and Played for Both all stand on, each with its own centre piece. No three.js here.
 */

import type { ComponentType, RefObject } from 'react';
import type { KickKind } from '../kicks';
import type { CalloutWord } from './Callout';
import type { StageSetLayout } from './stageSet';

/** The middle of the set: where a centre piece stands and shots are aimed. */
export const SHOW = { x: 0, y: 4.5, z: -0.6 } as const;
export const SHOW_YOU = '#58CC02';
export const SHOW_RIVAL = '#1CB0F6';

export const SHOW_LAYOUT: StageSetLayout = {
  spots: [{ x: -4, z: 1.3 }, { x: 4, z: 1.3 }],
  frame: { x: 0, y: 3.95, z: -0.4, w: 12, h: 8.3, tilt: 0.06 },
  kickFrom: 'side',
  share: 0.42,
};

export type ShowHitKind = 'in' | 'off' | 'big' | 'win';
export interface ShowHit {
  id: number;
  /** performance.now()/1000 when the ball arrives. */
  at: number;
  x: number;
  y: number;
  z: number;
  seat: number;
  color: string;
  kind: ShowHitKind;
}

/** What a seat's score plate and tower say. */
export interface ShowPlate {
  value: string;
  /** Rounds or legs won, as dots. */
  dots?: { filled: number; total: number };
  /** How near the seat is to winning, 0…1: its tower fills up. */
  share: number;
  /** Has answered / is done for this round. */
  done?: boolean;
}

export interface ShowState<V> {
  /** The view as far as the stage has played it: a score changes when the ball that earned it lands. */
  view: V;
  /** The game's seat numbers in the stage's order (you first). */
  order: readonly number[];
  hits: readonly ShowHit[];
  plates: readonly ShowPlate[];
  /** Whose turn it is, as an index into `order` (null: nobody's). */
  turn: number | null;
  /** The open clock: when it ends and how long it was (ms on performance.now()'s clock). */
  clock: { ends: number; total: number } | null;
  reduced: boolean;
}

/** What a game's cues can do with the set, besides the stage's own moments. */
export interface SetCue {
  locale: string;
  /** The seat strikes their ball at a point of the set; returns when it lands (ms from now). The set shows the new view when it lands, or right away with `live` (the piece has its own reveal to play under the ball). */
  shoot(seat: number, at: { x: number; y: number; z?: number }, kind: ShowHitKind, live?: boolean, /** A set kick (/dev/game-lab). */ kick?: KickKind): number;
  /** The big word over the picture. */
  say(text: string, tone: CalloutWord['tone'], delayMs?: number): void;
  after(ms: number, run: () => void): void;
}

export interface RoomSetSpec<V> {
  /** The centre piece (lazy: it carries three.js). */
  Scene: ComponentType<{ state: RefObject<ShowState<V>> }>;
  /** Its DOM pieces, pinned into the scene. */
  Pins?: ComponentType<{ view: V; order: readonly number[]; locale: string; state: RefObject<ShowState<V>>; /** Each seat's ball image. */ balls: readonly string[] }>;
  plate: (view: V, seat: number) => ShowPlate;
  /** The clock on show (ISO), or null. */
  deadline: (view: V) => string | null;
  /** The winner, for a result that plays its own reveal first and then calls the link's `finish`. */
  winner?: (view: V) => number | null;
  layout?: StageSetLayout;
  partyLayout?: (count: number) => StageSetLayout | null;
}

/** The sideways shiver of the set after a hit. */
export function jolt(now: number, hits: readonly ShowHit[]): number {
  let x = 0;
  for (const h of hits) {
    const t = now - h.at;
    if (t > 0 && t < 0.7) x += Math.exp(-t * 7) * Math.sin(t * 46) * (h.kind === 'big' || h.kind === 'win' ? 0.13 : 0.06);
  }
  return x;
}
