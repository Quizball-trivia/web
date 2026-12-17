'use client';

import { useEffect } from 'react';

export type Side = 'me' | 'rival';
export const SIDES: readonly Side[] = ['me', 'rival'];
export const other = (side: Side): Side => (side === 'me' ? 'rival' : 'me');

/** You are cyan, the opponent red: the colours every match uses. */
export const SIDE_COLOR: Record<Side, string> = { me: '#1CB0F6', rival: '#FF4B4B' };

/** A point of the game's prop, as shares of its box from its top left (may lie outside it: −0.2, 1.3). */
export interface PropPoint {
  x: number;
  y: number;
}

/** Where a kick goes: a point of the prop, a player's feet (a pass), or a player's head (a header pass). */
export type KickTarget = PropPoint | Side | { head: Side };

export interface KickOptions {
  /** Seconds in the air (default 0.45). */
  flightS?: number;
  /** How high the ball arcs, as a share of the distance (default 0.35). */
  arc?: number;
  /** After it lands: gone (default), or it drops away and fades (a miss). */
  after?: 'vanish' | 'drop';
  /** Ends this much smaller (going into the board, default 0.3). */
  shrink?: number;
  /**
   * shot: the full strike (default). poke: a quick toe-poke (hot potato). header: he flicks the ball up and heads it,
   * or with `fromHead` the ball is already at his head (it came to him as a header pass).
   */
  style?: 'shot' | 'poke' | 'header';
  fromHead?: boolean;
}

/** A step from his own spot, in figure widths: `dx` towards the middle (negative = back, away from it), `dy` down. */
export interface HomeStep {
  dx: number;
  dy?: number;
}
/** Where a player stands: his own spot, a step from it, or a point of the prop (his feet go there). */
export type Spot = 'home' | HomeStep | PropPoint;
/** Towards the middle and the other player (default), or turned away. */
export type Facing = 'in' | 'out';

export interface MoveOptions {
  /** run (default), walk, tiptoe (arms out, careful steps), hop (one jump to the spot), backpedal (keeps facing). */
  style?: 'run' | 'walk' | 'tiptoe' | 'hop' | 'backpedal';
  /** How long it takes (default: from the distance and the style). */
  ms?: number;
  /** His size there (1 = at his spot). On the board the stage makes him smaller still (further back), so 0.7–0.8 there. */
  scale?: number;
  /** Which way he faces on arrival: in (default), out, or the way he went. */
  face?: Facing | 'travel';
}

/**
 * Held moves (each lasts `ms`, then he is back where he was):
 * look (hand over the eyes, looking one way then the other), phone (a call, hand at the ear), think (hand on the
 * chin), point (at `at`, or ahead), wave, clap, facepalm, juggle (keepy-uppy with his ball), dive (the keeper's dive,
 * `dir` in or out), slide (knee slide towards the middle, fists up), tumble (blown back off his feet, then up),
 * jump (one jump, arms up), stepover, dance, crouch (on your marks), keeper (the set stance, gloves ready).
 * The face-off taunts, at the other player: callout (points at him, then thumb to his own chest), beckon ("come on"),
 * ear (can't hear you), flex, brush (dusts off his shoulder).
 */
export type Act =
  | 'look'
  | 'phone'
  | 'think'
  | 'point'
  | 'wave'
  | 'clap'
  | 'facepalm'
  | 'juggle'
  | 'dive'
  | 'slide'
  | 'tumble'
  | 'jump'
  | 'stepover'
  | 'dance'
  | 'crouch'
  | 'keeper'
  | 'callout'
  | 'beckon'
  | 'ear'
  | 'flex'
  | 'brush';

export interface ActOptions {
  ms?: number;
  /** dive / tumble / slide: towards the middle (in) or away (out). */
  dir?: Facing;
  /** point: what he points at. */
  at?: PropPoint;
}

/** A bubble over his head: symbols only (the app is in many languages). */
export type Emote = '?' | '!' | '!!' | '?!' | '…' | '♪' | '★' | '✓' | '✕' | '💡' | '💥';

