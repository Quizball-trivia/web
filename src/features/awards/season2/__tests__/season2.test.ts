import { describe, expect, it } from 'vitest';
import { S2_AWARDS, nightOrder, s2Award } from '../catalog';
import { SAMPLE_PACK, awardsOf } from '../pack';

describe('Season 2 awards', () => {
  it('every award has a unique id, and trophies carry the S2 or game plate', () => {
    expect(new Set(S2_AWARDS.map((a) => a.id)).size).toBe(S2_AWARDS.length);
    for (const a of S2_AWARDS.filter((x) => x.trophy)) expect(a.plate).toBeTruthy();
  });

  it('stacks the everyone rewards by days played', () => {
    const pack = { ...SAMPLE_PACK, players: { a: { nick: 'a', country: null, club: null, look: null, days: 3, tier: null }, b: { nick: 'b', country: null, club: null, look: null, days: 7, tier: 'Captain' as const }, c: { nick: 'c', country: null, club: null, look: null, days: 25, tier: null } }, wins: [] };
    expect(awardsOf(pack, 'a').ids).toEqual(['s2-badge']);
    expect(awardsOf(pack, 'b').ids).toEqual(['s2-badge', 's2-frame', 's2-tier-frame']);
    expect(awardsOf(pack, 'c').ids).toEqual(['s2-badge', 's2-frame', 's2-frame-live']);
  });

  it('plays medals, then cups, then trophies, the Golden Ball last', () => {
    const order = nightOrder(['s2-champion', 's2-cup-tenable', 's2-ever-present', 's2-tots', 's2-badge']).map((a) => a.id);
    expect(order).toEqual(['s2-ever-present', 's2-cup-tenable', 's2-tots', 's2-champion']);
    expect(s2Award('s2-badge')?.s2).toBe('everyone');
  });
});

describe('Wrapped window', () => {
  it('is open for 14 days from the close, then gone', async () => {
    const { wrappedOpen, wrappedUntil } = await import('../pack');
    const closed = new Date('2026-12-10T00:00:00+04:00');
    const day = (d: number) => new Date(closed.getTime() + d * 86_400_000);
    expect(wrappedOpen(new Date(closed.getTime() - 1), closed)).toBe(false);
    expect(wrappedOpen(closed, closed)).toBe(true);
    expect(wrappedOpen(day(13.99), closed)).toBe(true);
    expect(wrappedOpen(day(14), closed)).toBe(false);
    expect(wrappedUntil(closed).getTime()).toBe(day(14).getTime());
  });
});
