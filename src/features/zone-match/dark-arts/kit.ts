/**
 * Dark Arts: goal celebrations that involve the beaten player. Once the ball is in the net the picture cuts to the two
 * of them and a short scene plays, every bit of it a pure function of `u`, the seconds since that cut.
 *
 * A scene is written in one frame whichever goal it is at: `at` runs the way the scorer attacks (0 = the middle of the
 * shot), y up, z towards the camera. `playScene` lays it over a goal's script; the players' cut-outs, the drawn props
 * (DarkArtSprites, DOM, so they can pass in front of the players) and the solid ones (DarkArtProps, in the canvas) all
 * read it from there.
 */

import * as THREE from 'three';
import { FULL_GROUND, FULL_H, FULL_W, HIP_Y, armJoints, reachArm, type ArmPose, type ArmSegments, type FullBodyPose, type HandShape } from '../zoneMatch.fullBody';
import type { ZoneSide } from '../zoneMatch.rules';
import { CUTOUT_H, type CutoutPose } from '../zoneMatch3d.clips';
import { GOAL_X, attackDir, yawToward } from '../zoneMatch3d.layout';
import { NO_FX, lerp, seg, smooth, type ActorFrame, type Script } from '../zoneMatch3d.script';
import type { Sprite, SpriteKind, Wear } from './types';

/** The middle of the shot: this far short of the goal line, on the camera's side of the middle. */
export const SPOT_X = GOAL_X - 9;
export const SPOT_Z = 2.4;
/** World units per art unit of a figure standing up. */
export const UNIT = CUTOUT_H / FULL_H;
const GROUND = FULL_GROUND * FULL_H;

type Key = readonly [number, number];
/** Eased from key to key. */
export function track(keys: readonly Key[], t: number): number {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i += 1) {
    if (t < keys[i][0]) return lerp(keys[i - 1][1], keys[i][1], smooth(seg(t, keys[i - 1][0], keys[i][0])));
  }
  return keys[keys.length - 1][1];
}
/** 0 → 1 between two moments, eased. */
export const over = (u: number, from: number, to: number) => smooth(seg(u, from, to));
/** Pops in from nothing, a little too big at first. */
export function pop(u: number, at: number, s = 0.22): number {
  const k = seg(u, at, at + s);
  return k <= 0 ? 0 : 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2;
}
/** A knock that dies away, from `at`. */
export const shudder = (u: number, at: number, rate = 40, decay = 9) => (u < at ? 0 : Math.exp(-(u - at) * decay) * Math.sin((u - at) * rate));

/** A player at one moment of a scene. */
export interface Act {
  at: number;
  y?: number;
  z?: number;
  /** Tipped over in the picture (radians): + the head goes the way of the attack. */
  turn?: number;
  /** +1 looks the way of the attack, −1 back at the scorer. */
  face: 1 | -1;
  spin?: number;
  /** Pressed flat: his height, 1 standing (he widens as he goes down). */
  squash?: number;
  body: FullBodyPose;
  arms: ArmPose;
  wear?: Wear;
  /** Standing in something: the mouth of it, as [at, y, z] corners (z from the scene's middle). */
  inside?: [number, number, number][];
  /** The nameplate goes here instead of over the head. */
  plate?: [number, number, number];
}
export interface SceneCtx {
  now: number;
  /** The beaten player was in goal: his gloves are still on. */
  gloved: boolean;
}
/** A drawn prop's place at one moment: its middle, its width in world units, `rot` radians (+ clockwise, attacking right). */
export interface Place {
  at: number;
  y: number;
  z?: number;
  w: number;
  rot?: number;
  /** Stretch across / up. */
  sx?: number;
  sy?: number;
  o?: number;
  /** How much of it has been drawn or unrolled, 0–1. */
  k?: number;
  /** Which way it faces (as Act.face): for something drawn round a player. */
  face?: 1 | -1;
}
export interface DarkArt {
  id: string;
  scorer(u: number, ctx: SceneCtx): Act;
  victim(u: number, ctx: SceneCtx): Act;
  /** The shot: its middle, the width and the height (from the middle) it takes in, and the height it looks at. */
  cam(u: number): { at: number; span: number; half: number; lookY: number };
  /** The drawn props, and where each is now (null: not in the picture). */
  sprites?: Record<string, SpriteKind>;
  place?(u: number, ctx: SceneCtx): Record<string, Place | null>;
  /** A thump or a pop: a burst where it lands. */
  hits?: { u: number; at: number; y: number; z?: number }[];
  /** When the confetti goes up. */
  party?: number;
  /** The match ball, if the scene uses it. */
  ball?(u: number): { at: number; y: number; z: number } | null;
  /** What the beaten player is still wearing when play goes on, until he scores himself. */
  sticks?: Wear;
}

