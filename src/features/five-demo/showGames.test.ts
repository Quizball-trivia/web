import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { closestStage } from '@/features/aproximado/closest.stage';
import { closestScale, onScale, roomClosestView, soloClosestView, type ClosestSetView } from '@/features/aproximado/closest.view';
import { buscaminasRankedScreens } from '@/features/buscaminas/BuscaminasRanked';
import { roadPoints } from '@/features/daily/stage/CareerSetPins';
import { careerCues } from '@/features/daily/stage/career.stage';
import { countdownCues } from '@/features/daily/stage/countdown.stage';
import { careerDuelScreens } from '@/features/claim-duel/CareerDuelRoom';
import { countdownDuelScreens } from '@/features/claim-duel/CountdownDuelRoom';
import { datoFalsoScreens } from '@/features/dato-falso/DatoFalsoRoom';
import { soloOddView } from '@/features/dato-falso/datoFalso.solo';
import { minutoRankedScreens } from '@/features/minuto/MinutoRanked';
import { nameChainScreens } from '@/features/name-chain/NameChainRoom';
import { soloChainView } from '@/features/name-chain/nameChain.solo';
import { tenableScreens } from '@/features/tenable/TenableRoom';
import { soloTowerView } from '@/features/tenable/tenable.solo';
import { emptySlots } from '@/features/tenable/tenable.view';
import type { StatSniperQuestion } from '@/lib/domain/dailyChallenge';
import type { RoomCue, RoomStageSpec } from '@/features/wordgames/RoomStage';
import type { RivalGame } from './RivalDemo';
import { careerGame, chainGame, closestGame, countdownGame, mineGame, minuteGame, oddGame, tenableGame } from './rivalGames';

type Shot = { seat: number; x: number; y: number; kind: string };
function recorder() {
  const shots: Shot[] = [];
  let pending: { ms: number; run: () => void }[] = [];
  const landUntil = (ms: number) => {
    const due = pending.filter((p) => p.ms <= ms);
    pending = pending.filter((p) => p.ms > ms);
    due.forEach((p) => p.run());
  };
  const on = { onIntro: vi.fn(), onTurn: vi.fn(), onCorrect: vi.fn(), onMiss: vi.fn(), onScore: vi.fn(), onWin: vi.fn(), onCelebrate: vi.fn(), onReset: vi.fn(), setBoard: vi.fn() };
  const set = { locale: 'en', say: vi.fn(), after: (ms: number, run: () => void) => void pending.push({ ms, run }), shoot: (seat: number, at: { x: number; y: number }, kind: string) => { shots.push({ seat, ...at, kind }); return kind === 'in' || kind === 'off' ? 1300 : 2300; } };
  return { cue: { me: 0, ...on, set } as unknown as RoomCue, flat: { me: 0, ...on } as unknown as RoomCue, on, set, shots, landUntil, land: () => { while (pending.length) landUntil(Infinity); } };
}

/** Plays a whole scripted match through the game's own cues. */
function playOut<V, C>(game: RivalGame<V, C>, spec: RoomStageSpec<V>, onSet: boolean) {
  const r = recorder();
  let view = game.start();
  let since = Date.now();
  spec.cues(null, view, onSet ? r.cue : r.flat);
  for (let i = 0; i < 4_000 && !game.over(view); i += 1) {
    vi.advanceTimersByTime(200);
    const next = game.tick(view, Date.now() - since, true);
    if (next === view) continue;
    spec.cues(view, next, onSet ? r.cue : r.flat);
    view = next;
    since = Date.now();
  }
  expect(game.over(view)).toBe(true);
  r.land();
  return { ...r, view };
}

const closest = { ...closestStage, cues: (p: Parameters<typeof closestGame.over>[0] | null, n: Parameters<typeof closestGame.over>[0], c: RoomCue) => closestStage.cues(p && roomClosestView(p, p.deadline), roomClosestView(n, n.deadline), c) };
const GAMES: Array<[string, RivalGame<never, never>, RoomStageSpec<never>]> = [
  ['Name Chain', chainGame, nameChainScreens.stage], ['Odd One Out', oddGame, datoFalsoScreens.stage], ['Tenable', tenableGame, tenableScreens.stage],
  ['Minesweeper', mineGame, buscaminasRankedScreens.stage], ['What Minute', minuteGame, minutoRankedScreens.stage], ['Closest Wins', closestGame, closest],
  ['Countdown', countdownGame, countdownDuelScreens.stage], ['Career Path', careerGame, careerDuelScreens.stage],
] as never;

describe('whole matches on the show set', () => {
  beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date('2026-12-16T12:00:00Z')); });
  afterEach(() => vi.useRealTimers());
  it.each(GAMES)('%s: balls fly at the set, and the match is celebrated once', (_name, game, spec) => {
    const { shots, on } = playOut(game, spec, true);
    expect(shots.length).toBeGreaterThan(1);
    for (const s of shots) {
      expect([0, 1]).toContain(s.seat);
      expect(Math.abs(s.x)).toBeLessThan(5);
      expect(s.y).toBeGreaterThan(0);
      expect(s.y).toBeLessThan(8);
    }
    expect(on.onWin).toHaveBeenCalledTimes(1);
  });
  it.each(GAMES)('%s: without the set the figures still act it out', (_name, game, spec) => {
    const { on } = playOut(game, spec, false);
    expect(on.onCorrect.mock.calls.length + on.onScore.mock.calls.length + on.onMiss.mock.calls.length).toBeGreaterThan(1);
    expect(on.onWin).toHaveBeenCalledTimes(1);
  });
});

