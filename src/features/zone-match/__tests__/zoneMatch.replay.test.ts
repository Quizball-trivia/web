import { describe, expect, it, vi } from 'vitest';
import { IDLE, type MatchState } from '../zoneMatch.machine';
import * as THREE from 'three';
import { DuelDirector, buildScript, type DirectorInput } from '../zoneMatch3d.director';
import { decisiveGoal, goalMomentOf, goalsOf, noteGoal, prerollState, recordGoal, replayLength, slowMoClock, slowWindow, REPLAY_RATE, REPLAY_TAIL_S, type GoalMoment } from '../zoneMatch.replay';

type Side = 'player' | 'opponent';

/** The match as a goal by `scorer` plays, the score with it counted. */
function goalState(duelNo: number, scorer: Side, score: Record<Side, number>): MatchState {
  const defender: Side = scorer === 'player' ? 'opponent' : 'player';
  return {
    ...IDLE,
    stage: 'play',
    battleStep: 'outcome',
    duelNo,
    score,
    outcome: { kind: 'goal', scorer, next: { attacker: defender, zone: 'centre' }, roundOver: true },
    outcomeFrom: { attacker: scorer, zone: 'opponent' },
    possession: { attacker: defender, zone: 'centre' },
  };
}

/** A log from a run of scorers. */
function logOf(scorers: Side[]): GoalMoment[] {
  const score = { player: 0, opponent: 0 };
  let log: GoalMoment[] = [];
  scorers.forEach((scorer, i) => {
    score[scorer] += 1;
    log = recordGoal(log, goalState(i + 1, scorer, { ...score }));
  });
  return log;
}

describe('the goal log', () => {
  it('notes a goal once, however often its outcome is seen', () => {
    const state = goalState(3, 'player', { player: 1, opponent: 0 });
    const log = recordGoal([], state);
    expect(log).toHaveLength(1);
    expect(recordGoal(log, state)).toBe(log);
    expect(recordGoal(log, { ...state, feed: ['later'] })).toBe(log);
  });

  it('ignores everything that is not a goal in open play', () => {
    const goal = goalState(2, 'player', { player: 1, opponent: 0 });
    expect(goalMomentOf({ ...goal, battleStep: 'mcq' })).toBeNull();
    expect(goalMomentOf({ ...goal, stage: 'shootout' })).toBeNull();
    expect(goalMomentOf({ ...goal, outcome: { kind: 'bothWrong', next: goal.possession, roundOver: true } as MatchState['outcome'] })).toBeNull();
  });

  it('starts empty for a new match, and keeps its goals through full time', () => {
    const log = logOf(['player']);
    expect(recordGoal(log, { ...IDLE, stage: 'fulltime' })).toBe(log);
    expect(recordGoal(log, { ...IDLE, stage: 'showdown' })).toEqual([]);
    const empty: GoalMoment[] = [];
    expect(recordGoal(empty, IDLE)).toBe(empty);
  });

  it('keeps the live room’s goals by match', () => {
    noteGoal('m1', goalState(1, 'player', { player: 1, opponent: 0 }));
    noteGoal('m1', goalState(4, 'opponent', { player: 1, opponent: 1 }));
    expect(goalsOf('m1')).toHaveLength(2);
    expect(goalsOf('m2')).toEqual([]);
    noteGoal('m2', goalState(1, 'opponent', { player: 0, opponent: 1 }));
    expect(goalsOf('m2')).toHaveLength(1);
    expect(goalsOf('m1')).toEqual([]);
  });
});

describe('the winning goal', () => {
  it('is the goal that put the winner ahead for good', () => {
    // 1-0, 1-1, 2-1, 3-1: the second goal of the winner decided it.
    const log = logOf(['player', 'opponent', 'player', 'player']);
    expect(decisiveGoal(log, { player: 3, opponent: 1 }, 'player')?.duelNo).toBe(3);
    // 0-1, 0-2, 1-2: they won it with their second.
    const away = logOf(['opponent', 'opponent', 'player']);
    expect(decisiveGoal(away, { player: 1, opponent: 2 }, 'opponent')?.duelNo).toBe(2);
    // 1-0 and nothing else.
    expect(decisiveGoal(logOf(['player']), { player: 1, opponent: 0 }, 'player')?.duelNo).toBe(1);
  });

  it('is nothing for a draw, a winner who was behind, or a log that missed a goal', () => {
    const log = logOf(['player', 'opponent']);
    expect(decisiveGoal(log, { player: 1, opponent: 1 }, null)).toBeNull();
    // They left while ahead: you are the winner, with fewer goals.
    expect(decisiveGoal(logOf(['opponent']), { player: 0, opponent: 1 }, 'player')).toBeNull();
    // Joined late: the final score has a goal the log never saw.
    expect(decisiveGoal(logOf(['player']), { player: 2, opponent: 0 }, 'player')).toBeNull();
    expect(decisiveGoal([], { player: 1, opponent: 0 }, 'player')).toBeNull();
  });
});

describe('the replay’s opening state', () => {
  it('is the duel before the goal, without the goal on the score', () => {
    const [moment] = logOf(['player']);
    const before = prerollState(moment);
    expect(before.outcome).toBeNull();
    expect(before.outcomeFrom).toBeNull();
    expect(before.battleStep).toBe('mcqReveal');
    expect(before.possession).toEqual({ attacker: 'player', zone: 'opponent' });
    expect(before.score).toEqual({ player: 0, opponent: 0 });
    expect(moment.state.score).toEqual({ player: 1, opponent: 0 });
  });
});