/* ── a figure's points ───────────────────────────────────────────────── */

type Stood = Pick<Act, 'at' | 'y' | 'turn' | 'face'> & { body: Pick<FullBodyPose, 'lean' | 'bodyX' | 'bodyY'> };

/** A point of the figure's upper art (jersey, face, hands) in the scene. */
export function pointOn(a: Stood, px: number, py: number): [number, number] {
  // The upper body leans about the hips, then goes where the hips go.
  const r = (a.body.lean * Math.PI) / 180;
  const dx = px - FULL_W / 2;
  const dy = py - HIP_Y;
  const x = FULL_W / 2 + dx * Math.cos(r) - dy * Math.sin(r) + a.body.bodyX;
  const y = HIP_Y + dx * Math.sin(r) + dy * Math.cos(r) + a.body.bodyY;
  const vx = (x - FULL_W / 2) * UNIT * a.face;
  const vy = (GROUND - y) * UNIT;
  const t = a.turn ?? 0;
  return [a.at + vx * Math.cos(t) + vy * Math.sin(t), (a.y ?? 0) - vx * Math.sin(t) + vy * Math.cos(t)];
}
/** The other way round: where a point of the scene is on the figure's upper art. */
export function artOf(a: Stood, at: number, y: number): [number, number] {
  const t = a.turn ?? 0;
  const wx = at - a.at;
  const wy = y - (a.y ?? 0);
  const vx = wx * Math.cos(t) - wy * Math.sin(t);
  const vy = wx * Math.sin(t) + wy * Math.cos(t);
  const x = FULL_W / 2 + (vx * a.face) / UNIT - a.body.bodyX - FULL_W / 2;
  const py = GROUND - vy / UNIT - a.body.bodyY - HIP_Y;
  const r = (-a.body.lean * Math.PI) / 180;
  return [FULL_W / 2 + x * Math.cos(r) - py * Math.sin(r), HIP_Y + x * Math.sin(r) + py * Math.cos(r)];
}
/** The arm that puts a hand on a point of the scene. */
export function handTo(a: Stood, side: 'L' | 'R', at: number, y: number, hand: number, shape: HandShape, elbowOut: 1 | -1 = 1): ArmSegments {
  const [x, py] = artOf(a, at, y);
  return reachArm(side, x, py, hand, shape, elbowOut);
}
/** Where a posed hand is in the scene (`k` along the fingers: 0 the wrist, 1 the tips). */
export function handOf(a: Stood & { arms: ArmPose }, side: 'L' | 'R', k = 0.6): [number, number] {
  const { wrist, tip } = armJoints(side, a.arms[side]);
  return pointOn(a, lerp(wrist[0], tip[0], k), lerp(wrist[1], tip[1], k));
}

/* ── the script ──────────────────────────────────────────────────────── */

/** The scene as it is now, for whoever draws its props. `u` is negative while the goal itself is still playing. */
export interface SceneFrame {
  id: string;
  u: number;
  dir: 1 | -1;
  scorer: ZoneSide;
  sprites: Sprite[];
}

/** What a scene can write on something: the players' names, and the score as this goal has made it. */
export interface SceneWords {
  names: Record<ZoneSide, string>;
  score: Record<ZoneSide, number> | null;
}

/** From when a shootout's kick has the ball in the net there is little time left: the scene hurries. */
export const PENALTY_RATE = 1.3;
/** As soon as the net has taken the ball: a scene needs every second a goal has. */
export const CUT_AFTER_NET = 0.45;

const shaped = (arms: ArmPose, shape: HandShape): ArmPose => {
  return { L: { ...arms.L, shape }, R: { ...arms.R, shape } };
};

