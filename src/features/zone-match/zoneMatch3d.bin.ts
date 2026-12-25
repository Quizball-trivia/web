/**
 * Bin Day (Dark Arts): the goal celebration that involves the beaten player. After the ball is in the net the picture
 * cuts to him, hands on his head; the scorer runs a wheelie bin into him, scoops him up, he comes down in it head
 * first, pops up with a banana peel on his head, and is wheeled off to a wave.
 *
 * Pure: the whole scene is a function of `u`, the seconds since the cut. `binDay` lays it over any goal's script;
 * ZoneMatch3DBin draws the bin. The players are flat cut-outs drawn over the canvas, so the bin can't cover them by
 * itself: a figure inside it carries the bin's mouth (`CutoutPose.inside`) and is cut off along it.
 */

import * as THREE from 'three';
import { ARMS_REST, FULL_GROUND, FULL_H, FULL_W, HIP_Y, STAND, crouchPose, idlePose, mixArms, mixPose, reachArm, runPose, type ArmPose, type ArmSegments, type FullBodyPose, type HandShape } from './zoneMatch.fullBody';
import { type ZoneSide } from './zoneMatch.rules';
import { CUTOUT_H, type CutoutPose } from './zoneMatch3d.clips';
import { GOAL_X, attackDir, yawToward } from './zoneMatch3d.layout';
import { NO_FX, lerp, seg, smooth, type ActorFrame, type Script } from './zoneMatch3d.script';

export const BIN_DAY = 'binday';

/** The bin, in world units (a player is about 3.2 tall): `w` along the way it rolls, `d` across; it tapers to its foot. */
export const BIN = { h: 1.95, topW: 1.5, topD: 1.4, footW: 1.14, footD: 1.08, wheelR: 0.2, handleX: -0.93, handleY: 1.84 } as const;

/** The beats, seconds from the cut. */
export const BIN_BEATS = { hit: 0.46, over: 0.8, landed: 1.08, sink: 1.46, pop: 1.56, up: 1.72, go: 1.78 } as const;
const B = BIN_BEATS;

/** Where it happens: this far short of the goal line, on the camera's side of the middle. */
const SPOT_X = GOAL_X - 9;
const SPOT_Z = 2.4;
/** The victim's spot and the bin's when he comes down in it, along the scorer's run (0 = the middle of the shot). */
const VICTIM_AT = 0.75;
const CATCH_AT = 0.4;

type Key = readonly [number, number];
/** Eased from key to key. */
function track(keys: readonly Key[], t: number): number {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i += 1) {
    if (t < keys[i][0]) return lerp(keys[i - 1][1], keys[i][1], smooth(seg(t, keys[i - 1][0], keys[i][0])));
  }
  return keys[keys.length - 1][1];
}

export interface BinFrame {
  /** The middle of the bin's foot on the pitch, and the way it rolls (+1: towards +x). */
  x: number;
  z: number;
  dir: 1 | -1;
  /** Radians: + tipped forward onto its front edge, − back onto its wheels. */
  tilt: number;
  /** Its height, squashed as he lands in it. */
  squash: number;
  /** The lid, radians from shut (hinged at the handle). */
  lid: number;
  /** How far the wheels have turned (radians). */
  roll: number;
  /** Rubbish thrown up: seconds since he landed, and since he came up (negative: not yet). */
  burst: [number, number];
}

/** Along the run (dir-local x) at `u`. */
function binAlong(u: number): number {
  const gone = Math.max(0, u - B.go);
  if (u < B.hit) return lerp(-6.4, VICTIM_AT - 0.95, (u / B.hit) ** 0.9);
  // Off with him: from a heave to a walk.
  return track([[B.hit, VICTIM_AT - 0.95], [B.over, CATCH_AT]], u) + 2.9 * (gone - 0.35 * (1 - Math.exp(-gone / 0.35)));
}

