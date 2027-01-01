/**
 * A shot from the box, told many ways: the goals, the saves and the misses beyond the director's own four finishes and
 * its diving catch. Each is a plan — how the shooter gets to the ball, the ball's path as timed points, what the keeper
 * does — that `boxShot` turns into a script. The result is never in doubt here: the plan is picked from the result.
 */

import * as THREE from 'three';
import { otherZoneSide, type Possession, type ZoneSide } from './zoneMatch.rules';
import { KEEPER_CONTACT } from './zoneMatch3d.clips';
import { BALL_R, GOAL_X, KEEPER_U, PITCH_HALF_W, PLAYER_SCALE, duelSpots, yawToward } from './zoneMatch3d.layout';
import {
  KEEPER_CONTACT_S,
  NET_WATCH,
  REPLAY_NET_WATCH,
  STRIKE_CONTACT,
  STRIKE_RATE,
  celebrationClip,
  easeInOut,
  fx,
  intoTheNet,
  lerp,
  netCam,
  seg,
  smooth,
  type ActorFrame,
  type BallFrame,
  type Celebrations,
  type Script,
} from './zoneMatch3d.script';

/** Goals beyond the director's drive, low finish, curler and chip. */
export const BOX_GOALS = ['near', 'postIn', 'panenka', 'volley', 'fingertip', 'barIn', 'dummy', 'round', 'knuckle'] as const;
/** Ways to stop a shot, beyond the diving catch. */
export const BOX_SAVES = ['tipOver', 'feet', 'roundPost', 'claim', 'smother', 'beat', 'tipPost', 'scorpion'] as const;
/** Ways to miss: the frame of the goal, or nothing at all. */
export const BOX_MISSES = ['post', 'over', 'bar', 'wide', 'acrossGoal', 'slip'] as const;
export type BoxShotStyle = (typeof BOX_GOALS)[number] | (typeof BOX_SAVES)[number] | (typeof BOX_MISSES)[number];
/** Moves a penalty can't have: the ball is on the spot, and nobody goes round anybody. */
const OPEN_PLAY_ONLY: readonly string[] = ['round', 'smother', 'volley'];
export const forPenalty = <T extends string>(styles: readonly T[]): T[] => styles.filter((s) => !OPEN_PLAY_ONLY.includes(s));

/** The goal's frame (ZoneMatchGoal3D): half its width, the bar, and how far the ball's centre stays off either. */
const POST = 4.25;
const BAR = 3.2;
const OFF_FRAME = 0.24;

/** The ball reaches (x, y, z) at `t`, `arc` above the straight line there and `bend` out to the side on the way. */
interface BallKey {
  t: number;
  x: number;
  y: number;
  z: number;
  arc?: number;
  bend?: number;
  /** A shot dipping and swerving about its line. */
  wobble?: number;
  /** Slowing down on the way (a rolling ball). */
  slow?: boolean;
}

interface Plan {
  /** When the boot meets the ball. */
  contact: number;
  /** Where he strikes it from (the duel's spot unless he moves first). */
  kick?: { x: number; z: number };
  /** The path from the boot on. */
  path: BallKey[];
  /** When it hits the frame of the goal or the keeper's gloves (a burst there), with `hard` for the woodwork;
   * `gloves`: a diving hand, whose place on the screen only the drawn figure knows. */
  hits?: { t: number; hard: boolean; gloves?: boolean }[];
  /** The ball before the strike, where it isn't just standing on its spot. */
  before?(t: number): BallFrame | null;
  /** The shooter before his strike. */
  runUp?(t: number): ActorFrame | null;
  /** The shooter after it, on a goal he goes to celebrate anyway. */
  after?(t: number): ActorFrame | null;
  keeper(t: number): ActorFrame;
  /** What the ball does after the path: the net takes it, the keeper has it, it runs on, or it is out of play. */
  then: 'net' | 'held' | 'loose' | 'out';
  end?: number;
}

