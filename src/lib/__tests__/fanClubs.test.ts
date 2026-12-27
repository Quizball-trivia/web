import { describe, expect, it } from 'vitest';
import clubsData from '@/data/clubs.json';
import fanClubs from '@/data/fan-clubs.json';
import fanClubNames from '@/data/fan-club-names.json';
import { foldName } from '@/features/onboarding/clubSearch';
import { findClubByName, getClub, getRegistryClub, selectableClubs } from '../clubs';

const names = fanClubNames as Record<string, string[]>;
const rows = fanClubs as string[][];
const SCRIPT: Record<number, RegExp> = { 1: /[\u10d0-\u10ff]/, 4: /[а-яё]/i, 8: /[α-ωά-ώ]/i, 11: /[\u0600-\u06ff]/ };

describe('fan clubs', () => {
  it('have ids and stored names nobody else has', () => {
    const picker = selectableClubs(null);
    expect(new Set(picker.map((club) => club.id)).size).toBe(picker.length);
    expect(new Set(picker.map((club) => club.value.toLowerCase())).size).toBe(picker.length);
    for (const [id] of rows) expect(id).toMatch(/^[a-z0-9][a-z0-9-]{1,63}$/);
  });

  it('leave every saved choice of the first list as it was', () => {
    for (const club of clubsData.filter((row) => !row.hidden)) {
      expect(getClub(club.value), club.value).toBe(getRegistryClub(club.value));
      expect(getClub(club.id)?.id).toBe(club.id);
    }
  });

  it('are found by id and by the stored name, and an app without them shows no other club', () => {
    for (const [id, value] of rows) {
      expect(getClub(id)?.value, id).toBe(value);
      expect(getClub(value)?.id, value).toBe(id);
      const before = getRegistryClub(value);
      expect(before === null || before.id === id, `${value} was ${before?.id}`).toBe(true);
    }
  });

  it('never give a game a drawn shield for a crest', () => {
    for (const [, value] of rows) expect(findClubByName(value)?.logo ?? '').not.toMatch(/^data:/);
  });

  it('have a name in twelve languages, in the right letters', () => {
    const picker = selectableClubs(null);
    expect(Object.keys(names).sort()).toEqual(picker.map((club) => club.id).sort());
    for (const [id, row] of Object.entries(names)) {
      expect(row, id).toHaveLength(13);
      expect(row[0], id).toBeTruthy();
      for (const [i, letters] of Object.entries(SCRIPT)) expect(row[Number(i)], id).toMatch(letters);
    }
  });

  it('never write two clubs of one country alike', () => {
    const country = new Map(selectableClubs(null).map((club) => [club.id, club.countryCode]));
    for (let locale = 0; locale < 12; locale += 1) {
      const seen = new Map<string, string>();
      for (const [id, row] of Object.entries(names)) {
        const shown = `${country.get(id)} ${foldName(row[locale] || row[0])}`;
        expect(seen.get(shown), `${shown}: ${id}`).toBeUndefined();
        seen.set(shown, id);
      }
    }
  });
});
