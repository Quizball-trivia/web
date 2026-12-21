'use client';

import { useEffect, useMemo, useRef, useState, type ComponentType, type ReactNode } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { kitOf } from '@/features/card-animations/CardFigure';
import { useMyCosmetics } from '@/features/play-redesign/cosmetics/quizMatchItems';
import { AvatarFullBody, applyFullBodyPose, type FullBodyEls } from '@/features/zone-match/AvatarFullBody';
import { CELEBRATION_LIST, CLASSIC_CELEBRATION, type Celebration } from '@/features/zone-match/zoneMatch.celebrations';
import { useAvatarKit } from '@/lib/avatars/kitContext';
import { BallArt } from '@/features/zone-match/ZoneMatchFutReactions';
import { ballImage, portraitBall } from '@/features/zone-match/zoneMatch.ballSkin';
import {
  ARM,
  ARMS_REST,
  FULL_H,
  FULL_W,
  GROUND_Y,
  HIP_X,
  HIP_Y,
  KNEE_Y,
  STAND,
  backpedalPose,
  bootPoint,
  celebratePose,
  crouchPose,
  divePose,
  idlePose,
  keeperSetPose,
  kneeSlidePose,
  mixArms,
  mixPose,
  reachArm,
  runPose,
  sprawlPose,
  stepOverPose,
  strikePose,
  type ArmPose,
  type FullBodyPose,
} from '@/features/zone-match/zoneMatch.fullBody';
import type { AvatarCustomization } from '@/types/game';
import {
  SIDE_COLOR,
  SIDES,
  type Act,
  type ActOptions,
  type Emote,
  type Facing,
  type KickOptions,
  type KickTarget,
  type MoveOptions,
  type Side,
  type Spot,
  type StageApi,
} from './stageApi';

/** The shot runs at this many clip seconds a second; the boot meets the ball at clip time 0.8. */
const KICK_RATE = 1.25;
const POKE_RATE = 2.4;
/** After landing, the next ball pops in at his feet. */
const RESPAWN_S = 0.3;
const BALL_R = 46;
/** Turned a little towards the middle (and the other player): the near shoulder comes round. */
const TURN_DEG = 22;
/** Where the ball waits: on the grass, where the boot meets it in the shot (art units, facing right). */
const BALL_REST: [number, number] = [bootPoint(strikePose(0.8), 'R', 54, -6 - BALL_R)[0], GROUND_Y - BALL_R];
/** A juggle's touches: every third one off the thigh instead of the boot (where the ball meets it, art units). */
const JUGGLE_BEAT = 0.6;
const juggleThigh = (n: number) => n % 3 === 2;
/** The boot touch: the shin forward and the toe up, the ball on the laces. */
const JUGGLE_BOOT = { hip: 52, knee: 36, ankle: 18 };
const JUGGLE_BOOT_AT = bootPoint(
  { ...STAND, hipR: STAND.hipR + JUGGLE_BOOT.hip, kneeR: STAND.kneeR + JUGGLE_BOOT.knee, ankleR: STAND.ankleR + JUGGLE_BOOT.ankle },
  'R',
  40,
  -10 - BALL_R,
);
const JUGGLE_TOUCH = {
  boot: { x: JUGGLE_BOOT_AT[0], y: JUGGLE_BOOT_AT[1] },
  thigh: { x: HIP_X.R + 0.72 * (KNEE_Y - HIP_Y), y: HIP_Y - 26 - BALL_R },
};
/** The juggled ball at `s` seconds in: from one touch up and down onto the next. */
function juggleBall(s: number): [number, number] {
  const n = Math.floor(s / JUGGLE_BEAT);
  const u = (s % JUGGLE_BEAT) / JUGGLE_BEAT;
  const a = JUGGLE_TOUCH[juggleThigh(n) ? 'thigh' : 'boot'];
  const b = JUGGLE_TOUCH[juggleThigh(n + 1) ? 'thigh' : 'boot'];
  return [a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u - 260 * 4 * u * (1 - u)];
}
/** His forehead, where a header meets the ball, and the top of his head, where bubbles sit (art units, facing right). */
const HEAD: [number, number] = [300, 96];
const CROWN: [number, number] = [250, 10];
/** Scales and rotations pivot on his feet. */
const ORIGIN = `50% ${((GROUND_Y / FULL_H) * 100).toFixed(2)}%`;
/** Standing on the board reads as further back: a scene's `scale` there is multiplied by this. */
const BOARD_DEPTH = 0.62;
const onBoard = (spot: From): boolean => typeof spot === 'object' && 'x' in spot;
/** How fast each way of moving covers ground, in figure widths a second. */
const PACE = { run: 2.4, walk: 1, tiptoe: 0.55, hop: 1.3, backpedal: 0.9 } as const;
const ACT_MS: Record<Act, number> = {
  look: 1800,
  phone: 2000,
  think: 1400,
  point: 1000,
  wave: 1200,
  clap: 1100,
  facepalm: 1200,
  juggle: 2400,
  dive: 1500,
  slide: 1600,
  tumble: 1700,
  jump: 850,
  stepover: 1400,
  dance: 1800,
  crouch: 1200,
  keeper: 1400,
  callout: 1700,
  beckon: 1600,
  ear: 1600,
  flex: 1500,
  brush: 1600,
};
const REACH_RAMP: Partial<Record<Act, number>> = { look: 440, phone: 440, think: 380, facepalm: 320, flex: 380, ear: 360 };
/** The face-off taunts: each player does a different one when the match is found. */
const TAUNTS = ['callout', 'beckon', 'ear', 'flex', 'brush'] as const satisfies readonly Act[];
const celebrationOf = (id: string | null | undefined): Celebration => CELEBRATION_LIST.find((c) => c.id === id) ?? CLASSIC_CELEBRATION;

const ARMS_IDLE: ArmPose = {
  L: { upper: -10, fore: -6, hand: -4, shape: 'relaxed' },
  R: { upper: 10, fore: 6, hand: 4, shape: 'relaxed' },
};
/** Opposite to runPose (phase 0 = L leg forward → R arm forward, L arm back), with bent elbows and wrist follow-through. */
const ARMS_RUN = (t: number, swing = 1): ArmPose => {
  const c = Math.cos(t * Math.PI * 2);
  const lag = Math.cos(t * Math.PI * 2 - 0.55);
  const runAmt = clamp01((swing - 0.3) / 0.7);
  const shape = swing > 0.65 ? 'fist' : 'relaxed';
  const upperL = -10 * (1 - runAmt) - 2 * runAmt - 35 * swing * c;
  const upperR = 10 * (1 - runAmt) + 2 * runAmt + 35 * swing * c;
  // Elbows stay athletically bent (~75–85°) when sprinting, loosening on the backswing and during a walk.
  const bend = 14 + 62 * runAmt;
  const foreL = upperL + bend - 10 * runAmt * c;
  const foreR = upperR + bend + 10 * runAmt * c;
  return {
    L: { upper: upperL, fore: foreL, hand: foreL + 8 * runAmt - 12 * swing * lag, shape },
    R: { upper: upperR, fore: foreR, hand: foreR + 8 * runAmt + 12 * swing * lag, shape },
  };
};
/** Dynamic balance arms through strikePose(clip): wind-up pull-back, then whip through contact. */
const ARMS_KICK = (clip: number): ArmPose => {
  const wind = smooth(clip / 0.55) * (1 - smooth((clip - 0.6) / 0.28));
  const whip = smooth((clip - 0.58) / 0.26) * (1 - smooth((clip - 1.05) / 0.4));
  return {
    L: {
      upper: -42 - 24 * whip + 12 * wind,
      fore: -70 - 24 * whip + 22 * wind,
      hand: -84 - 28 * whip + 24 * wind,
      shape: 'relaxed',
    },
    R: {
      upper: 34 - 46 * wind + 26 * whip,
      fore: 58 - 44 * wind + 38 * whip,
      hand: 68 - 42 * wind + 46 * whip,
      shape: 'relaxed',
    },
  };
};
const ARMS_BALANCE: ArmPose = {
  L: { upper: -84, fore: -96, hand: -104, shape: 'relaxed' },
  R: { upper: 84, fore: 96, hand: 104, shape: 'relaxed' },
};
const ARMS_HEADER: ArmPose = {
  L: { upper: -58, fore: -84, hand: -94, shape: 'relaxed' },
  R: { upper: 58, fore: 84, hand: 94, shape: 'relaxed' },
};
/** Both hands on the hips (waist height, elbows bowed cleanly out). */
const ARMS_HIP: ArmPose = {
  L: reachArm('L', 154, 456, 36, 'flat'),
  R: reachArm('R', 342, 456, -36, 'flat'),
};
const ARMS_THINK: ArmPose = {
  L: reachArm('L', 228, 396, 86, 'flat'),
  R: reachArm('R', 294, 222, 166, 'fist', -1),
};
const ARMS_FACEPALM: ArmPose = {
  L: { upper: -8, fore: -4, hand: -2, shape: 'relaxed' },
  R: reachArm('R', 318, 178, -128, 'flat', 1),
};
/** The keeper's hands up in front, ready (the dive's load). */
const ARMS_READY: ArmPose = {
  L: { upper: -38, fore: -116, hand: -142, shape: 'glove' },
  R: { upper: 38, fore: 116, hand: 142, shape: 'glove' },
};
/** Both gloves stretched out past his head, a hand's width apart (the dive). */
const ARMS_REACH: ArmPose = {
  L: { upper: -168, fore: -174, hand: -178, shape: 'glove' },
  R: { upper: 160, fore: 168, hand: 172, shape: 'glove' },
};
/**
 * Blend a → b through an outward waypoint so arms lifting near the head never sweep across the torso. The two legs
 * overlap, so the arm curves past the waypoint instead of stopping on it.
 */
