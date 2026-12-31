/**
 * What a Kick Off outcome script is made of (zoneMatch3d.director plays it; its moves are written there and in
 * zoneMatch3d.shots / zoneMatch3d.dribbles): who does what at each moment, where the ball is, the camera, the effects,
 * and the small helpers they share.
 */

import * as THREE from 'three';
import { DEFAULT_CELEBRATIONS } from '@/features/locker-games/shuffle';
import { bounceHeight } from '@/features/mini-games/lib/ballPhysics';
import type { KeeperSaveStyle } from '@/features/mini-games/lib/keeperSaves';
import type { ArmPose } from './zoneMatch.fullBody';
import { CELEBRATION_CYCLE, CELEBRATION_LIST, CLASSIC_CELEBRATION } from './zoneMatch.celebrations';
import type { ZoneSide } from './zoneMatch.rules';
import type { SceneFrame } from './dark-arts/kit';
import type { BinFrame } from './zoneMatch3d.bin';
import type { CutoutPose } from './zoneMatch3d.clips';
import { BALL_R } from './zoneMatch3d.layout';

/** A goal's beats, in seconds from its script's start: the boot meets the ball, the ball meets the net, the scorer starts to celebrate. */
export interface GoalBeats {
  contact: number;
  arrival: number;
  celebrate: number;
}

export type ClipName = string;
export interface MoveFrame {
  kind: 'move';
  x: number;
  z: number;
  yaw?: number;
  /** 'run' = the dribble cycle synced to ground speed. */
  clip: ClipName | 'run';
  time?: number;
  loop?: boolean;
  blend?: number;
  /** Place the rig so its striking boot meets the ball at this point. */
  alignKick?: { x: number; z: number };
  /** Ease towards the frame instead of jumping (bullet time). */
  glide?: boolean;
  /** Moving arms instead of the art's own (holding something up). */
  arms?: ArmPose;
  /** Turned round on the spot (radians): a roulette. */
  spin?: number;
  /** Poses the whole figure itself, place included, over the clip (a scene the two of them play together). */
  act?: (out: CutoutPose, now: number) => void;
}
export interface KeeperFrame {
  kind: 'keeper';
  x: number;
  z: number;
  yaw: number;
  time: number;
  target: [number, number];
  style: KeeperSaveStyle;
}
export type ActorFrame = MoveFrame | KeeperFrame | { kind: 'tackle' } | { kind: 'hold' } | { kind: 'settle' };
export type BallFrame =
  | { kind: 'feet'; side: ZoneSide }
  /** `touch`: this much (0–1) at that player's gloves instead, wherever they really are. */
  | { kind: 'at'; x: number; y: number; z: number; glide?: boolean; touch?: { side: ZoneSide; k: number } }
  | { kind: 'catch'; side: ZoneSide }
  | { kind: 'loose' }
  | { kind: 'settle' };
export interface CamHint {
  /** Lens (degrees); omitted: the match's own. */
  fov?: number;
  focus: { x: number; z: number };
  span: number;
  /** Bullet time: circle the focus, centred on this yaw (0 = the +z touchline camera). */
  orbit?: number;
  /** A fixed camera position looking at the focus (at `lookY`), instead of the touchline framing. */
  from?: { x: number; y: number; z: number };
  lookY?: number;
  /** The height the frame takes in, from its middle to its edge (a jump needs more than the usual figure and nameplate). */
  half?: number;
}
export interface TackleSpec {
  start: number;
  end: number;
  runner: ZoneSide;
  origin: { x: number; z: number };
  theta: number;
  /** Start spots in the tackle's frame (runner attacking +x from `origin`). */
  canon: { runner: { x: number; z: number }; defender: { x: number; z: number } };
}
/** A moment of a result with a sound of its own: the boot on the ball, the net, the keeper's gloves, wide, a tackle. */
export type ZoneCue = 'kick' | 'goal' | 'save' | 'miss' | 'tackle';

