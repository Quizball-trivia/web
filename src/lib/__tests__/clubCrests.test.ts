import { describe, expect, it } from 'vitest';
import { indexedClubCrest, resolveClubCrestByName, slugifyClubName } from '../clubs';

describe('slugifyClubName', () => {
  it('produces TM-style slugs from formal names', () => {
    expect(slugifyClubName('AFC Bournemouth')).toBe('afc-bournemouth');
    expect(slugifyClubName('Beşiktaş Jimnastik Kulübü')).toBe('besiktas-jimnastik-kulubu');
    expect(slugifyClubName('Borussia Mönchengladbach')).toBe('borussia-monchengladbach');
    expect(slugifyClubName('S. A. F. Botafogo')).toBe('s-a-f-botafogo');
  });
});

describe('resolveClubCrestByName', () => {
  it('never falls into the prefix trap: distinct clubs sharing a name prefix stay distinct', () => {
    expect(resolveClubCrestByName('Paris FC')?.logo).toBe('/clubs/paris-fc.webp');
    expect(resolveClubCrestByName('Los Angeles Galaxy')?.label).toBe('LA Galaxy');
    // Prefix siblings resolve to their own Transfermarkt crest, never to the registry neighbour.
    expect(resolveClubCrestByName('Sparta Rotterdam')?.logo).toMatch(/\/tm-468\.webp$/);
    expect(resolveClubCrestByName('Union Saint-Gilloise')?.logo).toMatch(/\/tm-3948\.webp$/);
    expect(resolveClubCrestByName('Deportivo Toluca')?.logo).toMatch(/\/tm-1804\.webp$/);
  });

  it('returns null (not a guess) for clubs with no crest art anywhere', () => {
    expect(resolveClubCrestByName('Made Up Release Fixture Club')).toBeNull();
    expect(resolveClubCrestByName('Atlético Nacional')?.logo ?? '').not.toMatch(/club-logos\/wl-/);
    expect(resolveClubCrestByName(null)).toBeNull();
    expect(resolveClubCrestByName('')).toBeNull();
  });
});

describe('indexedClubCrest', () => {
  it('finds Transfermarkt crests by name and ignores bracketed notes', () => {
    expect(indexedClubCrest('Degerfors')).toMatch(/\/tm-3641\.webp$/);
    expect(indexedClubCrest('Montpellier (loan)')).toMatch(/\/tm-969\.webp$/);
    expect(indexedClubCrest('Real Valladolid')).toMatch(/\/tm-366\.webp$/);
    expect(indexedClubCrest('Made Up Release Fixture Club')).toBeNull();
    expect(indexedClubCrest(null)).toBeNull();
    expect(indexedClubCrest('   ')).toBeNull();
    expect(indexedClubCrest('constructor')).toBeNull();
    expect(indexedClubCrest('América')).toBeNull();
    expect(indexedClubCrest('ტორპედო')).toBeNull();
    expect(indexedClubCrest('Brøndby IF')).toBe(indexedClubCrest('Bröndby IF'));
    expect(indexedClubCrest('FC Nordsjælland')).toBe(indexedClubCrest('FC Nordsjaelland'));
    expect(indexedClubCrest('FC Nordsjælland')).toMatch(/\/tm-2778\.webp$/);
  });
});
