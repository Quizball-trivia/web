/**
 * Beating a man, and the ball breaking to nobody, told many ways: the dribbles beyond the director's own swerve and the
 * loose balls beyond its ricochet. The attacker always reaches the next duel's spot with the ball; the defender is
 * always left behind and runs back.
 */

import { otherZoneSide, type Possession } from './zoneMatch.rules';
import { STEP_OVER_S } from './zoneMatch3d.clips';
import { BALL_R, duelSpots, yawToward, zoneIndex } from './zoneMatch3d.layout';
import { bump, easeInOut, fx, lerp, seg, smooth, type ActorFrame, type BallFrame, type Script } from './zoneMatch3d.script';

/** Beyond the director's swerve round him. */
export const DRIBBLES = ['nutmeg', 'stepover', 'roulette', 'knock', 'rainbow', 'inside', 'feint'] as const;
export type DribbleStyle = (typeof DRIBBLES)[number];
/** Beyond the director's ricochet between the two. */
export const LOOSE_BALLS = ['fifty', 'heavy'] as const;
export type LooseBallStyle = (typeof LOOSE_BALLS)[number];

export function dribble(from: Possession, next: Possession, style: DribbleStyle): Script {
  const A = from.attacker;
  const s0 = duelSpots(from);
  const s1 = duelSpots(next);
  const d = s0.dir;
  const steps = Math.max(1, zoneIndex(next.zone) - zoneIndex(from.zone));
  const def = s0.defender;
  /** Seconds he plays with the ball in front of his man before going. */
  const hold = style === 'stepover' ? 1.5 * STEP_OVER_S : 0;
  const front = { x: s0.attacker.x + d * 0.45, z: s0.attacker.z };
  const runEnd = hold + (style === 'stepover' ? 1.0 : 1.2) + 0.75 * steps;
  // How far out he goes round him, towards the camera (+) or away from it, by where he is on the way.
  const swerve = (x: number) => {
    const u = d * (x - def.x);
    switch (style) {
      case 'stepover': return 1.9 * bump(u, 0, 2.6);
      case 'nutmeg': return 1.9 * bump(u, 0.2, 2.4);
      case 'roulette': return 1.5 * bump(u, -0.2, 2.8);
      case 'knock': return 2.1 * bump(u, 0.4, 3.2);
      case 'rainbow': return 1.7 * bump(u, 0.2, 2.6);
      case 'inside': return -2.0 * bump(u, 0.3, 3.0);
      // One way, then cut back the other.
      case 'feint': return 1.5 * bump(u, -2.2, 0.9) - 2.0 * bump(u, 0.5, 2.0);
    }
  };
  const start = style === 'stepover' ? front : { x: s0.attacker.x, z: s0.attacker.z };
  const attackerAt = (t: number) => {
    if (t < hold) {
      const k = smooth(t / 0.3);
      return { x: lerp(s0.attacker.x, front.x, k), z: lerp(s0.attacker.z, front.z, k) };
    }
    const k = easeInOut(seg(t, hold, runEnd));
    const x = lerp(start.x, s1.attacker.x, k);
    return { x, z: lerp(start.z, s1.attacker.z, k) + swerve(x) };
  };
  /** When the attacker is level with a spot this far past the defender. */
  const passAt = (past: number) => {
    let t = hold;
    while (t < runEnd && d * (attackerAt(t).x - def.x) < past) t += 1 / 120;
    return t;
  };
  /** He bites the wrong way: towards the camera (+) or away. */
  const bite = style === 'inside' ? 1.4 : style === 'feint' ? 1.8 : style === 'stepover' || style === 'roulette' ? -1.4 : -0.5;
  const biteAt = Math.max(0.25, passAt(-2.1) - 0.1);
  const beaten = passAt(0.4);
  const spot = { x: def.x - d * 0.4, z: def.z + bite };
  const chase = Math.hypot(s1.defender.x - spot.x, s1.defender.z - spot.z);
  const chaseEnd = Math.min(3.3, Math.max(runEnd + 0.3, beaten + 0.35 + chase / 12));

  // The ball leaving his feet: through the legs, past one side, or over the top.
  const leave = style === 'rainbow' ? passAt(-2.5) : passAt(-2.0);
  const meet = style === 'knock' ? passAt(3.4) : passAt(2.4);
  const off = { x: attackerAt(leave).x + d * 0.85, z: attackerAt(leave).z + 0.3 };
  const on = { x: attackerAt(meet).x + d * 0.95, z: attackerAt(meet).z + 0.3 };
  const spinFrom = passAt(-1.9);
  const spinTo = passAt(0.7);

  return {
    kind: `advance-${style}`,
    end: Math.max(runEnd, chaseEnd) + 0.02,
    actor(side, t): ActorFrame {
      if (side === A) {
        if (t < hold) {
          const over = t - 0.2;
          return { kind: 'move', ...attackerAt(t), yaw: yawToward(d, 0), clip: over > 0 ? 'stepover' : 'run', ...(over > 0 ? { time: over } : {}) };
        }
        if (t < runEnd) {
          const spin = style === 'roulette' ? Math.PI * 2 * smooth(seg(t, spinFrom, spinTo)) : 0;
          return { kind: 'move', ...attackerAt(t), clip: 'run', ...(spin > 0 && spin < Math.PI * 2 ? { spin } : {}) };
        }
        return { kind: 'settle' };
      }
      const a = attackerAt(t);
      const facing = yawToward(a.x - def.x, a.z - def.z);
      if (t < biteAt) {
        // Swaying with the step-overs.
        const sway = t < hold ? 0.35 * Math.sin((t / STEP_OVER_S) * Math.PI) : 0;
        return { kind: 'move', x: def.x, z: def.z + sway, yaw: facing, clip: 'jockey', time: t * 1.5 };
      }
      if (t < beaten) {
        const k = smooth(seg(t, biteAt, beaten));
        return { kind: 'move', x: lerp(def.x, spot.x, k), z: lerp(def.z, spot.z, k), yaw: yawToward(-d, 0), clip: style === 'feint' ? 'stumble' : 'jockey', time: style === 'feint' ? 0.4 * k : 0.63 + 0.4 * k, loop: false };
      }
      if (t < beaten + 0.3) return { kind: 'move', ...spot, yaw: yawToward(style === 'nutmeg' ? -d : d, 0), clip: style === 'nutmeg' ? 'groan' : 'jockey', time: t - beaten };
      if (t < chaseEnd) {
        const k = easeInOut(seg(t, beaten + 0.3, chaseEnd));
        return { kind: 'move', x: lerp(spot.x, s1.defender.x, k), z: lerp(spot.z, s1.defender.z, k), clip: 'run' };
      }
      return { kind: 'settle' };
    },
    ball(t): BallFrame {
      if (t < hold) return { kind: 'at', x: front.x + d * 0.85, y: BALL_R, z: front.z + 0.15, glide: true };
      if (style === 'roulette' && t > spinFrom && t < spinTo) {
        // Dragged round with him under the sole.
        const a = attackerAt(t);
        const turn = 2 * Math.PI * smooth(seg(t, spinFrom, spinTo));
        return { kind: 'at', x: a.x + d * 0.75 * Math.cos(turn), y: BALL_R, z: a.z + 0.3 + 0.6 * Math.sin(turn), glide: t < spinFrom + 0.08 };
      }
      if ((style === 'nutmeg' || style === 'knock' || style === 'rainbow') && t > leave && t < meet) {
        const u = seg(t, leave, meet);
        const x = lerp(off.x, on.x, u);
        const height = style === 'rainbow' ? 4 * 3.6 * u * (1 - u) : 0;
        // Through him, round his far side, or straight over his head.
        const wide = style === 'knock' ? -1.9 : 0;
        const through = style === 'nutmeg' ? bump(d * (x - def.x), 0, 1.3) : style === 'knock' ? bump(d * (x - def.x), 0.3, 1.8) : 0;
        const line = lerp(off.z, on.z, u);
        return { kind: 'at', x, y: BALL_R + height, z: lerp(line, def.z + bite * 0.5 + wide, through) };
      }
      return { kind: 'feet', side: A };
    },
    lit: () => A,
    cam: (t) => (t > hold + 0.3 && t < runEnd ? { focus: attackerAt(t + 0.25), span: 7.5 } : null),
    fx: (t) => fx({ ballTrail: (style === 'nutmeg' || style === 'knock' || style === 'rainbow') && t > leave && t < meet + 0.1 ? 'white' : null }),
  };
}

