/**
 * Zone match 3D view: the choreography. Every frame the director places both players, the ball and the camera from
 * the match state:
 *
 * - idle (cards / question): each player jogs to their duel spot (`duelSpots`) and waits there — the attacker on the
 *   ball, the defender jockeying, or in goal as the keeper when the attacker is shooting;
 * - bullet time (number tiebreak): both frozen shoulder to shoulder while the camera orbits;
 * - sky shot (the tiebreak's reveal): side by side facing the camera, both kick a ball up into the sky (the balls, the
 *   number scale and the answer line are the screen's overlay, ZoneMatchSkyShot);
 * - outcome: a short timed script per result (dribble past, tackle, shot + keeper dive/save, loose ball, block), then
 *   the same "settle" as idle carries everyone to the next duel's spots.
 *
 * The players are cut-outs of their real avatar art on drawn legs (AvatarFullBody, placed by ZoneMatch3DCutouts from
 * `poseOf`): run cycles, the kick's plant / wind-up / follow-through, the slide tackle with the leg out, the keeper's
 * stretched dive, the sprawl, a celebration jump with the knees up. Clip names in the scripts name those moves.
 */

import * as THREE from 'three';
import { bounceHeight, shotFlight } from '@/features/mini-games/lib/ballPhysics';
import type { KeeperSaveStyle } from '@/features/mini-games/lib/keeperSaves';
import { GLOVES_SAVE_NOTE } from './zoneMatch.machine';
import { otherZoneSide, type BattleOutcome, type Possession, type ZoneSide } from './zoneMatch.rules';
import { NO_CARDS, hasResult, type ScriptCards } from './zoneMatch3d.fx';
import { calmMood, moodPose, type MoodState, type PlayerMood } from './zoneMatch3d.moods';
import {
  STAND,
  divePose,
  groundPoints,
  keeperSetPose,
  mixPose,
  runPose,
  runStep,
  slidePose,
  FULL_GROUND,
  FULL_H,
  FULL_W,
  ARMS_REST,
  mixArms,
  type FullBodyPose,
} from './zoneMatch.fullBody';
import {
  BALL_R,
  GOAL_X,
  PITCH_HALF_W,
  PLAYER_SCALE,
  columnAt,
  duelSpots,
  keeperLocalToWorld,
  netPocket,
  pocketRigSide,
  yawToward,
  zoneIndex,
  type DuelSpots,
} from './zoneMatch3d.layout';

import { DRIBBLES, LOOSE_BALLS, dribble, looseBall } from './zoneMatch3d.dribbles';
import { ALL_ARTS } from './dark-arts/arts';
import { CUT_AFTER_NET, PENALTY_RATE, playScene } from './dark-arts/kit';
import { MOMENT_TIMING } from './dark-arts/moments';
import { DARK_ARTS } from './dark-arts/scenes';
import type { Wear } from './dark-arts/types';
import { BIN_DAY, binDay } from './zoneMatch3d.bin';
import { BOX_GOALS, BOX_MISSES, BOX_SAVES, boxShot, forPenalty } from './zoneMatch3d.shots';
import {
  BODY_HALF,
  CUTOUT_BASE,
  CUTOUT_H,
  HANDS_AT,
  KEEPER_ARMS_FLARE,
  KEEPER_ARMS_HOLD,
  KEEPER_ARMS_SET,
  KEEPER_ARMS_UP,
  KEEPER_ARMS_WIDE,
  MOVES,
  blankPose,
  clipPose,
  lean,
  type CutoutPose,
} from './zoneMatch3d.clips';
import {
  KEEPER_CONTACT_S,
  NET_WATCH,
  NO_FX,
  REPLAY_NET_WATCH,
  STRIKE_CONTACT,
  STRIKE_RATE,
  bump,
  celebrationClip,
  easeInOut,
  fx,
  intoTheNet,
  lerp,
  netCam,
  ramp,
  scriptTime,
  seg,
  smooth,
  type ActorFrame,
  type BallFrame,
  type CamHint,
  type Celebrations,
  type GhostFx,
  type GoalBeats,
  type ZoneCue,
  type KeeperFrame,
  type MoveFrame,
  type Script,
  type ScriptFx,
  type TackleSpec,
} from './zoneMatch3d.script';

export { CUTOUT_ASPECT, CUTOUT_BASE, CUTOUT_H, GLOVED_ARMS, blankPose, clipPose, type CutoutPose } from './zoneMatch3d.clips';
export { CELEBRATIONS, NO_FX, celebrationClip, intoTheNet, realTime, type GhostFx, type GoalBeats, type ScriptFx } from './zoneMatch3d.script';

export type DirectorMode = 'idle' | 'bullet' | 'sky' | 'outcome';

/** Sky shot: seconds from the mode's start to the boots meeting the balls (the overlay launches them then). */
export const SKY_KICK_AT = 0.75;

export interface DirectorInput {
  mode: DirectorMode;
  /** idle / bullet: the duel being played; outcome: where the ball goes next (MatchState.possession). */
  possession: Possession;
  /** outcome only: where the duel was played (MatchState.outcomeFrom). */
  from: Possession | null;
  outcome: BattleOutcome | null;
  /** Changes whenever a new duel / step starts; an outcome script restarts when it changes. */
  key: string;
  /** Picks the celebration. */
  seed: number;
  /** A side's own goal celebration (zoneMatch.celebrations id: what that player equipped); a side without one gets the
   * seed's. */
  celebrations?: Partial<Record<ZoneSide, string>>;
  /** What a side does to the one whose penalty it has just saved (dark-arts moments); a side without one just saves it. */
  saves?: Partial<Record<ZoneSide, string>>;
  /** Cards that shape the outcome animation. */
  cards: ScriptCards;
  /** A penalty kick: only the shots and saves a penalty can have. */
  penalty?: boolean;
  /** Snap everyone to the duel spots when this input starts (the dev animation lab's replay). */
  cut?: boolean;
  /**
   * The full-time replay of a goal: the script's replay camera (another angle) where it has one, and `arm` is called
   * with the goal's beats as its script starts (the replay's clock slows around them).
   */
  replay?: { arm(beats: GoalBeats): void };
  /** While a question is open: how each player takes it (zoneMatch3d.moods); a side without one just stands ready. */
  moods?: Partial<Record<ZoneSide, PlayerMood>>;
  /** Called as each heard moment of a result comes up (not in a replay). */
  onCue?(cue: ZoneCue): void;
}

const GRAVITY = 15;
const BLEND_IN = 0.35;
/** The broadcast lens (the Canvas camera's fov). */
export const BASE_FOV = 36;
/** At a real-looking ground the camera rests lower, so the stands rise behind the players; and once a goal is in, it
 * looks up at them over the scorer. */
const GROUND_REST = { climb: 0.2, lookY: 2.75 };
const GROUND_GOAL = { after: 1.7, fov: 53, lookY: 3.25 };

/**
 * "Card between the players" (desktop steps): the players stand apart, one each side of the screen, with the step's
 * card floating between them. The camera faces them square on, so a world x maps straight to a screen x.
 */
