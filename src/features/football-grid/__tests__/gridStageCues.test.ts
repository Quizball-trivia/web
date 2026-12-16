import { describe, expect, it } from 'vitest';
import { createStageCue } from '@/features/stage/stageCue';
import { gridStageCues } from '../gridStageCues';

const before = { phase: 'turn' as const, currentPlayerUserId: 'me', turnNumber: 3, claims: [], winnerUserId: null };
const claim = { claimantUserId: 'me', cellIndex: 2, turnNumber: 3, footballPlayerId: 'p' };
const after = { ...before, currentPlayerUserId: 'them', turnNumber: 4, claims: [claim] };
const target = (cell: number) => ({ x: cell * 100, y: 50 });

describe('live Tic-Tac-Toe stage', () => {
  it('kicks once at the confirmed cell from the viewer’s side', () => {
    const cue = createStageCue();
    gridStageCues(before, after, 'me', cue, target);
    gridStageCues(after, { ...after }, 'me', cue, target);
    expect(cue.active).toBe(1);
    expect(cue.events.filter(e => e.kind === 'kick')).toMatchObject([{ seat: 0, target: { x: 200, y: 50 } }]);
  });

  it('uses a flat reaction for an opponent claim without a projected board', () => {
    const cue = createStageCue();
    gridStageCues(before, after, 'them', cue, () => null);
    expect(cue.events.at(-1)).toMatchObject({ kind: 'correct', seat: 1 });
  });

  it('does not replay old claims on resume or a jump in turns', () => {
    const cue = createStageCue();
    gridStageCues(null, after, 'me', cue, target);
    gridStageCues(before, { ...after, turnNumber: 6 }, 'me', cue, target);
    gridStageCues({ ...before, phase: 'paused' }, after, 'me', cue, target);
    expect(cue.events.map(e => e.kind)).toEqual(['turn']);
  });

  it('celebrates a confirmed win once, without delaying the result for a kick', () => {
    const cue = createStageCue();
    const won = { ...after, phase: 'terminal' as const, winnerUserId: 'me' };
    gridStageCues(before, won, 'me', cue, target);
    gridStageCues(won, won, 'me', cue, target);
    expect(cue.events).toMatchObject([{ kind: 'win', seat: 0 }]);
  });
});