const mixArmsVia = (a: ArmPose, via: ArmPose, b: ArmPose, k: number): ArmPose =>
  mixArms(mixArms(a, via, clamp01(k / 0.6)), b, smooth((k - 0.3) / 0.7));

const clamp01 = (k: number) => Math.max(0, Math.min(1, k));
const smooth = (k: number) => {
  const c = clamp01(k);
  return c * c * (3 - 2 * c);
};
const easeOutBack = (k: number) => {
  const c = clamp01(k) - 1;
  return 1 + 2.4 * c * c * c + 1.4 * c * c;
};
/** 0 outside [a, b], rising to 1 at its middle. */
const bell = (k: number, a: number, b: number) => (k <= a || k >= b ? 0 : Math.sin((Math.PI * (k - a)) / (b - a)));
/** In over the first fifth, out over the last. */
/** In and out over a fifth of a move, at most a quarter second each way (a long hold settles as fast as a short one). */
const hold = (k: number, ms: number, ramp = Math.min(ms / 4.5, 300)) => smooth((Math.min(k, 1 - k) * ms) / ramp);

interface Flight {
  at: number;
  to: KickTarget;
  flightS: number;
  arc: number;
  after: 'vanish' | 'drop';
  shrink: number;
  style: 'shot' | 'poke' | 'header';
  fromHead: boolean;
  /** Seconds from the start to the touch. */
  contact: number;
  done: boolean;
  resolve: () => void;
}
interface Moment {
  at: number;
  ms: number;
}
interface Move {
  from: From;
  to: Spot;
  fromScale: number;
  toScale: number;
  at: number;
  /** −1 until the first frame works it out from the distance. */
  ms: number;
  style: NonNullable<MoveOptions['style']>;
  face: Facing | 'travel';
  /** Screen direction he went (+1 right). */
  dir: number;
  done: boolean;
  resolve: () => void;
}
interface Playing {
  c: Celebration;
  at: number;
  done: boolean;
  resolve: () => void;
}
/** Where a move starts: a spot, or (cut in mid-move) where he was, in the stage's pixels. */
type From = Spot | { px: number; py: number };
interface Acting {
  name: Act;
  at: number;
  ms: number;
  dir: Facing;
  point?: { x: number; y: number };
  done: boolean;
  resolve: () => void;
}
interface SideState {
  kick: Flight | null;
  cheer: Moment | null;
  sulk: Moment | null;
  run: number | null;
  move: Move | null;
  /** Where he stands and how big, between moves. */
  spot: Spot;
  scale: number;
  /** Turned away from the middle. */
  out: boolean;
  act: Acting | null;
  celebrating: Playing | null;
  /** Last frame: his feet (stage pixels) and size, so a move can start from wherever he is. */
  at: { x: number; y: number; scale: number } | null;
  visible: boolean;
  opacity: number;
  ball: 'feet' | 'hidden';
  /** Last frame's jump, in pixels (a header pass aims at where his head is). */
  liftPx: number;
  /** His resting ball easing in and out of sight (0–1) as `ball` switches. */
  ballVis: number;
}

const freshSide = (): SideState => ({
  kick: null,
  cheer: null,
  sulk: null,
  run: null,
  move: null,
  spot: 'home',
  scale: 1,
  out: false,
  act: null,
  celebrating: null,
  at: null,
  visible: true,
  opacity: 1,
  ball: 'feet',
  liftPx: 0,
  ballVis: 1,
});

export interface SceneProps {
  api: StageApi;
  /** The loop should play (searching, motion allowed). */
  running: boolean;
  found: boolean;
  reduced: boolean;
  /** A kickoff countdown on the found screen, when the game shows one. */
  countdown: number | null;
}

export interface SearchScene {
  Prop: ComponentType<SceneProps>;
  /** The prop draws its own found state (else a VS badge goes over it). */
  ownsFound?: boolean;
}

export interface StageSeat {
  name: string;
  customization: AvatarCustomization | null;
  /** The ball he plays with (the opponent's equipped one); yours is your own ball skin. */
  ballId?: string | null;
  /** Under the name (a title, the account name under "You"). */
  extra?: ReactNode;
  /** Their equipped celebration (yours defaults to your own equipped one; the opponent's to the classic jump). */
  celebration?: string | null;
}

function ClassicBall() {
  return (
    <svg viewBox="-50 -50 100 100" className="size-full overflow-visible drop-shadow-[0_2px_2px_rgba(0,0,0,0.45)]" aria-hidden>
      <circle r={46} fill="#F6F7F9" stroke="#1B1D22" strokeWidth={4} />
      <polygon points="0,-16 15,-5 9,13 -9,13 -15,-5" fill="#1B1D22" />
      {[0, 72, 144, 216, 288].map((a) => (
        <polygon key={a} points="-9,-45 9,-45 13,-33 0,-26 -13,-33" fill="#1B1D22" transform={`rotate(${a})`} />
      ))}
    </svg>
  );
}

function RivalBall({ ballId }: { ballId?: string | null }) {
  const style = portraitBall(ballId);
  if (style === 'classic') return <ClassicBall />;
  // eslint-disable-next-line @next/next/no-img-element -- a small static sprite, moved by the stage.
  return <img src={ballImage(style)} alt="" draggable={false} className="size-full drop-shadow-[0_2px_2px_rgba(0,0,0,0.45)]" aria-hidden />;
}

function Figure({
  customization,
  seed,
  shadow,
  mirror,
  els,
  hop,
  kit,
}: {
  customization: AvatarCustomization | null;
  kit?: ReturnType<typeof kitOf>;
  seed: number;
  shadow: boolean;
  mirror: boolean;
  els: (parts: FullBodyEls) => void;
  hop: (el: HTMLDivElement | null) => void;
}) {
  return (
    <div ref={hop} className="relative will-change-transform" style={{ transformOrigin: ORIGIN }}>
      <div
        className="transition-[filter] duration-500"
        style={{
          filter: shadow ? 'brightness(0) drop-shadow(0 0 1.5px rgba(255,75,75,.95)) drop-shadow(0 0 16px rgba(255,75,75,.35))' : 'none',
          transform: `${mirror ? 'scaleX(-1) ' : ''}perspective(900px) rotateY(${TURN_DEG}deg)`,
        }}
      >
        <AvatarFullBody customization={customization} kit={kit} seed={seed} movingArms="auto" onEls={els} />
      </div>
    </div>
  );
}