/** Both wrong in open play: neither gets it cleanly and the ball runs free. */
export function looseBall(from: Possession, style: LooseBallStyle): Script {
  const A = from.attacker;
  const D = otherZoneSide(A);
  const s0 = duelSpots(from);
  const d = s0.dir;
  const mid = { x: (s0.attacker.x + s0.defender.x) / 2, z: (s0.attacker.z + s0.defender.z) / 2 };
  if (style === 'fifty') {
    // A fifty-fifty: both go through it at once and it spins straight up.
    const hit = 0.7;
    const down = 1.85;
    const stand = (side: 'A' | 'D') => ({ x: mid.x + (side === 'A' ? -d : d) * 0.85, z: mid.z + 0.15 });
    const land = { x: mid.x - d * 0.8, z: mid.z - 3.0 };
    return {
      kind: 'loose-fifty',
      end: 2.3,
      actor(side, t): ActorFrame {
        const mine = side === A;
        const from_ = mine ? s0.attacker : s0.defender;
        const to = stand(mine ? 'A' : 'D');
        const yaw = yawToward(mine ? d : -d, 0);
        if (t < hit - 0.4) {
          const k = easeInOut(t / (hit - 0.4));
          return { kind: 'move', x: lerp(from_.x, to.x, k), z: lerp(from_.z, to.z, k), yaw, clip: 'run' };
        }
        if (t < hit + 0.3) return { kind: 'move', ...to, yaw, clip: 'strike', time: 0.8 + (t - hit) * (0.8 / 0.45), loop: false, blend: 0.08 };
        // Both bounced back off it, looking up.
        if (t < down) {
          const k = smooth(seg(t, hit + 0.3, hit + 0.75));
          return { kind: 'move', x: to.x + (mine ? -d : d) * 0.7 * k, z: to.z, yaw: yawToward(land.x - to.x, land.z - to.z), clip: 'outfield_idle', time: t };
        }
        return { kind: 'settle' };
      },
      ball(t): BallFrame {
        if (t < 0.3) return { kind: 'feet', side: A };
        if (t < hit) {
          const k = seg(t, 0.3, hit);
          return { kind: 'at', x: lerp(s0.ball.x, mid.x, k), y: BALL_R, z: lerp(s0.ball.z, mid.z, k), glide: true };
        }
        if (t >= down) return { kind: 'loose' };
        const u = seg(t, hit, down);
        return { kind: 'at', x: lerp(mid.x, land.x, u), y: BALL_R + 4 * 3.4 * u * (1 - u), z: lerp(mid.z, land.z, u) };
      },
      lit: (t) => (t < hit ? A : D),
      fx: (t) => fx({ hit: t >= hit && t < hit + 0.6 ? { x: mid.x, y: 0.4, z: mid.z, age: t - hit, hard: false } : null }),
    };
  }
  // A heavy touch: he goes down as he turns, and the ball rolls on for either of them.
  const go = 0.15;
  const roll = { x: s0.defender.x + d * 1.2, z: s0.defender.z - 3.4 };
  return {
    kind: 'loose-heavy',
    end: 2.3,
    actor(side, t): ActorFrame {
      if (side === A) return t < 2.3 ? { kind: 'move', x: s0.attacker.x + d * 0.9 * smooth(seg(t, 0, 0.6)), z: s0.attacker.z, yaw: yawToward(d, 0), clip: 'slip', time: t - go, loop: false } : { kind: 'settle' };
      if (t < 1.1) return { kind: 'move', x: s0.defender.x, z: s0.defender.z, yaw: s0.defender.yaw, clip: 'jockey', time: t * 1.5 };
      return { kind: 'settle' };
    },
    ball(t): BallFrame {
      const kicked = go + 0.45;
      if (t < kicked) return { kind: 'at', x: s0.ball.x + d * 0.4 * seg(t, 0, kicked), y: BALL_R, z: s0.ball.z, glide: t < 0.2 };
      if (t >= 1.6) return { kind: 'loose' };
      const u = 1 - (1 - seg(t, kicked, 1.75)) ** 2;
      return { kind: 'at', x: lerp(s0.ball.x + d * 0.4, roll.x, u), y: BALL_R, z: lerp(s0.ball.z, roll.z, u) };
    },
    lit: (t) => (t < 0.9 ? A : D),
  };
}
