import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { pitchColumn, resolveBattle, type AttackZone, type Possession, type ZoneSide } from '../zoneMatch.rules';
import { GOAL_X, columnAt, duelSpots } from '../zoneMatch3d.layout';
import { GOAL_OUTCOME_MS, OUTCOME_MS, REASON_MS, SHOOTOUT_KICK_MS, SHOT_OUTCOME_MS, STOLEN_GOAL_OUTCOME_MS } from '../zoneMatch.machine';
import { CELEBRATIONS, DRIBBLE_STYLES, DuelDirector, GOAL_STYLES, LOOSE_STYLES, SHOT_S, SAVE_STYLES, TACKLE_STYLES, buildScript, realTime, turn } from '../zoneMatch3d.director';
import { BOX_MISSES } from '../zoneMatch3d.shots';
import { NO_CARDS } from '../zoneMatch3d.fx';
import { scriptTime } from '../zoneMatch3d.script';
import { TRACK_W } from '@/features/stadium/stadium3d.layout';

const SIDES: ZoneSide[] = ['player', 'opponent'];
const ZONES: AttackZone[] = ['own', 'centre', 'opponent'];
const ALL: Possession[] = SIDES.flatMap((attacker) => ZONES.map((zone) => ({ attacker, zone })));

describe('duelSpots', () => {
  it('puts the ball in the same zone column as the 2D ball strip', () => {
    for (const p of ALL) expect(columnAt(duelSpots(p).ball.x)).toBe(pitchColumn(p));
  });

  it('sends the defender into goal as the keeper only for a shot', () => {
    for (const p of ALL) {
      const s = duelSpots(p);
      expect(s.keeper).toBe(p.zone === 'opponent');
      if (s.keeper) expect(Math.abs(s.defender.x)).toBeGreaterThan(GOAL_X - 1);
    }
  });
});

