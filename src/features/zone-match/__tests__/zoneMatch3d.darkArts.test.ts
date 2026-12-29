import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { resolveBattle, type Possession } from '../zoneMatch.rules';
import { GOAL_OUTCOME_MS, REASON_MS, STOLEN_GOAL_OUTCOME_MS } from '../zoneMatch.machine';
import { NO_CARDS } from '../zoneMatch3d.fx';
import { DARK_ARTS } from '../dark-arts/scenes';
import { DARK_ART_SOLOS } from '../dark-arts/solo';
import { CELEBRATION_ITEMS } from '@/features/play-redesign/cosmetics/locker';
import { CELEBRATION_LIST } from '../zoneMatch.celebrations';
import { DuelDirector, GOAL_STYLES, buildScript, realTime, type DirectorInput } from '../zoneMatch3d.director';

const SHOT: Possession = { attacker: 'player', zone: 'opponent' };
/** The rival on the attack in his own third: a clean steal there is a goal. */
const THEIRS: Possession = { attacker: 'opponent', zone: 'own' };
const IDS = Object.keys(DARK_ARTS);
/** Seconds into a scene by which its joke has been told, whatever the goal. */
const TOLD = 2;

/** A director run by hand, and the time it has got to. */
function match() {
  const director = new DuelDirector();
  const camera = new THREE.PerspectiveCamera(36, 1.4, 0.1, 140);
  let t = 0;
  return {
    director,
    camera,
    run(input: DirectorInput, seconds: number) {
      for (const end = t + seconds; t < end; t += 1 / 60) {
        director.update(input, t, 1 / 60, camera, 1.4);
        camera.updateMatrixWorld();
      }
    },
  };
}
const goalBy = (scorer: 'player' | 'opponent', celebrations: DirectorInput['celebrations'], key: string): DirectorInput => {
  const from: Possession = { attacker: scorer, zone: 'opponent' };
  const outcome = resolveBattle(from, scorer);
  return { mode: 'outcome', possession: outcome.next, from, outcome, key, seed: 0, celebrations, cards: NO_CARDS };
};
const play = (goal: DirectorInput, key: string): DirectorInput => ({ ...goal, mode: 'idle', from: null, outcome: null, key });

describe('Dark Arts', () => {
  it.each(IDS)('%s is framed the same at a home ground as in the plain bowl', (id) => {
    const goal = goalBy('player', { player: id }, 'g-frame');
    const script = buildScript(SHOT, resolveBattle(SHOT, 'player'), 0, NO_CARDS, { player: id });
    const until = realTime(script, script.cutAt! + 1);
    const [plain, ground] = [match(), match()];
    ground.director.setGround(true);
    plain.run(goal, until);
    ground.run(goal, until);
    expect(ground.camera.fov).toBeCloseTo(plain.camera.fov, 3);
    expect(ground.camera.getWorldDirection(new THREE.Vector3()).y).toBeCloseTo(plain.camera.getWorldDirection(new THREE.Vector3()).y, 3);
  });

  it.each(IDS)('%s plays only for the side that has it equipped', (id) => {
    const outcome = resolveBattle(SHOT, 'player');
    expect(buildScript(SHOT, outcome, 0, NO_CARDS, { player: id }).cutAt).toBeDefined();
    expect(buildScript(SHOT, outcome, 0, NO_CARDS, { opponent: id }).cutAt).toBeUndefined();
  });

  it.each(IDS)('%s has told its joke before play resumes, after every kind of goal', (id) => {
    const outcome = resolveBattle(SHOT, 'player');
    GOAL_STYLES.forEach((style, seed) => {
      const script = buildScript(SHOT, outcome, seed, NO_CARDS, { player: id });
      expect(realTime(script, script.cutAt! + TOLD) * 1000, style).toBeLessThan(REASON_MS + GOAL_OUTCOME_MS);
    });
    const script = buildScript(THEIRS, resolveBattle(THEIRS, 'player', { cleanSteal: true }), 0, NO_CARDS, { player: id });
    expect(realTime(script, script.cutAt! + TOLD) * 1000).toBeLessThan(REASON_MS + STOLEN_GOAL_OUTCOME_MS);
  });

  it.each(IDS)('%s is the same scene mirrored at the other goal', (id) => {
    const scriptOf = (scorer: 'player' | 'opponent') => {
      const from: Possession = { attacker: scorer, zone: 'opponent' };
      return buildScript(from, resolveBattle(from, scorer), 0, NO_CARDS, { [scorer]: id });
    };
    const mine = scriptOf('player');
    const theirs = scriptOf('opponent');
    for (let u = 0.02; u < 4; u += 0.1) {
      for (const [one, other] of [['player', 'opponent'], ['opponent', 'player']] as const) {
        const p = mine.actor(one, mine.cutAt! + u);
        const q = theirs.actor(other, theirs.cutAt! + u);
        if (p.kind !== 'move' || q.kind !== 'move') throw new Error('a scene moves both players itself');
        expect(q.x).toBeCloseTo(-p.x, 6);
        expect(q.z).toBeCloseTo(p.z, 6);
      }
      const theirSprites = theirs.fx!(theirs.cutAt! + u).scene!.sprites;
      mine.fx!(mine.cutAt! + u).scene!.sprites.forEach((sprite, i) => {
        const other = theirSprites[i].place;
        expect(other === null).toBe(sprite.place === null);
        if (sprite.place && other) expect([other.x, other.y, other.w]).toEqual([expect.closeTo(-sprite.place.x, 6), expect.closeTo(sprite.place.y, 6), expect.closeTo(sprite.place.w, 6)]);
      });
    }
  });

  it.each(IDS)('%s leaves both players standing, with nothing on them but what is meant to stick', (id) => {
    const { director, run } = match();
    const goal = goalBy('player', { player: id }, 'goal');
    run(goal, 4.3);
    run(play(goal, 'next'), 0.6);
    for (const side of ['player', 'opponent'] as const) {
      const pose = director.poseOf(side);
      expect(pose.up.y, side).toBeGreaterThan(0.95);
      expect(pose.inside).toBeUndefined();
      expect(pose.plate).toBeUndefined();
      expect(pose.wear).toEqual(side === 'opponent' ? DARK_ARTS[id].sticks : undefined);
    }
    expect(director.scriptFx.scene ?? null).toBeNull();
  });

  it('keeps the nose on him until he scores himself', () => {
    const { director, run } = match();
    const first = goalBy('player', { player: 'clown' }, 'one');
    run(first, 4.3);
    run(play(first, 'after one'), 3);
    expect(director.poseOf('opponent').wear).toEqual({ nose: 1 });
    const second = goalBy('opponent', { player: 'clown' }, 'two');
    run(second, 4.3);
    expect(director.poseOf('opponent').wear).toBeUndefined();
    run(play(second, 'after two'), 1);
    expect(director.poseOf('opponent').wear).toBeUndefined();
  });

  it('has a version to play alone, and is not for sale yet', () => {
    expect(DARK_ART_SOLOS.map((c) => c.id).sort()).toEqual([...IDS].sort());
    for (const id of IDS) {
      expect(CELEBRATION_LIST.some((c) => c.id === id)).toBe(true);
      expect(CELEBRATION_ITEMS.some((item) => item.id === id)).toBe(false);
    }
  });
});