/** Half the visible height the framing keeps: the figure (≈3.35) plus its nameplate, around SPLIT_LOOK_Y. */
const SPLIT_HALF_HEIGHT = 2.6;
const SPLIT_LOOK_Y = 2.05;
/** A figure's half-width on the pitch (arms out a little), and the gap kept clear of the card. */
const SPLIT_FIGURE_HALF = 1.15;
const SPLIT_CLEAR = 0.25;
/** The share of the half-width a figure's outer edge may reach (a little margin at the screen edge). */
const SPLIT_EDGE = 0.95;
/** A card this wide (share of the half-width) or wider still leaves the figures this much room to fit into. */
const SPLIT_MIN_ROOM = 0.12;
/** How a goal goes in: the seed cycles through them unless a card decides the shot. */
const FINISHES = ['drive', 'low', 'curl', 'chip'] as const;
type Finish = (typeof FINISHES)[number];
/** The order they come in: never two alike in a row. */
export const GOAL_STYLES = ['drive', 'postIn', 'chip', 'fingertip', 'low', 'round', 'curl', 'barIn', 'panenka', 'near', 'volley', 'dummy', 'knuckle'] as const satisfies readonly (Finish | (typeof BOX_GOALS)[number])[];
export type GoalStyle = (typeof GOAL_STYLES)[number];
/** How the keeper stops a shot, likewise ('catch': the full-length dive that holds it). */
export const SAVE_STYLES = ['catch', 'tipOver', 'feet', 'roundPost', 'claim', 'smother', 'beat', 'tipPost', 'scorpion'] as const satisfies readonly ('catch' | (typeof BOX_SAVES)[number])[];
/** How the attacker beats his man, likewise ('swerve': round him with the ball at his feet; the last four are the cards'). */
export const DRIBBLE_STYLES = ['swerve', ...DRIBBLES, 'sprint', 'flick', 'tiki', 'longBall'] as const;
/** How the ball runs loose when both are wrong away from goal ('ricochet': off one, then the other). */
export const LOOSE_STYLES = ['ricochet', ...LOOSE_BALLS] as const;
/** Every place of a list once, in an order of the round's own (round 0: as listed). */
function shuffled(length: number, round: number): number[] {
  const order = Array.from({ length }, (_, i) => i);
  if (round === 0) return order;
  let state = Math.imul(round + length * 7919, 0x9e3779b1) >>> 0;
  for (let i = length - 1; i > 0; i -= 1) {
    state = Math.imul(state ^ (state >>> 15), 0x2c1b3c6d) >>> 0;
    state = (state ^ (state >>> 12)) >>> 0;
    const j = state % (i + 1);
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}
/**
 * The seed's turn in a list: every one comes once before any comes again, and each time round in another order. The seed
 * starts at the match's own number, so two matches differ while both its players see the same.
 */
export function turn<T>(list: readonly T[], seed: number): T {
  const n = list.length;
  const at = Math.abs(seed);
  const round = Math.floor(at / n);
  const order = shuffled(n, round);
  // Not the one the last round ended on.
  if (round > 0 && n > 2 && order[0] === shuffled(n, round - 1)[n - 1]) [order[0], order[1]] = [order[1], order[0]];
  return list[order[at % n]];
}
/** How the defender wins the ball away from goal, likewise. */
export const TACKLE_STYLES = ['slide', 'poke', 'recovery', 'intercept', 'breakaway', 'longBallCut'] as const;
export type TackleStyle = (typeof TACKLE_STYLES)[number];
/** Sky shot: each player this far either side of the duel's ball, a step towards the camera. */
const SKY_GAP = 2.3;
const SKY_Z = 1.2;
/** How far a curler swings out of line at the middle of its flight (world units). */
const CURL_BEND = 3.6;

function angleLerp(a: number, b: number, t: number): number {
  const d = Math.atan2(Math.sin(b - a), Math.cos(b - a));
  return a + d * t;
}
function angleDamp(a: number, b: number, lambda: number, dt: number): number {
  return angleLerp(a, b, 1 - Math.exp(-lambda * dt));
}

/* ── scripts ─────────────────────────────────────────────────────────── */

function idleFrame(spots: DuelSpots, role: 'attacker' | 'defender'): MoveFrame {
  const spot = spots[role];
  if (role === 'attacker') return { kind: 'move', x: spot.x, z: spot.z, yaw: spot.yaw, clip: spots.keeper ? 'stance_power' : 'outfield_idle' };
  return { kind: 'move', x: spot.x, z: spot.z, yaw: spot.yaw, clip: spots.keeper ? 'keeper_idle' : 'jockey' };
}

interface AdvanceOpts {
  /** Captain's Armband moved it two zones: sprint burst. */
  sprint: boolean;
  /** Tiki-Taka: a one-two with a ghost teammate on the way. */
  tiki: boolean;
  /** First Touch: a crisp flick over the defender instead of the dribble round. */
  flick?: boolean;
}

/** Attacker wins: dribble round the defender into the next zone (or two); the defender is wrong-footed and chases back. */
function advanceScript(from: Possession, next: Possession, opts: AdvanceOpts = { sprint: false, tiki: false }): Script {
  const A = from.attacker;
  const s0 = duelSpots(from);
  const s1 = duelSpots(next);
  const d = s0.dir;
  const steps = Math.max(1, zoneIndex(next.zone) - zoneIndex(from.zone));
  const runEnd = 0.3 + 0.9 + (opts.sprint ? 0.5 : 0.75) * steps;
  const defX = s0.defender.x;
  const lungeX = defX - d * 0.9;
  const lungeZ = s0.defender.z + 1.1;
  const lungeEnd = 0.95;
  const chaseDist = Math.hypot(s1.defender.x - lungeX, s1.defender.z - lungeZ);
  const chaseEnd = Math.min(3.15, Math.max(runEnd + 0.35, lungeEnd + 0.3 + chaseDist / 12));
  // Tiki-Taka goes round the defender with a pass, so the run stays straight.
  const swerve = opts.tiki ? 0.4 : 1.8;
  const attackerAt = (t: number) => {
    const k = easeInOut(seg(t, 0, runEnd));
    const x = lerp(s0.attacker.x, s1.attacker.x, k);
    return { x, z: lerp(s0.attacker.z, s1.attacker.z, k) + swerve * bump(x, defX - d * 0.4, 3.4) };
  };
  // Tiki-Taka one-two: pass to a ghost teammate wide and ahead, who plays it back into the runner's path.
  const passOut = 0.45;
  const ghostHit = 0.9;
  const backAt = 1.4;
  const ghost = { x: defX + d * 1.5, z: s0.defender.z + 3.6 };
  const passFrom = (() => {
    const a = attackerAt(passOut);
    return { x: a.x + d * 0.8, z: a.z };
  })();
  const passTo = (() => {
    const a = attackerAt(backAt);
    return { x: a.x + d * 0.85, z: a.z };
  })();
  return {
    kind: 'advance',
    end: Math.max(runEnd, chaseEnd) + 0.02,
    actor(side, t) {
      if (side === A) {
        if (t < runEnd) return { kind: 'move', ...attackerAt(t), clip: 'run' };
        return { kind: 'settle' };
      }
      const a = attackerAt(t);
      if (t < 0.45) {
        const x = defX - d * 0.3 * smooth(t / 0.45);
        return { kind: 'move', x, z: s0.defender.z, yaw: yawToward(a.x - x, a.z - s0.defender.z), clip: 'jockey', time: t * 1.4 };
      }
      if (t < lungeEnd) {
        const k = smooth(seg(t, 0.45, lungeEnd));
        const x = lerp(defX - d * 0.3, lungeX, k);
        const z = lerp(s0.defender.z, lungeZ, k);
        return { kind: 'move', x, z, yaw: yawToward(a.x - x, a.z - z), clip: 'jockey', time: 0.63 + k * 0.4, loop: false };
      }
      if (t < chaseEnd) {
        const k = easeInOut(seg(t, lungeEnd + 0.12, chaseEnd));
        return { kind: 'move', x: lerp(lungeX, s1.defender.x, k), z: lerp(lungeZ, s1.defender.z, k), clip: 'run' };
      }
      return { kind: 'settle' };
    },
    ball(t) {
      if (opts.flick && t > 0.35 && t < 1.0) {
        // Flicked up and over the defender, collected beyond them.
        const k = seg(t, 0.35, 1.0);
        const a = attackerAt(0.35);
        const b = attackerAt(1.0);
        return { kind: 'at', x: lerp(a.x + d * 0.8, b.x + d * 0.9, k), y: BALL_R + 4 * 1.9 * k * (1 - k), z: lerp(a.z, b.z, k) };
      }
      if (!opts.tiki || t < passOut) return { kind: 'feet', side: A };
      if (t < ghostHit) {
        const k = seg(t, passOut, ghostHit);
        return { kind: 'at', x: lerp(passFrom.x, ghost.x - d * 0.2, k), y: BALL_R, z: lerp(passFrom.z, ghost.z - 0.5, k) };
      }
      if (t < backAt) {
        const k = seg(t, ghostHit, backAt);
        return { kind: 'at', x: lerp(ghost.x - d * 0.2, passTo.x, k), y: BALL_R, z: lerp(ghost.z - 0.5, passTo.z, k) };
      }
      return { kind: 'feet', side: A };
    },
    lit: () => A,
    fx(t) {
      const rush = opts.sprint ? ramp(t, 0.25, runEnd, 0.3, 0.45) : 0;
      const ghosts: GhostFx[] = opts.tiki && t < 2.1
        ? [{
            side: A,
            x: ghost.x,
            y: 0,
            z: ghost.z,
            yaw: t < ghostHit ? yawToward(passFrom.x - ghost.x, passFrom.z - ghost.z) : yawToward(passTo.x - ghost.x, passTo.z - ghost.z),
            clip: t < ghostHit - 0.5 ? 'outfield_idle' : 'strike',
            time: t < ghostHit - 0.5 ? t : (t - (ghostHit - 0.45)) * STRIKE_RATE,
            opacity: 0.55 * ramp(t, 0.15, 2.1, 0.3, 0.5),
          }]
        : [];
      return fx({ rush, trail: opts.sprint && t > 0.15 && t < runEnd + 0.2 ? [A] : [], ghosts });
    },
    // Stay with the runner (the defender is left behind).
    cam: (t) => (t > 0.3 && t < runEnd ? { focus: attackerAt(t + 0.25), span: opts.sprint ? 6 : 7.5 } : null),
  };
}

interface ShotOpts {
  /** Hold the shot back (seconds), e.g. while a card's activation still covers the screen. */
  lead?: number;
  /** Golden Boot: gold boots and a golden trail. */
  golden?: boolean;
  /** Golden Boot beats Goalkeeper Gloves: the keeper gets glowing gloves to it, and it goes in anyway. */
  throughGloves?: boolean;
  /** Long Ball: a lob straight in from where the attacker stands. */
  lob?: boolean;
  /** Captain's Armband: sprint before the long-range strike. */
  sprint?: boolean;
  /** Goalkeeper Gloves make the save. */
  gloves?: boolean;
  /** How an ordinary goal goes in (cards that decide the shot leave it at 'drive'). */
  style?: Finish;
}

/** A shot (or, from further out, a dribble then a long-range strike): goal, keeper save or block. */
function shotScript(from: Possession, result: 'goal' | 'save' | 'block', seed: number, opts: ShotOpts = {}, own?: Celebrations): Script {
  const lead = opts.lead ?? 0;
  const A = from.attacker;
  const D = otherZoneSide(A);
  const s0 = duelSpots(from);
  const d = s0.dir;
  const keeper = s0.keeper;
  const runEnd = keeper || opts.lob ? lead : 0.8;
  const ballX0 = keeper || opts.lob ? s0.ball.x : s0.ball.x + d * 5.6;
  const ballZ0 = keeper || opts.lob ? s0.ball.z : s0.ball.z + 1.3;
  const strikeT = runEnd + 0.3;
  const contactT = strikeT + STRIKE_CONTACT;
  const ball0 = new THREE.Vector3(ballX0, BALL_R, ballZ0);
  // Keeper-local x: positive towards the net pocket's side (a beaten keeper dives the other way).
  const side = pocketRigSide(A);
  const style: Finish = result === 'goal' ? opts.style ?? 'drive' : 'drive';
  const lofted = opts.lob || style === 'chip';
  const beatenDive: Record<Finish, [number, number]> = {
    drive: [-1.8 * side, 1.3],
    // The wrong way, along the grass.
    low: [-1.5 * side, 0.3],
    // The right way, but the bend takes it past his fingers.
    curl: [1.25 * side, 1.25],
    // Caught off his line, stretching up as it drops over him.
    chip: [0.75 * side, 2.0],
  };
  const keeperTarget: [number, number] =
    result === 'goal' ? (opts.throughGloves ? [1.55 * side, 1.15] : beatenDive[style]) : result === 'save' ? [1.5 * side, 1.25] : [1.5 * side, 0.95];
  const saveStyle: KeeperSaveStyle = result === 'save' ? 'catch' : 'parry';
  const pocket = netPocket(A);
  const target =
    result === 'goal'
      ? new THREE.Vector3(pocket.x, style === 'low' ? 0.35 : style === 'chip' ? 1.5 : pocket.y, pocket.z)
      : (() => {
          const w = keeperLocalToWorld(A, keeperTarget[0], keeperTarget[1], 0.42);
          return new THREE.Vector3(w.x, w.y, w.z);
        })();
  const dist = ball0.distanceTo(target);
  const flight = opts.lob ? 1.7 : style === 'chip' ? 1.25 : style === 'curl' ? THREE.MathUtils.clamp(dist / 15, 0.55, 1.1) : THREE.MathUtils.clamp(dist / 19, 0.35, 1.0);
  const arrival = contactT + flight;
  // The keeper's clock: a save meets the ball at KEEPER_CONTACT_S; a beaten keeper commits a beat after the strike.
  const keeperReacts = opts.throughGloves || style === 'curl' || style === 'chip';
  const keeperT0 = result === 'goal' && !keeperReacts ? contactT - 0.55 : arrival - KEEPER_CONTACT_S - (keeperReacts ? 0.08 : 0);
  // Golden Boot through the gloves: the moment the ball passes the keeper's hands.
  const glovesTouch = arrival - flight * 0.12;
  const shotYaw = yawToward(target.x - ballX0, target.z - ballZ0);
  const strikeEnd = strikeT + 0.95;
  const celebrateFrom = { x: ballX0 - d * 0.8, z: ballZ0 };
  const celebrateTo = keeper ? { x: ballX0 + d * 1.2, z: Math.min(PITCH_HALF_W - 3, ballZ0 + 5) } : { x: ballX0 + d * 4, z: Math.min(PITCH_HALF_W - 3, ballZ0 + 3) };
  // Not before the camera has left the net for him.
  const celebrateAt = Math.max(strikeEnd + (keeper ? 0.75 : 0.45), arrival + NET_WATCH);
  const celebration = celebrationClip(seed, A, own);
  const tmp = new THREE.Vector3();
  const reboundTo = { x: s0.ball.x, z: s0.ball.z };
  const end = result === 'goal' ? Infinity : (result === 'save' ? 2.75 : 2.5) + lead;
  return {
    kind: `shot-${result}`,
    end,
    actor(side, t) {
      if (side === A) {
        if (!keeper && !opts.lob && t < runEnd) {
          const k = easeInOut(t / runEnd);
          const x = lerp(s0.attacker.x, ballX0 - d * 0.8, k);
          return { kind: 'move', x, z: lerp(s0.attacker.z, ballZ0, k) + 0.9 * bump(x, s0.defender.x, 2.6), clip: 'run' };
        }
        if (t < strikeT) return { kind: 'move', x: 0, z: 0, yaw: shotYaw, clip: 'stance_power', time: t, alignKick: { x: ballX0, z: ballZ0 }, blend: 0.15 };
        if (t < strikeEnd) {
          return { kind: 'move', x: 0, z: 0, yaw: shotYaw, clip: 'strike_power', time: (t - strikeT) * STRIKE_RATE, loop: false, alignKick: { x: ballX0, z: ballZ0 }, blend: 0.08 };
        }
        if (result === 'goal') {
          if (t < celebrateAt) {
            const k = easeInOut(seg(t, strikeEnd, celebrateAt));
            return { kind: 'move', x: lerp(celebrateFrom.x, celebrateTo.x, k), z: lerp(celebrateFrom.z, celebrateTo.z, k), clip: 'run' };
          }
          return { kind: 'move', ...celebrateTo, yaw: 0, clip: celebration, time: t - celebrateAt, loop: false, blend: 0.35 };
        }
        if (t < end) return { kind: 'move', x: 0, z: 0, yaw: shotYaw, clip: 'outfield_idle', time: t, alignKick: { x: ballX0, z: ballZ0 } };
        return { kind: 'settle' };
      }
      // Defender.
      if (keeper) {
        if (t < keeperT0 - 0.05) {
          return t < end ? { kind: 'move', x: s0.defender.x, z: s0.defender.z, yaw: s0.defender.yaw, clip: 'keeper_idle' } : { kind: 'settle' };
        }
        // The dive, the landing and getting up again (holding a caught ball) all run on the keeper's clock.
        if (t < end) {
          return { kind: 'keeper', x: s0.defender.x, z: s0.defender.z, yaw: s0.defender.yaw, time: Math.max(0, t - keeperT0), target: keeperTarget, style: saveStyle };
        }
        return { kind: 'settle' };
      }
      // Long range: the outfield defender is beaten, then turns to watch it fly in.
      const def = s0.defender;
      if (t < 0.85) {
        const k = smooth(seg(t, 0.3, 0.85));
        const x = def.x - d * 0.6 * k;
        const z = def.z + 1.0 * k;
        return { kind: 'move', x, z, yaw: yawToward(-d, 0.6), clip: 'jockey', time: t * 1.3 };
      }
      if (t < 2.3) {
        const k = easeInOut(seg(t, 0.95, 2.3));
        return { kind: 'move', x: def.x - d * 0.6 + d * 4 * k, z: def.z + 1.0 - 0.6 * k, clip: 'run' };
      }
      return { kind: 'move', x: def.x + d * 3.4, z: def.z + 0.4, yaw: yawToward(d, 0.2), clip: 'outfield_idle', time: t };
    },
    ball(t) {
      if (!keeper && !opts.lob && t < runEnd) return { kind: 'feet', side: A };
      if (t < contactT) return { kind: 'at', x: ballX0, y: BALL_R, z: ballZ0, glide: t < runEnd + 0.2 };
      if (t < arrival) {
        if (lofted) {
          // A high lofted ball dropping in under the bar.
          const k = (t - contactT) / flight;
          return { kind: 'at', x: lerp(ballX0, target.x, k), y: lerp(BALL_R, target.y, k) + 4 * (opts.lob ? 7 : 3.4) * k * (1 - k), z: lerp(ballZ0, target.z, k) };
        }
        shotFlight(tmp, ball0, target, t - contactT, flight, result === 'goal' ? -d * 0.35 : 0);
        if (style === 'curl') {
          // Out wide of the keeper first, then bending back in towards the far corner.
          const u = (t - contactT) / flight;
          tmp.z += CURL_BEND * 4 * u * (1 - u);
        }
        return { kind: 'at', x: tmp.x, y: tmp.y, z: tmp.z };
      }
      const after = t - arrival;
      if (result === 'goal') {
        intoTheNet(tmp, ball0, target, after);
        return { kind: 'at', x: tmp.x, y: tmp.y, z: tmp.z };
      }
      if (result === 'save') return t < end ? { kind: 'catch', side: D } : { kind: 'settle' };
      // Blocked: back to the shooter's feet, off the keeper's hands.
      const k = seg(after, 0, 0.9);
      const y = Math.max(BALL_R, lerp(target.y, BALL_R, k) + 2.2 * k * (1 - k));
      return after < 0.9 ? { kind: 'at', x: lerp(target.x, reboundTo.x, easeInOut(k)), y, z: lerp(target.z, reboundTo.z, easeInOut(k)) } : { kind: 'settle' };
    },
    lit: (t) => (result === 'goal' || result === 'block' || t < arrival ? A : D),
    ...(result === 'goal' ? { beats: { contact: contactT, arrival, celebrate: celebrateAt } } : {}),
    ...(result === 'save' ? { savedAt: arrival } : {}),
    cues: [[contactT, 'kick'], [arrival, result === 'goal' ? 'goal' : 'save']],
    replayCam(t, aspect) {
      // Until the net has taken the ball; then the match's own camera goes to the scorer (who runs this way).
      if (result !== 'goal' || t > arrival + REPLAY_NET_WATCH) return null;
      // A close shot: behind the shooter and off his shoulder, down the line of the shot, the goal filling the frame.
      // On a tall screen there is no room beside him: straight behind and higher, the goal above his head.
      if (keeper && !opts.lob) {
        const from = aspect < 1 ? { x: ballX0 - d * 8.5, y: 4.6, z: ballZ0 + 2.4 } : { x: ballX0 - d * 6.5, y: 3.1, z: ballZ0 + 7.5 };
        return { focus: { x: d * (GOAL_X - 1), z: target.z * 0.6 }, span: 8, from, lookY: aspect < 1 ? 1.1 : 1.5 };
      }
      // From range or a lob (the match camera is already behind the shooter): at the goal, to see it drop in.
      return t > contactT - 0.2 ? netCam(pocket, d) : null;
    },
    cam(t) {
      if (result === 'goal' && t > arrival + NET_WATCH) return { focus: { x: celebrateTo.x, z: celebrateTo.z - 0.5 }, span: 5 };
      // In close on the net as the ball goes in, to see it take the ball.
      if (result === 'goal' && keeper && !opts.lob && t > arrival - 0.2) return netCam(pocket, d);
      if (opts.sprint && t > 0.15 && t < runEnd) return { focus: { x: ballX0, z: ballZ0 }, span: 6 };
      // Long range or a lob: from behind the shooter, down the pitch as the ball flies into the net.
      if ((!keeper || opts.lob) && t > contactT + 0.1) {
        return { focus: { x: d * (GOAL_X - 1), z: target.z * 0.5 }, span: 9, from: { x: ballX0 - d * 2.5, y: 3.8 + (opts.lob ? 2 : 0), z: ballZ0 + 10 }, lookY: opts.lob ? 2.6 : 1.6 };
      }
      return null;
    },
    fx(t) {
      const goldBoots = opts.golden && t < strikeEnd + 0.4 ? { side: A, glow: 0.45 + 0.55 * ramp(t, strikeT - 0.3, strikeEnd + 0.4, 0.3, 0.4) } : null;
      const gloves =
        opts.throughGloves ? { side: D, flash: ramp(t, glovesTouch - 0.1, glovesTouch + 0.35, 0.1, 0.25), beaten: t > glovesTouch }
        : opts.gloves ? { side: D, flash: ramp(t, arrival - 0.1, arrival + 0.5, 0.1, 0.3), beaten: false }
        : null;
      return fx({
        goldBoots,
        ballTrail: opts.golden && t > contactT && t < arrival + 0.5 ? 'gold' : (lofted || style !== 'drive') && t > contactT && t < arrival + 0.3 ? 'white' : null,
        gloves,
        trail: opts.sprint && t < runEnd + 0.1 ? [A] : [],
        rush: opts.sprint ? ramp(t, 0.1, runEnd + 0.1, 0.25, 0.3) : opts.golden ? 0.5 * ramp(t, contactT, arrival, 0.08, 0.2) : 0,
      });
    },
  };
}

interface TackleOpts {
  /** Counter-Attack: the tackler breaks away with a speed trail. */
  counter: boolean;
}

/** Defender wins away from goal: a sliding tackle, the ball runs loose to the tackler. */
function tackleScript(from: Possession, opts: TackleOpts = { counter: false }): Script {
  const A = from.attacker;
  const D = otherZoneSide(A);
  const s0 = duelSpots(from);
  const d = s0.dir;
  const theta = d > 0 ? 0 : Math.PI;
  const origin = { x: s0.attacker.x, z: s0.attacker.z };
  // World ↔ the tackle's canonical frame (runner attacks +x).
  const toWorld = (cx: number, cz: number) => ({ x: origin.x + d * cx, z: origin.z + d * cz });
  const defCanon = { x: d * (s0.defender.x - origin.x) - 0.45, z: d * (s0.defender.z - origin.z) };
  const start = 0.35;
  const end = start + 1.1;
  const contact = start + TACKLE_CONTACT;
  const runner = toWorld(0.5, 0);
  const defStart = toWorld(defCanon.x, defCanon.z);
  const pop0 = toWorld(0.5 + 0.85, 0);
  const pop1 = toWorld(-0.8, -1.7);
  return {
    kind: 'tackle',
    end: 2.2,
    cues: [[contact, 'tackle']],
    tackle: {
      start,
      end,
      runner: A,
      origin,
      theta,
      canon: { runner: { x: 0.5, z: 0 }, defender: { x: defCanon.x, z: defCanon.z } },
    },
    actor(side, t) {
      if (t < start) {
        const k = smooth(t / start);
        if (side === A) return { kind: 'move', x: lerp(s0.attacker.x, runner.x, k), z: lerp(s0.attacker.z, runner.z, k), yaw: yawToward(d, 0), clip: 'run' };
        return { kind: 'move', x: lerp(s0.defender.x, defStart.x, k), z: lerp(s0.defender.z, defStart.z, k), yaw: yawToward(-d, 0), clip: 'jockey', time: t * 1.5 };
      }
      if (t < end) return { kind: 'tackle' };
      if (side === A && t < 2.2) return { kind: 'hold' };
      return { kind: 'settle' };
    },
    ball(t) {
      if (t < contact) return { kind: 'feet', side: A };
      const k = seg(t, contact, contact + 0.8);
      if (k < 1) {
        const e = 1 - (1 - k) ** 2;
        return { kind: 'at', x: lerp(pop0.x, pop1.x, e), y: bounceHeight(BALL_R + 0.1, 3.2, k * 0.8, BALL_R, 0.4), z: lerp(pop0.z, pop1.z, e) };
      }
      return { kind: 'loose' };
    },
    lit: (t) => (t < contact ? A : D),
    // The break runs on in the settle after the script: the trail and rush outlast it.
    fx: opts.counter ? (t) => fx({ trail: t > end && t < 3.3 ? [D] : [], rush: 0.7 * ramp(t, end, 3.1, 0.3, 0.6) }) : undefined,
  };
}

/** Both wrong: a heavy touch cannons off the defender, then off the attacker, and drops loose between them. */
function looseBallScript(from: Possession): Script {
  const A = from.attacker;
  const D = otherZoneSide(A);
  const s0 = duelSpots(from);
  const d = s0.dir;
  const aEnd = { x: s0.attacker.x + d * 0.7, z: s0.attacker.z };
  const p0 = { x: s0.ball.x, z: s0.ball.z };
  const p1 = { x: s0.defender.x - d * 0.75, z: s0.defender.z + 0.15 };
  const p2 = { x: aEnd.x + d * 0.75, z: aEnd.z + 0.5 };
  const p3 = { x: (aEnd.x + s0.defender.x) / 2, z: s0.ball.z - 2.2 };
  const tmp = { x: 0, z: 0 };
  const at = (a: { x: number; z: number }, b: { x: number; z: number }, k: number) => {
    tmp.x = lerp(a.x, b.x, k);
    tmp.z = lerp(a.z, b.z, k);
    return tmp;
  };
  const ballAt = (t: number) => {
    if (t < 0.55) {
      const p = at(p0, p1, easeInOut(t / 0.55));
      return { x: p.x, y: BALL_R, z: p.z };
    }
    if (t < 1.0) {
      const k = seg(t, 0.55, 1.0);
      const p = at(p1, p2, k);
      return { x: p.x, y: BALL_R + 1.4 * 4 * k * (1 - k), z: p.z };
    }
    const k = seg(t, 1.0, 1.85);
    const p = at(p2, p3, k);
    return { x: p.x, y: BALL_R + 2.8 * 4 * k * (1 - k), z: p.z };
  };
  return {
    kind: 'loose',
    end: 2.1,
    actor(side, t) {
      const b = ballAt(Math.min(t, 1.85));
      if (side === A) {
        if (t < 0.55) {
          const k = smooth(t / 0.55);
          return { kind: 'move', x: lerp(s0.attacker.x, aEnd.x, k), z: aEnd.z, yaw: yawToward(d, 0), clip: 'run' };
        }
        if (t < 2.0) return { kind: 'move', ...aEnd, yaw: yawToward(b.x - aEnd.x, b.z - aEnd.z), clip: 'outfield_idle', time: t };
        return { kind: 'settle' };
      }
      if (t < 1.5) {
        const x = s0.defender.x - d * 0.3 * smooth(t / 0.5);
        return { kind: 'move', x, z: s0.defender.z, yaw: yawToward(b.x - x, b.z - s0.defender.z), clip: 'jockey', time: t * 1.2 };
      }
      return { kind: 'settle' };
    },
    ball(t) {
      if (t >= 1.85) return { kind: 'loose' };
      const b = ballAt(t);
      return { kind: 'at', ...b, glide: t < 0.15 };
    },
    lit: (t) => (t < 1.0 ? A : D),
  };
}

/** No ground: the attacker runs at him, the defender steps up and blocks the ball straight back to him. */
function blockedScript(from: Possession): Script {
  const A = from.attacker;
  const s0 = duelSpots(from);
  const d = s0.dir;
  const push = { x: s0.attacker.x + d * 1.0, z: s0.attacker.z };
  const block = { x: s0.attacker.x + d * 3.2, z: push.z };
  const hit = { x: block.x - d * 0.6, z: push.z };
  return {
    kind: 'blocked',
    end: 2.2,
    actor(side, t) {
      if (side === A) {
        if (t < 0.6) {
          const k = easeInOut(t / 0.6);
          return { kind: 'move', x: lerp(s0.attacker.x, push.x, k), z: push.z, yaw: yawToward(d, 0), clip: 'run' };
        }
        if (t < 1.0) return { kind: 'move', ...push, yaw: yawToward(d, 0), clip: 'outfield_idle', time: t };
        if (t < 1.9) {
          const k = easeInOut(seg(t, 1.0, 1.9));
          return { kind: 'move', x: lerp(push.x, s0.attacker.x, k), z: push.z, yaw: yawToward(d, 0), clip: 'jockey', time: t * 1.2 };
        }
        return { kind: 'settle' };
      }
      if (t < 1.6) {
        const k = smooth(seg(t, 0.1, 0.6));
        return { kind: 'move', x: lerp(s0.defender.x, block.x, k), z: lerp(s0.defender.z, block.z, k), yaw: s0.defender.yaw, clip: 'jockey', time: t * 1.6 };
      }
      return { kind: 'settle' };
    },
    ball(t) {
      if (t < 0.5) return { kind: 'feet', side: A };
      if (t < 0.68) {
        const k = seg(t, 0.5, 0.68);
        return { kind: 'at', x: lerp(push.x + d * 0.8, hit.x, k), y: BALL_R, z: lerp(push.z, hit.z, k) };
      }
      if (t < 1.2) {
        const k = seg(t, 0.68, 1.2);
        return { kind: 'at', x: lerp(hit.x, push.x + d * 0.7, k), y: BALL_R + 0.9 * 4 * k * (1 - k), z: lerp(hit.z, push.z, k) };
      }
      return { kind: 'feet', side: A };
    },
    lit: () => A,
    fx: (t) => fx({ hit: t >= 0.68 && t < 1.28 ? { ...hit, y: 0.5, age: t - 0.68, hard: false } : null }),
  };
}

/** Long Ball: a lofted ball over the defender — the attacker runs onto it, or the defender cuts it out. */
function longBallScript(from: Possession, next: Possession, lands: boolean): Script {
  const A = from.attacker;
  const D = otherZoneSide(A);
  const s0 = duelSpots(from);
  const s1 = duelSpots(next);
  const d = s0.dir;
  const strikeEnd = 0.75;
  const contactT = STRIKE_CONTACT;
  const shotYaw = yawToward(d, 0);
  const land = lands ? { x: s1.ball.x, z: s1.ball.z } : { x: s0.defender.x - d * 0.5, z: s0.defender.z };
  const flight = lands ? 1.55 : 0.75;
  const arrival = contactT + flight;
  const height = lands ? 4 : 2.2;
  const runTo = lands ? s1.attacker : s0.attacker;
  const ballAt = (t: number) => {
    const k = seg(t, contactT, arrival);
    return { x: lerp(s0.ball.x, land.x, k), y: lerp(BALL_R, lands ? BALL_R : 1.3, k) + 4 * height * k * (1 - k), z: lerp(s0.ball.z, land.z, k) };
  };
  return {
    kind: lands ? 'long-ball' : 'long-ball-cut',
    end: lands ? 3.2 : 2.0,
    actor(side, t) {
      if (side === A) {
        if (t < strikeEnd) return { kind: 'move', x: 0, z: 0, yaw: shotYaw, clip: 'strike', time: t * STRIKE_RATE, loop: false, alignKick: s0.ball, blend: 0.1 };
        if (lands && t < arrival + 0.25) {
          const k = easeInOut(seg(t, strikeEnd, arrival + 0.25));
          return { kind: 'move', x: lerp(s0.attacker.x, runTo.x, k), z: lerp(s0.attacker.z, runTo.z, k), clip: 'run' };
        }
        if (!lands && t < 1.6) return { kind: 'move', x: s0.attacker.x + d * 0.6, z: s0.attacker.z, yaw: shotYaw, clip: 'outfield_idle', time: t };
        return { kind: 'settle' };
      }
      const b = ballAt(t);
      if (lands) {
        // Watches it sail over, then turns and chases back.
        if (t < 1.1) return { kind: 'move', x: s0.defender.x, z: s0.defender.z, yaw: yawToward(b.x - s0.defender.x, b.z - s0.defender.z), clip: 'jockey', time: t };
        if (t < 2.9) {
          const k = easeInOut(seg(t, 1.1, 2.9));
          return { kind: 'move', x: lerp(s0.defender.x, s1.defender.x, k), z: lerp(s0.defender.z, s1.defender.z, k), clip: 'run' };
        }
        return { kind: 'settle' };
      }
      // Steps under it and takes it down.
      if (t < arrival) {
        const k = smooth(seg(t, contactT, arrival));
        return { kind: 'move', x: lerp(s0.defender.x, land.x + d * 0.6, k), z: lerp(s0.defender.z, land.z, k), yaw: s0.defender.yaw, clip: 'jockey', time: t };
      }
      return { kind: 'settle' };
    },
    ball(t) {
      if (t < contactT) return { kind: 'at', x: s0.ball.x, y: BALL_R, z: s0.ball.z, glide: t < 0.2 };
      if (t < arrival) return { kind: 'at', ...ballAt(t) };
      if (lands) return t < arrival + 0.3 ? { kind: 'at', x: land.x, y: bounceHeight(BALL_R, 2.5, t - arrival, BALL_R), z: land.z } : { kind: 'feet', side: A };
      return { kind: 'settle' };
    },
    lit: (t) => (lands || t < arrival ? A : D),
    // Ride along under the ball as it sails over.
    cam: (t) => {
      if (t < contactT || t > arrival + 0.2) return null;
      const b = ballAt(Math.min(t + 0.15, arrival));
      return { focus: { x: b.x, z: b.z * 0.5 }, span: 9, lookY: 1.3 + b.y * 0.3 };
    },
    fx: (t) => fx({ ballTrail: t > contactT && t < arrival + 0.2 ? 'white' : null }),
  };
}

/**
 * A clean steal near the attacker's own goal: the slide tackle, then the tackler gets straight up, lines up the loose
 * ball and fires it into the net the attacker was defending; celebration while the tackled attacker gets up.
 */
function stealScoreScript(from: Possession, seed: number, own?: Celebrations): Script {
  const base = tackleScript(from);
  const tackle = base.tackle!;
  const A = from.attacker;
  const D = otherZoneSide(A);
  const d = duelSpots(from).dir;
  const origin = tackle.origin;
  // Where the tackle pops the ball (tackleScript's pop1), towards the goal the stealer now attacks.
  const ball0 = new THREE.Vector3(origin.x + d * -0.8, BALL_R, origin.z + d * -1.7);
  const pocket = netPocket(D);
  const target = new THREE.Vector3(pocket.x, pocket.y, pocket.z);
  const strikeT = 1.95;
  const contactT = strikeT + STRIKE_CONTACT;
  const flight = THREE.MathUtils.clamp(ball0.distanceTo(target) / 19, 0.4, 1.0);
  const arrival = contactT + flight;
  const strikeEnd = strikeT + 0.95;
  const shotYaw = yawToward(target.x - ball0.x, target.z - ball0.z);
  const celebrateFrom = { x: ball0.x + d * 0.6, z: ball0.z };
  const celebrateTo = { x: ball0.x - d * 2.5, z: Math.min(PITCH_HALF_W - 3, ball0.z + 4) };
  const celebrateAt = strikeEnd + 0.4;
  const celebration = celebrationClip(seed, D, own);
  const tmp = new THREE.Vector3();
  const tackleContact = tackle.start + TACKLE_CONTACT;
  return {
    ...base,
    kind: 'steal-score',
    beats: { contact: contactT, arrival, celebrate: celebrateAt },
    cues: [[tackleContact, 'tackle'], [contactT, 'kick'], [arrival, 'goal']],
    replayCam(t, aspect) {
      // From the strike until the net has taken the ball: behind the scorer, down the line of the shot (on a tall
      // screen straight behind and higher), instead of the match's close view of the goal.
      if (t < strikeT - 0.25 || t > arrival + REPLAY_NET_WATCH) return null;
      const to = Math.sign(target.x - ball0.x) || 1;
      const from = aspect < 1 ? { x: ball0.x - to * 8.5, y: 4.6, z: ball0.z + 2.4 } : { x: ball0.x - to * 6.5, y: 3.1, z: ball0.z + 7.5 };
      return { focus: { x: target.x - to, z: target.z * 0.6 }, span: 8, from, lookY: aspect < 1 ? 1.1 : 1.5 };
    },
    end: Infinity,
    actor(side, t) {
      if (t < tackle.end) return base.actor(side, t);
      if (side === A) return t < 2.9 ? { kind: 'hold' } : { kind: 'settle' };
      if (t < strikeT) return { kind: 'move', x: 0, z: 0, yaw: shotYaw, clip: 'run', alignKick: { x: ball0.x, z: ball0.z }, glide: true };
      if (t < strikeEnd) return { kind: 'move', x: 0, z: 0, yaw: shotYaw, clip: 'strike_power', time: (t - strikeT) * STRIKE_RATE, loop: false, alignKick: { x: ball0.x, z: ball0.z }, blend: 0.08 };
      if (t < celebrateAt) {
        const k = easeInOut(seg(t, strikeEnd, celebrateAt));
        return { kind: 'move', x: lerp(celebrateFrom.x, celebrateTo.x, k), z: lerp(celebrateFrom.z, celebrateTo.z, k), clip: 'run' };
      }
      return { kind: 'move', ...celebrateTo, yaw: 0, clip: celebration, time: t - celebrateAt, loop: false, blend: 0.35 };
    },
    ball(t) {
      if (t < tackle.end) return base.ball(t);
      if (t < contactT) return { kind: 'at', x: ball0.x, y: BALL_R, z: ball0.z, glide: true };
      if (t < arrival) {
        shotFlight(tmp, ball0, target, t - contactT, flight, d * 0.3);
        return { kind: 'at', x: tmp.x, y: tmp.y, z: tmp.z };
      }
      intoTheNet(tmp, ball0, target, t - arrival);
      return { kind: 'at', x: tmp.x, y: tmp.y, z: tmp.z };
    },
    lit: (t) => (t < tackleContact ? A : D),
    cam(t) {
      if (t > arrival + NET_WATCH) return { focus: { x: celebrateTo.x, z: celebrateTo.z - 0.5 }, span: 5 };
      if (t > arrival - 0.2) return netCam(pocket, d);
      if (t > contactT - 0.1) return { focus: { x: (ball0.x + target.x) / 2, z: target.z * 0.5 }, span: Math.abs(target.x - ball0.x) + 4 };
      return null;
    },
    fx: undefined,
  };
}

/** Goalkeeper Gloves fires its card at the reveal and the save follows at once: let the card moment clear first. */
const GLOVES_LEAD = 1.2;

/**
 * The defender wins it on his feet, three ways, the two kept apart so the move can be read: a lunging toe-poke that
 * knocks the ball clear; a recovery from behind, after the runner has gone past him; or the runner's heavy touch, which
 * rolls straight to him. Then he carries it away past the runner, who stumbles and throws his hands up.
 */
function standingTackleScript(from: Possession, style: 'poke' | 'recovery' | 'intercept', opts: TackleOpts = { counter: false }): Script {
  const A = from.attacker;
  const D = otherZoneSide(A);
  const s0 = duelSpots(from);
  const d = s0.dir;
  const a0 = { x: s0.attacker.x, z: s0.attacker.z };
  const d0 = { x: s0.defender.x, z: s0.defender.z };
  type Spot = { x: number; z: number };
  const lerpSpot = (from_: Spot, to: Spot, k: number): Spot => ({ x: lerp(from_.x, to.x, k), z: lerp(from_.z, to.z, k) });
  const plan: { contact: number; collect: number; runnerStop: Spot; winAt: Spot; tackleFrom: Spot; touch: number } =
    style === 'poke'
      ? { contact: 0.6, collect: 1.15, touch: 0, runnerStop: { x: a0.x + d * 1.0, z: a0.z }, tackleFrom: { x: d0.x - d * 1.0, z: d0.z }, winAt: { x: d0.x - d * 0.55, z: d0.z + 2.6 } }
      : style === 'recovery'
        ? { contact: 1.05, collect: 1.3, touch: 0, runnerStop: { x: a0.x + d * 4.6, z: a0.z + 0.5 }, tackleFrom: { x: a0.x + d * 3.1, z: a0.z - 0.7 }, winAt: { x: a0.x + d * 2.5, z: a0.z - 0.9 } }
        : { contact: 0.95, collect: 1.0, touch: 0.32, runnerStop: { x: a0.x + d * 0.95, z: a0.z }, tackleFrom: { x: d0.x - d * 0.35, z: d0.z }, winAt: { x: d0.x - d * 0.35, z: d0.z } };
  const { contact, collect, runnerStop, tackleFrom, winAt, touch } = plan;
  // Past the runner on the camera's side of him: the one with the ball is never the one hidden.
  const away: Spot = { x: winAt.x - d * 3.4, z: a0.z + 2.4 };
  const carryEnd = 2.15;
  const footOf = (spot: Spot) => ({ x: spot.x + d * 0.5, z: spot.z + 0.1 });
  const ballAt = (t: number): BallFrame => {
    if (style === 'intercept') {
      // The heavy touch: off the runner's feet, rolling all the way to the defender's.
      if (t < touch) return { kind: 'feet', side: A };
      if (t < collect) {
        const k = 1 - (1 - seg(t, touch, collect)) ** 2;
        const from_ = { x: a0.x + d * 0.75, z: a0.z };
        return { kind: 'at', x: lerp(from_.x, winAt.x, k), y: BALL_R, z: lerp(from_.z, winAt.z, k), glide: t < touch + 0.1 };
      }
      return t < carryEnd ? { kind: 'feet', side: D } : { kind: 'loose' };
    }
    if (t < contact) return { kind: 'feet', side: A };
    if (t < collect) {
      const k = seg(t, contact, collect);
      const from_ = style === 'poke' ? footOf(runnerStop) : { x: tackleFrom.x + d * 1.0, z: tackleFrom.z + 0.4 };
      const eased = 1 - (1 - k) ** 2;
      return { kind: 'at', x: lerp(from_.x, winAt.x, eased), y: BALL_R + (style === 'poke' ? 1.3 : 1.1) * 4 * k * (1 - k), z: lerp(from_.z, winAt.z, eased), glide: t < contact + 0.06 };
    }
    return t < carryEnd ? { kind: 'feet', side: D } : { kind: 'loose' };
  };
  return {
    kind: `tackle-${style}`,
    end: 2.3,
    cues: [[style === 'intercept' ? touch + 0.45 : contact, 'tackle']],
    actor(side, t) {
      if (side === A) {
        // Running at him (past him, on a recovery), carried on off balance, then hands up.
        const runTo = style === 'intercept' ? touch + 0.45 : contact;
        if (t < runTo) {
          const k = style === 'recovery' ? seg(t, 0, runTo) : easeInOut(t / runTo);
          const at = lerpSpot(a0, runnerStop, k);
          return { kind: 'move', x: at.x, z: at.z, yaw: yawToward(d, 0), clip: 'run' };
        }
        if (t < runTo + 0.4) return { kind: 'move', x: runnerStop.x, z: runnerStop.z, yaw: yawToward(d, 0), clip: 'stumble', time: t - runTo };
        if (t < carryEnd + 0.1) return { kind: 'move', x: runnerStop.x, z: runnerStop.z, yaw: yawToward(away.x - runnerStop.x, away.z - runnerStop.z), clip: 'groan', time: t - runTo - 0.4 };
        return { kind: 'settle' };
      }
      if (t < contact) {
        const k = easeInOut(t / contact);
        if (style === 'recovery') {
          // Beaten at first: a beat turning, then the chase.
          const chase = seg(t, 0.3, contact);
          const at = lerpSpot(d0, tackleFrom, chase);
          return { kind: 'move', x: at.x, z: at.z, yaw: yawToward(d, 0), clip: t < 0.3 ? 'jockey' : 'run', time: t * 1.5 };
        }
        const at = lerpSpot(d0, tackleFrom, k);
        if (style === 'poke' && t > contact - STRIKE_CONTACT) {
          return { kind: 'move', x: at.x, z: at.z, yaw: yawToward(-d, 0), clip: 'strike', time: (t - (contact - STRIKE_CONTACT)) * STRIKE_RATE, loop: false, blend: 0.08 };
        }
        return { kind: 'move', x: at.x, z: at.z, yaw: yawToward(-d, 0), clip: 'jockey', time: t * 1.5 };
      }
      if (t < collect) {
        const k = easeInOut(seg(t, contact, collect));
        const at = lerpSpot(tackleFrom, winAt, k);
        return { kind: 'move', x: at.x, z: at.z, yaw: yawToward(-d, 0), clip: style === 'recovery' ? 'strike' : 'run', time: style === 'recovery' ? 0.8 + (t - contact) * STRIKE_RATE : t * 1.4, loop: false };
      }
      if (t < carryEnd) {
        const at = lerpSpot(winAt, away, easeInOut(seg(t, collect, carryEnd)));
        return { kind: 'move', x: at.x, z: at.z, yaw: yawToward(away.x - winAt.x, away.z - winAt.z), clip: 'run' };
      }
      return { kind: 'settle' };
    },
    ball: ballAt,
    lit: (t) => (t < contact ? A : D),
    // A white trail shows the moment the ball leaves him: that is the tackle.
    fx: (t) =>
      fx({
        ballTrail: t > (style === 'intercept' ? touch : contact) && t < collect + 0.1 ? 'white' : null,
        trail: opts.counter && t > collect && t < 3.3 ? [D] : [],
        rush: opts.counter ? 0.7 * ramp(t, collect, 3.1, 0.3, 0.6) : 0,
      }),
  };
}

/** The longest a result's move may take on screen, seconds: to the end of it, or on a goal until the scorer celebrates. */
export const MOVE_S = 1.9;
/** A shot that did not go in, played out: the save or the miss is the moment. */
export const SHOT_S = 2.4;
export const GOAL_S = 2;
/** Every move is played at least this much faster than it is timed. */
const BASE_PACE = 1.25;
/** Faster than this looks rushed: a long build-up takes a little longer instead. */
const TOP_PACE = 1.4;
/** Winning ground in midfield is not a moment to linger on: a long run may go by quicker. */
const TOP_RUN_PACE = 1.6;

/** The outcome's script at match speed. Only the move is quickened: a celebration plays at its own speed. */
export function buildScript(from: Possession, outcome: BattleOutcome, seed: number, cards?: ScriptCards, own?: Celebrations, penalty?: boolean, saves?: DirectorInput['saves']): Script {
  const plain = outcomeScript(from, outcome, seed, cards, own, penalty);
  const script = penalty && plain.savedAt !== undefined ? withSave(plain, otherZoneSide(from.attacker), saves) : withScene(plain, from, outcome, own, penalty);
  if (!script.beats) return { ...script, pace: from.zone === 'opponent' ? Math.min(TOP_PACE, Math.max(BASE_PACE, script.end / SHOT_S)) : Math.min(TOP_RUN_PACE, Math.max(BASE_PACE, script.end / MOVE_S)) };
  const { celebrate } = script.beats;
  return { ...script, pace: Math.min(TOP_PACE, Math.max(BASE_PACE, celebrate / GOAL_S)), paceUntil: celebrate };
}

/** A celebration that is a scene for both players takes over the goal's script once the ball is in. */
function withScene(script: Script, from: Possession, outcome: BattleOutcome, own?: Celebrations, penalty = false): Script {
  if (outcome.kind !== 'goal') return script;
  const id = own?.[outcome.scorer] ?? '';
  const gloved = from.zone === 'opponent' && !outcome.stolen;
  const rate = penalty ? PENALTY_RATE : 1;
  if (id === BIN_DAY) return binDay(script, outcome.scorer, gloved, rate);
  return Object.hasOwn(DARK_ARTS, id) ? playScene(DARK_ARTS[id], script, outcome.scorer, gloved, rate) : script;
}

/** The keeper has held on to a penalty: he turns to the one who took it, soon after his hands have the ball. */
const CUT_AFTER_SAVE = 0.3;
function withSave(script: Script, keeper: ZoneSide, saves?: DirectorInput['saves']): Script {
  const art = Object.hasOwn(ALL_ARTS, saves?.[keeper] ?? '') ? ALL_ARTS[saves![keeper]!] : null;
  if (!art || script.savedAt === undefined) return script;
  // (A scene is cut to from a goal's beats: the save's own, shaped like them.)
  const arrival = script.savedAt + CUT_AFTER_SAVE - CUT_AFTER_NET;
  const beats: GoalBeats = { contact: script.savedAt, arrival, celebrate: arrival };
  return playScene(art, { ...script, end: Infinity, beats }, keeper, false, MOMENT_TIMING.kickoffSave.rate);
}

function outcomeScript(from: Possession, outcome: BattleOutcome, seed: number, cards: ScriptCards = NO_CARDS, own?: Celebrations, penalty = false): Script {
  const shot = from.zone === 'opponent';
  const A = from.attacker;
  const D = otherZoneSide(A);
  const glovesSave = cards.note === GLOVES_SAVE_NOTE;
  switch (outcome.kind) {
    case 'advance':
      if (cards.note === 'long-ball-lands') return longBallScript(from, outcome.next, true);
      {
        const plain = cards.note !== 'first-touch' && !hasResult(cards, 'captains-armband', A) && !hasResult(cards, 'tiki-taka', A);
        const style = turn(DRIBBLE_STYLES, seed);
        if (plain) {
          switch (style) {
            case 'swerve': case 'sprint': case 'flick': case 'tiki':
              return advanceScript(from, outcome.next, { sprint: style === 'sprint', flick: style === 'flick', tiki: style === 'tiki' });
            case 'longBall': return longBallScript(from, outcome.next, true);
            default: return dribble(from, outcome.next, style);
          }
        }
      }
      return advanceScript(from, outcome.next, {
        sprint: hasResult(cards, 'captains-armband', A) !== null,
        flick: cards.note === 'first-touch',
        tiki: hasResult(cards, 'tiki-taka', A) !== null,
      });
    case 'goal': {
      if (outcome.stolen) return stealScoreScript(from, seed, own);
      const golden = hasResult(cards, 'golden-boot', A);
      const sprint = !shot && hasResult(cards, 'captains-armband', A) !== null;
      const byCard = golden !== null || cards.goldenBoot || cards.note === 'long-ball-lands' || cards.note === 'Long Ball lands' || sprint;
      const style = byCard ? 'drive' : turn(penalty ? forPenalty(GOAL_STYLES) : GOAL_STYLES, seed);
      const finish = (FINISHES as readonly string[]).includes(style) ? (style as Finish) : null;
      if (shot && !finish) return boxShot(from, outcome.next, style as (typeof BOX_GOALS)[number], seed, own);
      return shotScript(from, 'goal', seed, {
        golden: golden !== null || cards.goldenBoot,
        throughGloves: (golden !== null || cards.goldenBoot) && cards.keeperGloves && shot,
        lob: cards.note === 'long-ball-lands',
        sprint,
        style: finish ?? turn(FINISHES, seed),
      }, own);
    }
    case 'turnover':
      if (cards.note === 'long-ball-cut') return longBallScript(from, outcome.next, false);
      if (shot && !glovesSave && !cards.keeperGloves) {
        const style = turn(penalty ? forPenalty(SAVE_STYLES) : SAVE_STYLES, seed);
        if (style !== 'catch') return boxShot(from, outcome.next, style, seed);
      }
      if (shot) return shotScript(from, 'save', seed, { lead: glovesSave ? GLOVES_LEAD : 0, gloves: glovesSave || cards.keeperGloves });
      {
        const counter = hasResult(cards, 'counter-attack', D) !== null;
        const style = turn(TACKLE_STYLES, seed);
        switch (style) {
          case 'slide': case 'breakaway': return tackleScript(from, { counter: counter || style === 'breakaway' });
          case 'longBallCut': return longBallScript(from, outcome.next, false);
          default: return standingTackleScript(from, style, { counter });
        }
      }
    case 'bothWrong':
      if (shot) return boxShot(from, outcome.next, turn(BOX_MISSES, seed), seed);
      {
        const style = turn(LOOSE_STYLES, seed);
        return style === 'ricochet' ? looseBallScript(from) : looseBall(from, style);
      }
    case 'held':
      return shot ? shotScript(from, 'block', seed) : blockedScript(from);
  }
}

/* ── director ────────────────────────────────────────────────────────── */

const _v = new THREE.Vector3();
const _v2 = new THREE.Vector3();
interface Actor {
  side: ZoneSide;
  x: number;
  z: number;
  yaw: number;
  speed: number;
  runClock: number;
  phase: number;
  /** keeper / tackle: posed by the script; hold: frozen as it is. */
  proc: 'none' | 'keeper' | 'tackle' | 'hold';
  /** Bouncing back up after a dive or a tackle: from this lean. */
  recover: { start: number; up: THREE.Vector3; y: number } | null;
  capture: { x: number; z: number; yaw: number } | null;
  catchPoint: THREE.Vector3;
  pose: CutoutPose;
  clip: string;
  /** The legs last shown, and where an eased change (clip switch, a scripted move starting or ending) began. */
  shown: FullBodyPose | null;
  easeFrom: FullBodyPose | null;
  easeAt: number;
  mood: MoodState;
}

const POSE_EASE_S = 0.18;

/** Clips that share a motion (switching between them needs no ease). */
function clipFamily(clip: string): string {
  if (clip === 'run' || clip === 'dribble') return 'run';
  if (clip.startsWith('strike')) return 'strike';
  if (clip.startsWith('celebrate')) return 'celebrate';
  if (clip === 'backpedal' || clip === 'jockey' || clip === 'keeper_idle' || clip in MOVES) return clip;
  return 'idle';
}

/**
 * Clip seconds per second for a run or a backpedal at ground speed `v` (world units / s): the stride turns over so a
 * planted boot keeps still on the pitch (capped, so a sprint doesn't blur its legs).
 */
function strideRate(v: number, backpedal: boolean): number {
  const step = runStep(backpedal ? 0.05 : Math.min(1, 0.4 + Math.min(1, v / 9))) * (CUTOUT_H / FULL_H);
  const cycles = Math.min(6, v / (2 * step));
  return cycles / (backpedal ? 1.3 : 1.2);
}

/**
 * A tilted cut-out never goes into the pitch: lifts it until its lowest knee or stud (after the lean) is on the
 * grass. `contact`: also lower it onto the grass (a slide on the ground), not only lift it.
 */
export function groundCutout(p: CutoutPose, contact = false, tilt = Math.atan2(p.up.x, p.up.y)) {
  // The art turns about its base (the middle of the soles' line) by its lean on screen (`tilt`, clockwise positive).
  const unit = CUTOUT_H / FULL_H;
  let lowest = Infinity;
  for (const [x, y] of groundPoints(p.body)) {
    const across = (x - FULL_W / 2) * p.face * p.sx * unit;
    const up = (FULL_GROUND * FULL_H - y) * p.sy * unit;
    lowest = Math.min(lowest, up * Math.cos(tilt) - across * Math.sin(tilt));
  }
  p.y = contact ? -lowest : Math.max(p.y, -lowest);
}

const { stretch: KEEPER_REACH, chest: KEEPER_CHEST } = HANDS_AT;
/** A dive's landing: lying on his side (radians from upright). */
const LYING = 1.45;
/** How long after contact he lies there before getting up. */
const KEEPER_DOWN_S = 1.0;
const TACKLE_CONTACT = 0.34;
/** An elastic 0→1, for bouncing back up. */
const elastic = (t: number) => (t >= 1 ? 1 : 1 - Math.cos(t * Math.PI * 2.4) * Math.exp(-5 * t));

export class DuelDirector {
  private actors: Record<ZoneSide, Actor>;
  private ballMesh: THREE.Object3D | null = null;
  private ball = new THREE.Vector3(0, BALL_R, 0.45);
  private ballPrev = new THREE.Vector3(0, BALL_R, 0.45);
  private ballVel = new THREE.Vector3();
  private ballLoose = false;
  private script: Script | null = null;
  private scriptKey = '';
  private scriptStart = 0;
  /** How many of the running script's cues have been called. */
  private cuesCalled = 0;
  /** The running script's cut (Script.cutAt) has been made. */
  private cutMade = false;
  /** What a Dark Art has left on a player: a clown's nose, a KICK ME sign. It stays on until he scores. */
  private pending: { side: ZoneSide; wear: Wear } | null = null;
  private stuck: Partial<Record<ZoneSide, Wear>> = {};
  private needsCut = true;
  private bulletStart = 0;
  private skyStart = 0;
  /** The card-between-the-players framing is on (desktop steps). */
  private splitting = false;
  private lastMode: DirectorMode = 'idle';
  private camPos = new THREE.Vector3(0, 6, 14);
  private camLook = new THREE.Vector3(0, 1.3, 0);
  private snapCamera = true;
  private camSettled = false;

  /** Outputs read by the scene each frame. */
  readonly focus = new THREE.Vector3();
  /** The camera's right, flat on the pitch: a flat figure can only lean across the screen, not towards the camera. */
  private readonly camRight = new THREE.Vector3(1, 0, 0);
  lit: { column: 0 | 1 | 2; side: ZoneSide } = { column: 1, side: 'player' };
  /** The running outcome script's card effects. */
  scriptFx: ScriptFx = NO_FX;
  private gloveHit: THREE.Vector3 | null = null;
  /** The side standing in goal right now (a shot is on), or null: the keeper puts gloves on for it. */
  keeper: ZoneSide | null = null;
  /** Where the duel on screen is played (the duel just settled, during its result). */
  spots: DuelSpots = duelSpots({ attacker: 'player', zone: 'centre' });
  wantFps = 60;
  /** Reduced motion: no camera jolts. */
  calm = false;
  /** The stadium asks for a wide shot of the far stand (a tifo going up); set every frame by the crowd. */
  private crowdShot = false;
  /** Until when the camera swings fast (into and out of the crowd shot). */
  private swingUntil = 0;
  private wasCrowdShot = false;
  /** Effects ask for full frame rate until this time (seconds, performance clock). */
  private busyUntil = 0;
  private rush = 0;
  private lastNow = 0;

  constructor() {
    const make = (side: ZoneSide, phase: number): Actor => ({
      side,
      x: 0,
      z: 0,
      yaw: 0,
      speed: 0,
      runClock: 0,
      phase,
      proc: 'none',
      recover: null,
      capture: null,
      catchPoint: new THREE.Vector3(),
      pose: blankPose(),
      clip: 'outfield_idle',
      shown: null,
      easeFrom: null,
      easeAt: 0,
      mood: calmMood(),
    });
    this.actors = { player: make('player', 0), opponent: make('opponent', 1.7) };
  }

  /** Keep the full frame rate while an effect animates (performance clock, seconds). */
  keepBusy(until: number) {
    this.busyUntil = Math.max(this.busyUntil, until);
  }

  /** Camera rush, 0–1 (speed lines follow it). */
  rushLevel(): number {
    return this.rush;
  }

  /** A player's cut-out pose this frame. */
  poseOf(side: ZoneSide): CutoutPose {
    return this.actors[side].pose;
  }

  /** Ground position and facing of a player. */
  placeOf(side: ZoneSide): { x: number; z: number; yaw: number } | null {
    const a = this.actors[side];
    return { x: a.x, z: a.z, yaw: a.yaw };
  }

  attachBall(mesh: THREE.Object3D | null) {
    this.ballMesh = mesh;
  }

  /** The middle of the figure (for the ring, trails and the camera). */
  pelvisOf(side: ZoneSide, out: THREE.Vector3): THREE.Vector3 | null {
    const p = this.actors[side].pose;
    return out.set(p.x, p.y, p.z).addScaledVector(p.up, CUTOUT_H * 0.45 * p.sy);
  }

  /** The top of the head (nameplates, card pop-ups). */
  headOf(side: ZoneSide, out: THREE.Vector3): THREE.Vector3 | null {
    const p = this.actors[side].pose;
    return out.set(p.x, p.y, p.z).addScaledVector(p.up, CUTOUT_H * (CUTOUT_BASE - 0.03) * p.sy);
  }

  /**
   * @param split desktop's step card: the distance from the screen centre to the card's edge plus a gap, as a share of
   *   the half-width; 0 (or a result playing) frames the duel as usual.
   * @param both between results, frame both players whole (phone: they share a band above the step card).
   */
  update(input: DirectorInput, now: number, rawDt: number, camera: THREE.PerspectiveCamera, aspect: number, split = 0, both = false) {
    const dt = Math.min(Math.max(rawDt, 1e-4), 0.1);
    this.lastNow = now;
    const duel = duelSpots(input.possession);

    // A new outcome starts its script; leaving a goal cuts straight to the kick-off positions.
    if (input.key !== this.scriptKey) {
      const wasGoal = this.script?.kind === 'shot-goal' || this.script?.kind === 'steal-score' || this.script?.cutAt !== undefined;
      this.scriptKey = input.key;
      this.script = input.mode === 'outcome' && input.from && input.outcome ? buildScript(input.from, input.outcome, input.seed, input.cards, input.celebrations, input.penalty, input.saves) : null;
      this.scriptStart = now;
      this.cutMade = false;
      this.cuesCalled = 0;
      this.stick(input);
      if (input.replay && this.script?.beats) input.replay.arm(this.script.beats);
      if ((wasGoal && !this.script) || input.cut) this.needsCut = true;
      for (const a of Object.values(this.actors)) a.capture = { x: a.x, z: a.z, yaw: a.yaw };
    }
    if (input.mode === 'bullet' && this.lastMode !== 'bullet') this.bulletStart = now;
    if (input.mode === 'sky' && this.lastMode !== 'sky') this.skyStart = now;
    this.lastMode = input.mode;

    const script = this.script;
    const since = now - this.scriptStart;
    // (The full-time replay has its own slow-motion clock, on the script's own seconds.)
    const t = script && !input.replay ? scriptTime(script, since) : since;
    const active = script && t < script.end ? script : null;
    if (!input.replay) {
      const cues = script?.cues ?? [];
      while (this.cuesCalled < cues.length && t >= cues[this.cuesCalled][0]) {
        const [, cue] = cues[this.cuesCalled];
        this.cuesCalled += 1;
        input.onCue?.(cue);
      }
    }
    const blendIn = active && since < BLEND_IN ? smooth(since / BLEND_IN) : null;
    // Between results on desktop: the players step apart either side of the card (the ball waits between them).
    const splitting = split > 0 && !active && input.mode !== 'outcome';
    const splitFit = splitting ? this.splitFit(duel, split, aspect) : null;
    const spots = splitFit ? splitFit.spots : duel;
    this.splitting = splitFit !== null;
    if (this.needsCut) this.cut(spots, input.possession.attacker, now);

    if (active?.cutAt !== undefined && t >= active.cutAt && !this.cutMade) {
      this.cutMade = true;
      if (this.pending) this.stuck[this.pending.side] = this.pending.wear;
      this.pending = null;
      this.snapCamera = true;
      for (const a of Object.values(this.actors)) {
        a.proc = 'none';
        a.recover = null;
        a.easeFrom = null;
        a.shown = null;
      }
    }

    // Players.
    this.camRight.set(1, 0, 0).applyQuaternion(camera.quaternion).setY(0);
    if (this.camRight.lengthSq() < 1e-6) this.camRight.set(1, 0, 0);
    this.camRight.normalize();
    const tackle = active?.tackle && t >= active.tackle.start && t < active.tackle.end ? active.tackle : null;
    if (tackle) this.runTackle(tackle, t - tackle.start);
    for (const side of ['player', 'opponent'] as const) {
      const a = this.actors[side];
      const frame: ActorFrame = active
        ? active.actor(side, t)
        : input.mode === 'sky'
          ? this.skyFrame(side, duel, now)
          : input.mode === 'bullet' && !splitFit
          ? this.bulletFrame(side, spots, input.possession.attacker, now)
          : { kind: 'settle' };
      const prevX = a.x;
      const prevZ = a.z;
      // Moving arms are the keeper's (a held save keeps them); everyone else has the art's own.
      if (frame.kind !== 'keeper' && !(frame.kind === 'hold' && a.proc === 'keeper')) a.pose.body.arms = undefined;
      if (frame.kind === 'tackle') {
        // Posed by runTackle.
      } else if (frame.kind === 'hold') {
        if (a.proc === 'none') a.proc = 'hold';
      } else if (frame.kind === 'keeper') {
        this.applyKeeper(a, frame);
      } else if (frame.kind === 'move') {
        this.applyMove(a, frame, dt, now, blendIn);
      } else {
        this.settle(a, spots, input.possession.attacker, dt, now, splitFit !== null);
        this.applyMood(a, input.moods?.[side] ?? null, spots.keeper && side !== input.possession.attacker, now);
      }
      a.speed = Math.hypot(a.x - prevX, a.z - prevZ) / dt;
      this.easeLegs(a, now);
      if (this.stuck[side] && !a.pose.wear && !(this.cutMade && active)) a.pose.wear = this.stuck[side];
      // (In a bin he may well be under the grass: the bin hides it.)
      if (!a.pose.inside) groundCutout(a.pose, a.proc === 'tackle' && tackle !== null && side !== tackle.runner, this.screenTilt(a.pose, camera, aspect));
    }

    // Ball.
    const ballFrame: BallFrame = active
      ? active.ball(t)
      : splitFit
        ? { kind: 'at', x: duel.ball.x, y: BALL_R, z: duel.ball.z, glide: true }
        : input.mode === 'bullet'
          ? this.bulletBall(spots, now)
          : input.mode === 'sky'
            ? // The overlay's two balls fly instead: the match ball drops out of sight under the pitch.
              { kind: 'at', x: duel.ball.x, y: -3, z: duel.ball.z }
            : { kind: 'settle' };
    this.updateBall(ballFrame, input.possession.attacker, dt);

    // Zone light, camera (the nets follow the ball themselves).
    const litSide = active ? active.lit(t) : input.possession.attacker;
    this.lit = { column: columnAt(this.ball.x), side: litSide };
    this.scriptFx = script?.fx ? script.fx(t) : NO_FX;
    const hit = this.scriptFx.hit;
    const saver = hit?.gloves && this.actors[hit.gloves];
    if (hit && saver) {
      // The burst stays where the gloves were when they met the ball.
      if (hit.age < 0.05 || !this.gloveHit) this.gloveHit = saver.catchPoint.clone();
      this.scriptFx = { ...this.scriptFx, hit: { ...hit, x: this.gloveHit.x, y: this.gloveHit.y, z: this.gloveHit.z } };
    } else this.gloveHit = null;
    this.spots = input.mode === 'outcome' && input.from ? duelSpots(input.from) : duel;
    // In goal while a shot is coming (and through the save); the gloves come off once the result has played out.
    this.keeper = active
      ? input.from && input.from.zone === 'opponent' ? otherZoneSide(input.from.attacker) : null
      : input.mode !== 'outcome' && duel.keeper ? otherZoneSide(input.possession.attacker) : null;
    this.rush = THREE.MathUtils.damp(this.rush, this.scriptFx.rush, 6, dt);
    const framed = both && !active && input.mode !== 'outcome' ? this.bothCam() : null;
    if (this.crowdShot !== this.wasCrowdShot) {
      this.wasCrowdShot = this.crowdShot;
      if (!input.replay) this.swingUntil = now + 1.1;
    }
    const hint =
      // The full-time replay never cuts away to the stand: the shot it is showing would be off screen.
      // (Nor from a celebration that is a scene of its own.)
      (this.crowdShot && !input.replay && !this.cutMade ? this.crowdCam(aspect, split > 0) : null) ??
      (input.replay ? active?.replayCam?.(t, aspect) : null) ??
      active?.cam?.(t) ??
      (input.mode === 'sky' ? this.skyCam(duel) : null) ??
      splitFit?.cam ??
      framed ??
      (input.mode === 'bullet' && !active ? this.bulletCam(spots) : null);
    const shot = hint ?? this.defaultCam();
    // (A shot that says where it looks keeps its own framing: a celebration's scene, the net, the stand.)
    const scored = this.atGround && !input.replay && input.outcome?.kind === 'goal' && active !== null && t > GROUND_GOAL.after && !this.cutMade && !shot.from && shot.lookY === undefined;
    this.updateCamera(camera, aspect, dt, scored ? { ...shot, fov: GROUND_GOAL.fov, lookY: GROUND_GOAL.lookY } : shot, input.mode === 'bullet' && !active && !splitFit ? now - this.bulletStart : 0);

    const moving = Object.values(this.actors).some((a) => a.speed > 0.05 || a.recover !== null) || this.ballVel.lengthSq() > 0.01;
    this.wantFps = input.mode !== 'idle' || active || moving || this.crowdShot || !this.camSettled || now < this.busyUntil ? 60 : 30;
  }

  /** A goal takes off whatever its scorer had been left wearing; his own Dark Art may leave something on the other. */
  private stick(input: DirectorInput) {
    if (input.mode !== 'outcome' || input.outcome?.kind !== 'goal' || input.replay) return;
    const { scorer } = input.outcome;
    this.stuck[scorer] = undefined;
    const art = DARK_ARTS[input.celebrations?.[scorer] ?? ''];
    if (art?.sticks) this.pending = { side: otherZoneSide(scorer), wear: art.sticks };
  }

  /* ── players ── */

  private cut(spots: DuelSpots, attacker: ZoneSide, now: number) {
    this.needsCut = false;
    for (const a of Object.values(this.actors)) {
      const role = a.side === attacker ? 'attacker' : 'defender';
      const spot = spots[role];
      a.x = spot.x;
      a.z = spot.z;
      a.yaw = spot.yaw;
      a.proc = 'none';
      a.recover = null;
      const f = idleFrame(spots, role);
      // A cut starts clean: nothing carries over from the pose he was in (pose() would bounce him up from it).
      a.clip = f.clip;
      a.easeFrom = null;
      this.pose(a, f.clip, now + a.phase, now);
    }
    this.feetOf(this.actors[attacker], this.ball);
    this.ballPrev.copy(this.ball);
    this.ballVel.set(0, 0, 0);
    this.ballLoose = false;
    this.snapCamera = true;
  }

  /** The cut-out's lean as drawn: the angle on screen of its up direction (clockwise from vertical). */
  private screenTilt(p: CutoutPose, camera: THREE.Camera, aspect: number): number {
    _v.set(p.x, p.y, p.z).project(camera);
    _v2.set(p.x + p.up.x, p.y + p.up.y, p.z + p.up.z).project(camera);
    const dx = (_v2.x - _v.x) * aspect;
    const dy = _v2.y - _v.y;
    return dx === 0 && dy === 0 ? 0 : Math.atan2(dx, dy);
  }

  /** From now, ease the legs over from the ones last shown (a clip switch, a dive or tackle starting or ending). */
  private startEase(a: Actor, now: number) {
    if (!a.shown) return;
    a.easeFrom = { ...a.shown };
    a.easeAt = now;
  }

  /** Applies a running ease (startEase) to the legs about to be shown. */
  private easeLegs(a: Actor, now: number) {
    const body = a.pose.body;
    if (a.easeFrom) {
      const k = smooth((now - a.easeAt) / POSE_EASE_S);
      if (k >= 1) a.easeFrom = null;
      else mixPose(a.easeFrom, body, k, body);
    }
    a.shown = { ...body };
  }

  /** Pose the cut-out from a clip, bouncing back up if it was down. */
  private pose(a: Actor, clip: string, time: number, now: number) {
    if (clipFamily(clip) !== clipFamily(a.clip)) {
      this.startEase(a, now);
      // Cut off while down or in the air (a slip, a smother): up from there, not snapped upright.
      if (a.clip in MOVES && !a.recover && (a.pose.up.y < 0.93 || a.pose.y > 0.06)) a.recover = { start: now, up: a.pose.up.clone(), y: a.pose.y };
    }
    a.clip = clip;
    clipPose(a.pose, clip, time, a.yaw, now, a.phase, a.speed);
    a.pose.x = a.x;
    a.pose.z = a.z;
    const r = a.recover;
    if (r) {
      const k = Math.min(1, (now - r.start) / 0.6);
      const e = elastic(k);
      _v.copy(r.up).lerp(a.pose.up, e).normalize();
      a.pose.up.copy(_v);
      a.pose.y = THREE.MathUtils.lerp(r.y, a.pose.y, Math.min(1, e));
      if (k >= 1) a.recover = null;
    }
    if (a.pose.hands !== undefined) a.catchPoint.set(a.pose.x, a.pose.y, a.pose.z).addScaledVector(a.pose.up, CUTOUT_H * CUTOUT_BASE * a.pose.hands);
  }

  /** Leave a scripted pose (dive, tackle, hold): bounce back up from it. */
  private exitProc(a: Actor, now: number) {
    if (a.proc === 'none') return;
    this.startEase(a, now);
    a.recover = { start: now, up: a.pose.up.clone(), y: a.pose.y };
    a.pose.blur = 0;
    a.proc = 'none';
  }

  private applyMove(a: Actor, f: MoveFrame, dt: number, now: number, blendIn: number | null) {
    let x = f.x;
    let z = f.z;
    let yaw = f.yaw;
    if (f.alignKick) {
      // Stand behind the ball, so the swinging boot meets it at the contact frame.
      const y = yaw ?? a.yaw;
      x = f.alignKick.x - Math.sin(y) * 0.65;
      z = f.alignKick.z - Math.cos(y) * 0.65 - 0.3;
    }
    if (f.glide) {
      const k = 1 - Math.exp(-5 * dt);
      x = lerp(a.x, x, k);
      z = lerp(a.z, z, k);
      if (yaw !== undefined) yaw = angleLerp(a.yaw, yaw, k);
    } else if (blendIn !== null && a.capture) {
      x = lerp(a.capture.x, x, blendIn);
      z = lerp(a.capture.z, z, blendIn);
      if (yaw !== undefined) yaw = angleLerp(a.capture.yaw, yaw, blendIn);
    }
    const dx = x - a.x;
    const dz = z - a.z;
    const moved = Math.hypot(dx, dz);
    if (yaw === undefined) yaw = moved > 0.004 ? angleDamp(a.yaw, Math.atan2(dx, dz), 12, dt) : a.yaw;
    this.exitProc(a, now);
    a.x = x;
    a.z = z;
    a.yaw = yaw;
    a.speed = moved / dt;
    if (f.clip === 'run') {
      a.runClock += dt * strideRate(moved / dt, false);
      this.pose(a, 'run', a.runClock, now);
    } else {
      this.pose(a, f.clip, f.time ?? now + a.phase, now);
    }
    // A celebration's clip brings its own arms.
    if (f.arms) a.pose.body.arms = f.arms;
    if (f.spin) a.pose.spin = f.spin;
    if (f.act) {
      f.act(a.pose, now);
      a.x = a.pose.x;
      a.z = a.pose.z;
    }
  }

  /**
   * Keeper: set, gloves out at the waist; spring and stretch, both gloves thrown past the head at the ball (or into the
   * wrong corner), the body angled so the gloves arrive where the ball is; then down onto his side on the grass — a
   * catch pulled into the chest, a parry or a beaten dive still stretched out.
   */
  private applyKeeper(a: Actor, f: KeeperFrame) {
    if (a.proc !== 'keeper') this.startEase(a, this.lastNow);
    a.proc = 'keeper';
    a.recover = null;
    a.x = f.x;
    a.z = f.z;
    a.yaw = f.yaw;
    const p = a.pose;
    const cos = Math.cos(f.yaw);
    const sin = Math.sin(f.yaw);
    // The target in world space (keeper-local x across the goal, y up, 0.42 out of it; rig units).
    const lx = f.target[0] * PLAYER_SCALE;
    const ly = f.target[1] * PLAYER_SCALE;
    const lz = 0.42 * PLAYER_SCALE;
    const tx = f.x + lx * cos + lz * sin;
    const tz = f.z - lx * sin + lz * cos;
    const reach = smooth((f.time - 0.5) / (KEEPER_CONTACT_S - 0.5));
    const after = f.time - KEEPER_CONTACT_S;
    const fall = smooth((after - 0.02) / 0.42);
    const rise = smooth((after - KEEPER_DOWN_S) / 0.5);
    const caught = f.style === 'catch';
    const gather = caught ? smooth(after / 0.3) : 0;
    const load = Math.sin(Math.PI * smooth((f.time - 0.15) / 0.4)) * (1 - reach);
    if (Math.abs(Math.sin(f.yaw)) > 0.2) p.face = Math.sin(f.yaw) > 0 ? 1 : -1;

    // The figure is flat: it leans across the screen, to the side the ball is on (leaning towards or away from the
    // camera would stand it on its head). Tilted at least ~55° (lower balls flatter), so the gloves (KEEPER_REACH of
    // the figure up its axis) are at the ball's height at contact, feet off the ground when the ball is high.
    const dx = tx - f.x;
    const dz = tz - f.z;
    const side = dx * this.camRight.x + dz * this.camRight.z >= 0 ? 1 : -1;
    const len = CUTOUT_H * CUTOUT_BASE * KEEPER_REACH;
    const tilt = THREE.MathUtils.clamp(Math.acos(THREE.MathUtils.clamp(ly / len, -1, 1)), 0.95, 1.4);
    const by = Math.max(0, ly - len * Math.cos(tilt));
    // In flight towards the ball on an arc; after contact down to the grass, lying on his side (lifted by half the
    // body's thickness, so it lies on the pitch, not through it); after a beat, back up on his feet.
    const flight = smooth(reach);
    const angle = (tilt * reach + (LYING - tilt) * fall) * (1 - rise);
    p.x = lerp(f.x, tx, 0.45 * flight);
    p.z = lerp(f.z, tz, 0.45 * flight);
    p.y = lerp(by * flight + Math.sin(Math.PI * reach) * 0.35, 0, fall) + BODY_HALF * Math.sin(angle) * fall;
    lean(p, this.camRight.x * side, this.camRight.z * side, angle);
    p.sy = 1;
    p.sx = 1;
    // Crouched, pushing off, then both legs stretched out behind; standing again as he gets up.
    // The set stance sinks (planted) before the spring, then hands over to the dive without a pop.
    const set = keeperSetPose(f.time, a.phase, load);
    const dive = reach > 0 ? mixPose(set, divePose(reach), smooth(reach / 0.35)) : set;
    Object.assign(p.body, rise > 0 ? mixPose(dive, STAND, rise) : dive);
    // The arms: from the art's own (thumbs up) to the set gloves, thrown up past the head, a catch gathered in (and
    // kept to the chest once up); otherwise back to the art's own arms once he's up.
    // (Out wide first, so the gloves don't sweep across his face on the way down from the thumbs-up.)
    const ready = f.time < 0.15 ? mixArms(ARMS_REST, KEEPER_ARMS_WIDE, smooth(f.time / 0.15)) : mixArms(KEEPER_ARMS_WIDE, KEEPER_ARMS_SET, smooth((f.time - 0.15) / 0.2));
    // Thrown up and out to the sides, then together past the head (not up across his face).
    const thrown = reach < 0.35 ? mixArms(ready, KEEPER_ARMS_FLARE, smooth(reach / 0.35)) : mixArms(KEEPER_ARMS_FLARE, KEEPER_ARMS_UP, smooth((reach - 0.35) / 0.45));
    if (caught) p.body.arms = gather > 0 ? mixArms(thrown, KEEPER_ARMS_HOLD, gather) : thrown;
    else p.body.arms = rise >= 1 ? undefined : mixArms(thrown, ARMS_REST, rise);
    p.spin = 0;
    p.blur = reach * (1 - reach) * 1.6;
    // The ball sits between the gloves: past the head at full stretch, at the chest once gathered.
    a.catchPoint.set(p.x, p.y, p.z).addScaledVector(p.up, CUTOUT_H * CUTOUT_BASE * p.sy * lerp(KEEPER_REACH, KEEPER_CHEST, gather));
  }

  /** The slide tackle: the defender dashes in low, the runner tips over backwards. */
  private runTackle(spec: TackleSpec, elapsed: number) {
    const runner = this.actors[spec.runner];
    const defender = this.actors[otherZoneSide(spec.runner)];
    const d = spec.theta === 0 ? 1 : -1;
    const at = (c: { x: number; z: number }) => ({ x: spec.origin.x + d * c.x, z: spec.origin.z + d * c.z });
    const r0 = at(spec.canon.runner);
    const d0 = at(spec.canon.defender);
    const e = Math.min(elapsed, 1.1);
    if (runner.proc !== 'tackle') this.startEase(runner, this.lastNow);
    if (defender.proc !== 'tackle') this.startEase(defender, this.lastNow);
    runner.proc = 'tackle';
    defender.proc = 'tackle';
    runner.recover = null;
    defender.recover = null;

    // Defender: a quick low slide into the runner's feet, then up on one knee.
    const dash = 1 - (1 - smooth(e / TACKLE_CONTACT)) ** 2;
    const dp = defender.pose;
    defender.x = lerp(d0.x, r0.x + d * 0.35, dash);
    // Slides in on the camera side of the runner, so the slide reads in front of the fall.
    defender.z = lerp(d0.z, r0.z + 0.9, dash);
    dp.x = defender.x;
    dp.z = defender.z;
    dp.y = 0;
    dp.face = d > 0 ? -1 : 1;
    const rise = smooth((e - 0.6) / 0.4);
    // Down on the grass, leaning back, the leading leg shot out at the ball; then up again.
    // Leaning back tips the whole figure, so the leading leg is brought down by the same angle: it runs along the
    // grass at the ball, not up in the air.
    const sliding = dash * (1 - rise);
    lean(dp, d, 0, 0.7 * sliding);
    Object.assign(dp.body, slidePose(sliding));
    dp.body.hipR -= 40 * sliding;
    dp.body.hipL -= 40 * sliding;
    dp.body.bodyY = 210 * dash * (1 - rise);
    dp.sy = 1;
    dp.sx = 1;
    dp.spin = 0;
    dp.blur = dash * (1 - smooth((e - TACKLE_CONTACT) / 0.2)) * 0.9;

    // Runner: his legs are taken from under him as the ball goes: he pitches forward over the slide (a hop, the legs
    // whipped up behind), lands on his front, skids on a little with one bounce, and stays down until the script ends.
    const fall = smooth((e - TACKLE_CONTACT) / 0.42);
    const rp = runner.pose;
    runner.x = r0.x + d * (0.25 * smooth(e / TACKLE_CONTACT) + 1.1 * fall);
    runner.z = r0.z;
    rp.x = runner.x;
    rp.z = runner.z;
    rp.face = d > 0 ? 1 : -1;
    const down = e - TACKLE_CONTACT - 0.42;
    const bounce = down > 0 ? Math.abs(Math.sin(down * 10)) * Math.exp(-down * 7) : 0;
    rp.y = 0.32 * Math.sin(Math.PI * Math.min(1, fall * 1.05)) + 0.12 * bounce;
    lean(rp, d, 0, 1.42 * fall - 0.1 * bounce);
    // Before the contact still running; then swept: the legs fly up behind him and stay there as he lies.
    const swept = { hipL: -38, kneeL: 72, ankleL: -20, hipR: -14, kneeR: 44, ankleR: -10, lean: 4, bodyX: 0, bodyY: 0 };
    Object.assign(rp.body, mixPose(runPose(e * 1.6, 0.8), swept, smooth((e - TACKLE_CONTACT + 0.03) / 0.22)));
    rp.sy = 1;
    rp.sx = 1;
    rp.spin = 0;
    rp.blur = 0;
  }

  private feetOf(a: Actor, out: THREE.Vector3): THREE.Vector3 {
    const running = a.speed > 1.2;
    const reach = running ? 0.95 + 0.18 * Math.sin(a.runClock * 7.6) : 0.9;
    return out.set(a.x + Math.sin(a.yaw) * reach, BALL_R, a.z + Math.cos(a.yaw) * reach + 0.3);
  }

  /** Jog to the duel spot (or, as the new attacker, to a loose ball first), then hold the duel stance. */
  /** @param hurry sprint (the step card is coming in: get out from behind it). */
  private settle(a: Actor, spots: DuelSpots, attacker: ZoneSide, dt: number, now: number, hurry = false) {
    const role = a.side === attacker ? 'attacker' : 'defender';
    const idle = idleFrame(spots, role);
    let tx = idle.x;
    let tz = idle.z;
    const chasing = role === 'attacker' && this.ballLoose;
    if (chasing) {
      _v.set(this.ball.x - a.x, 0, this.ball.z - a.z);
      const len = _v.length();
      if (len > 0.01) _v.multiplyScalar(1 / len);
      tx = this.ball.x - _v.x * 0.9;
      tz = this.ball.z - _v.z * 0.9;
    }
    const dx = tx - a.x;
    const dz = tz - a.z;
    const dist = Math.hypot(dx, dz);
    this.exitProc(a, now);
    if (dist > 0.35 || chasing) {
      const speed = hurry ? THREE.MathUtils.clamp(dist * 5, 8, 18) : THREE.MathUtils.clamp(dist * 2.4, 3.5, 10.5);
      const step = Math.min(dist, speed * dt);
      // A defender dropping back keeps facing the play and backpedals instead of turning its back.
      const heading = Math.atan2(dx, dz);
      const backpedal = role === 'defender' && !hurry && !spots.keeper && idle.yaw !== undefined && Math.cos(heading - idle.yaw) < -0.2;
      if (dist > 1e-4) {
        a.x += (dx / dist) * step;
        a.z += (dz / dist) * step;
        a.yaw = angleDamp(a.yaw, backpedal && idle.yaw !== undefined ? idle.yaw : heading, 10, dt);
      }
      a.speed = step / dt;
      a.runClock += dt * strideRate(step / dt, backpedal);
      if (step / dt > 0.8) this.pose(a, backpedal ? 'backpedal' : 'run', a.runClock, now);
      else this.pose(a, idle.clip, now + a.phase, now);
    } else {
      a.x = THREE.MathUtils.damp(a.x, tx, 6, dt);
      a.z = THREE.MathUtils.damp(a.z, tz, 6, dt);
      a.yaw = angleDamp(a.yaw, idle.yaw ?? a.yaw, 6, dt);
      this.pose(a, idle.clip as string, now + a.phase, now);
    }
  }

  /** An open question on his face, so to speak: over the stance `settle` gave him, once he has got to his spot. */
  private applyMood(a: Actor, mood: PlayerMood | null, keeper: boolean, now: number) {
    const standing = a.speed < 0.8 && !a.recover;
    const m = moodPose(a.mood, standing ? mood : null, now, this.calm);
    // (A keeper's gloves stay where they are: he is set for the shot.)
    if (m.arms && !keeper) a.pose.body.arms = m.arms;
    a.pose.y += m.hop;
    if (m.sway) lean(a.pose, this.camRight.x, this.camRight.z, m.sway);
  }

  /** Number tiebreak: frozen mid-challenge, shoulder to shoulder (a shot: the shooter over the ball, keeper set). */
  private bulletFrame(side: ZoneSide, spots: DuelSpots, attacker: ZoneSide, now: number): ActorFrame {
    const drift = (now - this.bulletStart) * 0.015;
    const d = spots.dir;
    if (spots.keeper) {
      if (side === attacker) return { kind: 'move', x: spots.attacker.x, z: spots.attacker.z, yaw: spots.attacker.yaw, clip: 'strike_power', time: 0.45 + drift, loop: false, blend: 0, glide: true };
      return { kind: 'move', x: spots.defender.x, z: spots.defender.z, yaw: spots.defender.yaw, clip: 'keeper_idle', time: 0.9 + drift, loop: false, blend: 0, glide: true };
    }
    const bx = spots.ball.x;
    const bz = spots.ball.z;
    if (side === attacker) return { kind: 'move', x: bx - d * 0.9, z: bz + 0.9, yaw: yawToward(d, -0.18), clip: 'dribble', time: 0.12 + drift, loop: false, blend: 0, glide: true };
    return { kind: 'move', x: bx + d * 0.2, z: bz - 0.9, yaw: yawToward(d, 0.3), clip: 'dribble', time: 0.3 + drift, loop: false, blend: 0, glide: true };
  }

  /**
   * Desktop steps: the duel spots pulled apart so that, from a square-on camera that fits a figure's height, each player
   * stands clear of the card (`split` of the half-width from the centre), one each side, facing each other.
   */
  private splitFit(spots: DuelSpots, split: number, aspect: number): { spots: DuelSpots; cam: CamHint } {
    const tanV = Math.tan(THREE.MathUtils.degToRad(BASE_FOV) / 2);
    const tanH = tanV * aspect;
    // Far enough back for a figure's height, and for both figures to fit between the card and the screen edges: at
    // `dist` the half-width spans dist·tanH, the card reaches split of it, each figure needs its width plus the gap.
    const fitHeight = SPLIT_HALF_HEIGHT / tanV;
    const fitWidth = (2 * SPLIT_FIGURE_HALF + SPLIT_CLEAR) / (tanH * Math.max(SPLIT_MIN_ROOM, SPLIT_EDGE - split));
    const dist = Math.max(fitHeight, fitWidth);
    const half = dist * tanH * split + SPLIT_FIGURE_HALF + SPLIT_CLEAR;
    const cx = (spots.attacker.x + spots.defender.x) / 2;
    const dir = Math.sign(spots.defender.x - spots.attacker.x) || spots.dir;
    const z = 0.2;
    return {
      spots: {
        ...spots,
        attacker: { x: cx - dir * half, z, yaw: yawToward(dir, 0.15) },
        defender: { x: cx + dir * half, z, yaw: yawToward(-dir, 0.15) },
      },
      cam: { focus: { x: cx, z }, span: half * 2, from: { x: cx, y: SPLIT_LOOK_Y + 0.25, z: z + dist }, lookY: SPLIT_LOOK_Y },
    };
  }

  /**
   * Sky shot: you on the left, them on the right (as in the HUD), side by side facing the camera; a power stance, then
   * both strike at SKY_KICK_AT and follow through.
   */
  private skyFrame(side: ZoneSide, spots: DuelSpots, now: number): ActorFrame {
    const t = now - this.skyStart;
    const cx = spots.ball.x;
    const x = side === 'player' ? cx - SKY_GAP : cx + SKY_GAP;
    const yaw = side === 'player' ? 0.5 : -0.5;
    // strikePose meets the ball 0.45 s (STRIKE_RATE) into the strike.
    const strikeAt = SKY_KICK_AT - 0.45;
    if (t < strikeAt) return { kind: 'move', x, z: SKY_Z, yaw, clip: 'stance_power', time: t, loop: false, blend: 0.1, glide: true };
    if (t < strikeAt + 1.3) return { kind: 'move', x, z: SKY_Z, yaw, clip: 'strike', time: (t - strikeAt) * STRIKE_RATE, loop: false, blend: 0.06, glide: true };
    return { kind: 'move', x, z: SKY_Z, yaw, clip: 'outfield_idle', loop: true, blend: 0.2, glide: true };
  }

  /** Sky shot: square on and low, so the players stand at the foot of the open area and the sky fills the rest. */
  private skyCam(spots: DuelSpots): CamHint {
    return { focus: { x: spots.ball.x, z: SKY_Z }, span: SKY_GAP * 2 + 3.2 };
  }

  private bulletBall(spots: DuelSpots, now: number): BallFrame {
    const d = spots.dir;
    if (spots.keeper) return { kind: 'at', x: spots.ball.x, y: BALL_R, z: spots.ball.z, glide: true };
    return { kind: 'at', x: spots.ball.x + d * 0.4, y: 0.55 + Math.sin((now - this.bulletStart) * 0.6) * 0.03, z: spots.ball.z + 0.9, glide: true };
  }

  private bulletCam(spots: DuelSpots): CamHint {
    if (spots.keeper) return { focus: { x: (spots.attacker.x + spots.defender.x) / 2, z: 0.4 }, span: Math.abs(spots.defender.x - spots.attacker.x) + 1, orbit: -spots.dir * 0.35 };
    // Swing round in front of the pair so both faces show.
    return { focus: { x: spots.ball.x, z: spots.ball.z }, span: 4.4, orbit: spots.dir * 0.6 };
  }

  /* ── ball ── */

  private updateBall(frame: BallFrame, owner: ZoneSide, dt: number) {
    this.ballPrev.copy(this.ball);
    let kind = frame.kind;
    if (kind === 'loose') this.ballLoose = true;
    if (kind === 'settle') kind = this.ballLoose ? 'loose' : 'feet';
    if (kind === 'feet') {
      this.ballLoose = false;
      const side = frame.kind === 'feet' ? frame.side : owner;
      const a = this.actors[side];
      if (a) {
        this.feetOf(a, _v2);
        const k = 1 - Math.exp(-16 * dt);
        this.ball.x = lerp(this.ball.x, _v2.x, k);
        this.ball.z = lerp(this.ball.z, _v2.z, k);
        if (this.ball.y > BALL_R + 0.02) {
          this.ballVel.y -= GRAVITY * dt;
          this.ball.y = Math.max(BALL_R, this.ball.y + this.ballVel.y * dt);
        } else this.ball.y = BALL_R;
      }
    } else if (frame.kind === 'at') {
      this.ballLoose = false;
      if (frame.glide) {
        const k = 1 - Math.exp(-10 * dt);
        this.ball.set(lerp(this.ball.x, frame.x, k), lerp(this.ball.y, frame.y, k), lerp(this.ball.z, frame.z, k));
      } else this.ball.set(frame.x, frame.y, frame.z);
      const hands = frame.touch && this.actors[frame.touch.side];
      if (hands) this.ball.lerp(hands.catchPoint, frame.touch!.k);
    } else if (frame.kind === 'catch') {
      this.ballLoose = false;
      const a = this.actors[frame.side];
      // Into the gloves over a few frames (the flat figure's hands can be off the ball's line in depth).
      if (a) this.ball.lerp(a.catchPoint, 1 - Math.exp(-30 * dt));
    } else {
      // Loose: free physics from the last frame's velocity.
      this.ballVel.y -= GRAVITY * dt;
      this.ball.addScaledVector(this.ballVel, dt);
      if (this.ball.y < BALL_R) {
        this.ball.y = BALL_R;
        this.ballVel.y = this.ballVel.y < -0.8 ? -this.ballVel.y * 0.42 : 0;
      }
      const grip = Math.exp(-dt * (this.ball.y <= BALL_R + 0.01 ? 1.8 : 0.15));
      this.ballVel.x *= grip;
      this.ballVel.z *= grip;
      this.ball.x = THREE.MathUtils.clamp(this.ball.x, -GOAL_X + 0.5, GOAL_X - 0.5);
      this.ball.z = THREE.MathUtils.clamp(this.ball.z, -PITCH_HALF_W + 1, PITCH_HALF_W - 1);
      const taker = this.actors[owner];
      if (frame.kind === 'settle' && taker && Math.hypot(taker.x - this.ball.x, taker.z - this.ball.z) < 1.05 && this.ball.y < 0.6) this.ballLoose = false;
      if (this.ballMesh) this.roll();
      return;
    }
    // Keep a velocity estimate so a ball that turns loose carries on naturally.
    if (frame.kind !== 'feet' && !(frame.kind === 'settle')) this.ballVel.subVectors(this.ball, this.ballPrev).multiplyScalar(1 / dt);
    else if (this.ball.y <= BALL_R) this.ballVel.set(0, 0, 0);
    if (this.ballMesh) this.roll();
  }

  private roll() {
    const mesh = this.ballMesh!;
    mesh.position.copy(this.ball);
    const dx = this.ball.x - this.ballPrev.x;
    const dz = this.ball.z - this.ballPrev.z;
    const dist = Math.hypot(dx, dz);
    if (dist > 1e-5 && dist < 5) {
      _v.set(dz, 0, -dx).normalize();
      mesh.rotateOnWorldAxis(_v, dist / BALL_R);
    }
  }

  ballPosition(): THREE.Vector3 {
    return this.ball;
  }

  /* ── camera ── */

  /** Both players whole, centred between them (the ball wherever it is): a shot's keeper included. */
  private bothCam(): CamHint {
    const a = this.actors.player;
    const b = this.actors.opponent;
    const mx = ((a?.x ?? 0) + (b?.x ?? 0)) / 2;
    const mz = ((a?.z ?? 0) + (b?.z ?? 0)) / 2;
    const span = Math.max(5.5, Math.hypot((a?.x ?? 0) - (b?.x ?? 0), (a?.z ?? 0) - (b?.z ?? 0)) + 3.4);
    // Both whole even when one is up by the goal (a keeper, a far attack): further out than the play camera goes.
    return { focus: { x: mx, z: mz * 0.6 }, span: Math.min(span, 24) };
  }

  setCrowdShot(on: boolean) {
    this.crowdShot = on;
  }

  /** A real-looking ground to show: the camera rests lower, so the stands rise behind the players. */
  private atGround = false;
  setGround(on: boolean) {
    this.atGround = on;
  }
  /** The far stand is what the camera looks at now. */
  showsStadium(): boolean {
    return this.crowdShot;
  }

  /**
   * The far stand, wide, from over the near touchline: as much of its width as the screen takes. `overCard`: desktop's
   * step card floats mid-screen, so the stand is framed in the band above it.
   */
  private crowdCam(aspect: number, overCard: boolean): CamHint {
    const tanV = Math.tan(THREE.MathUtils.degToRad(BASE_FOV) / 2);
    const standZ = -PITCH_HALF_W - 12;
    const standY = 4.5;
    const camY = 7.5;
    // Inside the bowl (the near stand is left out of the match): beyond it the exterior's structure would block the view.
    const dist = THREE.MathUtils.clamp(31 / Math.max(tanV * aspect, 0.05), 30, 44);
    // Over the card: look this far below the stand, so it sits in the top third of the open area.
    const pitch = Math.atan2(standY - camY, dist) - (overCard ? Math.atan(tanV * 0.5) : 0);
    return { focus: { x: 0, z: standZ }, span: 60, from: { x: 0, y: camY, z: standZ + dist }, lookY: camY + Math.tan(pitch) * dist };
  }

  private defaultCam(): CamHint {
    // Ground positions, not the animated pelvis: idle loops must not keep the camera (and the frame rate) busy.
    const a = this.actors.player;
    const b = this.actors.opponent;
    const ax = a?.x ?? 0;
    const az = a?.z ?? 0;
    const bx = b?.x ?? 0;
    const bz = b?.z ?? 0;
    const mx = (ax + bx) / 2;
    const mz = (az + bz) / 2;
    const span = Math.max(5.5, Math.hypot(ax - bx, az - bz) + 1.6, Math.hypot(this.ball.x - mx, this.ball.z - mz) * 2 + 1.5);
    return { focus: { x: mx * 0.5 + this.ball.x * 0.5, z: (mz * 0.5 + this.ball.z * 0.5) * 0.6 }, span: Math.min(span, 16) };
  }

  private updateCamera(camera: THREE.PerspectiveCamera, aspect: number, dt: number, hint: CamHint, orbitTime: number) {
    const tanV = Math.tan(THREE.MathUtils.degToRad(BASE_FOV) / 2);
    const tanH = tanV * aspect;
    // Camera rush (sprints, breaks): widen the lens a touch and chase harder.
    const wantFov = hint.fov ?? BASE_FOV + 11 * this.rush;
    const fov = this.snapCamera ? wantFov : THREE.MathUtils.damp(camera.fov, wantFov, 9, dt);
    if (Math.abs(camera.fov - fov) > 0.01) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    const fx = hint.focus.x;
    const fz = hint.focus.z;
    this.focus.set(fx, 0, fz);
    // Full-body figures (≈3.3 tall) plus room over the heads for nameplates, marks and card icons.
    const fit = Math.max((hint.span / 2 + 1.4) / tanH, (hint.half ?? 3.3) / tanV, 8);
    let px: number;
    let py: number;
    let pz: number;
    let lx = fx;
    if (hint.from) {
      px = hint.from.x;
      py = hint.from.y;
      pz = hint.from.z;
    } else if (hint.orbit !== undefined) {
      const r = Math.min(fit, 24) * 0.92;
      const angle = hint.orbit + 0.5 * Math.sin(orbitTime * 0.3);
      px = fx + Math.sin(angle) * r;
      pz = fz + Math.cos(angle) * r;
      py = 1.4 + r * 0.22;
    } else {
      const k = THREE.MathUtils.clamp((Math.abs(fx) - 6) / 14, 0, 1);
      const dist = Math.min(fit, 30) * (1 - 0.12 * k);
      const side = Math.sign(fx) || 1;
      px = fx - side * k * dist * 0.36;
      // (A celebration's scene is framed the same wherever it is played.)
      py = 0.9 + dist * (this.atGround && !this.cutMade ? GROUND_REST.climb : 0.38);
      pz = fz + dist * (1 - 0.1 * k);
      lx = fx + side * k * 1.2;
    }
    const target = _v.set(px, py, pz);
    const look = _v2.set(lx, hint.lookY ?? (this.atGround && !hint.from && hint.orbit === undefined ? GROUND_REST.lookY : 1.75), fz);
    if (this.snapCamera) {
      this.camPos.copy(target);
      this.camLook.copy(look);
      this.snapCamera = false;
    } else {
      // The desktop card-between-the-players framing swings in quickly, with the card fading in.
      const swing = this.lastNow < this.swingUntil;
      const kp = 1 - Math.exp(-(this.splitting || swing ? 7 : hint.orbit !== undefined ? 2 : 2.6 + 3 * this.rush) * dt);
      const kl = 1 - Math.exp(-(this.splitting || swing ? 7 : 3.4) * dt);
      this.camPos.lerp(target, kp);
      this.camLook.lerp(look, kl);
    }
    this.camSettled = this.camPos.distanceToSquared(target) < 0.0025 && this.camLook.distanceToSquared(look) < 0.0025;
    camera.position.copy(this.camPos);
    // The woodwork (or a fierce block) jolts the picture for a moment.
    const hit = this.scriptFx.hit;
    if (hit && !this.calm) {
      const jolt = (hit.hard ? 0.16 : 0.07) * Math.exp(-9 * hit.age);
      camera.position.y += jolt * Math.sin(hit.age * 70);
      camera.position.x += jolt * 0.6 * Math.sin(hit.age * 53);
    }
    camera.lookAt(this.camLook);
  }
}
