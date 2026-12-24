import { describe, expect, it } from 'vitest';
import { CROWD_TIMING, CrowdDirector, crowdInput, standTeams, type CrowdInput } from '../zoneMatch.crowd';
import { resolveBattle, type Possession } from '../zoneMatch.rules';
import { NO_CARDS } from '../zoneMatch3d.fx';
import type { DirectorInput } from '../zoneMatch3d.director';
import { IDLE, type MatchState } from '../zoneMatch.machine';

const teams = standTeams({ avatarCustomization: { skin: 'skin_male_white', jersey: 'jersey_green', hair: 'hair_boy_basic' } }, { avatarCustomization: { skin: 'skin_male_dark', jersey: 'jersey_red', hair: 'hair_boy_basic' } });

const crowd = (over: Partial<CrowdInput> = {}): CrowdInput => ({
  teams, tifo: null, yourGoals: 0, finalRound: false, level: true, streaks: {}, jeer: null, winner: null, swap: false, busy: false, kickoff: true, ...over,
});

const idle = (possession: Possession = { attacker: 'player', zone: 'centre' }, key = 'idle-1'): DirectorInput => ({
  mode: 'idle', possession, from: null, outcome: null, key, seed: 1, cards: NO_CARDS,
});

const outcome = (from: Possession, winner: 'player' | 'opponent' | null, key: string): DirectorInput => {
  const o = resolveBattle(from, winner);
  return { mode: 'outcome', possession: o.next, from, outcome: o, key, seed: 1, cards: NO_CARDS };
};

const FX = { dark: false, home: null };
/** Past the kick-off tifo. */
const T0 = 100;
const warm = (d: CrowdDirector, c = crowd()) => {
  d.update(T0 - CROWD_TIMING.kickoff - 1, idle(), c, FX);
  return d;
};

describe('home and away colours', () => {
  it('uses the jerseys, white as the second colour', () => {
    expect(teams.colors.you[1]).toBe('#FFFFFF');
    expect(teams.colors.you[0]).not.toBe(teams.colors.them[0]);
  });

  it('switches the rival to a contrasting pair when both wear the same colour', () => {
    const green = { avatarCustomization: { skin: 'skin_male_white', jersey: 'jersey_green', hair: 'hair_boy_basic' } };
    const t = standTeams(green, green);
    expect(t.colors.them[0]).not.toBe(t.colors.you[0]);
  });
});

