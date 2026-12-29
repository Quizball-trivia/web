import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LOCALES } from '@/lib/i18n/locale-config';
import { playableSlots } from '@/features/matchday-loadout/moments';
import { resolveBattle, type Possession } from '../zoneMatch.rules';
import { buildScript } from '../zoneMatch3d.director';
import { NO_CARDS } from '../zoneMatch3d.fx';
import { isDarkArt, playScript, type ScenePlay } from '../dark-arts/host/play';
import { createSceneHost } from '../dark-arts/host/sceneHost';
import { MOMENTS, MOMENT_IDS, MOMENT_TIMING, pickMoment, saleSceneShown, type Moment } from '../dark-arts/moments';
import { shootoutMirrored } from '../emotePlace';
import { ART_IDS, darkArtName, momentCopy } from '../dark-arts/names';

const ALL = [...new Set(MOMENT_IDS.flatMap((moment) => [...MOMENTS[moment]]))];
const CASES = MOMENT_IDS.flatMap((moment) => MOMENTS[moment].map((art) => [moment, art] as [Moment, string]));

/** Every number anywhere in a value. */
function numbers(value: unknown, out: number[] = []): number[] {
  if (typeof value === 'number') out.push(value);
  else if (value && typeof value === 'object') Object.values(value).forEach((v) => numbers(v, out));
  return out;
}

describe('the Dark Arts by moment', () => {
  it.each(CASES)('%s: %s can be drawn from its first picture to its last, both ways round', (moment, art) => {
    expect(isDarkArt(art)).toBe(true);
    const { length, rate } = MOMENT_TIMING[moment];
    for (const dir of [1, -1] as const) {
      const script = playScript({ art, dir, rate })!;
      for (let t = 0; t <= length + 1; t += 0.05) {
        for (const side of ['player', 'opponent'] as const) {
          const actor = script.actor(side, t);
          expect(actor.kind).toBe('move');
          expect(numbers(actor).every(Number.isFinite), `${side} at ${t}`).toBe(true);
        }
        expect(numbers(script.fx!(t).scene).every(Number.isFinite), `props at ${t}`).toBe(true);
        expect(script.cam!(t)).toBeTruthy();
      }
    }
  });

  it('has a name for each and for every moment in every language', () => {
    expect([...ART_IDS].sort()).toEqual([...ALL].sort());
    for (const { code } of LOCALES) {
      const names = ART_IDS.map((id) => darkArtName(id, code));
      expect(names.every(Boolean), code).toBe(true);
      expect(new Set(names).size, code).toBe(ART_IDS.length);
      expect(MOMENT_IDS.every((moment) => momentCopy(code).moments[moment]), code).toBe(true);
    }
    expect(darkArtName('siu', 'en')).toBeNull();
  });

  it('picks the same one on every screen, takes turns, and plays the equipped one', () => {
    const all = { gridSquare: [...MOMENTS.gridSquare] };
    const seen = new Set(Array.from({ length: 40 }, (_, i) => pickMoment(all, 'gridSquare', `claim-${i}`)));
    expect([...seen].sort()).toEqual([...MOMENTS.gridSquare].sort());
    // A keeper faces every second kick: across a shootout he still shows more than one.
    const saves = { kickoffSave: [...MOMENTS.kickoffSave] };
    const mixed = Array.from({ length: 200 }, (_, m) => new Set([1, 3, 5, 7, 9].map((kick) => pickMoment(saves, 'kickoffSave', `${m * 7919}:${kick}`))).size > 1);
    expect(mixed.filter(Boolean).length).toBeGreaterThan(170);
    expect(pickMoment({ ...all }, 'gridSquare', 'claim-7')).toBe(pickMoment(all, 'gridSquare', 'claim-7'));
    expect(pickMoment({ gridSquare: ['undernose'] }, 'gridSquare', 'any')).toBe('undernose');
    expect(pickMoment({ gridSquare: ['from-the-future'] }, 'gridSquare', 'any')).toBeNull();
    // Bought before it was dropped (owner 12-26): it plays no more.
    expect(pickMoment({ auctionWon: ['moneyrain'], kickoffWon: ['pramexit'] }, 'auctionWon', 'any')).toBeNull();
    expect(pickMoment(null, 'gridWon', 'any')).toBeNull();
  });

  it('stops the auction for a sale of one\'s own always, and for about a third of the others\'', () => {
    const lots = Array.from({ length: 300 }, (_, n) => `lot-${n}`);
    expect(lots.every((lot) => saleSceneShown(lot, true))).toBe(true);
    const others = lots.filter((lot) => saleSceneShown(lot, false)).length;
    expect(others).toBeGreaterThan(70);
    expect(others).toBeLessThan(130);
  });

  it('has the auction play the others\': none of its own', () => {
    expect(pickMoment({ auctionWon: ['stamp'] }, 'auctionWon', 'lot')).toBe('stamp');
    expect(pickMoment({ auctionWon: ['moneyrain'] }, 'auctionWon', 'lot')).toBeNull();
    expect(MOMENTS.auctionTitle).toEqual(MOMENTS.gridWon);
  });

  it('offers in the editor only what this build can play', () => {
    expect(playableSlots([
      { moment: 'gridSquare', owned: ['stamp', 'from-the-future'], pick: 'from-the-future' },
      { moment: 'auctionWon', owned: ['moneyrain'], pick: null },
      { moment: 'gridMiss', owned: [], pick: null },
      { moment: 'half-time', owned: ['stamp'], pick: null },
    ])).toEqual([{ moment: 'gridSquare', owned: ['stamp'], pick: null }]);
  });
});