/** Puts a scene's player on the pitch. */
export function poseAct(out: CutoutPose, a: Act, dir: 1 | -1) {
  const turn = a.turn ?? 0;
  out.x = dir * (SPOT_X + a.at);
  out.y = a.y ?? 0;
  out.z = SPOT_Z + (a.z ?? 0);
  out.up.set(dir * Math.sin(turn), Math.cos(turn), 0);
  out.face = (dir * a.face) as 1 | -1;
  out.spin = a.spin ?? 0;
  const squash = a.squash ?? 1;
  out.sy = squash;
  out.sx = 1 + (1 - squash) * 0.55;
  Object.assign(out.body, a.body);
  out.body.arms = a.arms;
  out.wear = a.wear;
  const world = ([at, y, z]: [number, number, number]) => new THREE.Vector3(dir * (SPOT_X + at), y, SPOT_Z + z);
  out.inside = a.inside?.map(world);
  out.plate = a.plate && world(a.plate);
}

/** `goal`'s script with `art` as its celebration. `gloved`: the beaten player was in goal. */
export function playScene(art: DarkArt, goal: Script, scorer: ZoneSide, gloved: boolean, rate = 1): Script {
  if (!goal.beats) return goal;
  const dir = attackDir(scorer);
  const from = goal.beats.arrival + CUT_AFTER_NET;
  const at = (t: number) => (t - from) * rate;
  const act = (side: ZoneSide, u: number): ActorFrame => {
    const mine = side === scorer;
    const place = (mine ? art.scorer : art.victim)(Math.max(0, u), { now: 0, gloved });
    return {
      kind: 'move',
      x: dir * (SPOT_X + place.at),
      z: SPOT_Z + (place.z ?? 0),
      yaw: yawToward((dir * place.face) as 1 | -1, 0),
      clip: 'outfield_idle',
      act(out, now) {
        const a = (mine ? art.scorer : art.victim)(u, { now, gloved });
        poseAct(out, !mine && gloved ? { ...a, arms: shaped(a.arms, 'glove') } : a, dir);
        out.party = mine && art.party !== undefined && u > art.party ? now - (u - art.party) / rate : 0;
      },
    };
  };
  const sprites = (u: number): Sprite[] => {
    if (!art.sprites || !art.place) return [];
    const places = u < 0 ? {} : art.place(u, { now: u, gloved });
    return Object.entries(art.sprites).map(([key, kind]) => {
      const p = places[key];
      return { key, kind, side: scorer, place: p ? { x: dir * (SPOT_X + p.at), y: p.y, z: SPOT_Z + (p.z ?? 0), w: p.w, rot: dir * (p.rot ?? 0), sx: (p.sx ?? 1) * (p.face ? p.face * dir : 1), sy: p.sy ?? 1, o: p.o ?? 1, k: p.k ?? 1, flip: dir < 0 } : null };
    });
  };
  return {
    ...goal,
    beats: { ...goal.beats, celebrate: from },
    cutAt: from,
    actor: (side, t) => (t < from ? goal.actor(side, t) : act(side, at(t))),
    ball(t) {
      const b = t < from ? null : art.ball?.(at(t));
      return b ? { kind: 'at', x: dir * (SPOT_X + b.at), y: b.y, z: SPOT_Z + b.z } : goal.ball(t);
    },
    cam(t) {
      if (t < from) return goal.cam?.(t) ?? null;
      const c = art.cam(at(t));
      return { focus: { x: dir * (SPOT_X + c.at), z: SPOT_Z }, span: c.span, lookY: c.lookY, half: c.half };
    },
    fx(t) {
      const u = at(t);
      // (Its props are put up behind the scenes while the goal plays: nothing has to load at the cut.)
      const scene: SceneFrame = { id: art.id, u, dir, scorer, sprites: sprites(u) };
      if (u < 0) return { ...(goal.fx?.(t) ?? NO_FX), scene };
      const hit = [...(art.hits ?? [])].reverse().find((h) => u >= h.u);
      return { ...NO_FX, scene, hit: hit ? { x: dir * (SPOT_X + hit.at), y: hit.y, z: SPOT_Z + (hit.z ?? 0.8), age: (u - hit.u) / rate, hard: true } : null };
    },
  };
}
