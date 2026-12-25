/**
 * The poses a Kick Off outcome script names ("clips"): what a cut-out player looks like at a moment of each move —
 * runs, stances, strikes, celebrations, and the keeper's and the shooter's set pieces (MOVES).
 */

import * as THREE from 'three';
import {
  ARMS_REST,
  FULL_GROUND,
  FULL_H,
  FULL_W,
  HIP_X,
  STAND,
  backpedalPose,
  celebratePose,
  crouchPose,
  divePose,
  idlePose,
  jockeyPose,
  keeperSetPose,
  mixArms,
  mixPose,
  reachArm,
  runPose,
  stance,
  stepOverPose,
  strikePose,
  type ArmPose,
  type FullBodyPose,
} from './zoneMatch.fullBody';
import type { Wear } from './dark-arts/types';
import { CELEBRATION_BY_CLIP, STRIKE_RATE, seg, smooth } from './zoneMatch3d.script';

const UP = new THREE.Vector3(0, 1, 0);

/** World height of the full-body avatar's frame (AvatarFullBody); the soles stand on CUTOUT_BASE of it. */
export const CUTOUT_H = 3.35;
export const CUTOUT_BASE = FULL_GROUND;
/** The full-body frame's aspect. */
export const CUTOUT_ASPECT = FULL_W / FULL_H;

/**
 * A paper cut-out's pose, in world terms: the avatar art standing on the pitch (ZoneMatch3D projects it). The figure
 * stands on (x, y, z) and leans along `up`; squash & stretch, a spin, a blur and a celebration on top.
 */
export interface CutoutPose {
  x: number;
  y: number;
  z: number;
  /** Unit direction from the figure's base to its top (straight up when standing). */
  up: THREE.Vector3;
  sx: number;
  sy: number;
  /** +1: the art as drawn (running towards +x), −1 mirrored. */
  face: 1 | -1;
  /** A spin about the vertical (radians), for celebrations. */
  spin: number;
  /** Motion blur 0–1 (sprints, slides). */
  blur: number;
  /** When a celebration started (performance clock, s), else 0: confetti. */
  party: number;
  /** The legs and the upper body's lean (AvatarFullBody joints). */
  body: FullBodyPose;
  /** Where the gloves have the ball, up the figure's axis (a share of its height): only in the keeper moves that catch it. */
  hands?: number;
  /** Standing in something (Bin Day): the world corners of its mouth. What is below its near edge is hidden. */
  inside?: THREE.Vector3[];
  /** Where the nameplate goes instead of over the head (world). */
  plate?: THREE.Vector3;
  /** What the Dark Arts have put on him. */
  wear?: Wear;
}

export function blankPose(): CutoutPose {
  return { x: 0, y: 0, z: 0, up: UP.clone(), sx: 1, sy: 1, face: 1, spin: 0, blur: 0, party: 0, body: { ...STAND } };
}

/** Nothing round him and nothing on him. */
export function clearProps(out: CutoutPose) {
  out.inside = undefined;
  out.plate = undefined;
  out.wear = undefined;
}

/** Lean `out.up` from vertical towards world direction (dx, dz) by `angle` radians. */
export function lean(out: CutoutPose, dx: number, dz: number, angle: number) {
  const len = Math.hypot(dx, dz) || 1;
  const s = Math.sin(angle);
  out.up.set((dx / len) * s, Math.cos(angle), (dz / len) * s);
}

/**
 * The cut-out pose for a (formerly skeletal) clip name: runs hop and lean in with squash & stretch, stances bob,
 * jockeying crouches, strikes wind up and lunge, celebrations jump and spin. Pure: ghosts use it too.
 */
