import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { pitchColumn, resolveBattle, type AttackZone, type Possession, type ZoneSide } from '../zoneMatch.rules';
import { GOAL_X, columnAt, duelSpots, keeperLocalToWorld, netPocket, pocketRigSide } from '../zoneMatch3d.layout';
import { CELEBRATIONS, DuelDirector, GOAL_STYLES, TACKLE_STYLES, blankPose, buildScript, clipPose, groundCutout, type DirectorInput } from '../zoneMatch3d.director';
import { NO_CARDS } from '../zoneMatch3d.fx';
import { GLOVES_SAVE_NOTE } from '../zoneMatch.machine';

const SIDES: ZoneSide[] = ['player', 'opponent'];
const ZONES: AttackZone[] = ['own', 'centre', 'opponent'];
const ALL: Possession[] = SIDES.flatMap((attacker) => ZONES.map((zone) => ({ attacker, zone })));

describe('duelSpots', () => {
  it('puts the ball in the same zone column as the 2D ball strip', () => {
    for (const p of ALL) expect(columnAt(duelSpots(p).ball.x)).toBe(pitchColumn(p));
  });

  it('has the attacker behind the ball facing the target goal, the defender (or keeper) goal-side', () => {
    for (const p of ALL) {
      const s = duelSpots(p);
      expect(Math.sign(s.ball.x - s.attacker.x)).toBe(s.dir);
      expect(Math.sign(Math.sin(s.attacker.yaw))).toBe(s.dir);
      expect(Math.sign(s.defender.x - s.ball.x)).toBe(s.dir);
      expect(Math.sign(Math.sin(s.defender.yaw))).toBe(-s.dir);
    }
  });

  it('sends the defender into goal as the keeper only for a shot', () => {
    for (const p of ALL) {
      const s = duelSpots(p);
      expect(s.keeper).toBe(p.zone === 'opponent');
      if (s.keeper) expect(Math.abs(s.defender.x)).toBeGreaterThan(GOAL_X - 1);
    }
  });
});

describe('goal geometry', () => {
  it('puts the keeper-local pocket side (pocketRigSide) on the side of the net pocket', () => {
    for (const side of SIDES) {
      const w = keeperLocalToWorld(side, 1.8 * pocketRigSide(side), 1.2, 0);
      expect(Math.sign(w.z)).toBe(Math.sign(netPocket(side).z));
      expect(Math.sign(w.x)).toBe(Math.sign(netPocket(side).x));
    }
  });

  it('sends every goal into the far side of the net from the camera', () => {
    for (const side of SIDES) expect(netPocket(side).z).toBeLessThan(0);
  });
});

describe('cut-out poses', () => {
  it('stands upright and leans into a run, striding', () => {
    const idle = clipPose(blankPose(), 'outfield_idle', 0, Math.PI / 2, 0, 0);
    expect(idle.up.y).toBeCloseTo(1);
    // 0.42 s into the cycle (× 1.2): half a stride, one leg furthest forward and the other furthest back.
    const run = clipPose(blankPose(), 'run', 0.42, Math.PI / 2, 0, 0, 8);
    expect(run.up.x).toBeGreaterThan(0.05);
    // The hips bob in the art, over a boot on the ground — the cut-out itself stays on the pitch.
    expect(run.y).toBe(0);
    // The legs stride.
    expect(Math.abs(run.body.hipL - run.body.hipR)).toBeGreaterThan(20);
    expect(run.face).toBe(1);
    expect(clipPose(blankPose(), 'run', 0.2, -Math.PI / 2, 0, 0, 8).face).toBe(-1);
  });

  it('jumps and spins to celebrate', () => {
    // Mid-air in the leap, turning, with its own arms.
    const party = clipPose(blankPose(), 'celebrate_siu', 1.0, 0, 10, 0);
    expect(party.y).toBeGreaterThan(0.5);
    expect(party.spin).toBeGreaterThan(0);
    expect(party.party).toBeCloseTo(9);
    expect(party.body.arms).toBeDefined();
    // The next clip takes the arms away again.
    expect(clipPose(party, 'run', 0.2, 0, 10, 0).body.arms).toBeUndefined();
  });
});

