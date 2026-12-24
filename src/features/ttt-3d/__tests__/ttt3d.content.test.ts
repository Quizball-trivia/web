import { afterEach, describe, expect, it } from 'vitest';
import { TTT_BOARDS, TTT_FOOTBALLERS, findFootballer, fits, parseRealPack, setTttContent, tttContent } from '../ttt3d.fixtures';
import { gridState, SELF_ID, RIVAL_ID } from '../ttt3d.grid';
import { initialState, reduce, settle, type TttState } from '../ttt3d.game';

// Invented-universe stand-ins only (the repository is public): two namesakes that fold to the same name.
const crit = (id: string) => ({ id, label: id, family: 'club', key: id, labelKa: id, assetKey: null, difficulty: 'normal' });
const pack = (answers: string[][]) => ({
  boards: [{ rows: [crit('r1'), crit('r2'), crit('r3')], cols: [crit('c1'), crit('c2'), crit('c3')], answers }],
  footballers: [
    { name: 'Tavó', id: 'a', image: null },
    { name: 'Tavô', id: 'b', image: null },
    { name: 'Other Name', id: 'c', image: null },
  ],
});
const nine = (cell0: string[]) => [cell0, ...Array.from({ length: 8 }, () => ['Other Name'])];

afterEach(() => setTttContent(null));

describe('lab content', () => {
  it('rejects a malformed pack and keeps the invented boards', () => {
    expect(parseRealPack(null)).toBeNull();
    expect(parseRealPack({ ...pack(nine(['Tavó'])), boards: [{ ...pack(nine(['Tavó'])).boards[0], rows: [crit('r1'), crit('r2')] }] })).toBeNull();
    expect(parseRealPack(pack(nine(['Nobody'])))).toBeNull();
    expect(parseRealPack(pack([['Tavó']]))).toBeNull();
    expect(tttContent.boards).toBe(TTT_BOARDS);
    expect(tttContent.footballers).toBe(TTT_FOOTBALLERS);
  });

  it('judges a namesake by the one that fits the square', () => {
    const content = parseRealPack(pack(nine(['Tavô'])));
    expect(content).not.toBeNull();
    setTttContent(content);
    const board = tttContent.boards[0];
    const f = findFootballer('tavo', (x) => fits(x, board, 0));
    expect(f?.name).toBe('Tavô');
    expect(findFootballer('Tavó')?.name).toBe('Tavó');
  });
});

describe('turn hand-over', () => {
  it('shows your turn only once the claim has played out', () => {
    const timing = { introMs: 100, claimLockMs: 1000, missLockMs: 500, nextBoardMs: 100 };
    let s: TttState = settle(initialState(0, 1, timing), 100);
    expect(gridState(s, 100).currentPlayerUserId).toBe(SELF_ID);
    const name = TTT_FOOTBALLERS.find((f) => fits(f, TTT_BOARDS[0], 4))!.name;
    s = reduce(s, { type: 'answer', cell: 4, name, now: 200 });
    expect(gridState(s, 300).currentPlayerUserId).toBe(RIVAL_ID);
    s = reduce(s, { type: 'answer', cell: 0, name: 'Nobody At All', now: 1300 });
    // The rival's miss hands the turn back after its lock: until then it still reads as the rival's.
    expect(gridState(s, 1400).currentPlayerUserId).toBe(RIVAL_ID);
    expect(gridState(s, 1900).currentPlayerUserId).toBe(SELF_ID);
  });

  it('counts each game shown, across a new series', () => {
    const s = initialState(0);
    expect(s.round).toBe(0);
    expect(reduce(s, { type: 'start', now: 10 }).round).toBe(1);
  });
});

describe('draw offers', () => {
  it('is answered as the live bot does', async () => {
    const { rivalTakesDraw } = await import('../ttt3d.game');
    const at = (by: 'you' | 'rival') => ({ by, name: by });
    const base = initialState(0);
    const [y, r] = [at('you'), at('rival')];
    // An even, early board: it plays on. Late (six squares taken): it settles.
    expect(rivalTakesDraw({ ...base, cells: [y, null, null, null, null, null, null, null, r] })).toBe(false);
    expect(rivalTakesDraw({ ...base, cells: [y, r, y, y, r, r, null, null, null] })).toBe(true);
    // Only one side can still win the middle row: never when that is the rival, always when it is you.
    expect(rivalTakesDraw({ ...base, cells: [y, r, y, r, r, null, y, y, r] })).toBe(false);
    expect(rivalTakesDraw({ ...base, cells: [r, y, r, y, y, null, r, r, y] })).toBe(true);
    // Every line already holds both colours: nobody can win.
    const dead = { ...base, cells: [y, r, y, y, r, r, r, y, null] };
    expect(rivalTakesDraw(dead)).toBe(true);
  });
});
