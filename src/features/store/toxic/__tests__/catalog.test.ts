import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';

import { TOXIC_CELEBRATIONS, TOXIC_EMOTES, TOXIC_ITEMS, TOXIC_REEL, TOXIC_SHELF, clipOf, momentsOf } from '../catalog';
import { clearToxicInterest, freshInterest, noteToxicInterest } from '../interest';

describe('the Toxic Cards', () => {
  it('are 17 celebrations and 29 emotes in 21 items, each once', () => {
    expect(TOXIC_CELEBRATIONS).toBe(17);
    expect(TOXIC_EMOTES).toBe(29);
    expect(TOXIC_SHELF['toxic-celebrations']).toHaveLength(17);
    expect(TOXIC_ITEMS).toHaveLength(21);
    expect(new Set(TOXIC_ITEMS.map((item) => item.slug)).size).toBe(21);
  });

  it('says every moment one plays at, its own first', () => {
    expect(momentsOf('stamp')).toEqual(['gridSquare', 'auctionWon']);
    expect(momentsOf('doormat')).toEqual(['kickoffWon']);
    expect(momentsOf('clown')).toEqual(['auctionTitle', 'gridWon']);
  });

  it('every celebration has its recorded clip and still', () => {
    const file = (path: string) => join(process.cwd(), 'public', path);
    for (const item of TOXIC_ITEMS) if (item.kind !== 'emotes') for (const path of Object.values(clipOf(item.id))) expect(existsSync(file(path)), path).toBe(true);
  });

  it('every item and set has its words', () => {
    const { toxic } = JSON.parse(readFileSync(join(process.cwd(), 'src/messages/en.json'), 'utf8')).store;
    for (const item of TOXIC_SHELF['toxic-emotes']) expect(toxic.set[item.id], item.id).toBeTruthy();
    expect(TOXIC_REEL.every(({ art }) => TOXIC_ITEMS.some((item) => item.id === art))).toBe(true);
  });
});

describe('why the next result screen offers them', () => {
  const read = () => freshInterest(JSON.parse(window.sessionStorage.getItem('store:toxic-interest') ?? 'null'));
  beforeEach(() => window.sessionStorage.clear());

  it('having asked for one beats having been hit by one, and it is forgotten after the match', () => {
    noteToxicInterest('rival');
    expect(read()?.why).toBe('rival');
    noteToxicInterest('locked');
    noteToxicInterest('rival');
    expect(read()?.why).toBe('locked');
    expect(freshInterest({ why: 'locked', at: 0 }, 21 * 60_000)).toBeNull();
    clearToxicInterest();
    expect(read()).toBeNull();
  });
});