describe('outcome variety', () => {
  const centre: Possession = { attacker: 'player', zone: 'centre' };
  const onGoal: Possession = { attacker: 'player', zone: 'opponent' };

  /** What else is on the pitch through a script (a team-mate, a trail). */
  const effects = (script: ReturnType<typeof buildScript>, until: number) => Array.from({ length: Math.floor(until / 0.1) }, (_, i) => JSON.stringify(script.fx?.(i * 0.1) ?? null)).join('|');

  it('wins the ball many different ways, each ending settled with the ball off the runner', () => {
    const outcome = resolveBattle(centre, 'opponent');
    const scripts = TACKLE_STYLES.map((_, seed) => buildScript(centre, outcome, seed));
    expect(new Set(scripts.map((script) => `${script.kind}|${effects(script, 3)}`)).size).toBe(TACKLE_STYLES.length);
    for (const script of scripts) {
      expect(script.actor('player', script.end + 0.01).kind).toBe('settle');
      expect(script.actor('opponent', script.end + 0.01).kind).toBe('settle');
      expect(script.ball(script.end + 0.01).kind).toMatch(/loose|settle/);
    }
  });

  /** Where the ball is through a script, as one comparable line. */
  const trace = (script: ReturnType<typeof buildScript>, until: number) =>
    Array.from({ length: Math.floor(until / 0.1) }, (_, i) => {
      const b = script.ball(i * 0.1);
      return b.kind === 'at' ? `${b.x.toFixed(1)},${b.y.toFixed(1)},${b.z.toFixed(1)}` : b.kind;
    }).join('|');
  const variants = (from: Possession, winner: ZoneSide | null, n: number, penalty = false) =>
    Array.from({ length: n }, (_, seed) => buildScript(from, resolveBattle(from, winner), seed, NO_CARDS, undefined, penalty));

  it('tells every result many ways, no two alike', () => {
    for (const from of [onGoal, { attacker: 'opponent', zone: 'opponent' } as Possession]) {
      const keeper: ZoneSide = from.attacker === 'player' ? 'opponent' : 'player';
      for (const [winner, n] of [[from.attacker, GOAL_STYLES.length], [keeper, SAVE_STYLES.length], [null, BOX_MISSES.length]] as const) {
        expect(new Set(variants(from, winner, n).map((script) => trace(script, 2.4) + effects(script, 2.4))).size).toBe(n);
      }
    }
    const runs = DRIBBLE_STYLES.map((_, seed) => {
      const script = buildScript(centre, resolveBattle(centre, 'player'), seed);
      return Array.from({ length: 30 }, (_, i) => JSON.stringify(script.actor('player', i * 0.1))).join() + trace(script, 3) + effects(script, 3);
    });
    expect(new Set(runs).size).toBe(DRIBBLE_STYLES.length);
    expect(new Set(variants(centre, null, LOOSE_STYLES.length).map((s) => trace(s, 2))).size).toBe(LOOSE_STYLES.length);
    expect(GOAL_STYLES.length).toBeGreaterThanOrEqual(12);
    expect(new Set(CELEBRATIONS).size).toBeGreaterThanOrEqual(10);
  });

  it('takes every way once before any comes again, in another order each time and each match', () => {
    const picks = (from: number, n: number) => Array.from({ length: n }, (_, i) => turn(GOAL_STYLES, from + i));
    const n = GOAL_STYLES.length;
    for (let round = 0; round < 60; round += 1) {
      expect(new Set(picks(round * n, n)).size).toBe(n);
      expect(turn(GOAL_STYLES, (round + 1) * n)).not.toBe(turn(GOAL_STYLES, (round + 1) * n - 1));
    }
    expect(new Set(Array.from({ length: 60 }, (_, round) => picks(round * n, n).join())).size).toBeGreaterThan(55);
    expect(new Set(Array.from({ length: 1000 }, (_, salt) => turn(DRIBBLE_STYLES, salt))).size).toBe(DRIBBLE_STYLES.length);
    // Both players of a match have its number: the same pick on both screens.
    expect(picks(417, 9)).toEqual(picks(417, 9));
  });

  it('a goal crosses the line inside the frame, a save or a miss never does', () => {
    for (const attacker of SIDES) {
      const from: Possession = { attacker, zone: 'opponent' };
      const dir = attacker === 'player' ? 1 : -1;
      const keeper: ZoneSide = attacker === 'player' ? 'opponent' : 'player';
      const crossesInside = (script: ReturnType<typeof buildScript>) => {
        let wasOver: boolean | null = null;
        for (let t = 0; t < 3; t += 1 / 120) {
          const b = script.ball(t);
          // (Below the pitch: a ball that is out of play, put away.)
          const over = b.kind === 'at' && b.y > 0 ? b.x * dir > GOAL_X + 0.17 : null;
          // Either way: a new ball doesn't come back through the net.
          if (b.kind === 'at' && over !== null && wasOver !== null && over !== wasOver && Math.abs(b.z) < 4.25 && b.y < 3.2) return true;
          wasOver = over;
        }
        return false;
      };
      variants(from, attacker, GOAL_STYLES.length).forEach((s) => expect(crossesInside(s)).toBe(true));
      variants(from, keeper, SAVE_STYLES.length).forEach((s) => expect(crossesInside(s)).toBe(false));
      variants(from, null, BOX_MISSES.length).forEach((s) => expect(crossesInside(s)).toBe(false));
    }
  });

  it('a saved or missed ball never jumps, on a slow screen or a fast one: a new one comes in only once it is gone', () => {
    for (const attacker of SIDES) {
      const from: Possession = { attacker, zone: 'opponent' };
      const keeper: ZoneSide = attacker === 'player' ? 'opponent' : 'player';
      const scripts = [false, true].flatMap((penalty) => [...variants(from, keeper, SAVE_STYLES.length, penalty), ...variants(from, null, BOX_MISSES.length, penalty)]);
      for (const script of scripts) {
        // As played: so many frames a second, the first one landing anywhere in its frame.
        for (const fps of [30, 60]) for (const offset of [0, 0.25, 0.5, 0.75]) {
          let last: { x: number; y: number; z: number } | null = null;
          for (let i = 0; i < 3 * fps; i += 1) {
            const b = script.ball(scriptTime(script, (i + offset) / fps));
            // (Below the pitch: put away.)
            const now = b.kind === 'at' && b.y > 0 ? { x: b.x, y: b.y, z: b.z } : null;
            if (last && now) expect(Math.hypot(now.x - last.x, now.y - last.y, now.z - last.z) * fps, `${script.kind}, frame ${i} at ${fps} a second`).toBeLessThan(60);
            last = now;
          }
        }
      }
    }
  });

  it('a ball that goes out clears the boards, drops out of sight behind them and is thrown back over them', () => {
    const R = 0.17;
    // The LED boards behind the goals as Stadium3D builds them: 1.1 in from the edge of the track, leaning back 0.14,
    // a 0.24 deep backing 0.2 taller than the 0.95 face.
    const face = TRACK_W.hx - 1.1;
    const LEAN = 0.14;
    const toBoard = (x: number, y: number) => {
      const out = x - face;
      const up = y - 0.5;
      // Along the board and through it (the pitch side is 0).
      const along = up * Math.cos(LEAN) + out * Math.sin(LEAN);
      const through = out * Math.cos(LEAN) - up * Math.sin(LEAN);
      return Math.hypot(Math.max(0, Math.abs(along - 0.02) - 0.575), Math.max(0, Math.abs(through - 0.13) - 0.13));
    };
    for (const attacker of SIDES) for (const penalty of [false, true]) {
      const from: Possession = { attacker, zone: 'opponent' };
      const keeper: ZoneSide = attacker === 'player' ? 'opponent' : 'player';
      const away = new Set<string>();
      for (const script of [...variants(from, keeper, SAVE_STYLES.length, penalty), ...variants(from, null, BOX_MISSES.length, penalty)]) {
        let last: { x: number; y: number } | null = null;
        for (let t = 0; t < script.end; t += 1 / 480) {
          const b = script.ball(t);
          if (b.kind !== 'at') { last = null; continue; }
          const now = { x: Math.abs(b.x), y: b.y };
          if (now.y > 0) expect(toBoard(now.x, now.y), `${script.kind} against the boards at ${t.toFixed(2)}`).toBeGreaterThan(R);
          // Put away, or brought back: beyond the boards.
          if (last && now.y > 0 !== last.y > 0) {
            away.add(script.kind);
            expect((now.y > 0 ? now : last).x, `${script.kind} at ${t.toFixed(2)}`).toBeGreaterThan(face + 0.5);
          }
          last = now;
        }
      }
      expect([...away].sort()).toEqual(['shot-over', 'shot-roundPost', 'shot-tipOver', 'shot-wide']);
    }
  });

  it('a saved or missed ball never goes through the posts, the bar or the net', () => {
    const POST = { z: 4.25, top: 3.2, r: 0.07 };
    const touches = new Set<string>();
    const beyond = (v: number, lo: number, hi: number) => Math.max(0, lo - v, v - hi);
    for (const attacker of SIDES) for (const penalty of [false, true]) {
      const from: Possession = { attacker, zone: 'opponent' };
      const keeper: ZoneSide = attacker === 'player' ? 'opponent' : 'player';
      for (const script of [...variants(from, keeper, SAVE_STYLES.length, penalty), ...variants(from, null, BOX_MISSES.length, penalty)]) {
        for (let t = 0; t < script.end; t += 1 / 480) {
          const b = script.ball(t);
          if (b.kind !== 'at' || b.y < 0) continue;
          const x = Math.abs(b.x);
          const z = Math.abs(b.z);
          const at = `${script.kind}${penalty ? ' (penalty)' : ''} at ${t.toFixed(2)}`;
          // A ball off the woodwork touches it: a hair of give.
          if (Math.hypot(x - GOAL_X, z - POST.z, beyond(b.y, 0, POST.top)) < 0.17 + POST.r - 0.01) touches.add(`post, ${at}`);
          if (Math.hypot(x - GOAL_X, b.y - POST.top, beyond(z, 0, POST.z)) < 0.17 + POST.r - 0.01) touches.add(`bar, ${at}`);
          if (Math.hypot(beyond(x, GOAL_X + 0.1, GOAL_X + 1.8), beyond(z, 0, POST.z), beyond(b.y, 0, POST.top)) < 0.17) touches.add(`net, ${at}`);
        }
      }
    }
    expect([...touches]).toEqual([]);
  });

  it('as it is played, no save or miss jerks the ball about, and one tipped onto the post gets there', () => {
    /** The ball in the scene itself (gloves and feet included), frame by frame. */
    const played = (from: Possession, winner: ZoneSide | null, seed: number, penalty: boolean, fps: number) => {
      const director = new DuelDirector();
      const camera = new THREE.PerspectiveCamera(36, 16 / 9, 0.1, 500);
      const outcome = resolveBattle(from, winner);
      const input = { mode: 'idle' as const, possession: from, from: null, outcome: null, key: 'before', seed, cards: NO_CARDS, penalty };
      let now = 100;
      for (; now < 101; now += 1 / fps) director.update(input, now, 1 / fps, camera, 16 / 9);
      return Array.from({ length: Math.floor(1.9 * fps) }, (_, i) => {
        director.update({ ...input, mode: 'outcome', possession: outcome.next, from, outcome, key: 'outcome' }, now + i / fps, 1 / fps, camera, 16 / 9);
        return director.ballPosition().clone();
      });
    };
    for (const attacker of SIDES) {
      const from: Possession = { attacker, zone: 'opponent' };
      const dir = attacker === 'player' ? 1 : -1;
      const keeper: ZoneSide = attacker === 'player' ? 'opponent' : 'player';
      for (const penalty of [false, true]) for (const [winner, n] of [[keeper, SAVE_STYLES.length], [null, BOX_MISSES.length]] as const) for (let seed = 0; seed < n; seed += 1) {
        const { kind } = buildScript(from, resolveBattle(from, winner), seed, NO_CARDS, undefined, penalty);
        for (const fps of [30, 60]) {
          const balls = played(from, winner, seed, penalty, fps);
          balls.slice(1).forEach((b, i) => {
            if (b.y > 0 && balls[i].y > 0) expect(b.distanceTo(balls[i]) * fps, `${kind}, frame ${i + 1} at ${fps} a second`).toBeLessThan(60);
          });
          // On its way to him: never backwards.
          if (kind === 'shot-smother') balls.slice(1, Math.floor(0.8 * fps)).forEach((b, i) => expect((b.x - balls[i].x) * dir, `${kind}, frame ${i + 1} at ${fps} a second`).toBeGreaterThan(-0.12));
        }
        if (kind === 'shot-tipPost') {
          const near = Math.min(...played(from, winner, seed, penalty, 480).filter((b) => b.y < 3.2).map((b) => Math.hypot(b.x - dir * GOAL_X, b.z + 4.25)));
          expect(near).toBeLessThan(0.3);
        }
      }
    }
  });

  it('plays out inside the time each result has, penalties without the moves a penalty can’t have', () => {
    for (let seed = 0; seed < 40; seed += 1) {
      for (const from of [onGoal, centre]) {
        for (const winner of ['player', 'opponent', null] as const) {
          const script = buildScript(from, resolveBattle(from, winner), seed);
          // Short, with a beat to read the result; a goal leaves time to celebrate.
          if (script.beats) expect(realTime(script, script.beats.celebrate) + 2).toBeLessThan((GOAL_OUTCOME_MS + REASON_MS) / 1000);
          else {
            const shot = from.zone === 'opponent';
            if (shot) expect(realTime(script, script.end)).toBeLessThanOrEqual(SHOT_S + 0.001);
            expect(realTime(script, script.end) * 1000).toBeLessThan((shot ? SHOT_OUTCOME_MS : OUTCOME_MS) + REASON_MS - 300);
          }
        }
      }
      for (const winner of ['player', 'opponent', null] as const) {
        const kick = buildScript(onGoal, resolveBattle(onGoal, winner), seed, NO_CARDS, undefined, true);
        expect(kick.kind).not.toBe('shot-smother');
        // Struck from the spot, at once or after a shimmy.
        const b = kick.ball(0.5);
        if (b.kind === 'at') expect(Math.abs(b.x)).toBeCloseTo(Math.abs(duelSpots(onGoal).ball.x), 0);
        else expect(b.kind).toBe('at');
        if (Number.isFinite(kick.end)) expect(realTime(kick, kick.end) * 1000).toBeLessThan(SHOOTOUT_KICK_MS);
      }
    }
    const own: Possession = { attacker: 'player', zone: 'own' };
    const stolen = buildScript(own, resolveBattle(own, 'opponent', { cleanSteal: true, defenderSteps: 1 }), 0);
    expect(realTime(stolen, stolen.beats!.celebrate) + 2).toBeLessThan((STOLEN_GOAL_OUTCOME_MS + REASON_MS) / 1000);
  });
});

