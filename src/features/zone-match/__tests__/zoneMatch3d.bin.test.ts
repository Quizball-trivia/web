import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { resolveBattle, type Possession } from '../zoneMatch.rules';
import { GOAL_OUTCOME_MS, REASON_MS, STOLEN_GOAL_OUTCOME_MS } from '../zoneMatch.machine';
import { NO_CARDS } from '../zoneMatch3d.fx';
import { BIN, BIN_BEATS, BIN_DAY, binAt, binPoint } from '../zoneMatch3d.bin';
import { DuelDirector, GOAL_STYLES, buildScript, realTime, type DirectorInput } from '../zoneMatch3d.director';

const SHOT: Possession = { attacker: 'player', zone: 'opponent' };

describe('Bin Day', () => {
  it('plays only for the side that has it equipped', () => {
    const outcome = resolveBattle(SHOT, 'player');
    expect(buildScript(SHOT, outcome, 0, NO_CARDS, { player: BIN_DAY }).cutAt).toBeDefined();
    expect(buildScript(SHOT, outcome, 0, NO_CARDS, { opponent: BIN_DAY }).cutAt).toBeUndefined();
    expect(buildScript(SHOT, outcome, 0, NO_CARDS).cutAt).toBeUndefined();
  });

  it('wheels him off for at least half a second before play resumes, after every kind of goal', () => {
    const outcome = resolveBattle(SHOT, 'player');
    GOAL_STYLES.forEach((style, seed) => {
      const script = buildScript(SHOT, outcome, seed, NO_CARDS, { player: BIN_DAY });
      expect(realTime(script, script.cutAt! + BIN_BEATS.go + 0.5) * 1000, style).toBeLessThan(REASON_MS + GOAL_OUTCOME_MS);
    });
    const own: Possession = { attacker: 'opponent', zone: 'own' };
    const stolen = resolveBattle(own, 'player', { cleanSteal: true });
    const script = buildScript(own, stolen, 0, NO_CARDS, { player: BIN_DAY });
    expect(script.cutAt).toBeDefined();
    expect(realTime(script, script.cutAt! + BIN_BEATS.go + 0.5) * 1000).toBeLessThan(REASON_MS + STOLEN_GOAL_OUTCOME_MS);
  });

  it('keeps the bin on the grass however it tips, and is the same scene mirrored at the other goal', () => {
    const a = new THREE.Vector3();
    const b = new THREE.Vector3();
    for (let u = 0; u < 4; u += 0.05) {
      const right = binAt(u, 1);
      const left = binAt(u, -1);
      const lowest = Math.min(...[-1, 1].map((s) => binPoint(a, right, (s * BIN.footW) / 2, 0, 0).y));
      expect(Math.abs(lowest)).toBeLessThan(1e-6);
      binPoint(a, right, 0.3, 1.2, 0);
      binPoint(b, left, 0.3, 1.2, 0);
      expect(b.x).toBeCloseTo(-a.x, 6);
      expect(b.y).toBeCloseTo(a.y, 6);
    }
  });

  it('puts the beaten player in the bin and leaves nothing on him afterwards', () => {
    const director = new DuelDirector();
    const camera = new THREE.PerspectiveCamera(36, 1.4, 0.1, 140);
    const outcome = resolveBattle(SHOT, 'player');
    const goal: DirectorInput = { mode: 'outcome', possession: outcome.next, from: SHOT, outcome, key: 'goal', seed: 0, celebrations: { player: BIN_DAY }, cards: NO_CARDS };
    const run = (input: DirectorInput, from: number, to: number) => {
      for (let t = from; t < to; t += 1 / 60) {
        director.update(input, t, 1 / 60, camera, 1.4);
        camera.updateMatrixWorld();
      }
    };
    run(goal, 0, 4.3);
    const victim = director.poseOf('opponent');
    const bin = director.scriptFx.bin!;
    expect(victim.inside).toHaveLength(4);
    expect(victim.wear?.peel).toBe(1);
    expect(Math.abs(victim.x - bin.x)).toBeLessThan(0.7);
    expect(director.poseOf('player').inside).toBeUndefined();
    run({ ...goal, mode: 'idle', from: null, outcome: null, key: 'next' }, 4.3, 4.5);
    expect(victim.inside).toBeUndefined();
    expect(victim.wear).toBeUndefined();
    expect(victim.up.y).toBeGreaterThan(0.95);
    expect(director.scriptFx.bin ?? null).toBeNull();
  });
});
