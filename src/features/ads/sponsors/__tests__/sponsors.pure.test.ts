import { describe, expect, it } from 'vitest';
import { creativeKey, parseSponsorFeed, safeHttpUrl } from '../feed';
import { linkLabel, sponsorLink } from '../links';
import { loopSlots, slotAt, sponsorAt } from '../loop';

const slot = (lineId: string, extra: Record<string, unknown> = {}) => ({ lineId, campaignId: 'c-' + lineId, brand: 'Telco', text: 'Telco', line: 'Double data', bg: '#101010', fg: '#ffee00', imageUrl: null, ...extra });
const card = (lineId: string) => ({ ...slot(lineId), headline: 'Double data all winter', code: 'QUIZ2X', url: 'https://telco.example/offer' });

describe('the sponsor loop', () => {
  const loop = { slots: 8, seconds: 8 };
  it('cuts time into slots and goes round', () => {
    expect(slotAt(0, loop)).toEqual({ turn: 0, index: 0 });
    expect(slotAt(7.99, loop).index).toBe(0);
    expect(slotAt(8, loop).index).toBe(1);
    expect(slotAt(63.9, loop).index).toBe(7);
    expect(slotAt(64, loop)).toEqual({ turn: 8, index: 0 });
    expect(slotAt(-1, loop).index).toBe(7);
  });
  it('gives the slot to its sponsor and leaves the others to the house', () => {
    const a = parseSponsorFeed({ loop, boards: [slot('a'), null, slot('b'), slot('b')] })!;
    expect(a.boards).toHaveLength(8);
    expect(sponsorAt(1, a.loop, a.boards)?.lineId).toBe('a');
    expect(sponsorAt(9, a.loop, a.boards)).toBeNull();
    expect(sponsorAt(17, a.loop, a.boards)?.lineId).toBe('b');
    expect(sponsorAt(25, a.loop, a.boards)?.lineId).toBe('b');
    expect(sponsorAt(40, a.loop, a.boards)).toBeNull();
    expect(sponsorAt(65, a.loop, a.boards)?.lineId).toBe('a');
  });
  it('counts a slot for its own line, even when two lines share one creative', () => {
    const feed = parseSponsorFeed({ loop: { slots: 4, seconds: 8 }, boards: [slot('first'), slot('second'), null, slot('first')] })!;
    const faces = new Map<string, object>();
    const slots = loopSlots(feed.boards, (s) => {
      const key = creativeKey(s);
      if (!faces.has(key)) faces.set(key, {});
      return faces.get(key);
    });
    expect(faces.size).toBe(1);
    expect(slots.map((s) => s?.lineId ?? null)).toEqual(['first', 'second', null, 'first']);
    expect(slots[0]!.face).toBe(slots[1]!.face);
    expect(loopSlots(feed.boards, () => undefined)).toEqual([null, null, null, null]);
  });
  it('survives a broken loop', () => {
    expect(slotAt(5, { slots: 0, seconds: 0 })).toEqual({ turn: 0, index: 0 });
    expect(slotAt(Number.NaN, loop)).toEqual({ turn: 0, index: 0 });
  });
});

describe('the served feed', () => {
  it('is nothing when nothing is sold', () => {
    expect(parseSponsorFeed(null)).toBeNull();
    expect(parseSponsorFeed('<html>')).toBeNull();
    expect(parseSponsorFeed({})).toBeNull();
    expect(parseSponsorFeed({ market: 'GE', loop: { slots: 8, seconds: 8 }, boards: Array(8).fill(null), queue: null, result: null, home: null, daily: null })).toBeNull();
  });
  it('keeps cards when the loop is unusable, and drops the boards', () => {
    const feed = parseSponsorFeed({ loop: { slots: 0, seconds: 8 }, boards: [slot('a')], home: card('h') })!;
    expect(feed.boards).toEqual([]);
    expect(feed.home?.headline).toBe('Double data all winter');
  });
  it('cleans what it is given', () => {
    const feed = parseSponsorFeed({ loop: { slots: 2, seconds: 5 }, boards: [slot('a', { bg: 'url(x)', fg: 'red', imageUrl: 'javascript:alert(1)' }), { text: 'no id' }], result: { ...card('r'), url: 'javascript:alert(1)' } })!;
    expect(feed.boards[0]).toMatchObject({ bg: '#0B1430', fg: '#FFFFFF', imageUrl: null });
    expect(feed.boards[1]).toBeNull();
    expect(feed.result?.url).toBe('');
  });
  it('accepts https, and http only on this machine', () => {
    expect(safeHttpUrl('https://cdn.example/a.png')).toBe('https://cdn.example/a.png');
    expect(safeHttpUrl('http://localhost:4599/a.png')).toBe('http://localhost:4599/a.png');
    expect(safeHttpUrl('http://cdn.example/a.png')).toBeNull();
    expect(safeHttpUrl('data:image/png;base64,AAAA')).toBeNull();
  });
  it('carries the token, or none', () => {
    expect(parseSponsorFeed({ token: 'signed.abc', loop: { slots: 1, seconds: 5 }, boards: [slot('a')] })!.token).toBe('signed.abc');
    expect(parseSponsorFeed({ loop: { slots: 1, seconds: 5 }, boards: [slot('a')] })!.token).toBe('');
    expect(parseSponsorFeed({ token: 42, loop: { slots: 1, seconds: 5 }, boards: [slot('a')] })!.token).toBe('');
  });
  it('tells creatives apart by what is drawn', () => {
    expect(creativeKey(parseSponsorFeed({ loop: { slots: 1, seconds: 5 }, boards: [slot('a')] })!.boards[0]!))
      .toBe(creativeKey(parseSponsorFeed({ loop: { slots: 1, seconds: 5 }, boards: [slot('other-line')] })!.boards[0]!));
  });
});

describe('sponsor links', () => {
  it('tags a plain link', () => {
    expect(sponsorLink('https://telco.example/offer', 'camp-1')).toBe('https://telco.example/offer?utm_source=quizball&utm_medium=sponsor&utm_campaign=camp-1');
    expect(sponsorLink('https://telco.example/offer?plan=x#top', 'camp-1')).toBe('https://telco.example/offer?plan=x&utm_source=quizball&utm_medium=sponsor&utm_campaign=camp-1#top');
  });
  it("leaves the sponsor's own utm tags alone", () => {
    expect(sponsorLink('https://telco.example/?utm_source=their-own', 'camp-1')).toBe('https://telco.example/?utm_source=their-own');
    expect(sponsorLink('https://telco.example/?UTM_Campaign=x', 'camp-1')).toBe('https://telco.example/?UTM_Campaign=x');
  });
  it('refuses anything that is not a web address', () => {
    expect(sponsorLink('javascript:alert(1)', 'c')).toBeNull();
    expect(sponsorLink('', 'c')).toBeNull();
    expect(sponsorLink('telco.example', 'c')).toBeNull();
  });
  it('reads like an address', () => {
    expect(linkLabel('https://www.telco.example/offer/')).toBe('telco.example/offer');
  });
});