export function binAt(u: number, dir: 1 | -1): BinFrame {
  const along = binAlong(u);
  const kicking = seg(u, B.landed, B.landed + 0.08) * (1 - seg(u, B.sink - 0.1, B.sink));
  const rolling = seg(u, B.go, B.go + 0.4);
  return {
    x: dir * (SPOT_X + along),
    z: SPOT_Z,
    dir,
    tilt:
      track([[0, -0.24], [B.hit - 0.08, -0.2], [B.hit + 0.09, 0.62], [B.over, 0], [B.go - 0.02, 0], [B.go + 0.2, -0.23]], u)
      + 0.05 * Math.sin(u * 34) * kicking
      + 0.015 * Math.sin(u * 27) * rolling,
    squash: 1 - 0.17 * Math.exp(-Math.max(0, u - B.landed) * 9) * Math.cos(Math.max(0, u - B.landed) * 26) * (u >= B.landed ? 1 : 0) + 0.07 * Math.sin(Math.PI * seg(u, B.pop - 0.03, B.up)),
    lid: track([[0, 3.6], [B.hit, 3.9], [B.hit + 0.15, 4.3], [B.over, 3.5], [B.landed, 3.5], [B.landed + 0.1, 4.0], [B.landed + 0.35, 3.6]], u) + 0.12 * Math.sin(u * 24) * rolling,
    roll: along / BIN.wheelR,
    burst: [u - B.landed, u - B.pop],
  };
}

/** A point of the bin (its own frame: x the way it rolls, y up, z across) in the world. */
export function binPoint(out: THREE.Vector3, f: BinFrame, x: number, y: number, z: number): THREE.Vector3 {
  // Tipped forward it turns on its front edge, back on its wheels.
  const pivot = f.tilt > 0 ? BIN.footW / 2 : -BIN.footW / 2;
  const px = x - pivot;
  const py = y * f.squash;
  const cos = Math.cos(f.tilt);
  const sin = Math.sin(f.tilt);
  return out.set(f.x + f.dir * (pivot + px * cos + py * sin), py * cos - px * sin, f.z + z);
}

const point = new THREE.Vector3();
const UNIT = CUTOUT_H / FULL_H;

/** The mouth's four corners, for a figure inside it. */
function mouth(f: BinFrame): THREE.Vector3[] {
  const w = BIN.topW / 2;
  const d = BIN.topD / 2;
  return ([[-w, d], [w, d], [w, -d], [-w, -d]] as const).map(([x, z]) => binPoint(new THREE.Vector3(), f, x, BIN.h, z));
}

/* ── the beaten player ───────────────────────────────────────────────── */

const FIGURE_MID = 1.5;
const FLAIL_UP: ArmPose = { L: { upper: -140, fore: -165, hand: -160, shape: 'open' }, R: { upper: 140, fore: 165, hand: 160, shape: 'open' } };
/** Up to down again round the outside, not across his face. */
const OUT_WIDE: ArmPose = { L: { upper: -92, fore: -84, hand: -80, shape: 'open' }, R: { upper: 92, fore: 84, hand: 80, shape: 'open' } };
const ON_HEAD: ArmPose = { L: reachArm('L', 172, 86, 120, 'open'), R: reachArm('R', 324, 86, -120, 'open') };
/** Hands over the rim, elbows out. */
const ON_RIM: ArmPose = { L: reachArm('L', 92, 372, -62, 'open'), R: reachArm('R', 404, 372, 62, 'open') };

const shaped = (arms: ArmPose, shape: HandShape): ArmPose => ({ L: { ...arms.L, shape }, R: { ...arms.R, shape } });