export interface Script {
  kind: string;
  /** After this every actor and the ball settle; Infinity = hold until the next step (a goal). */
  end: number;
  actor(side: ZoneSide, t: number): ActorFrame;
  ball(t: number): BallFrame;
  lit(t: number): ZoneSide;
  cam?(t: number): CamHint | null;
  tackle?: TackleSpec;
  /** Card effects on top (keeps running after `end`, while the outcome lasts). */
  fx?(t: number): ScriptFx;
  /** A goal's beats, in seconds from the script's start: the boot meets the ball, the ball meets the net. */
  beats?: GoalBeats;
  /** What is heard, and when (seconds from the script's start). */
  cues?: readonly (readonly [number, ZoneCue])[];
  /** A keeper's save: when his hands have it, in seconds from the script's start. */
  savedAt?: number;
  /** Played this many times faster than it is timed, until `paceUntil` (script seconds), then as timed; see `played`. */
  pace?: number;
  paceUntil?: number;
  /** The picture cuts here (script seconds): the camera jumps to its new frame and nobody carries a move over. */
  cutAt?: number;
  /** The full-time replay's camera (DirectorInput.replay); null hands back to `cam`. */
  replayCam?(t: number, aspect: number): CamHint | null;
}

/** The script second on screen `real` seconds after it started. */
export function scriptTime(s: Script, real: number): number {
  const pace = s.pace ?? 1;
  const until = s.paceUntil ?? s.end;
  return real * pace < until ? real * pace : until + (real - until / pace);
}
/** The real second at which a script reaches its own second `t`. */
export function realTime(s: Script, t: number): number {
  const pace = s.pace ?? 1;
  const until = s.paceUntil ?? s.end;
  return t < until ? t / pace : until / pace + (t - until);
}

export const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
export const seg = (t: number, t0: number, t1: number) => clamp01((t - t0) / (t1 - t0));
export const smooth = (t: number) => { const u = clamp01(t); return u * u * (3 - 2 * u); };
export const easeInOut = (t: number) => { const u = clamp01(t); return u < 0.5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2; };
export const lerp = THREE.MathUtils.lerp;
export const bump = (x: number, centre: number, width: number) => Math.exp(-(((x - centre) / width) ** 2));

/** Strike clips are sampled faster than authored; boot meets ball at clip time 0.8 (as in Road to Goal). */
export const STRIKE_RATE = 0.8 / 0.45;
export const STRIKE_CONTACT = 0.45;
/** The keeper's dive meets the ball at this point of its clock (as GoalkeeperMotion's KEEPER_CONTACT_S). */
export const KEEPER_CONTACT_S = 0.45 + 0.78 * 0.88;

/** Every goal gets the next of these (zoneMatch.celebrations), so a match doesn't repeat one. */
export const CELEBRATIONS = CELEBRATION_CYCLE.map((c) => `celebrate_${c.id}`);
export const CELEBRATION_BY_CLIP = new Map([...CELEBRATION_LIST, CLASSIC_CELEBRATION].map((c) => [`celebrate_${c.id}`, c]));
export type Celebrations = Partial<Record<ZoneSide, string>>;
/** The free celebrations everyone has, as clips: a scorer whose celebration isn't known gets the seed's turn in these. */
export const DEFAULT_CLIPS = DEFAULT_CELEBRATIONS.map((id) => `celebrate_${id}`);
/**
 * The scorer's celebration (owner 12-16): the one they equipped, exactly (the free Classic Jump included); the seed's
 * turn in the free default set only when theirs isn't known (an older match, an unknown id).
 */
export function celebrationClip(seed: number, scorer: ZoneSide, own?: Celebrations): string {
  const id = own?.[scorer];
  const clip = id ? `celebrate_${id}` : null;
  return clip && CELEBRATION_BY_CLIP.has(clip) ? clip : DEFAULT_CLIPS[Math.abs(seed) % DEFAULT_CLIPS.length];
}

/** A translucent "ghost" player (Tiki-Taka teammate, Dummy Run decoy) in `side`'s colours. */
export interface GhostFx {
  side: ZoneSide;
  x: number;
  y: number;
  z: number;
  yaw: number;
  clip: string;
  time: number;
  opacity: number;
  /** Dummy Run's decoy: wears a "?" and dissolves as the bluff is revealed. */
  bluff?: boolean;
}

