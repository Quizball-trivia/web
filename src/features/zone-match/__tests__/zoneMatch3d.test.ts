import { describe, expect, it } from 'vitest';
import { pitchColumn, resolveBattle, type AttackZone, type Possession, type ZoneSide } from '../zoneMatch.rules';
import { GOAL_X, columnAt, duelSpots } from '../zoneMatch3d.layout';
import { CELEBRATIONS, GOAL_STYLES, TACKLE_STYLES, buildScript } from '../zoneMatch3d.director';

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