function along(out: THREE.Vector3, from: THREE.Vector3, contact: number, path: BallKey[], t: number): THREE.Vector3 {
  let a: { t: number; x: number; y: number; z: number } = { t: contact, x: from.x, y: from.y, z: from.z };
  for (const b of path) {
    if (t <= b.t || b === path[path.length - 1]) {
      const u = seg(t, a.t, b.t);
      const k = b.slow ? 1 - (1 - u) ** 2 : u;
      const hump = 4 * u * (1 - u);
      const shake = b.wobble ? b.wobble * Math.sin(u * Math.PI * 3) * hump : 0;
      return out.set(lerp(a.x, b.x, k), lerp(a.y, b.y, k) + (b.arc ?? 0) * hump + shake * 0.5, lerp(a.z, b.z, k) + (b.bend ?? 0) * hump + shake);
    }
    a = b;
  }
  return out.copy(from);
}

/** A ball out of play is gone behind the goal; a new one comes in for the restart. */
const OUT_HIDE_S = 0.95;
const NEW_BALL_S = 0.75;
/** Down behind the ad boards at the end of the ground: where a ball leaves the picture and is thrown back from. */
const BEHIND_BOARDS = { x: GOAL_X + 4.2, y: 0.3, z: -13 };

function plan(style: BoxShotStyle, from: Possession): Plan {
  const s0 = duelSpots(from);
  const d = s0.dir;
  const ball = { x: s0.ball.x, z: s0.ball.z };
  const C = 0.3 + STRIKE_CONTACT;
  const home = s0.defender;
  const keeperX = d * KEEPER_U;
  /** Where his gloves are in a dive at this height and width. */
  const gloves = (y: number, z: number) => ({ x: keeperX - d * 0.42 * PLAYER_SCALE, y, z });
  const set = (): ActorFrame => ({ kind: 'move', x: home.x, z: home.z, yaw: home.yaw, clip: 'keeper_idle' });
  /** The full-stretch dive, its gloves at (y, z) at `at`. */
  const dive = (y: number, z: number, at: number, how: 'catch' | 'parry' | 'tip' = 'parry') => (t: number): ActorFrame => {
    const time = t - (at - KEEPER_CONTACT_S);
    if (time < -0.05) return set();
    return { kind: 'keeper', x: home.x, z: home.z, yaw: home.yaw, time: Math.max(0, time), target: [(z * d) / PLAYER_SCALE, y / PLAYER_SCALE], style: how };
  };
  /** One of the keeper's standing moves, meeting the ball at `at`. */
  const move = (clip: string, contactS: number, at: number, z = 0) => (t: number): ActorFrame => {
    const start = at - contactS;
    if (t < start) return set();
    return { kind: 'move', x: home.x, z: lerp(home.z, z, smooth(seg(t, start - 0.2, at))), yaw: home.yaw, clip, time: t - start, loop: false };
  };
  const net = (y: number, z: number, t: number, more: Partial<BallKey> = {}): BallKey => ({ t, x: d * (GOAL_X + 1.63), y, z, ...more });
  const frame = (y: number, z: number, t: number, more: Partial<BallKey> = {}): BallKey => ({ t, x: d * (GOAL_X - OFF_FRAME), y, z, ...more });
  /** Back out on the grass, as seen from the goal line: `out` units off it. */
  const spill = (out: number, z: number, t: number, arc: number): BallKey => ({ t, x: d * (GOAL_X - out), y: BALL_R, z, arc });

  switch (style) {
    /* ── goals ── */
    case 'near':
      // Hammered inside the near post while he goes the other way.
      return { contact: C, path: [net(1.5, 2.75, C + 0.46)], keeper: dive(1.9, -2.6, C + 0.42), then: 'net' };
    case 'postIn': {
      const at = C + 0.44;
      return { contact: C, path: [{ t: at, x: d * (GOAL_X + 0.02), y: 1.0, z: -(POST - OFF_FRAME) }, net(0.7, -1.3, at + 0.17)], hits: [{ t: at, hard: true }], keeper: dive(1.1, -2.7, at + 0.03), then: 'net' };
    }
    case 'barIn': {
      const at = C + 0.46;
      return { contact: C, path: [{ t: at, x: d * (GOAL_X + 0.05), y: BAR - OFF_FRAME, z: -1.4, arc: 0.3 }, { t: at + 0.17, x: d * (GOAL_X + 0.7), y: BALL_R, z: -1.6 }, net(1.2, -1.8, at + 0.36)], hits: [{ t: at, hard: true }], keeper: dive(2.4, 1.9, at), then: 'net' };
    }
    case 'panenka':
      // He goes early; it floats down the middle.
      return { contact: C, path: [net(1.1, 0, C + 1.0, { arc: 2.6 })], keeper: dive(1.3, -2.9, C + 0.3), then: 'net' };
    case 'volley': {
      const lift = 0.22;
      const contact = 1.2;
      return {
        contact,
        path: [net(2.5, -2.9, contact + 0.4)],
        before(t) {
          if (t < lift) return null;
          const u = seg(t, lift, contact);
          const hump = 4 * u * (1 - u);
          // Up in front of him and a little towards the camera: clear of his arm.
          return { kind: 'at', x: ball.x + d * (0.12 * u + 0.5 * hump), y: lerp(BALL_R, 0.62, u) + 1.9 * hump, z: ball.z + 0.45 * hump };
        },
        runUp: (t) => (t < contact - STRIKE_CONTACT ? { kind: 'move', x: 0, z: 0, yaw: yawToward(d, -0.15), clip: 'flickup', time: t, alignKick: ball, blend: 0.15 } : null),
        keeper: dive(2.2, -2.2, contact + 0.44),
        then: 'net',
      };
    }
    case 'fingertip': {
      // A hand to it, not enough of one.
      const at = C + 0.44;
      const g = gloves(1.9, -2.5);
      return { contact: C, path: [{ t: at, ...g }, net(2.5, -3.2, at + 0.22, { arc: 0.2 })], hits: [{ t: at, hard: false, gloves: true }], keeper: dive(g.y, g.z, at), then: 'net' };
    }
    case 'dummy': {
      // Shapes to shoot, the keeper goes, and it is rolled in the other side.
      const contact = 1.35;
      const strikeAt = contact - STRIKE_CONTACT;
      const wind = 0.33;
      return {
        contact,
        path: [net(0.3, 2.6, contact + 0.62)],
        runUp(t) {
          if (t < 0.2) return null;
          if (t >= strikeAt + wind) return null;
          // Wound up, held there, then through the ball.
          return { kind: 'move', x: 0, z: 0, yaw: yawToward(d, 0.12), clip: 'strike_power', time: Math.min(t - 0.2, wind) * STRIKE_RATE, loop: false, alignKick: ball, blend: 0.08 };
        },
        keeper: dive(1.2, -2.9, 1.2),
        then: 'net',
      };
    }
    case 'round': {
      // Takes it past the keeper who comes out at his feet, and rolls it into the empty net.
      const contact = 1.75;
      const kick = { x: d * 22.2, z: 2.9 };
      const meet = { x: d * 20.6, z: 0.4 };
      const strikeAt = contact - STRIKE_CONTACT;
      const runner = (t: number) => {
        const k = seg(t, 0, strikeAt);
        // Straight at him, then out round him.
        const x = lerp(s0.attacker.x, kick.x - d * 0.7, k);
        return { x, z: lerp(s0.attacker.z, kick.z - 0.3, smooth(seg(k, 0.35, 0.95))) };
      };
      return {
        contact,
        kick,
        path: [net(0.4, -0.6, contact + 0.42)],
        before: (t) => (t < strikeAt ? { kind: 'feet', side: from.attacker } : { kind: 'at', ...kick, y: BALL_R, glide: true }),
        runUp: (t) => (t < strikeAt ? { kind: 'move', ...runner(t), clip: 'run' } : null),
        keeper(t) {
          const smotherAt = 0.62;
          if (t < 0.1) return set();
          if (t < smotherAt) {
            const k = easeInOut(seg(t, 0.1, smotherAt));
            return { kind: 'move', x: lerp(home.x, meet.x + d * 1.4, k), z: lerp(home.z, meet.z, k), clip: 'run' };
          }
          return { kind: 'move', x: meet.x + d * 1.4, z: meet.z, yaw: yawToward(-d, 0), clip: 'keeper_beaten_dive', time: t - smotherAt, loop: false };
        },
        then: 'net',
      };
    }
    case 'knuckle':
      return { contact: C, path: [net(2.2, -1.9, C + 0.72, { wobble: 0.75, arc: 0.4 })], keeper: dive(1.7, 1.7, C + 0.6), then: 'net' };

    /* ── saves ── */
    case 'tipOver': {
      const at = C + 0.48;
      const g = gloves(2.75, -1.6);
      return { contact: C, path: [{ t: at, ...g, arc: 0.25 }, { t: at + 0.2, x: d * (GOAL_X + 1), y: 3.95, z: -2.1, arc: 0.2 }, { t: at + 0.65, x: d * (GOAL_X + 8), y: 2.6, z: -3.4, arc: 0.7 }], hits: [{ t: at, hard: false, gloves: true }], keeper: dive(g.y, g.z, at, 'tip'), then: 'out' };
    }
    case 'roundPost': {
      const at = C + 0.46;
      const g = gloves(0.85, -3.1);
      return { contact: C, path: [{ t: at, ...g }, { t: at + 0.22, x: d * (GOAL_X + 0.4), y: 0.6, z: -5.3 }, { t: at + 0.65, ...BEHIND_BOARDS, x: d * BEHIND_BOARDS.x, arc: 1.6 }], hits: [{ t: at, hard: false, gloves: true }], keeper: dive(g.y, g.z, at), then: 'out' };
    }
    case 'feet': {
      const at = C + 0.42;
      return { contact: C, path: [{ t: at, x: keeperX - d * 0.35, y: 0.45, z: 0.95 }, spill(5.2, 5.2, at + 0.75, 1.3)], hits: [{ t: at, hard: false }], keeper: move('keeper_spread', KEEPER_CONTACT.spread, at, 0.2), then: 'loose' };
    }
    case 'claim': {
      const at = C + 0.5;
      return { contact: C, path: [{ t: at, x: keeperX - d * 0.5, y: 1.75, z: 0.35 }], keeper: move('keeper_claim', KEEPER_CONTACT.claim, at, 0.35), then: 'held' };
    }
    case 'beat': {
      const at = C + 0.44;
      return { contact: C, path: [{ t: at, x: keeperX - d * 0.45, y: 2.95, z: 0.1 }, spill(9.5, -4.6, at + 1.05, 2.5)], hits: [{ t: at, hard: false }], keeper: move('keeper_beat', KEEPER_CONTACT.beat, at), then: 'loose' };
    }
    case 'scorpion': {
      const at = C + 0.6;
      return { contact: C, path: [{ t: at, x: keeperX - d * 0.1, y: 2.35, z: 0, arc: 0.8 }, spill(8.5, 3.6, at + 1.0, 2.0)], hits: [{ t: at, hard: false }], keeper: move('keeper_scorpion', KEEPER_CONTACT.scorpion, at), then: 'loose' };
    }
    case 'tipPost': {
      const at = C + 0.42;
      const g = gloves(1.5, -2.8);
      return { contact: C, path: [{ t: at, ...g }, frame(1.8, -POST, at + 0.13), spill(3.4, -1.2, at + 0.75, 0.9)], hits: [{ t: at, hard: false, gloves: true }, { t: at + 0.13, hard: true }], keeper: dive(g.y, g.z, at), then: 'loose' };
    }
    case 'smother': {
      // Through on goal, but the touch is heavy and the keeper is down on it.
      const contact = 0.42;
      const spot = { x: d * 20.2, z: 0.55 };
      const at = 1.12;
      const start = at - KEEPER_CONTACT.smother;
      const stand = { x: spot.x + d * 3.1, z: spot.z };
      const run = 1.02;
      const runner = (t: number) => ({ x: lerp(s0.attacker.x, spot.x - d * 1.1, easeInOut(seg(t, 0, run))), z: lerp(s0.attacker.z, spot.z, seg(t, 0, run)) });
      // The heavy touch leaves from his feet, where he is by then.
      const touch = runner(contact);
      return {
        contact,
        kick: { x: touch.x + d * 0.95, z: touch.z + 0.3 },
        path: [{ t: at, x: spot.x, y: BALL_R, z: spot.z, slow: true }],
        before: () => ({ kind: 'feet', side: from.attacker }),
        runUp: (t) => {
          if (t < run) return { kind: 'move', ...runner(t), clip: 'run' };
          const over = seg(t, run, run + 0.62);
          // Over him and away to the far side, so the save stays in view.
          const place = { x: lerp(spot.x - d * 1.1, spot.x + d * 1.4, over), z: lerp(spot.z, spot.z - 2.6, over) };
          return over < 1 ? { kind: 'move', ...place, yaw: yawToward(d, 0), clip: 'hurdle', time: t - run, loop: false } : { kind: 'move', ...place, yaw: yawToward(-d, 0), clip: 'despair', time: t - run - 0.62 };
        },
        keeper(t) {
          if (t < 0.1) return set();
          if (t < start) {
            const k = smooth(seg(t, 0.1, start));
            return { kind: 'move', x: lerp(home.x, stand.x, k), z: lerp(home.z, stand.z, k), clip: 'run' };
          }
          return { kind: 'move', ...stand, yaw: yawToward(-d, 0), clip: 'keeper_smother', time: t - start, loop: false };
        },
        then: 'held',
        end: 2.95,
      };
    }

    /* ── misses ── */
    case 'post': {
      const at = C + 0.45;
      return { contact: C, path: [frame(1.25, -POST, at), spill(8, -6.2, at + 0.85, 1.1)], hits: [{ t: at, hard: true }], keeper: dive(1.2, -2.8, at + 0.05), then: 'loose' };
    }
    case 'bar': {
      const at = C + 0.47;
      return { contact: C, path: [frame(BAR + 0.12, 0.9, at, { arc: 0.35 }), spill(7.5, 2.6, at + 1.05, 2.6)], hits: [{ t: at, hard: true }], keeper: dive(2.6, -1.4, at), then: 'loose' };
    }
    case 'acrossGoal': {
      // Off one post, right along the line and out past the other.
      const at = C + 0.45;
      return { contact: C, path: [{ t: at, x: d * (GOAL_X - 0.12), y: 0.7, z: -(POST - OFF_FRAME) }, { t: at + 0.62, x: d * (GOAL_X - 0.27), y: BALL_R, z: POST - 0.1, arc: 0.12 }, spill(2.6, 6.8, at + 1.1, 0.25)], hits: [{ t: at, hard: true }], keeper: dive(1.0, -2.5, at + 0.04), then: 'loose' };
    }
    case 'wide': {
      const at = C + 0.48;
      return { contact: C, path: [{ t: at, x: d * GOAL_X, y: 1.0, z: -6.6 }, { t: at + 0.45, ...BEHIND_BOARDS, x: d * BEHIND_BOARDS.x, arc: 1.5 }], keeper: dive(1.0, -3.2, at), then: 'out' };
    }
    case 'over': {
      const at = C + 0.5;
      return {
        contact: C,
        path: [{ t: at, x: d * GOAL_X, y: 4.7, z: 0.5 }, { t: at + 0.6, x: d * (GOAL_X + 11), y: 8.2, z: 0.9 }],
        keeper: (t) => (t < at - 0.1 ? set() : { kind: 'move', x: home.x, z: home.z, yaw: home.yaw, clip: 'outfield_idle', time: t }),
        then: 'out',
      };
    }
    case 'slip': {
      // His standing foot goes and it trickles wide of the post.
      const start = 0.3;
      return {
        contact: C,
        path: [{ t: C + 1.15, x: d * (GOAL_X - 0.4), y: BALL_R, z: 6.2, slow: true }],
        after: (t) => ({ kind: 'move', x: 0, z: 0, yaw: yawToward(d, 0.35), clip: 'slip', time: t - start, loop: false, alignKick: ball }),
        runUp: (t) => (t >= start ? { kind: 'move', x: 0, z: 0, yaw: yawToward(d, 0.35), clip: 'slip', time: t - start, loop: false, alignKick: ball } : null),
        keeper: (t) => {
          const k = smooth(seg(t, C + 0.2, C + 1.0));
          return { kind: 'move', x: home.x, z: lerp(home.z, 2.6, k), yaw: home.yaw, clip: k > 0.02 && k < 0.98 ? 'jockey' : 'keeper_idle', time: t };
        },
        then: 'loose',
        end: 2.5,
      };
    }
  }
}