function FloorGlow({ color, radar = false }: { color: string; radar?: boolean }) {
  return (
    <div className="pointer-events-none absolute inset-x-[-15%] bottom-[-4%] h-[14%]">
      <div className="absolute inset-0 rounded-[50%]" style={{ background: `radial-gradient(closest-side, ${color}66, ${color}22 60%, transparent)` }} />
      {radar && (
        <motion.div
          className="absolute inset-0 rounded-[50%] border-2"
          style={{ borderColor: color }}
          initial={{ opacity: 0.7, scale: 0.5 }}
          animate={{ opacity: 0, scale: 1.3 }}
          transition={{ repeat: Infinity, duration: 1.6, ease: 'easeOut' }}
        />
      )}
    </div>
  );
}

function NamePill({ side, children, extra }: { side: Side; children: ReactNode; extra?: ReactNode }) {
  const color = SIDE_COLOR[side];
  return (
    <div className="flex min-w-0 flex-col items-center gap-1">
      <span
        className="flex max-w-full items-center rounded-full border bg-black/45 px-3 py-1 font-poppins text-[min(3.2cqw,0.875rem)] font-black text-white backdrop-blur-sm"
        style={{ borderColor: `${color}99` }}
      >
        <span dir="auto" className="truncate">{children}</span>
      </span>
      {extra}
    </div>
  );
}

/** The opponent's "?" while he is a shadow. */
function Question({ reduced }: { reduced: boolean }) {
  return (
    <motion.span
      className="block font-poppins text-[min(9cqw,3rem)] font-black leading-none text-brand-red-soft [grid-area:1/1] drop-shadow-[0_0_14px_rgba(255,75,75,.6)]"
      initial={{ opacity: 0 }}
      animate={reduced ? { opacity: 1 } : { opacity: 1, y: [0, -8, 0] }}
      exit={{ opacity: 0, scale: 1.8, transition: { duration: 0.3 } }}
      transition={{ y: { repeat: Infinity, duration: 1.4, ease: 'easeInOut' } }}
    >
      ?
    </motion.span>
  );
}

function Bubble({ side, emote }: { side: Side; emote: Emote }) {
  return (
    <motion.span
      className="grid min-w-[min(9cqw,3rem)] place-items-center rounded-full [grid-area:1/1] border-2 bg-white px-[min(1.6cqw,0.5rem)] py-[min(0.6cqw,0.2rem)] font-poppins text-[min(5cqw,1.6rem)] font-black leading-none text-stage-ink shadow-[0_6px_16px_rgba(0,0,0,.35)]"
      style={{ borderColor: SIDE_COLOR[side] }}
      initial={{ scale: 0, y: 10 }}
      animate={{ scale: 1, y: 0 }}
      exit={{ scale: 0, opacity: 0, transition: { duration: 0.18 } }}
      transition={{ type: 'spring', stiffness: 520, damping: 18 }}
    >
      {emote}
    </motion.span>
  );
}

/** The VS over the prop when the match is found. */
export function VsBadge({ className }: { className?: string }) {
  return (
    <motion.span
      initial={{ scale: 0, rotate: -25 }}
      animate={{ scale: 1, rotate: 0 }}
      transition={{ type: 'spring', stiffness: 380, damping: 14, delay: 0.25 }}
      className={className ?? 'grid size-[min(16cqw,5.5rem)] place-items-center rounded-full bg-white font-poppins text-[min(5.5cqw,1.75rem)] font-black text-surface-page shadow-[0_10px_30px_rgba(0,0,0,.45)]'}
    >
      VS
    </motion.span>
  );
}