export function clipPose(out: CutoutPose, clip: string, time: number, yaw: number, now: number, phase: number, speed = 0): CutoutPose {
  const fx = Math.sin(yaw);
  const fz = Math.cos(yaw);
  if (Math.abs(fx) > 0.2) out.face = fx > 0 ? 1 : -1;
  out.up.copy(UP);
  out.y = 0;
  out.sx = 1;
  out.sy = 1;
  out.spin = 0;
  out.blur = 0;
  // Only celebrations move the arms: the next clip's pose doesn't overwrite them by itself.
  out.body.arms = undefined;
  out.hands = undefined;
  clearProps(out);
  if (clip === 'dribble' || clip === 'run') {
    // Alternating strides; the hips bob on the boots by themselves (runPose keeps a boot on the ground).
    const k = Math.min(1, speed / 9);
    Object.assign(out.body, runPose(time * 1.2, 0.4 + k));
    lean(out, fx, fz, 0.05 + 0.06 * k);
    out.blur = THREE.MathUtils.clamp((speed - 9) / 8, 0, 0.6);
  } else if (clip === 'backpedal') {
    // Facing the play while moving away from it.
    Object.assign(out.body, backpedalPose(time * 1.3));
  } else if (clip === 'jockey') {
    Object.assign(out.body, jockeyPose(time, phase));
  } else if (clip === 'keeper_idle') {
    Object.assign(out.body, keeperSetPose(time, phase));
  } else if (clip.startsWith('strike')) {
    // Plant, wind up, through the ball, follow through.
    Object.assign(out.body, strikePose(time));
  } else if (clip === 'stumble') {
    // Beaten: carried on by his own speed, off balance.
    Object.assign(out.body, runPose(time * 1.5, 0.5));
    lean(out, fx, fz, 0.42 * Math.sin(Math.PI * THREE.MathUtils.clamp(time / 0.4, 0, 1)));
  } else if (clip === 'groan') {
    // Slumps and throws his hands out: it's gone.
    const k = THREE.MathUtils.smoothstep(time, 0, 0.3);
    Object.assign(out.body, mixPose(idlePose(now, phase), { ...crouchPose(0.24), lean: 24 }, k));
    out.body.arms = mixArms(ARMS_REST, GROAN_ARMS, k);
  } else if (clip in MOVES) {
    MOVES[clip](out, Math.max(0, time), { fx, fz, now, phase });
  } else if (CELEBRATION_BY_CLIP.has(clip)) {
    const c = CELEBRATION_BY_CLIP.get(clip)!;
    const f = c.frame(Math.min(time, c.length));
    Object.assign(out.body, f.body);
    out.y = (f.lift / 100) * CUTOUT_H;
    out.spin = (f.spin * Math.PI) / 180;
    if (f.tilt) lean(out, 1, 0, (f.tilt * Math.PI) / 180);
    out.party = now - time;
  } else if (clip.startsWith('celebrate')) {
    // Three jumps with the knees up (a spin on the first), the lift in step with the legs' time in the air; then
    // standing, weight shifting.
    if (time < CELEBRATE_S) {
      Object.assign(out.body, celebratePose(time));
      out.y = 0.9 * Math.sin(Math.PI * THREE.MathUtils.clamp((((time % 0.85) / 0.85) - 0.25) / 0.55, 0, 1));
    } else {
      Object.assign(out.body, idlePose(now, phase));
    }
    out.spin = time < 0.9 ? Math.PI * 2 * THREE.MathUtils.smoothstep(time, 0, 0.9) : 0;
    out.party = now - time;
  } else {
    // Stances and idles: weight shifting from foot to foot.
    Object.assign(out.body, idlePose(now, phase));
  }
  return out;
}

/** One celebration: three jumps (celebratePose loops every 0.85 s). */
export const CELEBRATE_S = 0.85 * 3;
/** A beaten player's arms: out low, palms up. */
const GROAN_ARMS: ArmPose = {
  L: { upper: -34, fore: -68, hand: -68, shape: 'open' },
  R: { upper: 34, fore: 68, hand: 68, shape: 'open' },
};
/** The keeper's arms (upper-body art units): gloves out at the waist, palms to the ball; both thrown straight past the
 * head; the ball gathered into the chest. */