describe('a penalty saved', () => {
  const from: Possession = { attacker: 'opponent', zone: 'opponent' };
  const saved = resolveBattle(from, 'player');
  it('is celebrated by the keeper who has one, and only on a save', () => {
    const plain = buildScript(from, saved, 0, NO_CARDS, undefined, true);
    expect(plain.savedAt).toBeDefined();
    expect(plain.cutAt).toBeUndefined();
    expect(buildScript(from, saved, 0, NO_CARDS, undefined, true, { player: 'nottoday' }).cutAt).toBeGreaterThan(plain.savedAt!);
    expect(buildScript(from, saved, 0, NO_CARDS, undefined, true, { opponent: 'nottoday' }).cutAt).toBeUndefined();
    const goal = resolveBattle(from, 'opponent');
    expect(buildScript(from, goal, 0, NO_CARDS, undefined, true, { player: 'nottoday' }).cutAt).toBeUndefined();
  });
});

describe('the scene host', () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });
  const player = { name: 'A', look: null, color: '#fff' };
  const scene = (over: Partial<ScenePlay> = {}): ScenePlay => ({ key: 'k', art: 'stamp', scorer: player, victim: player, dir: 1, at: performance.now() / 1000, length: 1, ...over });

  it('stops by itself, and refuses what it does not know', () => {
    const host = createSceneHost();
    expect(host.play(scene({ art: 'siu' }))).toBe(false);
    expect(host.play(scene())).toBe(true);
    expect(host.on(host.clock())).toBe(true);
    vi.advanceTimersByTime(1_200);
    expect(host.current).toBeNull();
  });

  it('a scene that has ended does not end the next one', () => {
    const host = createSceneHost();
    host.play(scene());
    vi.advanceTimersByTime(800);
    const next = scene({ key: 'next' });
    host.play(next);
    vi.advanceTimersByTime(500);
    expect(host.current).toBe(next);
  });
});

describe('the refusal waits for the rival\'s scene', () => {
  it('not at all when the rival has none, or only one that was dropped', async () => {
    const { gridMissSceneMs, hasMoment } = await import('../dark-arts/moments');
    expect(gridMissSceneMs({ gridMiss: ['duncecap'] })).toBe(0);
    expect(gridMissSceneMs({ gridSquare: ['stamp'] })).toBe(0);
    expect(gridMissSceneMs(null)).toBe(0);
    expect(hasMoment([null, { gridSquare: ['stamp'] }], 'gridSquare')).toBe(true);
  });
});

describe('a penalty shootout', () => {
  it('says which side this player stands on: the shooter\'s end changes with every kick', () => {
    const of = (goal: 'left' | 'right', attacker: 'player' | 'opponent', step = 'kick') => shootoutMirrored({ shootout: { goal, step, opener: 'player' }, possession: { attacker, zone: 'opponent' } } as unknown as Parameters<typeof shootoutMirrored>[0]);
    expect(of('right', 'player')).toBe(false);
    expect(of('right', 'opponent')).toBe(true);
    expect(of('left', 'player')).toBe(true);
    // Before the first kick it is the opener's.
    expect(of('right', 'opponent', 'intro')).toBe(false);
  });
});