describe('crowd director', () => {
  it('plays the random kick-off tifo with Matchday Mix, no wide shot', () => {
    const d = new CrowdDirector('milan-devil');
    const f = d.update(0, idle(), crowd(), FX);
    expect(f.base.id).toBe('milan-devil');
    expect(d.update(3, idle(), crowd(), FX).shot).toBe(false);
    expect(d.update(CROWD_TIMING.kickoff + 0.1, idle(), crowd(), FX).base.id).toBe('idle');
  });

  it('raises your equipped tifo at kick-off with a short wide shot inside the kick-off time', () => {
    const d = new CrowdDirector('milan-devil');
    expect(d.update(0, idle(), crowd({ tifo: 'roaring-lion' }), FX).base.id).toBe('copenhagen-lion');
    const [at, len] = CROWD_TIMING.shot.kickoff;
    expect(d.update(at + 0.1, idle(), crowd({ tifo: 'roaring-lion' }), FX).shot).toBe(true);
    expect(d.update(at + len + 0.1, idle(), crowd({ tifo: 'roaring-lion' }), FX).shot).toBe(false);
    expect(at + len).toBeLessThanOrEqual(CROWD_TIMING.kickoff);
  });

  it('your goal: your end erupts, theirs holds its head; the first one raises your tifo', () => {
    const d = warm(new CrowdDirector('milan-devil'), crowd({ tifo: 'roaring-lion' }));
    const shot: Possession = { attacker: 'player', zone: 'opponent' };
    d.update(T0, outcome(shot, 'player', 'o-1'), crowd({ tifo: 'roaring-lion', yourGoals: 1 }), FX);
    const f = d.update(T0 + CROWD_TIMING.goalDelay + 0.5, outcome(shot, 'player', 'o-1'), crowd({ tifo: 'roaring-lion', yourGoals: 1 }), FX);
    expect(f.sides.you?.scene.id).toMatch(/^react-erupt/);
    expect(f.sides.them?.scene.id).toMatch(/^react-despair/);
    expect(f.base.id).toBe('copenhagen-lion');
    expect(f.sides.you?.keepFar).toBe(true);
    expect(f.sides.you!.boost).toBeGreaterThan(1);
    const later = d.update(T0 + CROWD_TIMING.goalDelay + CROWD_TIMING.shot.goal[0] + 0.1, outcome(shot, 'player', 'o-1'), crowd({ tifo: 'roaring-lion', yourGoals: 1 }), FX);
    expect(later.shot).toBe(true);
  });

  it('their goal: the reverse, and no tifo', () => {
    const d = warm(new CrowdDirector('milan-devil'), crowd({ tifo: 'roaring-lion' }));
    const shot: Possession = { attacker: 'opponent', zone: 'opponent' };
    d.update(T0, outcome(shot, 'opponent', 'o-2'), crowd({ tifo: 'roaring-lion' }), FX);
    const f = d.update(T0 + 2, outcome(shot, 'opponent', 'o-2'), crowd({ tifo: 'roaring-lion' }), FX);
    expect(f.sides.them?.scene.id).toMatch(/^react-erupt/);
    expect(f.sides.you?.scene.id).toMatch(/^react-despair/);
    expect(f.base.id).toBe('idle');
  });

  it('Season 3: their first goal raises their tifo (both viewers see it)', () => {
    const c = (over: Partial<CrowdInput> = {}) => crowd({ tifo: null, theirTifo: 'roaring-lion', kickoffSide: 'player', lastAttacker: 'player', theirGoals: 0, ...over });
    const d = warm(new CrowdDirector('milan-devil'), c());
    const shot: Possession = { attacker: 'opponent', zone: 'opponent' };
    d.update(T0, outcome(shot, 'opponent', 'o-3'), c({ theirGoals: 1 }), FX);
    const f = d.update(T0 + CROWD_TIMING.goalDelay + 0.5, outcome(shot, 'opponent', 'o-3'), c({ theirGoals: 1 }), FX);
    expect(f.base.id).toBe('copenhagen-lion');
    expect(f.sides.them?.scene.id).toMatch(/^react-erupt/);
  });

  it('Season 3: the kick-off raises the kicker’s tifo, else the other’s', () => {
    const d = new CrowdDirector('milan-devil');
    const f = d.update(0, idle(), crowd({ tifo: null, theirTifo: 'roaring-lion', kickoffSide: 'player', lastAttacker: 'player', theirGoals: 0 }), FX);
    expect(f.base.id).toBe('copenhagen-lion');
    const mine = new CrowdDirector('milan-devil').update(0, idle(), crowd({ tifo: 'devil-reveal', theirTifo: 'roaring-lion', kickoffSide: 'opponent', lastAttacker: 'player', theirGoals: 0 }), FX);
    expect(mine.base.id).toBe('copenhagen-lion');
  });

  it('a save: ooh from the shooter\'s end, applause from the keeper\'s', () => {
    const d = warm(new CrowdDirector('milan-devil'));
    const shot: Possession = { attacker: 'player', zone: 'opponent' };
    d.update(T0, outcome(shot, 'opponent', 'o-3'), crowd(), FX);
    const f = d.update(T0 + CROWD_TIMING.saveDelay + 0.5, outcome(shot, 'opponent', 'o-3'), crowd(), FX);
    expect(f.sides.you?.scene.id).toMatch(/^react-ooh/);
    expect(f.sides.them?.scene.id).toMatch(/^react-applause/);
  });

  it('a big chance: the attacking end rises', () => {
    const d = warm(new CrowdDirector('milan-devil'));
    const f = d.update(T0, idle({ attacker: 'opponent', zone: 'opponent' }), crowd(), FX);
    expect(f.sides.them?.scene.id).toMatch(/^big-chance/);
    expect(f.sides.you).toBeNull();
  });

  it('streaks, helplines against you and the last round', () => {
    const d = warm(new CrowdDirector('milan-devil'));
    let f = d.update(T0, idle(), crowd({ streaks: { opponent: 'opponent-3' } }), FX);
    expect(f.sides.them?.scene.id).toMatch(/^thunderclap/);
    f = d.update(T0 + 0.1, idle(), crowd({ streaks: { opponent: 'opponent-3' }, jeer: 'card-4' }), FX);
    expect(f.sides.you?.scene.id).toMatch(/^react-jeer/);
    f = d.update(T0 + 5, idle(), crowd({ finalRound: true, level: true }), FX);
    expect(f.base.id).toBe('react-lights');
    expect(f.dim).toBeLessThan(1);
    f = d.update(T0 + 5 + CROWD_TIMING.lights + 2, idle(), crowd({ finalRound: true, level: true }), FX);
    expect(f.base.id).toBe('react-lights');
    f = d.update(T0 + 5 + CROWD_TIMING.lights + 3, idle(), crowd({ finalRound: true, level: false }), FX);
    expect(f.base.id).toBe('idle');
  });

  it('the last round raises your tifo first, then the lights', () => {
    const d = warm(new CrowdDirector('milan-devil'), crowd({ tifo: 'devil-reveal' }));
    const c = crowd({ tifo: 'devil-reveal', finalRound: true });
    expect(d.update(T0, idle(), c, FX).base.id).toBe('milan-devil');
    expect(d.update(T0 + CROWD_TIMING.tifo + 0.5, idle(), c, FX).base.id).toBe('react-lights');
  });

  it('raises the last round\'s tifo without moving the camera while you pick or answer', () => {
    const d = warm(new CrowdDirector('milan-devil'), crowd({ tifo: 'roaring-lion' }));
    const last = (busy: boolean) => crowd({ tifo: 'roaring-lion', finalRound: true, busy });
    const [at] = CROWD_TIMING.shot.lastRound;
    d.update(T0, idle(), last(true), FX);
    const picking = d.update(T0 + at + 0.1, idle(), last(true), FX);
    expect(picking.shot).toBe(false);
    expect(picking.base.id).not.toBe('idle');
    // Picked while the shot would have run: it does not start late.
    expect(d.update(T0 + at + 0.2, idle(), last(false), FX).shot).toBe(false);
  });

  it('gives the side that waits the wide shot, until its own turn comes', () => {
    const d = warm(new CrowdDirector('milan-devil'), crowd({ tifo: 'roaring-lion' }));
    const last = (busy: boolean) => crowd({ tifo: 'roaring-lion', finalRound: true, busy });
    const [at] = CROWD_TIMING.shot.lastRound;
    d.update(T0, idle(), last(false), FX);
    expect(d.update(T0 + at + 0.1, idle(), last(false), FX).shot).toBe(true);
    expect(d.update(T0 + at + 0.5, idle(), last(true), FX).shot).toBe(false);
    expect(d.update(T0 + at + 0.6, idle(), last(false), FX).shot).toBe(false);
  });

  it('skips the kick-off tifo when the stadium appears mid-match', () => {
    const d = new CrowdDirector('milan-devil');
    expect(d.update(0, idle(), crowd({ kickoff: false, tifo: 'roaring-lion' }), FX).base.id).toBe('idle');
    expect(d.update(3, idle(), crowd({ kickoff: false, tifo: 'roaring-lion' }), FX).shot).toBe(false);
  });

  it('ignores what was already true when the stadium appeared', () => {
    const d = new CrowdDirector('milan-devil');
    d.update(0, idle(), crowd({ jeer: 'card-1', streaks: { player: 'player-3' } }), FX);
    const f = d.update(CROWD_TIMING.kickoff + 1, idle(), crowd({ jeer: 'card-1', streaks: { player: 'player-3' } }), FX);
    expect(f.sides.you).toBeNull();
  });
});