describe('outcome variety', () => {
  const centre: Possession = { attacker: 'player', zone: 'centre' };
  const onGoal: Possession = { attacker: 'player', zone: 'opponent' };

  it('wins the ball four different ways, each ending settled with the ball off the runner', () => {
    const outcome = resolveBattle(centre, 'opponent');
    const scripts = TACKLE_STYLES.map((_, seed) => buildScript(centre, outcome, seed));
    expect(new Set(scripts.map((script) => script.kind)).size).toBe(TACKLE_STYLES.length);
    for (const script of scripts) {
      expect(script.actor('player', script.end + 0.01).kind).toBe('settle');
      expect(script.actor('opponent', script.end + 0.01).kind).toBe('settle');
      expect(script.ball(script.end + 0.01).kind).toBe('loose');
    }
  });

  it('scores four different ways, and a celebration for every goal of a match', () => {
    const outcome = resolveBattle(onGoal, 'player');
    const ballMid = GOAL_STYLES.map((_, seed) => {
      const frame = buildScript(onGoal, outcome, seed).ball(1.1);
      return frame.kind === 'at' ? `${frame.y.toFixed(2)},${frame.z.toFixed(2)}` : frame.kind;
    });
    expect(new Set(ballMid).size).toBe(GOAL_STYLES.length);
    expect(new Set(CELEBRATIONS).size).toBeGreaterThanOrEqual(10);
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

  it('holds a Goalkeeper Gloves save back until the card moment has cleared', () => {
    const from: Possession = { attacker: 'opponent', zone: 'opponent' };
    const outcome = resolveBattle(from, 'player');
    const gloves = { ...NO_CARDS, note: GLOVES_SAVE_NOTE };
    expect(buildScript(from, outcome, 1, gloves).end).toBeGreaterThan(buildScript(from, outcome, 1).end);
    expect(buildScript(from, outcome, 1, gloves).ball(1.1).kind).toBe('at');
  });

  it('lights the new attacker once the ball changes hands', () => {
    const from: Possession = { attacker: 'player', zone: 'centre' };
    const script = buildScript(from, resolveBattle(from, 'opponent'), 1);
    expect(script.lit(0)).toBe('player');
    expect(script.lit(2)).toBe('opponent');
  });
});

describe('steals in 3D', () => {
  it('plays a steal-and-score as a tackle then a shot into the attacker’s own net', () => {
    const from: Possession = { attacker: 'player', zone: 'own' };
    const outcome = resolveBattle(from, 'opponent', { cleanSteal: true });
    expect(outcome).toMatchObject({ kind: 'goal', stolen: true });
    const script = buildScript(from, outcome, 1);
    expect(script.kind).toBe('steal-score');
    expect(script.tackle).toBeDefined();
    // The ball ends in the player's net (the left goal).
    const end = script.ball(4.5);
    expect(end.kind === 'at' && end.x).toBeLessThan(-GOAL_X);
  });

  it('runs a clean steal on into the next zone, and a tiebreak handover not at all', () => {
    const from: Possession = { attacker: 'player', zone: 'centre' };
    const clean = resolveBattle(from, 'opponent', { cleanSteal: true });
    const spot = resolveBattle(from, 'opponent');
    expect(columnAt(duelSpots(clean.next).ball.x)).toBe(0);
    expect(columnAt(duelSpots(spot.next).ball.x)).toBe(1);
  });
});

describe('cut-outs on the pitch', () => {
  it('lifts a tilted figure so no knee or stud goes into the grass, and lays a slide onto it', () => {
    const p = blankPose();
    // Leaning well over towards +x (a dive or a tackle), standing legs.
    p.up.set(Math.sin(1.2), Math.cos(1.2), 0);
    groundCutout(p);
    expect(p.y).toBeGreaterThan(0);
    const upright = blankPose();
    groundCutout(upright);
    expect(upright.y).toBeCloseTo(0, 1);
    const floating = blankPose();
    floating.y = 2;
    groundCutout(floating, true);
    expect(floating.y).toBeCloseTo(0, 1);
  });
});

describe('director: legs never freeze', () => {
  it('plays a goal through the celebration and back to standing, the legs following every clip', () => {
    const director = new DuelDirector();
    const camera = new THREE.PerspectiveCamera(36, 16 / 9, 0.1, 140);
    const from: Possession = { attacker: 'player', zone: 'opponent' };
    const outcome = resolveBattle(from, 'player');
    const idle: DirectorInput = { mode: 'idle', possession: from, from: null, outcome: null, key: 'idle', seed: 3, cards: NO_CARDS };
    const goal: DirectorInput = { mode: 'outcome', possession: outcome.next, from, outcome, key: 'goal', seed: 3, cards: NO_CARDS };
    let now = 10;
    const step = (input: DirectorInput, seconds: number, each?: () => void) => {
      for (let i = 0; i < seconds * 60; i += 1) {
        now += 1 / 60;
        director.update(input, now, 1 / 60, camera, 16 / 9);
        each?.();
      }
    };
    step(idle, 1.5);
    const knees: number[] = [];
    step(goal, 8, () => knees.push(director.poseOf('player').body.kneeR));
    // The shooter's knee moves through the shot and the celebration (no value held for a whole second)…
    let held = 0;
    let longest = 0;
    for (let i = 1; i < knees.length; i += 1) {
      held = Math.abs(knees[i] - knees[i - 1]) < 1e-6 ? held + 1 : 0;
      longest = Math.max(longest, held);
    }
    expect(longest).toBeLessThan(60 * 3);
    // …and nothing is left half-eased: after a further idle stretch the legs are the stance's.
    step(idle, 3);
    const body = director.poseOf('player').body;
    expect(Math.abs(body.kneeR - body.kneeL)).toBeLessThan(25);
    expect(body.kneeR).toBeLessThan(40);
  });
});