function victimPose(out: CutoutPose, u: number, dir: 1 | -1, hands: HandShape, now: number) {
  const f = binAt(u, dir);
  const setBody = (body: FullBodyPose, arms: ArmPose) => {
    Object.assign(out.body, body);
    out.body.arms = shaped(arms, hands);
  };
  // Leaning in the picture's plane, the head going the way of the run for a positive angle.
  const turn = (angle: number) => out.up.set(dir * Math.sin(angle), Math.cos(angle), 0);
  out.z = f.z;

  if (u < B.hit) {
    // Head in his hands; then he sees what is coming.
    const seen = smooth(seg(u, 0.26, 0.4));
    const slump = { ...crouchPose(0.16), lean: -7 };
    setBody(mixPose(mixPose(idlePose(now, 0), slump, 1), { ...crouchPose(0.1), lean: 14 }, seen), mixArms(ON_HEAD, FLAIL_UP, seen));
    out.x = dir * (SPOT_X + VICTIM_AT) ;
    out.y = 0.12 * Math.sin(Math.PI * seen);
    return;
  }

  if (u < B.landed) {
    // Scooped off his feet: one and a half turns, and down head first into the bin that has rolled under him.
    const k = seg(u, B.hit, B.landed);
    const angle = Math.PI * 3 * (0.35 * k + 0.65 * smooth(k));
    const midX = dir * SPOT_X + dir * lerp(VICTIM_AT, CATCH_AT, smooth(k * 1.6));
    const midY = lerp(FIGURE_MID, BIN.h - 0.24, k) + 4 * 2.55 * k * (1 - k);
    turn(angle);
    const kick = Math.sin(u * 30);
    setBody({ ...STAND, hipL: 24 + 34 * kick, kneeL: 50, hipR: 12 - 34 * kick, kneeR: 44, lean: 0 }, mixArms(FLAIL_UP, ARMS_REST, 0.3 + 0.3 * kick));
    out.x = midX - out.up.x * FIGURE_MID;
    out.y = midY - out.up.y * FIGURE_MID;
    // From here the bin hides what is in it (he is straight above it by then).
    if (k > 0.62) out.inside = mouth(f);
    return;
  }

  out.inside = mouth(f);
  // His name goes on the bin, like a label.
  out.plate = binPoint(new THREE.Vector3(), f, 0.02, BIN.h * 0.56, BIN.topD / 2);
  if (u < B.pop) {
    // Head first: only the legs, kicking; then they go under too.
    const sink = smooth(seg(u, B.sink - 0.16, B.sink));
    const kick = Math.sin((u - B.landed) * 33);
    const feet = BIN.h + 1.28 - 2.2 * sink + 0.1 * Math.abs(kick);
    binPoint(point, f, 0, feet, 0);
    out.x = point.x;
    out.y = point.y;
    turn(Math.PI + f.tilt + 0.07 * kick);
    // (Upside down a leg forward still swings about the hips as standing.)
    setBody({ ...STAND, hipL: -14 + 34 * kick, kneeL: 30 + 34 * kick, ankleL: -12, hipR: 18 - 34 * kick, kneeR: 34 - 34 * kick, ankleR: -12, lean: 0 }, ARMS_REST);
    return;
  }

  // Up he comes, with a peel on his head, and holds on.
  const up = seg(u, B.pop, B.up);
  const over = 1 + 2.4 * (up - 1) ** 3 + 1.4 * (up - 1) ** 2;
  const gone = smooth(seg(u, B.go, B.go + 0.3));
  const bump = 0.035 * Math.abs(Math.sin(u * 13)) * gone;
  binPoint(point, f, 0, lerp(-1.75, 0.16, over) + bump, 0);
  out.x = point.x;
  out.y = point.y;
  turn(f.tilt * 0.75 + 0.05 * Math.sin(u * 6.5) * gone);
  out.peel = 1;
  setBody({ ...STAND, lean: 5 * Math.sin(u * 3) * gone }, u < B.up + 0.1 ? mixArms(FLAIL_UP, OUT_WIDE, smooth(seg(u, B.up - 0.04, B.up + 0.1))) : mixArms(OUT_WIDE, ON_RIM, smooth(seg(u, B.up + 0.1, B.up + 0.24))));
}

/* ── the scorer ──────────────────────────────────────────────────────── */

/** Where the scorer stands behind the handle, along the run. */
const BEHIND = 0.66;

/** A world point as a wrist target in the art's units, for a figure standing upright at (x, y) with this lean. */
function toArt(px: number, py: number, x: number, y: number, dir: 1 | -1, lean: number): [number, number] {
  const ax = FULL_W / 2 + ((px - x) * dir) / UNIT;
  const ay = FULL_GROUND * FULL_H - (py - y) / UNIT;
  // Undo the upper body's lean about the hips.
  const r = (-lean * Math.PI) / 180;
  const dx = ax - FULL_W / 2;
  const dy = ay - HIP_Y;
  return [FULL_W / 2 + dx * Math.cos(r) - dy * Math.sin(r), HIP_Y + dx * Math.sin(r) + dy * Math.cos(r)];
}

function scorerAlong(u: number): number {
  const f = binAt(u, 1);
  binPoint(point, f, BIN.handleX, BIN.handleY, 0);
  const behind = point.x - SPOT_X - BEHIND;
  // Up on the handle for the scoop only as far as his arms go; a step back to admire it, and in again to push.
  return behind - 0.22 * smooth(seg(u, B.landed, B.landed + 0.2)) * (1 - smooth(seg(u, B.up - 0.1, B.go)));
}

