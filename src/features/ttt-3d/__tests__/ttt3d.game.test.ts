import { describe, expect, it } from 'vitest';
import { TTT_BOARDS, TTT_FOOTBALLERS, fits, suggest } from '../ttt3d.fixtures';
import { CLAIM_LOCK_MS, INTRO_MS, TURN_MS, boardOf, deadBoard, initialState, pickCell, pickName, reduce, settle, type TttState } from '../ttt3d.game';

const live = (s: TttState, now: number) => settle(s, now);
const fitting = (s: TttState, cell: number) => TTT_FOOTBALLERS.find((f) => fits(f, boardOf(s), cell) && !s.cells.some((c) => c?.name === f.name))!.name;

describe('3D Tic-Tac-Toe mock game', () => {
  it('gives every square of every board at least two invented answers', () => {
    for (const board of TTT_BOARDS) {
      for (let cell = 0; cell < 9; cell += 1) expect(TTT_FOOTBALLERS.filter((f) => fits(f, board, cell)).length).toBeGreaterThanOrEqual(2);
    }
  });

  it('opens with the walk-on, then your turn', () => {
    const s = initialState(0);
    expect(s.status).toBe('intro');
    expect(s.events.map((e) => e.kind)).toEqual(['intro']);
    expect(reduce(s, { type: 'answer', cell: 4, name: fitting(s, 4), now: 10 })).toBe(s);
    expect(live(s, INTRO_MS).status).toBe('play');
  });

  it('claims a square for a name that fits, and passes the turn after the claim plays out', () => {
    let s = live(initialState(0), INTRO_MS);
    s = reduce(s, { type: 'answer', cell: 4, name: fitting(s, 4), now: INTRO_MS + 100 });
    expect(s.cells[4]?.by).toBe('you');
    expect(s.turn).toBe('rival');
    expect(s.lockedUntil).toBe(INTRO_MS + 100 + CLAIM_LOCK_MS);
    expect(s.events.at(-1)).toMatchObject({ kind: 'claim', cell: 4, by: 'you' });
  });

  it('loses the turn on a wrong, unknown or repeated name', () => {
    let s = live(initialState(0), INTRO_MS);
    const wrong = TTT_FOOTBALLERS.find((f) => !fits(f, boardOf(s), 0))!.name;
    s = reduce(s, { type: 'answer', cell: 0, name: wrong, now: INTRO_MS });
    expect(s.cells[0]).toBeNull();
    expect(s.turn).toBe('rival');
    expect(s.events.at(-1)).toMatchObject({ kind: 'miss', by: 'you' });
    const t = s.lockedUntil;
    s = reduce(s, { type: 'answer', cell: 1, name: 'Nobody Real', now: t });
    expect(s.turn).toBe('you');
    expect(s.note?.tone).toBe('good');
  });

  it('wins on three in a row, scores the series and moves to the next board', () => {
    let s = live(initialState(0), INTRO_MS);
    let now = INTRO_MS;
    const play = (cell: number) => {
      s = reduce(s, { type: 'answer', cell, name: fitting(s, cell), now });
      now = s.lockedUntil;
    };
    play(0); // you
    play(3); // rival
    play(1); // you
    play(4); // rival
    play(2); // you: top row
    expect(s.status).toBe('won');
    expect(s.winner).toBe('you');
    expect(s.line).toEqual([0, 1, 2]);
    expect(s.series.you).toBe(1);
    expect(s.events.slice(-2).map((e) => e.kind)).toEqual(['claim', 'win']);
    s = reduce(s, { type: 'next', now });
    expect(s.boardNo).toBe(1);
    expect(s.turn).toBe('rival');
    expect(s.cells.every((c) => c === null)).toBe(true);
    expect(s.events.slice(-2).map((e) => e.kind)).toEqual(['reset', 'intro']);
  });

  it('passes the turn when the clock runs out, and only then', () => {
    let s = live(initialState(0), INTRO_MS);
    expect(reduce(s, { type: 'timeout', now: INTRO_MS + TURN_MS - 1 })).toBe(s);
    s = reduce(s, { type: 'timeout', now: INTRO_MS + TURN_MS });
    expect(s.turn).toBe('rival');
  });

  it('cools down a declined draw offer', () => {
    let s = live(initialState(0), INTRO_MS);
    s = reduce(s, { type: 'requestDraw', now: INTRO_MS });
    expect(s.draw.pending).toBe('you');
    s = reduce(s, { type: 'answerDraw', accept: false, now: INTRO_MS + 1000 });
    expect(s.draw.pending).toBeNull();
    expect(reduce(s, { type: 'requestDraw', now: INTRO_MS + 1100 })).toBe(s);
  });

  it('ends a board nobody can win any more, before it is full', () => {
    const at = (by: 'you' | 'rival') => ({ by, name: by });
    const s = { ...live(initialState(0), INTRO_MS), cells: [at('you'), at('rival'), at('you'), at('you'), at('rival'), at('rival'), at('rival'), null, null] };
    const name = pickName(s, 7, () => 0, 1);
    const next = reduce(s, { type: 'answer', cell: 7, name, now: INTRO_MS + 100 });
    expect(next.cells[8]).toBeNull();
    expect(next.status).toBe('drawn');
    expect(next.series.draws).toBe(1);
  });

  it('plays the rival to win, else to block', () => {
    const cells: TttState['cells'] = Array(9).fill(null);
    cells[0] = { by: 'you', name: 'a' };
    cells[1] = { by: 'you', name: 'b' };
    expect(pickCell(cells, 'rival')).toBe(2);
    cells[3] = { by: 'rival', name: 'c' };
    cells[4] = { by: 'rival', name: 'd' };
    expect(pickCell(cells, 'rival')).toBe(5);
    expect(deadBoard(cells)).toBe(false);
  });

  it('names a fitting player when accurate, and suggests names without giving answers away', () => {
    const s = live(initialState(0), INTRO_MS);
    const name = pickName(s, 4, () => 0, 1);
    expect(fits(TTT_FOOTBALLERS.find((f) => f.name === name)!, boardOf(s), 4)).toBe(true);
    expect(suggest('var', new Set()).length).toBeGreaterThanOrEqual(2);
    expect(suggest('var', new Set(['Tomás Varelo']))).not.toContain('Tomás Varelo');
  });
});
