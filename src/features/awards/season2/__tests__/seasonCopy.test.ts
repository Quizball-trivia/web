import { FLAIR_COPY } from '@/features/flair/copy/all';
import { describe, expect, it } from 'vitest';
import { SEASON_COPY, georgian, seasonText } from '../copy';
import { en } from '../copy/en';

const leaves = (o: unknown, prefix = ''): Array<[string, string]> =>
  typeof o === 'string' ? [[prefix, o]] : Object.entries(o as Record<string, unknown>).flatMap(([k, v]) => leaves(v, prefix ? `${prefix}.${k}` : k));
const placeholders = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
const enLeaves = new Map(leaves(en));

describe('season awards copy', () => {
  it('covers all app languages', () => {
    expect(Object.keys(SEASON_COPY).sort()).toEqual(['ar', 'de', 'el', 'en', 'es', 'fr', 'id', 'it', 'ka', 'pt', 'ru', 'tr']);
  });
  for (const [locale, copy] of Object.entries(SEASON_COPY)) {
    it(`${locale}: the same keys and {placeholders} as English, nothing empty`, () => {
      const mine = new Map(leaves(copy));
      expect([...mine.keys()].sort()).toEqual([...enLeaves.keys()].sort());
      const wrong = [...mine].filter(([k, v]) => v.trim() === '' || placeholders(v).join() !== placeholders(enLeaves.get(k)!).join()).map(([k]) => k);
      expect(wrong).toEqual([]);
    });
  }
  it('formats in the player’s language', () => {
    const ka = seasonText('ka');
    expect(ka.weekday(2)).not.toBe('Tuesday');
    expect(seasonText('en').weekday(2)).toBe('Tuesday');
    expect(seasonText('de').num(21000)).toBe('21.000');
    expect(seasonText('en').game('quiz_match')).toBe('Kick Off');
  });
  it('formats Georgian without Intl (Chrome has no Georgian data)', () => {
    const ka = georgian(SEASON_COPY.ka, FLAIR_COPY.ka);
    expect(ka.day('2026-08-16')).toBe('16 აგვ');
    expect(ka.weekday(2)).toBe('სამშაბათი');
    expect(ka.hour(17)).toBe('17:00');
    expect(ka.num(12967)).toBe('12\u00a0967');
    expect(ka.monthYear('2026-05')).toBe('მაისი, 2026');
    expect(ka.country('gr')).toBe('საბერძნეთი');
  });
});