/**
 * What a game's search scene can make the two players do. Every call made through `useSceneLoop` stops with the loop:
 * a pending `wait`, `kick`, `move` or `act` never resolves once the search ends, and the stage brings both players
 * home, visible, facing each other.
 */
export interface StageApi {
  /** The kick (a shot, a poke or a header); resolves when the ball lands. */
  kick(side: Side, to: KickTarget, options?: KickOptions): Promise<void>;
  /** Fists up and a jump or two. */
  cheer(side: Side | 'both', ms?: number): void;
  /** Hands out: that one went the other way. */
  sulk(side: Side, ms?: number): void;
  /** His own equipped celebration (the opponent's, or the classic jump); resolves when it is over. */
  celebrate(side: Side): Promise<void>;
  /** Sprinting on the spot (Horserace), until turned off. */
  run(side: Side, on: boolean): void;
  /** Goes somewhere (on the board, back home); resolves on arrival. His ball goes with him at his feet. */
  move(side: Side, to: Spot, options?: MoveOptions): Promise<void>;
  /** Turns in or out where he stands. */
  face(side: Side, facing: Facing): void;
  /** A held move (see Act); resolves when it is over. */
  act(side: Side, act: Act, options?: ActOptions): Promise<void>;
  /** A symbol bubble over his head for `ms` (default 1400). The opponent shows "?" while there is none. */
  emote(side: Side, emote: Emote, ms?: number): void;
  /** Fades him (and his ball) out or back in: the opponent who is not there yet, or vanishes as you reach him. */
  show(side: Side, visible: boolean): void;
  /** His resting ball: at his feet (default) or put away (hands-only scenes). */
  ball(side: Side, mode: 'feet' | 'hidden'): void;
  wait(ms: number): Promise<void>;
  /** Back to the start: both home, visible, facing each other, balls at their feet (the stage calls it). */
  reset(): void;
}

const STOPPED = Symbol('stopped');

/**
 * Runs `body` as a loop while `running`, with an api whose waits, kicks, moves and acts are dropped when it stops (the
 * search ended, or the scene went away). The body loops forever; each pass should end where it started.
 */
export function useSceneLoop(api: StageApi, running: boolean, body: (api: StageApi) => Promise<void>) {
  useEffect(() => {
    if (!running) return;
    let stopped = false;
    const pending = new Set<() => void>();
    const guard = <T,>(promise: Promise<T>) => {
      const scoped = new Promise<T>((resolve, reject) => {
        const cancel = () => reject(STOPPED);
        pending.add(cancel);
        promise.then(
          (value) => {
            pending.delete(cancel);
            if (stopped) reject(STOPPED);
            else resolve(value);
          },
          (error: unknown) => {
            pending.delete(cancel);
            reject(error);
          },
        );
      });
      // Scenes start moves without awaiting them (`void a.move(...)`): their STOPPED rejection is not an error.
      scoped.catch(() => {});
      return scoped;
    };
    const live =
      <A extends unknown[]>(fn: (...args: A) => void) =>
      (...args: A) => {
        if (!stopped) fn(...args);
      };
    const scoped: StageApi = {
      kick: (side, to, options) => guard(api.kick(side, to, options)),
      move: (side, to, options) => guard(api.move(side, to, options)),
      act: (side, act, options) => guard(api.act(side, act, options)),
      celebrate: (side) => guard(api.celebrate(side)),
      wait: (ms) => guard(api.wait(ms)),
      cheer: live(api.cheer),
      sulk: live(api.sulk),
      run: live(api.run),
      face: live(api.face),
      emote: live(api.emote),
      show: live(api.show),
      ball: live(api.ball),
      reset: live(api.reset),
    };
    void (async () => {
      try {
        for (;;) await body(scoped);
      } catch (error) {
        if (error !== STOPPED) throw error;
      }
    })();
    return () => {
      stopped = true;
      api.reset();
      pending.forEach((cancel) => cancel());
      pending.clear();
    };
    // The body is the scene's own script: a new one each render, the same moves.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [api, running]);
}

/** A seeded pick, so a scene's "random" moves are the same every time (no hydration drift, easy to review). */
export function seeded(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return ((s >>> 0) % 10_000) / 10_000;
  };
}