/** The pose and arms of a held move at `k` (0–1 of it), with how far it carries him (art units, screen direction). */
function actFrame(
  a: Acting,
  k: number,
  t: number,
  base: FullBodyPose,
  arms: ArmPose,
  pointAngle: number | null,
): { pose: FullBodyPose; arms: ArmPose; lift: number; shift: number; rot: number } {
  // A hand going up to the head travels the furthest: those get longer to get there and back.
  const fade = hold(k, a.ms, REACH_RAMP[a.name]);
  const out = { pose: base, arms, lift: 0, shift: 0, rot: 0 };
  switch (a.name) {
    case 'look': {
      const scan = Math.sin(t * 2.6);
      // Visor across the forehead: wrist just outside the brow, flat hand horizontal across the hairline (~45° wrist bend).
      const look: ArmPose = {
        L: ARMS_HIP.L,
        R: reachArm('R', 330, 114 + 3 * scan, -86 + 5 * scan, 'flat', 1),
      };
      // Elbow leads, the forearm folding up close (not swung out straight).
      const via: ArmPose = { L: ARMS_HIP.L, R: { upper: 56, fore: 150, hand: 160, shape: 'flat' } };
      out.arms = mixArmsVia(arms, via, look, fade);
      out.pose = { ...base, lean: base.lean + (4 + 2.5 * scan) * fade };
      break;
    }
    case 'phone': {
      const chat = Math.sin(t * 3.4);
      const phone: ArmPose = {
        L: reachArm('L', 148, 212 + 3 * chat, -74 + 7 * chat, 'phone'),
        R: ARMS_HIP.R,
      };
      const via: ArmPose = { L: { upper: -52, fore: -150, hand: -150, shape: 'phone' }, R: ARMS_HIP.R };
      out.arms = mixArmsVia(arms, via, phone, fade);
      out.pose = { ...base, lean: base.lean + 4 * chat * fade };
      break;
    }
    case 'think': {
      const tap = Math.sin(t * 3.2);
      const think: ArmPose = {
        L: ARMS_THINK.L,
        R: reachArm('R', 294, 222 + 4 * tap, 166 + 6 * tap, 'fist', -1),
      };
      const via: ArmPose = {
        L: { upper: -22, fore: 40, hand: 48, shape: 'flat' },
        R: { upper: -20, fore: 118, hand: 132, shape: 'fist' },
      };
      out.arms = mixArmsVia(arms, via, think, fade);
      out.pose = { ...base, lean: base.lean + (-3 + 2 * tap) * fade };
      break;
    }
    case 'facepalm': {
      const drag = smooth((k - 0.25) / 0.55);
      // Elbow stays cleanly outside the torso while the flat palm slaps over the eyes and drags down slightly.
      const palm: ArmPose = {
        L: ARMS_FACEPALM.L,
        R: reachArm('R', 318, 174 + 12 * drag, -128 + 6 * drag, 'flat', 1),
      };
      const via: ArmPose = {
        L: ARMS_FACEPALM.L,
        R: { upper: 58, fore: 156, hand: 166, shape: 'flat' },
      };
      out.arms = mixArmsVia(arms, via, palm, fade);
      out.pose = { ...base, lean: base.lean + (9 + 4 * drag) * fade };
      break;
    }
    case 'point': {
      const angle = pointAngle ?? 100;
      const jab = Math.sin(clamp01(k * 2.6) * Math.PI) * 5;
      const p: ArmPose = {
        L: ARMS_HIP.L,
        R: { upper: angle - 6 + jab, fore: angle + 2 - jab * 0.4, hand: angle + 4, shape: 'point' },
      };
      out.arms = mixArms(arms, p, smooth(Math.min(k * 6, (1 - k) * 4)));
      break;
    }
    case 'wave': {
      const wFore = Math.sin(t * 11);
      const wHand = Math.sin(t * 11 - 0.75);
      // Fingers spread wide on the outward sweep and relax slightly on the return for lively follow-through.
      const waveShape = wHand > 0 ? 'open' : 'relaxed';
      const wave: ArmPose = {
        L: ARMS_HIP.L,
        R: { upper: 124 + 8 * wFore, fore: 158 + 26 * wFore, hand: 164 + 26 * wFore + 18 * wHand, shape: waveShape },
      };
      out.arms = mixArms(arms, wave, fade);
      out.pose = { ...base, lean: base.lean + (-3 + 2.5 * wFore) * fade };
      break;
    }
    case 'clap': {
      const open = Math.pow((Math.sin(t * 15) + 1) / 2, 0.75);
      // Elbows stay comfortably by the ribs while forearms open wide (fingers loosening) and smack flat at chest center.
      const clapShape = open > 0.55 ? 'open' : 'flat';
      // Wrists either side of the middle so the palms meet there instead of the forearms crossing.
      const mid = (ARM.shoulder.L[0] + ARM.shoulder.R[0]) / 2;
      const gap = 16 + 62 * open;
      const clap: ArmPose = {
        L: reachArm('L', mid - gap, 384 - 8 * open, 168 - 26 * open, clapShape),
        R: reachArm('R', mid + gap, 384 - 8 * open, -168 + 26 * open, clapShape),
      };
      out.arms = mixArms(arms, clap, fade);
      break;
    }
    case 'juggle': {
      const u = (t % JUGGLE_BEAT) / JUGGLE_BEAT;
      const leg = Math.max(0, Math.cos(u * Math.PI * 2)) ** 2 * fade;
      const lag = Math.max(0, Math.cos(u * Math.PI * 2 - 0.5)) ** 2 * fade;
      // The touch nearest now: a flick of the boot, or the thigh up flat with the shin hanging.
      const thigh = juggleThigh(Math.round(t / JUGGLE_BEAT));
      out.pose = thigh
        ? { ...STAND, hipR: STAND.hipR + 86 * leg, kneeR: STAND.kneeR + 96 * leg, lean: -4 * leg, bodyY: STAND.bodyY + 4 * leg }
        : { ...STAND, hipR: STAND.hipR + JUGGLE_BOOT.hip * leg, kneeR: STAND.kneeR + JUGGLE_BOOT.knee * leg, ankleR: STAND.ankleR + JUGGLE_BOOT.ankle * leg, lean: 3 * leg };
      const jug: ArmPose = {
        L: { upper: -38 - 14 * leg, fore: -62 - 20 * leg, hand: -76 - 24 * lag, shape: 'relaxed' },
        R: { upper: 38 + 14 * leg, fore: 62 + 20 * leg, hand: 76 + 24 * lag, shape: 'relaxed' },
      };
      out.arms = mixArms(arms, jug, fade);
      break;
    }
    case 'dive': {
      // A quick sink to load the spring, then flat out with both gloves reaching past his head, and back up.
      const load = bell(k, 0, 0.16);
      const fly = smooth((k - 0.08) / 0.24);
      const up = smooth((k - 0.72) / 0.28);
      const go = fly * (1 - up);
      out.pose = mixPose(mixPose(mixPose(base, crouchPose(0.55), load), divePose(clamp01((k - 0.08) / 0.3)), fly), STAND, up);
      // Gloves up ready while he loads, shooting out past his head as he leaves the ground.
      const reach = smooth((k - 0.08) / 0.18) * (1 - up);
      out.arms = mixArms(mixArms(arms, ARMS_READY, smooth(k / 0.1) * (1 - smooth((up - 0.6) / 0.4))), ARMS_REACH, reach);
      out.lift = bell(k, 0.08, 0.46) * 12;
      out.shift = 230 * go;
      out.rot = 78 * go;
      break;
    }
    case 'tumble': {
      const go = smooth(k / 0.2) * (1 - smooth((k - 0.7) / 0.3));
      const fl = Math.sin(t * 18);
      const flLag = Math.sin(t * 18 - 0.7);
      out.pose = mixPose(sprawlPose(Math.min(1, k / 0.25), t), STAND, smooth((k - 0.7) / 0.3));
      out.arms = mixArms(
        arms,
        {
          L: { upper: -135 + 26 * fl, fore: -150 + 36 * flLag, hand: -158 + 44 * flLag, shape: 'open' },
          R: { upper: 135 - 26 * fl, fore: 150 - 36 * flLag, hand: 158 - 44 * flLag, shape: 'open' },
        },
        go,
      );
      out.lift = bell(k, 0, 0.34) * 16;
      out.shift = 260 * go;
      out.rot = 82 * go;
      break;
    }
    case 'slide': {
      const into = smooth(k / 0.12);
      const up = smooth((k - 0.78) / 0.22);
      const vibe = Math.sin(t * 12) * 5;
      out.pose = mixPose(mixPose(base, kneeSlidePose(), into), STAND, up);
      out.arms = mixArms(
        arms,
        {
          L: { upper: -144 - vibe, fore: -164 - vibe, hand: -172 - vibe * 1.4, shape: 'fist' },
          R: { upper: 144 + vibe, fore: 164 + vibe, hand: 172 + vibe * 1.4, shape: 'fist' },
        },
        into * (1 - up),
      );
      out.shift = 200 * (1 - (1 - clamp01(k / 0.45)) ** 2) * (1 - up);
      break;
    }
    case 'jump': {
      const air = bell(k, 0.2, 0.85);
      out.pose = celebratePose(clamp01(k) * 0.85);
      out.arms = mixArms(
        arms,
        {
          L: { upper: -136 - 16 * air, fore: -158 - 14 * air, hand: -166 - 12 * air, shape: 'fist' },
          R: { upper: 136 + 16 * air, fore: 158 + 14 * air, hand: 166 + 12 * air, shape: 'fist' },
        },
        fade,
      );
      out.lift = bell(k, 0.25, 0.8) * 14;
      break;
    }
    case 'stepover': {
      const cyc = (t * 1.4) % 1;
      const sw = Math.sin(cyc * Math.PI * 2);
      const swLag = Math.sin(cyc * Math.PI * 2 - 0.55);
      out.pose = mixPose(base, stepOverPose(cyc), fade);
      out.arms = mixArms(
        arms,
        {
          L: { upper: -42 - 18 * sw, fore: -70 - 22 * sw, hand: -82 - 26 * swLag, shape: 'relaxed' },
          R: { upper: 42 - 18 * sw, fore: 70 - 22 * sw, hand: 82 - 26 * swLag, shape: 'relaxed' },
        },
        fade,
      );
      break;
    }
    case 'dance': {
      const s = Math.sin(t * 8.5);
      const sLag = Math.sin(t * 8.5 - 0.6);
      const u = (s + 1) / 2;
      out.pose = { ...base, lean: 7 * s * fade, bodyX: 14 * s * fade, bodyY: base.bodyY + 8 * Math.abs(s) * fade };
      const highL: ArmPose = {
        L: { upper: -148, fore: -160, hand: -168 - 10 * sLag, shape: 'point' },
        R: { upper: 44, fore: 12, hand: 4 - 10 * sLag, shape: 'point' },
      };
      const highR: ArmPose = {
        L: { upper: -44, fore: -12, hand: -4 - 10 * sLag, shape: 'point' },
        R: { upper: 148, fore: 160, hand: 168 - 10 * sLag, shape: 'point' },
      };
      out.arms = mixArms(arms, mixArms(highL, highR, u), fade);
      out.lift = Math.max(0, Math.sin(t * 8.5)) * 2 * fade;
      break;
    }
    case 'crouch': {
      const ready: ArmPose = {
        L: reachArm('L', 174, 488 + 6 * Math.sin(t * 4), 22, 'relaxed'),
        R: reachArm('R', 322, 488 + 6 * Math.sin(t * 4), -22, 'relaxed'),
      };
      out.pose = mixPose(base, crouchPose(1), fade);
      out.arms = mixArms(arms, ready, fade);
      break;
    }
    case 'keeper': {
      const bob = Math.sin(t * 1.8) * 6;
      const setGloves: ArmPose = {
        L: { upper: -38 - bob * 0.5, fore: -116 - bob, hand: -142 - bob * 1.2, shape: 'glove' },
        R: { upper: 38 + bob * 0.5, fore: 116 + bob, hand: 142 + bob * 1.2, shape: 'glove' },
      };
      out.pose = mixPose(base, keeperSetPose(t), fade);
      out.arms = mixArms(arms, setGloves, fade);
      break;
    }
    case 'callout': {
      // Two jabs of the finger at him, the other hand on the hip, then two thumps of the fist on his own chest: you, me.
      const jab = Math.max(0, Math.sin(t * 13)) * (k < 0.52 ? 1 : 0);
      const point: ArmPose = {
        L: ARMS_HIP.L,
        R: { upper: 72 + 22 * jab, fore: 104 - 8 * jab, hand: 100 - 12 * jab, shape: 'point' },
      };
      const thump = Math.max(0, Math.sin((k - 0.6) * 40));
      const me: ArmPose = { L: ARMS_HIP.L, R: reachArm('R', 292 + 16 * thump, 372, -128, 'fist', 1) };
      out.arms = mixArms(arms, mixArms(point, me, smooth((k - 0.52) / 0.1)), fade);
      out.pose = { ...base, lean: base.lean + (4 + 4 * jab) * fade - 3 * thump * fade };
      break;
    }
    case 'beckon': {
      // Both forearms up, palms to himself, the fingers curling in twice a second: come on, bring it.
      const c = (Math.sin(t * 11) + 1) / 2;
      // Scale the inward wrist flick by fade so entry/exit blends never cross ±180° backward.
      const curl = 54 * c * fade;
      const shape = c > 0.48 ? 'curl' : 'open';
      const come: ArmPose = {
        L: { upper: -52, fore: -158 - 8 * c, hand: -168 - curl, shape },
        R: { upper: 52, fore: 158 + 8 * c, hand: 168 + curl, shape },
      };
      out.arms = mixArms(arms, come, fade);
      out.pose = { ...base, lean: base.lean - 5 * fade, bodyY: base.bodyY + 5 * Math.abs(Math.sin(t * 5.5)) * fade };
      break;
    }
    case 'ear': {
      // The far hand cupped behind his ear, the near one lifting & curling palm up: louder, I can't hear you.
      const up = (Math.sin(t * 8) + 1) / 2;
      const lag = Math.cos(t * 8) * 8;
      const ear: ArmPose = {
        L: reachArm('L', 112, 214, 168, 'curl'),
        R: { upper: 34 + 12 * up, fore: 78 + 30 * up, hand: 112 + 40 * up + lag, shape: up > 0.55 ? 'curl' : 'open' },
      };
      // The far elbow leads up and out, or the forearm sweeps across the chest on the way to the ear.
      const via: ArmPose = { L: { upper: -54, fore: -152, hand: -160, shape: 'curl' }, R: { upper: 34, fore: 78, hand: 112, shape: 'open' } };
      out.arms = mixArmsVia(arms, via, ear, fade);
      out.pose = { ...base, lean: base.lean - (6 + 2 * Math.sin(t * 6)) * fade };
      break;
    }
    case 'flex': {
      // Double biceps, the fists curling in on each pump.
      const pump = 0.5 + 0.5 * Math.sin(t * 9);
      const flex: ArmPose = {
        L: { upper: -100, fore: -188 - 18 * pump, hand: -206 - 18 * pump, shape: 'fist' },
        R: { upper: 100, fore: 188 + 18 * pump, hand: 206 + 18 * pump, shape: 'fist' },
      };
      // Up by way of arms out to the side, or the forearms swing in across his chest on the way.
      const side: ArmPose = { L: { upper: -100, fore: -120, hand: -130, shape: 'fist' }, R: { upper: 100, fore: 120, hand: 130, shape: 'fist' } };
      out.arms = mixArmsVia(arms, side, flex, fade);
      out.pose = { ...base, bodyY: base.bodyY + 6 * pump * fade, lean: base.lean - 3 * fade };
      break;
    }
    case 'brush': {
      // The near hand dusts off his other shoulder twice, then flicks the dust at him; the far hand on the hip.
      const strokes = Math.min(2, Math.floor(k / 0.28));
      const f = (k % 0.28) / 0.28;
      // Across the shoulder and back for the first stroke, across again for the second, held there for the flick.
      const b = strokes === 0 ? (f < 0.7 ? smooth(f / 0.7) : 1 - smooth((f - 0.7) / 0.3)) : strokes === 1 ? smooth(f / 0.7) : 1;
      const brush: ArmPose = { L: ARMS_HIP.L, R: reachArm('R', 236 - 64 * b, 334 - 26 * b, -150 + 30 * b, 'flat') };
      const lowVia: ArmPose = { L: ARMS_HIP.L, R: { upper: 34, fore: 18, hand: 32, shape: 'open' } };
      const flick: ArmPose = { L: ARMS_HIP.L, R: { upper: 76, fore: 102, hand: 118, shape: 'open' } };
      const move = mixArmsVia(brush, lowVia, flick, smooth((k - 0.58) / 0.16));
      out.arms = mixArms(arms, move, fade);
      out.pose = { ...base, lean: base.lean - 6 * fade };
      break;
    }
  }
  return out;
}