describe('outcome scripts', () => {
  const winners: (ZoneSide | null)[] = ['player', 'opponent', null];

  it('builds a script for every result from every spot, ending in the settle phase (or holding on a goal)', () => {
    for (const from of ALL) {
      for (const winner of winners) {
        const outcome = resolveBattle(from, winner);
        const script = buildScript(from, outcome, 1);
        expect(script.end).toBeGreaterThan(1);
        if (outcome.kind === 'goal') {
          expect(script.end).toBe(Infinity);
          continue;
        }
        expect(script.actor(from.attacker, script.end + 0.01).kind).toBe('settle');
        expect(script.actor(outcome.next.attacker, script.end + 0.01).kind).toBe('settle');
      }
    }
  });

  it('dribbles the attacker into the next zone on an advance, two zones on a skip', () => {
    for (const from of ALL.filter((p) => p.zone !== 'opponent')) {
      for (const steps of [1, 2]) {
        const outcome = resolveBattle(from, from.attacker, { attackerSteps: steps });
        if (outcome.kind !== 'advance') continue;
        const script = buildScript(from, outcome, 1);
        let last = script.actor(from.attacker, 0);
        for (let t = 0; t < script.end; t += 0.05) {
          const frame = script.actor(from.attacker, t);
          if (frame.kind !== 'move') break;
          last = frame;
        }
        expect(last.kind).toBe('move');
        if (last.kind === 'move') expect(columnAt(last.x)).toBe(pitchColumn(outcome.next));
      }
    }
  });
});

describe('steals in 3D', () => {
  it('runs a clean steal on into the next zone, and a tiebreak handover not at all', () => {
    const from: Possession = { attacker: 'player', zone: 'centre' };
    const clean = resolveBattle(from, 'opponent', { cleanSteal: true });
    const spot = resolveBattle(from, 'opponent');
    expect(columnAt(duelSpots(clean.next).ball.x)).toBe(0);
    expect(columnAt(duelSpots(spot.next).ball.x)).toBe(1);
  });
});