function scorerPose(out: CutoutPose, u: number, dir: 1 | -1, now: number) {
  const f = binAt(u, dir);
  const along = scorerAlong(u);
  out.x = dir * (SPOT_X + along);
  out.z = SPOT_Z + 0.3;
  out.y = 0;
  const walking = seg(u, B.go, B.go + 0.25);
  const scoop = smooth(seg(u, B.hit - 0.05, B.hit + 0.08)) * (1 - smooth(seg(u, B.hit + 0.15, B.over)));
  const lean = u < B.hit ? 13 : 13 * scoop + 5 * walking;

  let body: FullBodyPose;
  if (u < B.hit) body = runPose(u * 3.4, 1);
  else if (u < B.go) body = mixPose(mixPose(runPose(B.hit * 3.4, 1), crouchPose(0.22), smooth(seg(u, B.hit, B.hit + 0.1))), idlePose(now, 0), smooth(seg(u, B.hit + 0.15, B.over)));
  else body = mixPose(idlePose(now, 0), runPose((u - B.go) * 1.75, 0.3), walking);

  binPoint(point, f, BIN.handleX, BIN.handleY, 0);
  const [hx, hy] = toArt(point.x, point.y, out.x, out.y, dir, lean);
  const grip = (side: 'L' | 'R', shift: number): ArmSegments => reachArm(side, hx + shift, hy, 92, 'fist');
  const holding: ArmPose = { L: grip('L', -16), R: grip('R', 6) };
  let arms = holding;
  if (u > B.over) {
    // That's that: dusts his hands off, one over the other.
    const rub = 40 * Math.sin((u - B.over) * 21);
    const dust: ArmPose = { L: reachArm('L', 262, 340 + rub, 150, 'flat'), R: reachArm('R', 318, 340 - rub, 165, 'flat') };
    arms = mixArms(mixArms(holding, dust, smooth(seg(u, B.landed - 0.12, B.landed + 0.08))), holding, smooth(seg(u, B.up - 0.12, B.go)));
    // Off with one hand on the handle and the other one waving goodbye.
    const wave = 24 * Math.sin((u - B.go) * 11);
    const bye: ArmSegments = { upper: -132, fore: -172 + wave, hand: -178 + wave * 1.4, shape: 'open' };
    arms = { L: mixArms(arms, { L: bye, R: bye }, smooth(seg(u, B.go + 0.05, B.go + 0.3))).L, R: arms.R };
  }
  Object.assign(out.body, body, { lean });
  out.body.arms = arms;
  // Confetti as he lands in it.
  out.party = u > B.landed ? now - (u - B.landed) : 0;
}

/* ── the script ──────────────────────────────────────────────────────── */

/** `goal`'s script with Bin Day as its celebration. `gloved`: the beaten player was in goal and still has his gloves on. */
export function binDay(goal: Script, scorer: ZoneSide, gloved: boolean): Script {
  if (!goal.beats) return goal;
  const dir = attackDir(scorer);
  // As soon as the net has taken the ball: the scene needs every second a goal has.
  const from = goal.beats.arrival + 0.45;
  const act = (side: ZoneSide, u: number): ActorFrame => {
    const mine = side === scorer;
    return {
      kind: 'move',
      x: dir * (SPOT_X + (mine ? scorerAlong(u) : VICTIM_AT)),
      z: SPOT_Z,
      yaw: yawToward(mine ? dir : -dir, 0),
      clip: 'outfield_idle',
      act: (out, now) => (mine ? scorerPose(out, u, dir, now) : victimPose(out, u, dir, gloved ? 'glove' : 'open', now)),
    };
  };
  return {
    ...goal,
    beats: { ...goal.beats, celebrate: from },
    cutAt: from,
    actor: (side, t) => (t < from ? goal.actor(side, t) : act(side, t - from)),
    cam(t) {
      if (t < from) return goal.cam?.(t) ?? null;
      // Room over them for his flight; then along with the bin, letting it get away.
      const u = t - from;
      const follow = u > B.go ? 0.55 * (binAlong(u) - CATCH_AT) : 0;
      return { focus: { x: dir * (SPOT_X + 0.1 + follow), z: SPOT_Z }, span: 4.6, lookY: 2.35, half: 3.75 };
    },
    fx(t) {
      const base = goal.fx?.(t) ?? NO_FX;
      if (t < from) return base;
      const u = t - from;
      const bin = binAt(u, dir);
      const thump = u >= B.landed ? { y: BIN.h, age: u - B.landed, x: bin.x } : u >= B.hit ? { y: 1.1, age: u - B.hit, x: dir * (SPOT_X + VICTIM_AT - 0.2) } : null;
      return { ...NO_FX, bin, hit: thump ? { ...thump, z: SPOT_Z + 0.8, hard: true } : null };
    },
  };
}