/**
 * A search screen's stage: you and your opponent full-body either side of the game's own prop, turned to each other,
 * each with a ball at his feet. While the search runs the game's scene plays a little loop through the stage api:
 * kicks and headers, runs onto the board, dives, slides, bubbles, the opponent hiding and peeking. The opponent is a
 * shadow with a question mark until found, when both come home, he lights up and both jump.
 */
export function SearchStage({
  scene,
  me,
  opponent,
  found,
  waitingLabel,
  countdown = null,
}: {
  scene: SearchScene;
  me: StageSeat;
  /** Shown once found. */
  opponent: StageSeat | null;
  found: boolean;
  /** Read out for the empty seat. */
  waitingLabel: string;
  countdown?: number | null;
}) {
  const reduced = useReducedMotion() ?? false;
  const running = !found && !reduced;
  const states = useRef<Record<Side, SideState>>({ me: freshSide(), rival: freshSide() });
  const parts = useRef<Record<Side, FullBodyEls | null>>({ me: null, rival: null });
  const hops = useRef<Record<Side, HTMLDivElement | null>>({ me: null, rival: null });
  const spots = useRef<Record<Side, HTMLDivElement | null>>({ me: null, rival: null });
  const balls = useRef<Record<Side, HTMLDivElement | null>>({ me: null, rival: null });
  const bubbles = useRef<Record<Side, HTMLDivElement | null>>({ me: null, rival: null });
  const stage = useRef<HTMLDivElement | null>(null);
  const prop = useRef<HTMLDivElement | null>(null);
  const [emotes, setEmotes] = useState<Record<Side, { emote: Emote; id: number } | null>>({ me: null, rival: null });
  const emoteId = useRef(0);
  const myItems = useMyCosmetics();
  const celebrations = useRef<Record<Side, string>>({ me: 'classic', rival: 'classic' });
  const myCelebration = me.celebration ?? myItems.celebration;
  const rivalCelebration = opponent?.celebration ?? 'classic';
  useEffect(() => {
    celebrations.current = { me: myCelebration, rival: rivalCelebration };
  }, [myCelebration, rivalCelebration]);
  const showKit = useAvatarKit();
  const myKit = useMemo(() => (showKit && me.customization ? kitOf(me.customization) : undefined), [showKit, me.customization]);
  const rivalLook = opponent?.customization ?? null;
  const rivalKit = useMemo(() => (showKit && rivalLook ? kitOf(rivalLook) : undefined), [showKit, rivalLook]);

  const api = useMemo<StageApi>(() => {
    /** Stops a move where he is now (the next one starts there), or at its end if no frame has placed him yet. */
    const cut = (s: SideState): { from: From; scale: number } => {
      const m = s.move;
      if (m && !m.done) {
        m.done = true;
        m.resolve();
        if (s.at) return { from: { px: s.at.x, py: s.at.y }, scale: s.at.scale };
        s.spot = m.to;
        s.scale = m.toScale;
      }
      return { from: s.spot, scale: s.scale };
    };
    const endAct = (s: SideState) => {
      if (s.act && !s.act.done) {
        s.act.done = true;
        s.act.resolve();
      }
      if (s.celebrating && !s.celebrating.done) {
        s.celebrating.done = true;
        s.celebrating.resolve();
      }
    };
    return {
      kick: (side: Side, to: KickTarget, options: KickOptions = {}) =>
        new Promise<void>((resolve) => {
          const previous = states.current[side].kick;
          if (previous && !previous.done) previous.resolve();
          const style = options.style ?? 'shot';
          const fromHead = options.fromHead ?? false;
          states.current[side].kick = {
            at: performance.now(),
            to,
            flightS: options.flightS ?? 0.45,
            arc: options.arc ?? 0.35,
            after: options.after ?? 'vanish',
            shrink: options.shrink ?? 0.3,
            style,
            fromHead,
            contact: style === 'header' ? (fromHead ? 0.26 : 0.56) : 0.8 / (style === 'poke' ? POKE_RATE : KICK_RATE),
            done: false,
            resolve,
          };
        }),
      cheer: (side, ms = 1600) => {
        for (const s of side === 'both' ? SIDES : [side]) states.current[s].cheer = { at: performance.now(), ms };
      },
      sulk: (side, ms = 1400) => {
        states.current[side].sulk = { at: performance.now(), ms };
      },
      run: (side, on) => {
        states.current[side].run = on ? (states.current[side].run ?? performance.now()) : null;
      },
      move: (side, to, options = {}) =>
        new Promise<void>((resolve) => {
          const s = states.current[side];
          const start = cut(s);
          s.move = {
            from: start.from,
            to,
            fromScale: start.scale,
            toScale:
              options.scale !== undefined
                ? options.scale * (onBoard(to) ? BOARD_DEPTH : 1)
                : to === 'home'
                  ? 1
                  : onBoard(to) && !onBoard(start.from) && !onBoard(s.spot)
                    ? 0.75 * BOARD_DEPTH
                    : start.scale,
            at: performance.now(),
            ms: options.ms ?? -1,
            style: options.style ?? 'run',
            face: options.face ?? 'in',
            dir: 0,
            done: false,
            resolve,
          };
        }),
      face: (side, facing) => {
        states.current[side].out = facing === 'out';
      },
      act: (side, name, options: ActOptions = {}) =>
        new Promise<void>((resolve) => {
          const s = states.current[side];
          endAct(s);
          s.act = { name, at: performance.now(), ms: options.ms ?? ACT_MS[name], dir: options.dir ?? (name === 'tumble' ? 'out' : 'in'), point: options.at, done: false, resolve };
        }),
      celebrate: (side) =>
        new Promise<void>((resolve) => {
          const s = states.current[side];
          endAct(s);
          s.celebrating = { c: celebrationOf(celebrations.current[side]), at: performance.now(), done: false, resolve };
        }),
      emote: (side, emote, ms = 1400) => {
        const id = ++emoteId.current;
        setEmotes((e) => ({ ...e, [side]: { emote, id } }));
        window.setTimeout(() => setEmotes((e) => (e[side]?.id === id ? { ...e, [side]: null } : e)), ms);
      },
      show: (side, visible) => {
        states.current[side].visible = visible;
      },
      ball: (side, mode) => {
        states.current[side].ball = mode;
      },
      wait: (ms) => new Promise<void>((resolve) => window.setTimeout(resolve, ms)),
      reset: () => {
        const now = performance.now();
        for (const side of SIDES) {
          const s = states.current[side];
          const start = cut(s);
          endAct(s);
          s.act = null;
          s.celebrating = null;
          s.run = null;
          if (s.kick && !s.kick.done) s.kick.resolve();
          s.kick = null;
          s.cheer = null;
          s.sulk = null;
          s.visible = true;
          s.ball = 'feet';
          s.out = false;
          if (start.from !== 'home' || start.scale !== 1) {
            s.move = { from: start.from, to: 'home', fromScale: start.scale, toScale: 1, at: now, ms: 420, style: 'run', face: 'in', dir: 0, done: false, resolve: () => {} };
          }
        }
        setEmotes({ me: null, rival: null });
      },
    };
  }, []);

  // Found: both step up to a face-off and taunt each other (two different taunts), then hold there.
  useEffect(() => {
    if (!found || reduced) return;
    let live = true;
    const first = Math.floor(Math.random() * TAUNTS.length);
    const second = (first + 1 + Math.floor(Math.random() * (TAUNTS.length - 1))) % TAUNTS.length;
    void (async () => {
      await api.wait(120);
      if (!live) return;
      void api.move('me', { dx: 0.22 }, { style: 'walk', ms: 520 });
      await api.move('rival', { dx: 0.22 }, { style: 'walk', ms: 520 });
      if (!live) return;
      void api.act('me', TAUNTS[first]!);
      await api.wait(320);
      if (live) void api.act('rival', TAUNTS[second]!);
    })();
    return () => {
      live = false;
    };
  }, [found, reduced, api]);

  useEffect(() => {
    if (reduced) return;
    let raf = 0;
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const t = now / 1000;
      const box = stage.current?.getBoundingClientRect();
      const propBox = prop.current?.getBoundingClientRect();
      if (!box) return;
      const spotBox = { me: spots.current.me?.getBoundingClientRect(), rival: spots.current.rival?.getBoundingClientRect() };
      /** A spot's feet point in the stage's pixels. */
      const spotPx = (side: Side, spot: From): [number, number] => {
        const home = spotBox[side];
        if (!home) return [0, 0];
        if (typeof spot === 'object' && 'px' in spot) return [spot.px, spot.py];
        const hx = home.left - box.left + home.width / 2;
        const hy = home.top - box.top + GROUND_Y * (home.width / FULL_W);
        if (spot === 'home') return [hx, hy];
        if ('dx' in spot) return [hx + spot.dx * home.width * (side === 'me' ? 1 : -1), hy + (spot.dy ?? 0) * home.width];
        if (!propBox) return [hx, hy];
        return [propBox.left - box.left + spot.x * propBox.width, propBox.top - box.top + spot.y * propBox.height];
      };
      /** Where each stands this frame: feet, size, which way he faces (+1 right). */
      const where: Record<Side, { x: number; y: number; s: number; facing: 1 | -1; moving: Move | null; k: number }> = {
        me: { x: 0, y: 0, s: 0, facing: 1, moving: null, k: 0 },
        rival: { x: 0, y: 0, s: 0, facing: -1, moving: null, k: 0 },
      };
      for (const side of SIDES) {
        const st = states.current[side];
        const unit = (spotBox[side]?.width ?? 0) / FULL_W;
        const natural = side === 'me' ? 1 : -1;
        let [x, y] = spotPx(side, st.spot);
        let s = st.scale;
        let moving: Move | null = null;
        let k = 0;
        const m = st.move;
        if (m && !m.done) {
          const a = spotPx(side, m.from);
          const b = spotPx(side, m.to);
          if (m.ms < 0) m.ms = Math.max(260, (Math.hypot(b[0] - a[0], b[1] - a[1]) / ((spotBox[side]?.width ?? 1) * PACE[m.style])) * 1000);
          k = clamp01((now - m.at) / m.ms);
          const e = m.style === 'hop' ? smooth(k) : k < 0.5 ? 2 * k * k : 1 - 2 * (1 - k) * (1 - k);
          x = a[0] + (b[0] - a[0]) * e;
          y = a[1] + (b[1] - a[1]) * e;
          s = m.fromScale + (m.toScale - m.fromScale) * e;
          if (Math.abs(b[0] - a[0]) > 2) m.dir = Math.sign(b[0] - a[0]);
          moving = m;
          if (k >= 1) {
            m.done = true;
            st.spot = m.to;
            st.scale = m.toScale;
            if (m.face === 'travel') st.out = m.dir !== 0 && m.dir !== natural;
            else st.out = m.face === 'out';
            m.resolve();
            moving = null;
          }
        }
        let facing = (st.out ? -natural : natural) as 1 | -1;
        if (moving && moving.style !== 'backpedal' && moving.dir !== 0) facing = moving.dir as 1 | -1;
        where[side] = { x, y, s: s * unit, facing, moving, k };
        st.at = { x, y, scale: s };
      }
      /** An art point of his (facing right in the art) in the stage's pixels, as he stands now. */
      const artPx = (side: Side, ax: number, ay: number, lift = 0): [number, number] => {
        const w = where[side];
        return [w.x + (ax - FULL_W / 2) * w.facing * w.s, w.y + (ay - GROUND_Y) * w.s - lift];
      };
      const restPx = (side: Side) => artPx(side, BALL_REST[0], BALL_REST[1]);
      const headPx = (side: Side) => artPx(side, HEAD[0], HEAD[1], states.current[side].liftPx);
      const targetPx = (to: KickTarget): [number, number] => {
        if (typeof to === 'string') return restPx(to);
        if ('head' in to) return headPx(to.head);
        if (!propBox) return [0, 0];
        return [propBox.left - box.left + to.x * propBox.width, propBox.top - box.top + to.y * propBox.height];
      };

      for (const side of SIDES) {
        const st = states.current[side];
        const w = where[side];
        const phase = side === 'me' ? 0 : 1.7;
        let pose: FullBodyPose = idlePose(t, phase);
        const sway = Math.sin(t * 1.3 + phase) * 3.5;
        const lag1 = Math.sin(t * 1.3 + phase - 0.55) * 4.5;
        const lag2 = Math.sin(t * 1.3 + phase - 1.1) * 5.5;
        const breath = Math.sin(t * 2.1 + phase) * 1.8;
        let arms: ArmPose = {
          L: { ...ARMS_IDLE.L, upper: -10 + sway - breath, fore: -6 + lag1 - breath * 0.6, hand: -4 + lag2 },
          R: { ...ARMS_IDLE.R, upper: 10 + sway + breath, fore: 6 + lag1 + breath * 0.6, hand: 4 + lag2 },
        };
        let lift = 0;
        let shift = 0;
        let rot = 0;
        let facing = w.facing;

        const m = w.moving;
        if (m) {
          const secs = (now - m.at) / 1000;
          if (m.style === 'hop') {
            const k = w.k;
            pose = k < 0.14 ? crouchPose((k / 0.14) * 0.6) : k > 0.86 ? crouchPose(((1 - k) / 0.14) * 0.6) : celebratePose(0.45);
            arms = mixArms(arms, ARMS_HEADER, bell(k, 0, 1));
            lift = bell(k, 0.1, 0.9) * 12;
          } else if (m.style === 'backpedal') {
            pose = backpedalPose((secs * 1.6) % 1);
            arms = ARMS_RUN(secs * 1.6, 0.5);
          } else {
            const rate = m.style === 'run' ? 2 : m.style === 'walk' ? 1.4 : 1.1;
            pose = runPose((secs * rate) % 1, m.style === 'run' ? 1 : m.style === 'walk' ? 0.3 : 0.12);
            arms = m.style === 'tiptoe' ? ARMS_BALANCE : ARMS_RUN(secs * rate, m.style === 'run' ? 1 : 0.45);
          }
        }
        if (st.run !== null) {
          const cycles = ((now - st.run) / 1000) * 1.9;
          pose = runPose(cycles % 1, 1);
          arms = ARMS_RUN(cycles);
        }

        const shot = st.kick;
        const since = shot ? (now - shot.at) / 1000 : Infinity;
        if (shot && shot.style === 'header' && since < shot.contact + 0.5) {
          const flick = shot.fromHead ? 0 : bell(since, 0.02, 0.32);
          const air = bell(since, shot.contact - 0.24, shot.contact + 0.28);
          const nod = bell(since, shot.contact - 0.08, shot.contact + 0.2);
          pose = {
            ...STAND,
            hipR: STAND.hipR + 45 * flick + 40 * air,
            kneeR: STAND.kneeR + 50 * flick + 70 * air,
            hipL: STAND.hipL + 30 * air,
            kneeL: STAND.kneeL + 60 * air,
            lean: -8 * air + 18 * nod,
          };
          arms = mixArms(arms, ARMS_HEADER, Math.max(air, flick * 0.5));
          lift = Math.max(lift, 9 * air);
        } else if (shot && shot.style !== 'header') {
          const clip = since * (shot.style === 'poke' ? POKE_RATE : KICK_RATE);
          if (clip < 1.5) {
            pose = strikePose(clip);
            arms = mixArms(arms, ARMS_KICK(clip), smooth(clip / 0.35) * (1 - smooth((clip - 1.05) / 0.45)));
          }
        }

        const act = st.act;
        if (act && !act.done) {
          const k = clamp01((now - act.at) / act.ms);
          let pointAngle: number | null = null;
          if (act.name === 'point' && act.point && propBox) {
            const [sx, sy] = artPx(side, 347, 298);
            const tx = propBox.left - box.left + act.point.x * propBox.width;
            const ty = propBox.top - box.top + act.point.y * propBox.height;
            pointAngle = (Math.atan2((tx - sx) * facing, ty - sy) * 180) / Math.PI;
          }
          if (act.name === 'look' && Math.floor(((now - act.at) / 1000) / 0.8) % 2 === 1) facing = (-facing) as 1 | -1;
          const f = actFrame(act, k, (now - act.at) / 1000, pose, arms, pointAngle);
          pose = f.pose;
          arms = f.arms;
          lift = Math.max(lift, f.lift);
          // Dives and slides go towards the middle unless told otherwise; a tumble is blown away from it.
          const inward = side === 'me' ? 1 : -1;
          const dir = act.dir === 'in' ? inward : -inward;
          shift = f.shift * dir;
          rot = f.rot * dir * (act.name === 'tumble' ? -1 : 1);
          if (act.name === 'tumble') rot = -f.rot * inward;
          if (k >= 1) {
            act.done = true;
            act.resolve();
          }
        }

        let spinY = 0;
        let ownArms = true;
        const cel = st.celebrating;
        if (cel && !cel.done) {
          const ct = (now - cel.at) / 1000;
          if (ct >= cel.c.length) {
            cel.done = true;
            cel.resolve();
          } else {
            const f = cel.c.frame(ct);
            const k = smooth(Math.min(ct, cel.c.length - ct) / 0.2);
            pose = mixPose(pose, f.body, k);
            // A move on the art's own arms: the moving arms blend to match them, then hand over (no jump).
            arms = mixArms(arms, f.body.arms ?? ARMS_REST, k);
            if (!f.body.arms) ownArms = k < 1;
            lift = Math.max(lift, f.lift * k);
            shift += (f.shift / 100) * FULL_W * k * facing;
            rot += f.tilt * k * facing;
            spinY = f.spin * k;
          }
        }

        const cheer = st.cheer;
        if (cheer) {
          const c = (now - cheer.at) / cheer.ms;
          if (c >= 0 && c < 1) {
            const fade = smooth(Math.min(c * 6, (1 - c) * 5));
            const pump = Math.sin(((now - cheer.at) / 1000) * Math.PI * 2.6);
            const won: ArmPose = {
              L: { upper: -146 + 12 * pump, fore: -166 + 16 * pump, hand: -172 + 20 * pump, shape: 'fist' },
              R: { upper: 146 - 12 * pump, fore: 166 - 16 * pump, hand: 172 - 20 * pump, shape: 'fist' },
            };
            arms = mixArms(arms, won, fade);
            lift = Math.max(lift, Math.max(0, pump) * 7 * fade);
          }
        }
        const sulk = st.sulk;
        if (sulk) {
          const c = (now - sulk.at) / sulk.ms;
          if (c >= 0 && c < 1) {
            const fade = smooth(Math.min(c * 6, (1 - c) * 5));
            const sigh = Math.sin(c * Math.PI);
            const beaten: ArmPose = {
              L: { upper: -30 + 6 * sigh, fore: -64 + 10 * sigh, hand: -80 + 14 * sigh, shape: 'relaxed' },
              R: { upper: 30 - 6 * sigh, fore: 64 - 10 * sigh, hand: 80 - 14 * sigh, shape: 'relaxed' },
            };
            arms = mixArms(arms, beaten, fade);
          }
        }

        const p = parts.current[side];
        if (p) applyFullBodyPose(p, ownArms ? { ...pose, arms } : { ...pose, arms: undefined });
        st.opacity += ((st.visible ? 1 : 0) - st.opacity) * 0.14;
        const heightPx = FULL_H * w.s;
        const liftPx = (lift / 100) * heightPx;
        st.liftPx = liftPx;
        const hop = hops.current[side];
        const home = spotPx(side, 'home');
        if (hop) {
          const natural = side === 'me' ? 1 : -1;
          const unit = (spotBox[side]?.width ?? 1) / FULL_W;
          const flip = facing === natural ? 1 : -1;
          const size = w.s / unit;
          hop.style.transform = `translate(${(w.x - home[0] + shift * w.s).toFixed(1)}px, ${(w.y - home[1] - liftPx).toFixed(1)}px) rotate(${rot.toFixed(1)}deg) rotateY(${spinY.toFixed(0)}deg) scale(${(flip * size).toFixed(3)}, ${size.toFixed(3)})`;
          hop.style.opacity = st.opacity.toFixed(3);
          const away = st.spot !== 'home' || w.moving !== null || shift !== 0;
          hop.style.zIndex = away ? '15' : '';
        }
        const bubble = bubbles.current[side];
        if (bubble) {
          const [bx, by] = artPx(side, CROWN[0], CROWN[1], liftPx);
          bubble.style.transform = `translate3d(${(bx + shift * w.s).toFixed(1)}px, ${by.toFixed(1)}px, 0)`;
          bubble.style.opacity = st.opacity.toFixed(3);
        }

        const ball = balls.current[side];
        if (!ball) continue;
        let [x, y] = restPx(side);
        let size = w.s / ((spotBox[side]?.width ?? 1) / FULL_W);
        let spin = w.moving ? (x * 4) % 360 : 0;
        st.ballVis += ((st.ball === 'hidden' ? 0 : 1) - st.ballVis) * 0.2;
        let shown = st.ballVis;
        /** At his feet (not in the air): it grows in and shrinks away as `ball` switches. */
        let resting = true;
        if (act && !act.done && act.name === 'juggle') {
          const s = (now - act.at) / 1000;
          const u = (s % JUGGLE_BEAT) / JUGGLE_BEAT;
          // Up off the grass as the first touch comes in, and back down to it after the last.
          const on = hold(clamp01((now - act.at) / act.ms), act.ms);
          const [jx, jy] = juggleBall(s);
          [x, y] = artPx(side, BALL_REST[0] + (jx - BALL_REST[0]) * on, BALL_REST[1] + (jy - BALL_REST[1]) * on);
          spin = u * 360 * (facing === 1 ? 1 : -1);
        }
        // A pass on its way to him: his own ball waits out of sight, so the one arriving is the one he plays.
        const incoming = states.current[side === 'me' ? 'rival' : 'me'].kick;
        if (incoming && !incoming.done && (incoming.to === side || (typeof incoming.to === 'object' && 'head' in incoming.to && incoming.to.head === side))) shown = 0;
        if (shot && since < shot.contact && shot.style === 'header') {
          const [hx, hy] = headPx(side);
          if (shot.fromHead) [x, y] = [hx, hy];
          else {
            const f = clamp01((since - 0.06) / (shot.contact - 0.06));
            const e = smooth(f);
            const [rx, ry] = restPx(side);
            x = rx + (hx - rx) * e;
            y = ry + (hy - ry) * e - Math.sin(Math.PI * f) * heightPx * 0.25;
            spin = 500 * f * facing;
          }
          shown = 1;
          resting = false;
        }
        if (shot && since >= shot.contact) {
          const from = shot.style === 'header' ? headPx(side) : restPx(side);
          const f = (since - shot.contact) / shot.flightS;
          const [tx, ty] = targetPx(shot.to);
          if (f < 1) {
            const e = 1 - (1 - f) * (1 - f);
            const arc = Math.sin(Math.PI * f) * Math.max(40, Math.hypot(tx - from[0], ty - from[1]) * shot.arc);
            x = from[0] + (tx - from[0]) * e;
            y = from[1] + (ty - from[1]) * e - arc;
            size = size * (1 - shot.shrink * f);
            spin = facing * 900 * f;
            shown = 1;
            resting = false;
          } else {
            if (!shot.done) {
              shot.done = true;
              shot.resolve();
            }
            const after = since - shot.contact - shot.flightS;
            if (shot.after === 'drop' && after < 0.55) {
              x = tx + facing * 60 * after;
              y = ty + 900 * after * after - 120 * after;
              size = size * (1 - shot.shrink);
              spin = facing * (900 + 600 * after);
              shown = 1 - after / 0.55;
              resting = false;
            } else if (st.ball !== 'hidden') {
              const r = after - (shot.after === 'drop' ? 0.55 : 0) - RESPAWN_S;
              if (r < 0) shown = 0;
              else size *= easeOutBack(r / 0.3);
            }
          }
        }
        if (resting) size *= 0.4 + 0.6 * easeOutBack(st.ballVis);
        const d = 2 * BALL_R * ((spotBox[side]?.width ?? 0) / FULL_W);
        ball.style.width = ball.style.height = `${d.toFixed(1)}px`;
        ball.style.opacity = String(shown * st.opacity);
        ball.style.transform = `translate3d(${(x - d / 2).toFixed(1)}px, ${(y - d / 2).toFixed(1)}px, 0) rotate(${spin.toFixed(0)}deg) scale(${size.toFixed(3)})`;
      }
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [reduced]);

  const { Prop, ownsFound } = scene;
  const seat = (side: Side) => (
    <div ref={(el) => { spots.current[side] = el; }} className="relative mx-auto w-full max-w-[230px]">
      <FloorGlow color={SIDE_COLOR[side]} radar={side === 'rival' && running} />
      <Figure
        customization={side === 'me' ? me.customization : rivalLook}
        kit={side === 'me' ? myKit : rivalKit}
        seed={side === 'me' ? 0 : 1}
        shadow={side === 'rival' && !found}
        mirror={side === 'rival'}
        els={(p) => { parts.current[side] = p; }}
        hop={(el) => { hops.current[side] = el; }}
      />
      {side === 'rival' && (
        <>
          {reduced && !found && (
            <span className="absolute left-1/2 top-[-13%] -translate-x-1/2">
              <Question reduced />
            </span>
          )}
          <AnimatePresence>
            {found && (
              <motion.span
                key="flash"
                className="pointer-events-none absolute inset-[-10%] rounded-full"
                style={{ background: 'radial-gradient(closest-side, rgba(255,255,255,.85), rgba(255,75,75,.35) 45%, transparent)' }}
                initial={{ opacity: 1, scale: 0.4 }}
                animate={{ opacity: 0, scale: 1.4 }}
                transition={{ duration: 0.7, ease: 'easeOut' }}
              />
            )}
          </AnimatePresence>
        </>
      )}
    </div>
  );

  return (
    <div ref={stage} className="@container relative mx-auto w-full max-w-[900px] pt-[7cqw]">
      <div className="grid grid-cols-[1fr_1.5fr_1fr] items-center gap-[2cqw]">
        {seat('me')}
        <div ref={prop} className="relative -mt-[8cqw]" aria-hidden>
          <Prop api={api} running={running} found={found} reduced={reduced} countdown={countdown} />
          {found && !ownsFound && (
            <div className="pointer-events-none absolute inset-0 grid place-items-center">
              <VsBadge />
            </div>
          )}
        </div>
        {seat('rival')}
      </div>
      {!reduced &&
        SIDES.map((side) => (
          <div
            key={side}
            ref={(el) => { balls.current[side] = el; }}
            aria-hidden
            className="pointer-events-none absolute left-0 top-0 z-20 opacity-0 will-change-transform"
          >
            {side === 'me' ? <BallArt /> : <RivalBall ballId={opponent?.ballId} />}
          </div>
        ))}
      {!reduced &&
        SIDES.map((side) => {
          const current = emotes[side];
          return (
            <div
              key={side}
              ref={(el) => { bubbles.current[side] = el; }}
              aria-hidden
              className="pointer-events-none absolute left-0 top-0 z-30 opacity-0 will-change-transform"
            >
              <div className="absolute bottom-0 left-0 grid -translate-x-1/2 place-items-end justify-items-center">
                <AnimatePresence>
                  {current ? (
                    <Bubble key={current.id} side={side} emote={current.emote} />
                  ) : side === 'rival' && !found ? (
                    <Question key="q" reduced={false} />
                  ) : null}
                </AnimatePresence>
              </div>
            </div>
          );
        })}
      <div className="mt-3 grid grid-cols-[1fr_1.5fr_1fr] gap-[2cqw]">
        <NamePill side="me" extra={me.extra}>{me.name}</NamePill>
        <span />
        {found && opponent ? (
          <NamePill side="rival" extra={opponent.extra}>{opponent.name}</NamePill>
        ) : (
          <div className="flex justify-center">
            <span className="rounded-full border border-dashed border-brand-red-soft/50 px-3 py-1 font-poppins text-[min(3.2cqw,0.875rem)] font-black text-white/60">
              <span aria-hidden="true">???</span>
              <span className="sr-only">{waitingLabel}</span>
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