/** The script of one of these shots from `from` (a shooting spot); `next`: the duel after it, whose attacker gets the ball. */
export function boxShot(from: Possession, next: Possession, style: BoxShotStyle, seed: number, own?: Celebrations): Script {
  const A: ZoneSide = from.attacker;
  const D = otherZoneSide(A);
  const s0 = duelSpots(from);
  const d = s0.dir;
  const p = plan(style, from);
  const goal = p.then === 'net';
  const kick = p.kick ?? { x: s0.ball.x, z: s0.ball.z };
  const strikeT = p.contact - STRIKE_CONTACT;
  const strikeEnd = strikeT + 0.95;
  const ball0 = new THREE.Vector3(kick.x, style === 'volley' ? 0.62 : BALL_R, kick.z);
  const last = p.path[p.path.length - 1];
  const arrival = last.t;
  const target = new THREE.Vector3(last.x, last.y, last.z);
  const before = p.path.length > 1 ? new THREE.Vector3(p.path[p.path.length - 2].x, 0, p.path[p.path.length - 2].z) : ball0;
  // The moment that decides it: the net, the keeper's touch, the woodwork, or the ball crossing the line.
  const decided = goal ? arrival : (p.hits?.[p.hits.length - 1]?.t ?? p.path[0].t);
  const aim = p.path[0];
  const shotYaw = yawToward(aim.x - kick.x, aim.z - kick.z);
  const end = goal ? Infinity : (p.end ?? 3);
  const celebrateFrom = { x: kick.x - d * 0.8, z: kick.z };
  const celebrateTo = { x: kick.x + d * (style === 'round' ? -4.5 : 1.2), z: Math.min(PITCH_HALF_W - 3, kick.z + (style === 'round' ? 0.6 : 5)) };
  // Not before the camera has left the net for him.
  const celebrateAt = Math.max(strikeEnd + 0.7, arrival + NET_WATCH);
  const celebration = celebrationClip(seed, A, own);
  const tmp = new THREE.Vector3();
  // A ball is thrown back over the boards to whoever has it next.
  const newBallAt = end - NEW_BALL_S;
  // Gone a few frames before that, however slow the screen: the old ball must never turn into the new one.
  const hidden = Math.min(arrival + OUT_HIDE_S - 0.6, newBallAt - 0.12);
  const taker = next.attacker === D ? { x: s0.defender.x - d * 0.9, z: s0.defender.z + 0.3 } : { x: s0.ball.x, z: s0.ball.z };
  const keeperIn = { x: s0.defender.x, z: s0.defender.z };

  return {
    kind: goal ? 'shot-goal' : `shot-${style}`,
    end,
    ...(goal ? { beats: { contact: p.contact, arrival, celebrate: celebrateAt } } : {}),
    ...(isSave(style) ? { savedAt: decided } : {}),
    cues: [[p.contact, 'kick'], [decided, goal ? 'goal' : isSave(style) ? 'save' : 'miss']],
    actor(side, t) {
      if (side === D) return t < end || goal ? p.keeper(t) : { kind: 'settle' };
      const run = p.runUp?.(t);
      if (run && (t < strikeEnd || !goal) && (t < p.contact || style === 'smother' || style === 'slip') && t < end) return run;
      if (t < strikeT) return { kind: 'move', x: 0, z: 0, yaw: shotYaw, clip: 'stance_power', time: t, alignKick: kick, blend: 0.15 };
      if (t < strikeEnd) return { kind: 'move', x: 0, z: 0, yaw: shotYaw, clip: 'strike_power', time: (t - strikeT) * STRIKE_RATE, loop: false, alignKick: kick, blend: 0.08 };
      if (goal) {
        if (t < celebrateAt) {
          const k = easeInOut(seg(t, strikeEnd, celebrateAt));
          return { kind: 'move', x: lerp(celebrateFrom.x, celebrateTo.x, k), z: lerp(celebrateFrom.z, celebrateTo.z, k), clip: 'run' };
        }
        return { kind: 'move', ...celebrateTo, yaw: 0, clip: celebration, time: t - celebrateAt, loop: false, blend: 0.35 };
      }
      if (t >= end) return { kind: 'settle' };
      return p.after?.(t) ?? { kind: 'move', x: 0, z: 0, yaw: shotYaw, clip: 'despair', time: t - strikeEnd, alignKick: kick };
    },
    ball(t) {
      const gloves = p.hits?.find((h) => h.gloves);
      // Off his hands before it gets to what it hits next (the post, off his fingertips).
      const free = gloves ? Math.min(0.2, 0.8 * ((p.path.find((b) => b.t > gloves.t)?.t ?? Infinity) - gloves.t)) : 0;
      const k = gloves ? smooth(seg(t, gloves.t - 0.14, gloves.t)) * (1 - smooth(seg(t, gloves.t, gloves.t + free))) : 0;
      const touch = k > 0 ? { side: D, k } : undefined;
      if (t < p.contact) return p.before?.(t) ?? { kind: 'at', x: kick.x, y: BALL_R, z: kick.z, glide: t < 0.3 };
      if (t < arrival) {
        along(tmp, ball0, p.contact, p.path, t);
        return { kind: 'at', x: tmp.x, y: Math.max(BALL_R, tmp.y), z: tmp.z, touch };
      }
      if (goal) {
        intoTheNet(tmp, before, target, t - arrival);
        return { kind: 'at', x: tmp.x, y: tmp.y, z: tmp.z, touch };
      }
      if (t >= end) return { kind: 'settle' };
      if (p.then === 'held') return { kind: 'catch', side: D };
      if (p.then === 'loose') return { kind: 'loose' };
      if (t < newBallAt) {
        // On its way out of sight, then gone.
        if (t > hidden) return { kind: 'at', x: d * (GOAL_X + 9), y: -3, z: -9 };
        const over = t - arrival;
        return { kind: 'at', x: target.x + (target.x - before.x) * over * 0.8, y: Math.max(BALL_R, target.y), z: target.z + (target.z - before.z) * over * 0.8 };
      }
      const u = seg(t, newBallAt, end - 0.05);
      // (Out in front of the goal before it comes across: clear of the post, never through the net.)
      return { kind: 'at', x: lerp(d * BEHIND_BOARDS.x, taker.x, u), y: lerp(BEHIND_BOARDS.y, BALL_R, u) + 4 * 2.1 * u * (1 - u), z: lerp(BEHIND_BOARDS.z, taker.z, u ** 2.2) };
    },
    lit: (t) => (goal || t < decided ? A : D),
    replayCam(t, aspect) {
      // Behind the shooter and off his shoulder; on a tall screen straight behind him and higher.
      if (!goal || t > arrival + REPLAY_NET_WATCH) return null;
      const x = Math.abs(kick.x) > 20 ? d * 16.5 : kick.x;
      const at = aspect < 1 ? { x: x - d * 8.5, y: 4.6, z: kick.z + 2.4 } : { x: x - d * 6.5, y: 3.1, z: kick.z + 7.5 };
      return { focus: { x: d * (GOAL_X - 1), z: target.z * 0.6 }, span: 8, from: at, lookY: aspect < 1 ? 1.1 : 1.5 };
    },
    cam(t) {
      if (goal) {
        if (t > arrival + NET_WATCH) return { focus: { x: celebrateTo.x, z: celebrateTo.z - 0.5 }, span: 5 };
        return t > Math.min(decided, p.hits?.[0]?.t ?? decided) - 0.3 ? netCam({ x: d * (GOAL_X + 1.63), z: target.z }, d) : null;
      }
      // The slip is the story: stay with him until he's down, then follow the ball trickling past the post.
      if (style === 'slip' && t > 0.3 && t < p.contact + 0.65) return { focus: { x: kick.x - d * 1.6, z: kick.z }, span: 6 };
      if (t < p.contact) return null;
      // The goal and what happens at it, then a close look at whoever it means most to: the keeper who made the save,
      // or the shooter who missed.
      if (t < decided + 0.75) return netCam({ x: d * (GOAL_X + 1), z: aim.z * 0.8 }, d);
      if (t > end - 0.35) return null;
      if (isSave(style)) return style === 'smother' ? { focus: { x: d * 21, z: 0.8 }, span: 5.5 } : { focus: { x: keeperIn.x - d * 0.6, z: keeperIn.z }, span: 6.5 };
      return { focus: { x: kick.x, z: kick.z }, span: 5 };
    },
    fx(t) {
      const hit = p.hits?.findLast((h) => t >= h.t && t < h.t + 0.6);
      if (hit) along(tmp, ball0, p.contact, p.path, hit.t);
      return fx({
        hit: hit ? { x: tmp.x, y: tmp.y, z: tmp.z, age: t - hit.t, hard: hit.hard, ...(hit.gloves ? { gloves: D } : {}) } : null,
        ballTrail: t > p.contact && t < decided + 0.2 && style !== 'slip' && style !== 'smother' ? 'white' : null,
      });
    },
  };
}

const isSave = (style: BoxShotStyle) => (BOX_SAVES as readonly string[]).includes(style);