/** What an outcome script adds on top of the players and the ball (drawn by ZoneMatch3DEffects). */
export interface ScriptFx {
  ghosts: GhostFx[];
  /** Players leaving a speed trail. */
  trail: ZoneSide[];
  /** The ball's trail: Golden Boot's gold, or white. */
  ballTrail: 'gold' | 'white' | null;
  /** Golden Boot: whose boots glow (0–1 strength). */
  goldBoots: { side: ZoneSide; glow: number } | null;
  /** Goalkeeper Gloves in use this outcome (the save, or beaten by a Golden Boot), and a flash at the touch. */
  gloves: { side: ZoneSide; flash: number; beaten: boolean } | null;
  /** Camera rush / speed lines, 0–1. */
  rush: number;
  /** The ball has just hit something hard here (a post, the bar, the gloves), `age` seconds ago: a burst, and a jolt. `gloves`: whose, on a dive. */
  hit: { x: number; y: number; z: number; age: number; hard: boolean; gloves?: ZoneSide } | null;
  /** Bin Day's wheelie bin (zoneMatch3d.bin), while it is out. */
  bin?: BinFrame | null;
  /** The Dark Art that is on (dark-arts/kit), its goal included. */
  scene?: SceneFrame | null;
}

export const NO_FX: ScriptFx = { ghosts: [], trail: [], ballTrail: null, goldBoots: null, gloves: null, rush: 0, hit: null };
export const fx = (patch: Partial<ScriptFx>): ScriptFx => ({ ...NO_FX, ...patch });

export const ramp = (t: number, t0: number, t1: number, fadeIn = 0.25, fadeOut = 0.35) => smooth(seg(t, t0, t0 + fadeIn)) * (1 - smooth(seg(t, t1 - fadeOut, t1)));

/** How far a goal stretches the back of the net, and how long the net holds the ball before throwing it back. */
export const NET_GIVE = 1.2;
export const NET_HOLD = 0.34;
/** The camera stays on the net this long after the ball hits it, before going to the scorer. */
export const NET_WATCH = 0.5;
/** The full-time replay's own angle lets go sooner: the scorer's run to celebrate would cross right in front of it. */
export const REPLAY_NET_WATCH = 0.4;

/** Close on the goal a shot is going into, from the pitch side, for the net taking the ball. */
// Wide enough for the keeper's whole dive beside the ball (6.5 cropped his head and arm on a phone, QA 12-09).
export const netCam = (pocket: { x: number; z: number }, d: number): CamHint => ({ focus: { x: pocket.x - d * 2.2, z: pocket.z * 0.5 }, span: 8.5 });

/**
 * A goal's ball from the moment it meets the back of the net at `contact` (coming from `from`): it carries on into
 * the net, stretching it out behind the goal (the cloth net is pushed by the ball itself, zoneMatch3d.net), the net
 * throws it back out, and it drops into the goal, bouncing and rolling to a stop inside it.
 */
export function intoTheNet(out: THREE.Vector3, from: THREE.Vector3, contact: THREE.Vector3, after: number): THREE.Vector3 {
  const hx = contact.x - from.x;
  const hz = contact.z - from.z;
  const len = Math.hypot(hx, hz) || 1;
  const ux = hx / len;
  const uz = hz / len;
  if (after < NET_HOLD) {
    const k = after / NET_HOLD;
    const give = NET_GIVE * Math.sin(Math.PI * k) * Math.exp(-1.4 * k);
    return out.set(contact.x + ux * give, contact.y - 1.5 * after * after, contact.z + uz * give);
  }
  const free = after - NET_HOLD;
  const back = 0.8 * (1 - Math.exp(-2.5 * free));
  const y = bounceHeight(contact.y - 1.5 * NET_HOLD * NET_HOLD, -1, free, BALL_R, 0.4);
  return out.set(contact.x - ux * back, y, contact.z - uz * back);
}

