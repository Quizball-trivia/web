import { describe, expect, it } from 'vitest';
import { TttDirector } from '../ttt3d.director';
import { initialState, reduce, settle, INTRO_MS, type TttState } from '../ttt3d.game';
import { TTT_FOOTBALLERS, fits } from '../ttt3d.fixtures';
import { boardOf } from '../ttt3d.game';

const teams = { colors: { you: ['#1E9E4A', '#FFFFFF'] as [string, string], them: ['#C8102E', '#FFFFFF'] as [string, string] }, yourEnd: -1 as const };
const fitting = (s: TttState, cell: number) => TTT_FOOTBALLERS.find((f) => fits(f, boardOf(s), cell) && !s.cells.some((c) => c?.name === f.name))!.name;

describe('3D Tic-Tac-Toe director', () => {
  it('plays a claim: the ball flies, lands, and the name shows once it has landed', () => {
    const d = new TttDirector(teams);
    d.init(Array(9).fill(null), null, [], false, 0);
    d.consume([{ id: 1, kind: 'claim', cell: 4, by: 'you', name: 'Iker Montañés' }], 10);
    expect(d.label(4, 10)?.on).toBe(false);
    expect(d.busy(10.5)).toBe(true);
    expect(d.label(4, 20)).toMatchObject({ on: true, by: 'you', name: 'Iker Montañés' });
    expect(d.busy(30)).toBe(false);
  });

  it('keeps event ids rising across a new series, and the board follows the game after it', () => {
    let s = settle(initialState(0), INTRO_MS);
    let now = INTRO_MS;
    // Three boards' worth of play until the series is over.
    while (!s.series.over) {
      while (s.status === 'play') {
        const cell = s.cells.findIndex((c) => !c);
        s = reduce(s, { type: 'answer', cell, name: fitting(s, cell), now });
        now = s.lockedUntil + 1;
      }
      if (!s.series.over) s = settle(reduce(s, { type: 'next', now }), now + 5000);
      now += 5000;
    }
    const before = s.nextId;
    const d = new TttDirector(teams);
    d.init(s.cells, s.line && s.winner ? { cells: s.line, by: s.winner } : null, s.events, false, now);
    s = reduce(s, { type: 'next', now });
    expect(s.events.at(-1)).toMatchObject({ kind: 'intro' });
    expect(s.events.at(-1)!.id).toBeGreaterThanOrEqual(before);
    d.consume(s.events, now + 0.1);
    d.reconcile(s.cells, null, now + 0.1);
    expect(d.line).toBeNull();
    // The last board's balls fade out.
    for (let i = 0; i < 9; i += 1) expect(d.tileFill(i, now + 10)).toBeNull();
  });

  it('does not replay a backlog after the loop stopped (a hidden tab): the board is reconciled instead', () => {
    const d = new TttDirector(teams);
    d.init(Array(9).fill(null), null, [], false, 0);
    d.consume([], 1);
    const cells = Array(9).fill(null);
    cells[0] = { by: 'rival' as const, name: 'Santi Varelo' };
    d.consume([{ id: 1, kind: 'claim', cell: 0, by: 'rival', name: 'Santi Varelo' }], 30);
    d.reconcile(cells, null, 30);
    // In place at once, no flight.
    expect(d.label(0, 30)).toMatchObject({ on: true, by: 'rival' });
  });
});