export const KEEPER_ARMS_WIDE: ArmPose = { L: reachArm('L', 30, 290, 190, 'glove'), R: reachArm('R', 466, 290, 170, 'glove') };
export const KEEPER_ARMS_FLARE: ArmPose = { L: reachArm('L', 16, 120, 200, 'glove'), R: reachArm('R', 480, 120, 160, 'glove') };
/** Set: elbows low by the sides, forearms up and out, gloves open at chest height with the fingers up and the wrists
 *  straight (owner 2026-12-21: the old hands-on-hips set read wrong). Angles: 0 points down the body, 180 up. */
export const KEEPER_ARMS_SET: ArmPose = {
  L: { upper: -12, fore: 232, hand: 200, shape: 'glove' },
  R: { upper: 12, fore: 128, hand: 160, shape: 'glove' },
};
/** Gloves worn outside a dive: set and ready in goal (palms out at the waist), or carried by the sides elsewhere. */
export const GLOVED_ARMS: Record<'ready' | 'down', ArmPose> = {
  ready: KEEPER_ARMS_SET,
  down: { L: reachArm('L', 122, 548, 8, 'glove'), R: reachArm('R', 374, 548, -8, 'glove') },
};
export const KEEPER_ARMS_UP: ArmPose = (() => {
  const L = reachArm('L', 214, -70, 180, 'glove');
  const R = reachArm('R', 282, -70, 180, 'glove');
  return { L: { ...L, hand: L.fore }, R: { ...R, hand: R.fore } };
})();
export const KEEPER_ARMS_HOLD: ArmPose = { L: reachArm('L', 220, 392, 115, 'grip', -1), R: reachArm('R', 276, 392, 245, 'grip', -1) };

/** How long one step-over takes. */
export const STEP_OVER_S = 0.42;

/* ── set pieces ──────────────────────────────────────────────────────── */

/** Up the figure's axis (a share of its height): the gloves at full stretch, and a ball held to the chest. */
export const HANDS_AT = { stretch: (FULL_GROUND * FULL_H + 60) / (FULL_GROUND * FULL_H), chest: (FULL_GROUND * FULL_H - 400) / (FULL_GROUND * FULL_H) };
/** A body lying on the grass is lifted by half its thickness (world units), so it lies on the pitch, not through it. */
export const BODY_HALF = 0.34;
/** Seconds into each keeper move when it meets the ball. */
export const KEEPER_CONTACT = { claim: 0.45, beat: 0.45, spread: 0.32, smother: 0.5, scorpion: 0.5 };

const HANDS_ON_HEAD: ArmPose = { L: reachArm('L', 172, 86, 120, 'open'), R: reachArm('R', 324, 86, -120, 'open') };
const FALLING_ARMS: ArmPose = { L: { upper: -100, fore: -130, hand: -130, shape: 'open' }, R: { upper: 100, fore: 130, hand: 130, shape: 'open' } };
/** Both palms at a ball in front of his face. */
const KEEPER_ARMS_BEAT: ArmPose = { L: reachArm('L', 196, 96, 172, 'glove'), R: reachArm('R', 300, 96, 188, 'glove') };
const KEEPER_ARMS_STAR: ArmPose = { L: reachArm('L', -50, 420, -52, 'glove'), R: reachArm('R', 546, 420, 52, 'glove') };
const KEEPER_STAR = stance(HIP_X.L - 112, HIP_X.R + 112, 0, 74, 4);

type MoveClip = (out: CutoutPose, t: number, at: { fx: number; fz: number; now: number; phase: number }) => void;