describe('crowd input from the match', () => {
  const base: MatchState = { ...IDLE, stage: 'play' };
  it('knows when the screen is yours to use', () => {
    const busy = (over: Partial<MatchState>) => crowdInput({ ...base, ...over }, teams, null).busy;
    const mine: Possession = { attacker: 'player', zone: 'centre' };
    expect(busy({ battleStep: 'category', possession: mine })).toBe(true);
    expect(busy({ battleStep: 'category', possession: { ...mine, attacker: 'opponent' } })).toBe(false);
    expect(busy({ battleStep: 'mcq' })).toBe(true);
    expect(busy({ battleStep: 'numeric' })).toBe(true);
    expect(busy({ battleStep: 'outcome' })).toBe(false);
    expect(busy({ stage: 'shootout', battleStep: 'outcome' })).toBe(true);
  });

  it('finds a 3-in-a-row streak, the rival\'s helplines and the final whistle', () => {
    const s: MatchState = { ...base, answerLog: { player: ['wrong', 'correct', 'correct', 'correct'], opponent: ['correct', 'correct'] } };
    const c = crowdInput(s, teams, null);
    expect(c.streaks.player).toBe('player-4');
    expect(c.streaks.opponent).toBeUndefined();
    const won = crowdInput({ ...base, round: 9, battleStep: 'outcome', score: { player: 2, opponent: 1 }, outcome: { kind: 'turnover', next: { attacker: 'player', zone: 'own' }, roundOver: true } }, teams, null);
    expect(won.winner).toBe('player');
    expect(won.finalRound).toBe(true);
  });
});
