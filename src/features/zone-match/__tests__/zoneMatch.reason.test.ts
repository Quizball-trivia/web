import { describe, expect, it } from 'vitest';
import { MATCH_ROUNDS, resolveBattle, type Possession } from '../zoneMatch.rules';
import { GLOVES_SAVE_NOTE, IDLE, type MatchState } from '../zoneMatch.machine';
import { describeOutcome, outcomeReason, type ReasonInput } from '../zoneMatch.reason';

const at = (attacker: 'player' | 'opponent', zone: Possession['zone']): Possession => ({ attacker, zone });
/** The player answered `player`, the opponent `opponent` (0 is right). */
const answered = (player: boolean, opponent: boolean, patch: Partial<ReasonInput> = {}): ReasonInput => ({
  note: null,
  answers: { player: player ? 0 : 1, opponent: opponent ? 0 : 1, correct: 0 },
  tiebreak: false,
  results: [],
  ...patch,
});

describe('outcome reasons', () => {
  it('says a clean steal in one plain line: which way the ball went', () => {
    const from = at('opponent', 'centre');
    const r = describeOutcome(from, resolveBattle(from, 'player', { cleanSteal: true }), answered(true, false));
    expect(r.line).toBe('You move closer to their goal');
    expect(r.marks).toEqual({ player: 'right', opponent: 'wrong' });
    expect(r).toMatchObject({ kind: 'forward', fromColumn: 1, toColumn: 2, side: 'player', zones: 1 });
  });

  it('adds nothing to a goal: the title and the scorer say it', () => {
    const from = at('opponent', 'own');
    const r = describeOutcome(from, resolveBattle(from, 'player', { cleanSteal: true }), answered(true, false));
    expect(r.line).toBe('');
    expect(r).toMatchObject({ kind: 'goal', toColumn: 3 });
  });

  it('keeps the spot for a tiebreak win, both wrong and a Gloves save', () => {
    const from = at('opponent', 'centre');
    expect(describeOutcome(from, resolveBattle(from, 'player'), answered(true, true, { tiebreak: true })).line).toBe('You take the ball');
    expect(describeOutcome(from, resolveBattle(from, null), answered(false, false)).line).toBe('Your ball next');
    const shot = at('opponent', 'opponent');
    const saved = describeOutcome(shot, resolveBattle(shot, 'player'), { note: GLOVES_SAVE_NOTE, answers: null, tiebreak: false, results: [] });
    expect(saved.line).toBe('Goalkeeper Gloves — saved — ball changes hands, same spot');
    expect(saved.marks).toEqual({ player: null, opponent: null });
  });

  it('says an advance from this seat, theirs as theirs', () => {
    const line = (from: Possession) => describeOutcome(from, resolveBattle(from, from.attacker), answered(from.attacker === 'player', from.attacker === 'opponent')).line;
    expect(line(at('player', 'own'))).toBe('You move closer to their goal');
    expect(line(at('opponent', 'own'))).toBe('They move closer to your goal');
  });

  it('sends the ball to nobody after the last attack', () => {
    const from = at('player', 'centre');
    const last = { last: true };
    const lost = describeOutcome(from, resolveBattle(from, 'opponent'), answered(true, true, { tiebreak: true, ...last }));
    expect(lost.line).toBe('Both right · their number was closer');
    expect(lost).toMatchObject({ kind: 'over', fromColumn: 1, toColumn: 1, zones: 0 });
    expect(describeOutcome(from, resolveBattle(from, null), answered(false, false, last)).line).toBe('Both missed');
    expect(describeOutcome(from, resolveBattle(from, 'opponent', { cleanSteal: true }), answered(false, true, last)).line).toBe('You missed, they got it');
    const shot = at('player', 'opponent');
    expect(describeOutcome(shot, resolveBattle(shot, 'player'), answered(true, false, last))).toMatchObject({ kind: 'goal', toColumn: 3 });
  });

  it('finds the last attack in the match itself', () => {
    const from = at('player', 'centre');
    const result = (over: Partial<MatchState>) => outcomeReason({ ...IDLE, stage: 'play', battleStep: 'outcome', outcomeFrom: from, outcome: resolveBattle(from, null), ...over } as MatchState)!.kind;
    expect(result({ round: MATCH_ROUNDS - 1 })).toBe('over');
    expect(result({ round: MATCH_ROUNDS - 2 })).toBe('spot');
    expect(result({ stage: 'shootout', round: MATCH_ROUNDS })).toBe('over');
  });

  it('follows the move of a Gloves save that breaks forward with Counter-Attack', () => {
    const shot = at('opponent', 'opponent');
    const outcome = resolveBattle(shot, 'player', { defenderSteps: 1 });
    const r = describeOutcome(shot, outcome, { note: GLOVES_SAVE_NOTE, answers: null, tiebreak: false, results: [{ card: 'goalkeeper-gloves', side: 'player' }, { card: 'counter-attack', side: 'player' }] });
    expect(r.line).toBe('Goalkeeper Gloves — saved: +1 zone (Counter-Attack +1)');
    expect(r).toMatchObject({ kind: 'forward', fromColumn: 0, toColumn: 1, side: 'player', zones: 1 });
  });

  it('names the cards that add zones, and the bus', () => {
    const from = at('player', 'own');
    const armband = describeOutcome(from, resolveBattle(from, 'player', { attackerSteps: 2 }), answered(true, false, { results: [{ card: 'captains-armband', side: 'player' }] }));
    expect(armband.line).toBe("You got it, they missed — +2 zones (Captain's Armband +1)");
    const held = describeOutcome(at('player', 'centre'), resolveBattle(at('player', 'centre'), 'player', { holdGround: true }), answered(true, false));
    expect(held.line).toBe('You got it, they missed — Park the Bus: no ground');
  });
});