/** The set-piece moves, `t` in seconds from their start. Each begins and ends on its feet. */
export const MOVES: Record<string, MoveClip> = {
  /** The standing boot goes from under him as he strikes: down on his back, then up again. */
  slip(out, t, { fx, fz }) {
    const down = smooth(seg(t, 0.32, 0.68));
    const up = smooth(seg(t, 1.5, 2.0));
    const k = down * (1 - up);
    const legs = { hipL: 48, kneeL: 26, ankleL: 6, hipR: 78, kneeR: 12, ankleR: 4, lean: -8, bodyX: 0, bodyY: 0 };
    Object.assign(out.body, mixPose(strikePose(Math.min(t, 0.42) * STRIKE_RATE), legs, down));
    if (up > 0) Object.assign(out.body, mixPose(out.body, STAND, up));
    lean(out, -fx, -fz, 1.32 * k);
    out.y = BODY_HALF * Math.sin(1.32 * k) + 0.18 * Math.sin(Math.PI * seg(t, 0.32, 0.62));
    out.body.arms = mixArms(ARMS_REST, FALLING_ARMS, k);
  },
  /** So close: hands on his head. */
  despair(out, t, { now, phase }) {
    const k = smooth(t / 0.35);
    Object.assign(out.body, mixPose(idlePose(now, phase), { ...crouchPose(0.16), lean: -7 }, k));
    out.body.arms = mixArms(ARMS_REST, HANDS_ON_HEAD, k);
  },
  /** One touch to lift the ball off the grass. */
  flickup(out, t, { now, phase }) {
    const k = Math.sin(Math.PI * seg(t, 0, 0.42));
    const p = mixPose(idlePose(now, phase), STAND, 1);
    Object.assign(out.body, { ...p, hipR: p.hipR + 46 * k, kneeR: p.kneeR + 40 * k, ankleR: p.ankleR + 14 * k, lean: -5 * k });
  },
  /** Step-overs, one after the other. */
  stepover(out, t) {
    const u = (t / STEP_OVER_S) % 1;
    const p = stepOverPose(u);
    // The boot goes right up and over the ball, the shoulders dropping the other way.
    const over = Math.sin(Math.PI * seg(u, 0, 0.62));
    const sell = Math.sin(Math.PI * 2 * u);
    Object.assign(out.body, { ...p, hipR: p.hipR + 34 * over, kneeR: p.kneeR - 22 * over, lean: p.lean + 9 * sell });
  },
  /** Skips over a keeper at his feet. */
  hurdle(out, t, { fx, fz }) {
    const air = Math.sin(Math.PI * seg(t, 0, 0.6));
    Object.assign(out.body, { ...STAND, hipL: STAND.hipL + 50 * air, kneeL: STAND.kneeL + 95 * air, hipR: STAND.hipR + 68 * air, kneeR: STAND.kneeR + 70 * air, lean: 8 * air });
    out.y = 1.25 * air;
    lean(out, fx, fz, 0.16 * air);
  },
  /** Straight at him: taken into the chest, standing. */
  keeper_claim(out, t, { now, phase }) {
    const c = KEEPER_CONTACT.claim;
    const give = Math.sin(Math.PI * seg(t, c - 0.05, c + 0.45));
    Object.assign(out.body, mixPose(keeperSetPose(now, phase, 0.5 * give), STAND, smooth(seg(t, c + 0.45, c + 0.9))));
    const held = smooth(seg(t, c - 0.12, c + 0.06));
    out.body.arms = mixArms(KEEPER_ARMS_SET, KEEPER_ARMS_HOLD, held);
    out.hands = HANDS_AT.chest;
  },
  /** A rocket at his face: beaten away with both palms, off a small hop. */
  keeper_beat(out, t, { now, phase }) {
    const c = KEEPER_CONTACT.beat;
    const air = Math.sin(Math.PI * seg(t, c - 0.22, c + 0.3));
    Object.assign(out.body, mixPose(keeperSetPose(now, phase, Math.sin(Math.PI * seg(t, 0, c - 0.1))), { ...STAND, kneeL: STAND.kneeL + 30, kneeR: STAND.kneeR + 42, hipR: STAND.hipR + 12 }, air));
    out.y = 0.32 * air;
    const up = smooth(seg(t, c - 0.24, c)) * (1 - smooth(seg(t, c + 0.35, c + 0.75)));
    out.body.arms = mixArms(KEEPER_ARMS_SET, KEEPER_ARMS_BEAT, up);
  },
  /** One-on-one: a star, legs and gloves as wide as they go. */
  keeper_spread(out, t, { now, phase }) {
    const c = KEEPER_CONTACT.spread;
    const k = smooth(seg(t, c - 0.24, c)) * (1 - smooth(seg(t, c + 0.7, c + 1.1)));
    Object.assign(out.body, mixPose(keeperSetPose(now, phase), KEEPER_STAR, k));
    out.body.arms = mixArms(KEEPER_ARMS_SET, KEEPER_ARMS_STAR, k);
  },
  /** Down at the forward's feet: gloves on the ball first, then the body round it. */
  keeper_smother(out, t, { fx, fz, now, phase }) {
    const c = KEEPER_CONTACT.smother;
    const reach = smooth(seg(t, 0.12, c));
    const up = smooth(seg(t, c + 1.15, c + 1.65));
    const angle = 1.42 * reach * (1 - up);
    Object.assign(out.body, mixPose(mixPose(keeperSetPose(now, phase, Math.sin(Math.PI * seg(t, 0, 0.3))), divePose(reach), smooth(reach / 0.35)), STAND, up));
    lean(out, fx, fz, angle);
    out.y = BODY_HALF * Math.sin(angle) + 0.2 * Math.sin(Math.PI * reach);
    const gather = smooth(seg(t, c, c + 0.3));
    out.body.arms = gather > 0 ? mixArms(KEEPER_ARMS_UP, KEEPER_ARMS_HOLD, gather) : mixArms(KEEPER_ARMS_SET, KEEPER_ARMS_UP, reach);
    out.hands = HANDS_AT.stretch + (HANDS_AT.chest - HANDS_AT.stretch) * gather;
  },
  /** Down at the forward's feet, and the ball is gone round him. */
  keeper_beaten_dive(out, t, at) {
    MOVES.keeper_smother(out, t, at);
    // Nothing to gather: he lies stretched out, then looks round from his knees.
    out.body.arms = mixArms(mixArms(KEEPER_ARMS_SET, KEEPER_ARMS_UP, smooth(seg(t, 0.12, 0.5))), KEEPER_ARMS_SET, smooth(seg(t, 1.65, 2.15)));
    out.hands = undefined;
  },
  /** The scorpion kick: a dive forward under the ball, both heels up behind him to meet it. */
  keeper_scorpion(out, t, { fx, fz, now, phase }) {
    const c = KEEPER_CONTACT.scorpion;
    const fly = smooth(seg(t, 0.16, c));
    const land = smooth(seg(t, c + 0.02, c + 0.4));
    const up = smooth(seg(t, c + 0.95, c + 1.45));
    const kick = fly * (1 - 0.75 * land);
    const curled = { hipL: -30, kneeL: 104, ankleL: -30, hipR: -38, kneeR: 112, ankleR: -30, lean: -12, bodyX: 0, bodyY: 0 };
    Object.assign(out.body, mixPose(mixPose(keeperSetPose(now, phase, Math.sin(Math.PI * seg(t, 0, 0.32))), curled, kick), STAND, Math.max(up, land * 0.5)));
    const angle = (1.2 * fly + 0.22 * land) * (1 - up);
    lean(out, fx, fz, angle);
    out.y = 1.25 * fly * (1 - land) + BODY_HALF * Math.sin(angle) * land;
    out.body.arms = mixArms(mixArms(KEEPER_ARMS_SET, KEEPER_ARMS_FLARE, fly), KEEPER_ARMS_SET, up);
  },
  /** What a save: gloves up to the crowd. */
  keeper_roar(out, t) {
    const beat = Math.abs(Math.sin(t * 7)) * (1 - smooth(seg(t, 0.9, 1.3)));
    Object.assign(out.body, mixPose(STAND, crouchPose(0.3), 0.5 * (1 - beat)));
    out.y = 0.28 * beat;
    out.body.arms = mixArms(KEEPER_ARMS_SET, KEEPER_ARMS_FLARE, smooth(t / 0.2));
  },
};
