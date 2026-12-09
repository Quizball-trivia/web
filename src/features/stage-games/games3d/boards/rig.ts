/**
 * The boards group's link between a game's DOM (Body) and its pieces inside the stage canvas (boardScene, lazy): a
 * board that lies on the pitch (the game's real DOM board, mapped onto the grass every time the view changes), DOM
 * pins stood on it (headers, name chips, a resting ball), the seats' own figures (they run, kick and celebrate on
 * the board) and the moments the game asks for. Plain data: no three.js, no React state, so the gallery's 2D chunk
 * never pulls the canvas in and nothing re-renders per frame.
 */

import type { FigureEls } from '@/features/stage/StageFigures';
import type { BallStyle } from '@/features/zone-match/zoneMatch.ballSkin';
import type { AvatarCustomization } from '@/types/game';

export interface RigSeat {
  name: string;
  look: AvatarCustomization;
  ball: BallStyle;
  celebration: string;
  tifo: string | null;
  /** The seat's colour on the board (nameplate, turn ring, claimed squares). */
  color: string;
}

/** Where a figure stands, in world units on the pitch. */
export interface Spot {
  x: number;
  z: number;
  face: 1 | -1;
}

export interface BoardSpec {
  /** The board's width on the pitch (world units; the pitch is 50 × 30, the centre spot at 0,0). */
  worldW: number;
  /** The board's centre along the pitch's depth (+z is towards the camera). */
  centerZ: number;
  /** The camera's angle above the pitch (radians), on a tall open area and a wide one. */
  elev: { tall: number; wide: number };
  /** Share of the open area's height kept above everything for the stands and the crowd. */
  stands: { tall: number; wide: number };
  /** Room kept round the board quad for things stood on it (px: row headers on the left, column headers on top). */
  pads: { left: number; right: number; top: number; bottom: number };
  /** Each seat's spot when nobody is moving (board depth `d`; `wide`: a wide open area). */
  homes: (o: { n: number; w: number; d: number; z: number; wide: boolean }) => Spot[];
  /** The seats' balls' radius (world units): kicked into the board, then resting in the square. */
  ballR: number;
}

export type RigCommand =
  | { kind: 'intro' }
  | { kind: 'kick'; seat: number; screen: { x: number; y: number }; finisher: boolean; at: number }
  | { kind: 'hop'; seat: number }
  | { kind: 'groan'; seat: number }
  | { kind: 'celebrate'; seat: number }
  | { kind: 'draw' }
  | { kind: 'reset' };

export type RigEvent = RigCommand & { id: number; t: number };

/** Something DOM stood upright on the board at a point of the board's own layout box (px). */
export interface Pin {
  el: HTMLElement;
  x: number;
  y: number;
  /** fixed: its own size, translated by (ox, oy) of itself; ball: a ball of world radius `r` resting there. */
  mode: 'fixed' | 'ball';
  ox?: number;
  oy?: number;
  r?: number;
}

export interface Rig {
  spec: BoardSpec;
  seats: RigSeat[];
  reduced: boolean;
  events: RigEvent[];
  push(c: RigCommand): void;
  /** The board element (laid out untransformed; the scene sets its transform) and its layout size. */
  board: HTMLElement | null;
  size: { w: number; h: number };
  pins: Map<string, Pin>;
  pinsVersion: number;
  figures: FigureEls[];
  balls: (HTMLImageElement | null)[];
  turn: number | null;
  /** The scene is mounted / has laid the board on the pitch. */
  mounted: boolean;
  live: boolean;
  set(key: 'mounted' | 'live', value: boolean): void;
  attachBoard(el: HTMLElement | null): void;
  setSize(w: number, h: number): void;
  /** The figure layer's elements (returns the detach). */
  attachFigures(els: FigureEls[]): () => void;
  attachBall(seat: number, el: HTMLImageElement | null): void;
  setSeats(seats: RigSeat[]): void;
  setTurn(seat: number | null): void;
  setReduced(reduced: boolean): void;
  subscribe(fn: () => void): () => void;
}

export function createRig(spec: BoardSpec): Rig {
  let next = 1;
  const listeners = new Set<() => void>();
  const rig: Rig = {
    spec,
    seats: [],
    reduced: false,
    events: [],
    push(c) {
      rig.events = [...rig.events, { ...c, id: next++, t: performance.now() }].slice(-48);
    },
    board: null,
    size: { w: 0, h: 0 },
    pins: new Map(),
    pinsVersion: 0,
    figures: [],
    balls: [],
    turn: null,
    mounted: false,
    live: false,
    set(key, value) {
      if (rig[key] === value) return;
      rig[key] = value;
      listeners.forEach((l) => l());
    },
    attachBoard(el) {
      rig.board = el;
    },
    setSize(w, h) {
      if (rig.size.w !== w || rig.size.h !== h) rig.size = { w, h };
    },
    attachFigures(els) {
      rig.figures = els;
      return () => {
        if (rig.figures === els) rig.figures = [];
      };
    },
    attachBall(seat, el) {
      rig.balls[seat] = el;
    },
    setSeats(seats) {
      rig.seats = seats;
    },
    setTurn(seat) {
      rig.turn = seat;
    },
    setReduced(reduced) {
      rig.reduced = reduced;
    },
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
  };
  return rig;
}

/** Register a pin (a ref callback's work): null removes it. */
export function pinRef(rig: Rig, key: string, pin: Omit<Pin, 'el'>) {
  return (el: HTMLElement | null) => {
    if (el) rig.pins.set(key, { el, ...pin });
    else if (rig.pins.get(key)) rig.pins.delete(key);
    rig.pinsVersion += 1;
  };
}

/** `#rrggbb` → the "H S% L%" triplet the brand's CSS variables hold (so a scope can swap a brand colour). */
export function hslTriplet(hex: string): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex);
  if (!m) return '0 0% 100%';
  const n = parseInt(m[1], 16);
  const r = ((n >> 16) & 255) / 255;
  const g = ((n >> 8) & 255) / 255;
  const b = (n & 255) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  let h = 0;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  if (d) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
  }
  return `${Math.round(((h * 60) + 360) % 360)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%`;
}

/** Black or white text on a colour. */
export function inkOn(hex: string): string {
  const n = parseInt(hex.replace('#', ''), 16);
  const lum = 0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255);
  return lum > 150 ? '#07112b' : '#ffffff';
}