describe('the slow-motion clock', () => {
  it('follows real time until it is armed', () => {
    let real = 10;
    const clock = slowMoClock(0.5, () => real);
    expect(clock.now()).toBe(10);
    real = 12;
    expect(clock.now()).toBe(12);
    expect(clock.rate()).toBe(1);
  });

  it('slows through the window, never jumps, and says how long the replay runs', () => {
    let real = 100;
    const onArm = vi.fn();
    const clock = slowMoClock(0.5, () => real);
    clock.listen(onArm);
    clock.arm({ from: 1, to: 2 });
    expect(onArm).toHaveBeenCalledWith(1 + 2 + REPLAY_TAIL_S);
    const at = (elapsed: number) => {
      real = 100 + elapsed;
      return [clock.now() - 100, clock.rate()];
    };
    expect(at(0)).toEqual([0, 1]);
    expect(at(0.5)).toEqual([0.5, 1]);
    // The window's one second takes two.
    expect(at(1)).toEqual([1, 0.5]);
    expect(at(2)).toEqual([1.5, 0.5]);
    expect(at(3)).toEqual([2, 1]);
    expect(at(4)).toEqual([3, 1]);
    let last = -1;
    for (let e = 0; e <= 5; e += 0.05) {
      const [now] = at(e);
      expect(now).toBeGreaterThanOrEqual(last);
      last = now;
    }
  });

  it('runs a few seconds for every kind of goal', () => {
    const from = { attacker: 'player', zone: 'opponent' } as const;
    const next = { attacker: 'opponent', zone: 'centre' } as const;
    for (let seed = 0; seed < 8; seed += 1) {
      const close = buildScript(from, { kind: 'goal', scorer: 'player', next, roundOver: true }, seed);
      const range = buildScript({ attacker: 'player', zone: 'centre' }, { kind: 'goal', scorer: 'player', next, roundOver: true }, seed);
      const stolen = buildScript({ attacker: 'opponent', zone: 'own' }, { kind: 'goal', scorer: 'player', stolen: true, next, roundOver: true }, seed);
      for (const script of [close, range, stolen]) {
        expect(script.beats).toBeDefined();
        const window = slowWindow(script.beats!);
        expect(window.to).toBeGreaterThan(window.from);
        // The net has the ball before the slow part ends, and the celebration starts at full speed.
        expect(window.to).toBeGreaterThanOrEqual(script.beats!.arrival);
        expect(window.to).toBeLessThanOrEqual(Math.max(script.beats!.celebrate, script.beats!.arrival));
        // Every kind of goal has its own replay angle while the ball is in flight.
        const mid = (script.beats!.contact + script.beats!.arrival) / 2;
        expect(script.replayCam?.(mid, 16 / 9) ?? null).not.toBeNull();
        expect(script.replayCam?.(mid, 9 / 16) ?? null).not.toBeNull();
        const seconds = replayLength(window, REPLAY_RATE);
        expect(seconds).toBeGreaterThan(4);
        expect(seconds).toBeLessThan(11);
        // The replay camera only ever takes over up to the net; after it the match's own camera follows the scorer.
        expect(script.replayCam?.(script.beats!.arrival + 5, 16 / 9) ?? null).toBeNull();
      }
    }
    // A save has no beats: nothing to slow.
    expect(buildScript(from, { kind: 'turnover', next, roundOver: true } as never, 1).beats).toBeUndefined();
  });
});

describe('the replay’s camera', () => {
  const from = { attacker: 'player', zone: 'centre' } as const;
  const next = { attacker: 'opponent', zone: 'centre' } as const;
  const input = (replay: boolean): DirectorInput => ({
    mode: 'outcome',
    possession: next,
    from,
    outcome: { kind: 'goal', scorer: 'player', next, roundOver: true },
    key: 'outcome-1-goal',
    seed: 3,
    cards: { results: [], note: null, keeperGloves: false, goldenBoot: false },
    ...(replay ? { replay: { arm: () => {} } } : {}),
  });
  /** The camera after the shot has flown, with the crowd asking for its wide shot of the stand. */
  const cameraAfter = (replay: boolean, crowdShot: boolean) => {
    const director = new DuelDirector();
    const camera = new THREE.PerspectiveCamera(36, 16 / 9, 0.1, 500);
    director.setCrowdShot(crowdShot);
    for (let t = 0; t <= 2.2; t += 1 / 30) director.update(input(replay), 100 + t, 1 / 30, camera, 16 / 9);
    return camera.position.clone();
  };

  it('never cuts away to the stand while the goal is being shown', () => {
    // The match itself does cut to the crowd…
    expect(cameraAfter(false, true).distanceTo(cameraAfter(false, false))).toBeGreaterThan(1);
    // …the replay stays on the shot.
    expect(cameraAfter(true, true).distanceTo(cameraAfter(true, false))).toBeLessThan(0.01);
  });

  it('hands the goal’s beats to the replay’s clock as the goal starts', () => {
    const arm = vi.fn();
    const director = new DuelDirector();
    const camera = new THREE.PerspectiveCamera(36, 16 / 9, 0.1, 500);
    director.update({ ...input(false), replay: { arm } }, 100, 1 / 30, camera, 16 / 9);
    director.update({ ...input(false), replay: { arm } }, 100.03, 1 / 30, camera, 16 / 9);
    expect(arm).toHaveBeenCalledTimes(1);
    const beats = arm.mock.calls[0][0] as { contact: number; arrival: number; celebrate: number };
    expect(beats.arrival).toBeGreaterThan(beats.contact);
  });
});
