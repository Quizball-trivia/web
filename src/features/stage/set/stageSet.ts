/**
 * A game's own set on the match stage: the 3D thing the game is about (a giant dartboard, the mystery card, the two
 * crests, the pitch your team walks onto) stands in the middle of the picture and the game's 2D UI steps aside — under
 * it on a phone, beside it on a wide screen. No three.js here: the game's 2D chunk imports this.
 */

import { createContext, useContext } from 'react';

export interface SetSpot {
  x: number;
  z: number;
}

/** The box (world units) the camera always keeps whole, whatever the screen's shape, and how steeply it looks down. */
export interface SetFrame {
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  /** Radians above the horizon. */
  tilt: number;
}

export interface StageSetLayout {
  /** Where each seat's figure stands (seat 0 is the viewer). */
  spots: readonly SetSpot[];
  frame: SetFrame;
  /** Where a run-up ends: in front of the set, or beside it (a wide picture: nobody stands over the game). */
  kickFrom?: 'front' | 'side';
  /** The scene's share of a phone's height. */
  share?: number;
}

/** A piece of the game's DOM pinned to a point of the 3D scene (crisp words in any language, real crests). */
export interface SetAnchor {
  el: HTMLElement;
  /** Writes the point and returns false while the piece is hidden. `s` scales it, `yaw` turns it (radians), `o` fades it. */
  at: (now: number, out: AnchorPoint) => boolean;
  /** The element's width in world units at scale 1: it shrinks and grows with the camera. */
  width: number;
}

export interface AnchorPoint {
  x: number;
  y: number;
  z: number;
  s: number;
  yaw: number;
  roll: number;
  o: number;
}

/** What a game's board, its HUD and its 3D scene share while the set is on screen. */
export interface StageSetLink {
  readonly anchors: Set<SetAnchor>;
  /** What only this screen knows (the place picked, the reels rolling), read by the scene every frame. */
  readonly local: Map<string, unknown>;
  set(key: string, value: unknown): void;
  /** The scene tells the board something was tapped in it. */
  onTap: ((id: string) => void) | null;
  /** A result that plays its own reveal says when it is over: the winner celebrates then. */
  finish: (() => void) | null;
  /** Hang a handler on the link; returns its removal. */
  listen(kind: 'tap', fn: (id: string) => void): () => void;
  listen(kind: 'finish', fn: () => void): () => void;
}

export function createStageSetLink(): StageSetLink {
  const local = new Map<string, unknown>();
  const link: StageSetLink = {
    anchors: new Set(),
    local,
    set: (key, value) => void local.set(key, value),
    onTap: null,
    finish: null,
    listen: (kind: 'tap' | 'finish', fn: ((id: string) => void) | (() => void)) => {
      if (kind === 'tap') link.onTap = fn as (id: string) => void;
      else link.finish = fn as () => void;
      return () => {
        if (kind === 'tap' && link.onTap === fn) link.onTap = null;
        if (kind === 'finish' && link.finish === fn) link.finish = null;
      };
    },
  };
  return link;
}

export const StageSetContext = createContext<StageSetLink | null>(null);

/** The set this screen is played on, or null: no set is showing and the board draws everything itself. */
export const useStageSet = () => useContext(StageSetContext);

/** From the foot's touch on the ball to the ball reaching the set, and the whole shot from the cue (seconds). */
export const SHOT_CONTACT_S = 0.72;
export const SHOT_FLIGHT_S = 0.62;
export const SHOT_LAND_S = SHOT_CONTACT_S + SHOT_FLIGHT_S;

/** How far back the camera stands to keep `frame` whole in a view of this shape (vertical field of view in degrees). */
export function frameDistance(frame: SetFrame, aspect: number, fov: number): number {
  const tan = Math.tan((fov * Math.PI) / 360);
  return Math.max(frame.h / 2 / tan, frame.w / 2 / (tan * Math.max(0.2, aspect)));
}
