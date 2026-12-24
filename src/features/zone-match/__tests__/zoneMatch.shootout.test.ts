import { describe, expect, it } from 'vitest';
import { answerPoints, kickPoints, nextShooter, resolveKick, SHOOTOUT_MAX_KICKS, shootoutTiebreak, shootoutWinner, type Kick } from '../zoneMatch.shootout';

const kick = (shooter: Kick['shooter'], result: Kick['result']): Kick => ({ shooter, result, points: { player: 0, opponent: 0 } });

describe('penalty shootout', () => {
  it('scores answers like Ranked 1.0: 10 per second left, nothing when wrong', () => {
    expect(answerPoints(false, 1000, 12_000)).toBe(0);
    expect(answerPoints(true, 0, 12_000)).toBe(120);
    expect(answerPoints(true, 4_200, 12_000)).toBe(90);
    expect(answerPoints(true, null, 12_000)).toBe(0);
  });

  it('decides a kick: faster right shooter scores, level points saved, both wrong missed', () => {
    expect(resolveKick('player', { player: 90, opponent: 0 }).result).toBe('goal');
    expect(resolveKick('player', { player: 90, opponent: 80 }).result).toBe('goal');
    expect(resolveKick('player', { player: 80, opponent: 90 }).result).toBe('saved');
    expect(resolveKick('player', { player: 80, opponent: 80 }).result).toBe('saved');
    expect(resolveKick('player', { player: 0, opponent: 0 }).result).toBe('missed');
  });

  it('two right answers moments apart: the quicker one has more, and decides the kick', () => {
    expect(kickPoints({ player: 2_100, opponent: 2_140 }, 7_000)).toEqual({ player: 60, opponent: 50 });
    expect(kickPoints({ player: 2_140, opponent: 2_100 }, 7_000)).toEqual({ player: 50, opponent: 60 });
    expect(resolveKick('player', kickPoints({ player: 2_100, opponent: 2_140 }, 7_000)).result).toBe('goal');
    expect(resolveKick('opponent', kickPoints({ player: 2_100, opponent: 2_140 }, 7_000)).result).toBe('saved');
    // The last second has no step below it: a right answer never shows nothing.
    expect(kickPoints({ player: 6_900, opponent: 6_950 }, 7_000)).toEqual({ player: 20, opponent: 10 });
    // Already apart, wrong, or exactly level: as they are.
    expect(kickPoints({ player: 400, opponent: 5_000 }, 7_000)).toEqual({ player: 70, opponent: 30 });
    expect(kickPoints({ player: null, opponent: 2_100 }, 7_000)).toEqual({ player: 0, opponent: 60 });
    expect(resolveKick('player', kickPoints({ player: 2_100, opponent: 2_100 }, 7_000)).result).toBe('saved');
  });

  it('alternates shooters from the opener', () => {
    expect(nextShooter([], 'opponent')).toBe('opponent');
    expect(nextShooter([kick('opponent', 'goal')], 'opponent')).toBe('player');
  });

  it('ends regulation early once one side cannot catch up', () => {
    // 3–0 after three kicks each: the trailing side has only two left.
    const kicks: Kick[] = [];
    for (let i = 0; i < 3; i += 1) kicks.push(kick('player', 'goal'), kick('opponent', 'saved'));
    expect(shootoutWinner(kicks, 'player')).toBe('player');
    expect(shootoutWinner(kicks.slice(0, 5), 'player')).toBe(null);
  });

  it('goes to sudden death when level after five each, decided by an unequal pair', () => {
    const kicks: Kick[] = [];
    for (let i = 0; i < 5; i += 1) kicks.push(kick('player', 'goal'), kick('opponent', 'goal'));
    expect(shootoutWinner(kicks, 'player')).toBe(null);
    kicks.push(kick('player', 'goal'));
    expect(shootoutWinner(kicks, 'player')).toBe(null);
    kicks.push(kick('opponent', 'saved'));
    expect(shootoutWinner(kicks, 'player')).toBe('player');
  });

  it('caps sudden death at three pairs after the five each', () => {
    expect(SHOOTOUT_MAX_KICKS).toBe(16);
  });

  it('breaks a level shootout on points across it, then on time, else leaves it to the caller', () => {
    const k = (points: Kick['points'], timeMs: Kick['timeMs']): Kick => ({ shooter: 'player', result: 'saved', points, timeMs });
    expect(shootoutTiebreak([k({ player: 120, opponent: 110 }, { player: 600, opponent: 1500 })])).toEqual({ winner: 'player', by: 'points' });
    // Level points: less total time on right answers wins.
    expect(shootoutTiebreak([k({ player: 120, opponent: 120 }, { player: 900, opponent: 600 })])).toEqual({ winner: 'opponent', by: 'time' });
    // Nobody right at all: undecided (the coin).
    expect(shootoutTiebreak([k({ player: 0, opponent: 0 }, { player: null, opponent: null })])).toBe(null);
    // A right answer without a time (a kick from before times were kept): the time tier is not used.
    expect(shootoutTiebreak([k({ player: 120, opponent: 120 }, { player: 900, opponent: 600 }), { shooter: 'opponent', result: 'saved', points: { player: 120, opponent: 120 } }])).toBe(null);
  });
});