describe('the last shot of a duel', () => {
  it('What Minute: the trophy waits for the ball that won it', () => {
    vi.useFakeTimers();
    let view = minuteGame.start();
    view = { ...view, round: 1, totalRounds: 2 };
    view = minuteGame.send(view, { type: 'guess', round: 1, minute: 45 });
    const end = { ...minuteGame.tick(view, 2_000, false), over: true, standings: [{ seat: 0, points: 3, place: 1 }, { seat: 1, points: 0, place: 2 }] };
    const r = recorder();
    minutoRankedScreens.stage!.cues(view, end, r.cue);
    expect(r.shots).toHaveLength(1);
    expect(r.on.onWin).not.toHaveBeenCalled();
    // Half a second after the ball lands, once.
    r.landUntil(2_300 + 499);
    expect(r.on.onWin).not.toHaveBeenCalled();
    r.landUntil(2_300 + 500);
    r.land();
    expect(r.on.onWin.mock.calls).toEqual([[0]]);
    vi.useRealTimers();
  });
});

describe('dailies on the show set', () => {
  it('Name Chain: every name is yours, and a clock that ran out breaks the chain', () => {
    const run = { chain: 0, totalChains: 3, chainCap: 10, links: [{ name: 'A B', game: 'B', given: true }, { name: 'B C', game: 'C', given: false }], letter: 'C', turnMs: 1, attempt: 0, last: null, open: true, settled: null, score: 4, done: false, deadline: null } as unknown as Parameters<typeof soloChainView>[0];
    const open = soloChainView(run);
    expect(open.chain.map((c) => c.by)).toEqual([null, 0]);
    expect([open.phase, open.seats[0].score, open.ended]).toEqual(['turn', 5, null]);
    const over = soloChainView({ ...run, open: false, score: 5, settled: { reason: 'time', named: 1, could: [] } } as unknown as Parameters<typeof soloChainView>[0]);
    expect([over.phase, over.seats[0].score, over.ended?.reason]).toEqual(['roundEnd', 5, 'time']);
  });
  it('Odd One Out: a card run out of time has no pick', () => {
    const view = soloOddView({ day: '', total: 10, index: 2, card: { id: 'c', category: 'clubs', subject: { name: 'X', portrait: null, kind: 'player' }, options: [{ id: '0', label: 'A', art: { kind: 'text' } }], level: 1 }, removed: ['0'], doubled: false, reveal: { fake: '0', explain: '', pick: null, points: 0 }, jokersUsed: ['cut'], marks: [], score: 3, status: 'playing', ranked: true } as unknown as Parameters<typeof soloOddView>[0]);
    expect(view.reveal?.entries).toEqual([expect.objectContaining({ pick: null, right: false })]);
    expect(view.mine.removed).toEqual([0]);
  });
  it('Tenable: the score is the floors found', () => {
    const slots = emptySlots().map((s) => (s.rank <= 2 ? { ...s, name: 'x', by: 0 } : s));
    expect(soloTowerView({ day: '', list: { title: '', asOf: null }, slots, lives: 2, maxLives: 3, misses: [], status: 'playing', endReason: null, last: null, ranked: true }).seats[0]).toMatchObject({ score: 2, lives: 2 });
  });
  it('Closest Wins: the answer is never in the view before the reveal', () => {
    const q = { id: 'q', min: 0, max: 200, step: 1, unit: '', value: 103 } as unknown as StatSniperQuestion;
    const base = { q, index: 0, questions: 10, guess: 100, total: 0, deadline: null };
    expect(JSON.stringify(soloClosestView({ ...base, last: null }))).not.toContain('103');
    expect(soloClosestView({ ...base, last: { points: 94, guess: 100 } })).toMatchObject({ answer: 103, winners: [0] });
    const r = recorder();
    closestStage.cues(soloClosestView({ ...base, last: null }), soloClosestView({ ...base, last: { points: 0, guess: 10 } }) as ClosestSetView, r.cue);
    r.land();
    expect(r.shots).toEqual([]);
    expect(r.on.onMiss).toHaveBeenCalledWith(0);
  });
  it('a wild guess is pinned at the end of the scale', () => {
    const scale = closestScale(100, [98, 5_000]);
    expect(onScale(5_000, scale)).toBe(1);
    expect(onScale(100, scale)).toBeCloseTo(0.5);
    // One year off and eight off stand apart.
    const years = closestScale(1994, [1993, 1994, 2002], 'year');
    expect(onScale(1993, years)).toBeCloseTo(0.4);
    expect(onScale(2002, years)).toBe(1);
  });
  it('Countdown: each answer is a ball at its tile, a new round is not', () => {
    const r = recorder();
    const v = { round: 0, rounds: 2, found: [] as string[], score: 0, deadline: null, seconds: 30, total: 30 };
    countdownCues(v, { ...v, found: ['A'] }, r.cue);
    countdownCues({ ...v, found: ['A'] }, { ...v, round: 1 }, r.cue);
    expect(r.shots).toHaveLength(1);
  });
  it('Career Path: the road keeps every club on the wall, and a miss goes wide', () => {
    for (let n = 1; n <= 15; n += 1) for (const p of roadPoints(n)) { expect(Math.abs(p.x)).toBeLessThan(3); expect(p.y).toBeGreaterThan(1.2); expect(p.y).toBeLessThan(5.2); }
    const r = recorder();
    const v = { index: 0, total: 10, clubs: [], answer: null, correct: false, score: 0, deadline: null };
    careerCues(v, { ...v, answer: 'X' }, r.cue);
    r.land();
    expect(r.shots[0].kind).toBe('off');
    expect(r.on.onMiss).toHaveBeenCalledWith(0);
  });
});
