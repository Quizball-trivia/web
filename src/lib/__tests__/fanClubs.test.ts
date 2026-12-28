import { describe, expect, it } from 'vitest';
import clubsData from '@/data/clubs.json';
import fanClubs from '@/data/fan-clubs.json';
import registryOnly from '@/data/club-registry-only.json';
import registryLetters from '@/data/club-letters.json';
import { clubOf } from '@/features/leaderboard/boards';
import names from '@/data/club-names/all';
import { foldName } from '@/features/onboarding/clubSearch';
import { clubShield, contrast, letterColour, lettersFromName } from '../clubShield';
import { SHIELD_LETTERS } from '../clubShieldLetters';
import { findClubByName, getClub, getRegistryClub } from '../clubs';
import { clubLetters, selectableClubs } from '../fanClubs';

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

  it('leave the other hidden clubs of the registry to it: they are listed and need no fetch', () => {
    const drawn = new Set(rows.map(([id]) => id));
    expect([...registryOnly].sort()).toEqual(clubsData.filter((club) => club.hidden && !drawn.has(club.id)).map((club) => club.id).sort());
  });

  it('have one board: no older entry is another spelling of a club in the picker', () => {
    const general = /^(al|el|fc|cf|sc|ac|afc|cd|ca|sk|fk|nk|rc|us|as|ss|sv|vfb|vfl|tsv|club|de|the|b|ii)$/;
    const core = (name: string) => foldName(name).split(' ').filter((word) => !general.test(word)).join(' ');
    const spelled = new Map<string, Set<string>>();
    for (const club of selectableClubs(null)) {
      for (const name of [club.value, names[club.id][0], ...names[club.id][12].split('|')]) {
        spelled.set(core(name), (spelled.get(core(name)) ?? new Set()).add(club.id));
      }
    }
    const doubles = clubsData.filter((club) => club.hidden && !club.restrictedToUserId).flatMap((row) => {
      const same = spelled.get(core(row.value));
      return !same || same.has(clubOf(row.id)!.id) ? [] : [`${row.id} ${[...same].join(' ')}`];
    });
    expect(doubles).toEqual([]);
    expect([clubOf('El Mokawloon')?.id, clubOf('Al Mokawloon')?.id, clubOf('Al Mokawloon Al Arab')?.id]).toEqual(Array(3).fill('wl-al-mokawloon'));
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

/** Every club of the picker; a club of the first list has letters only, its picture is its crest. */
const lettered = selectableClubs(null).map((club) => ({ club, letters: clubLetters(club.id) }));
const plainText = (text: string) =>
  text.replace(/[øłıđßæ]/gi, (c) => ({ ø: 'o', ł: 'l', ı: 'i', đ: 'd', ß: 'ss', æ: 'ae' })[c.toLowerCase()] ?? c)
    .normalize('NFD').toUpperCase().replace(/[^A-Z0-9]/g, '');
const inOrder = (letters: string, text: string) => {
  let at = 0;
  for (const letter of plainText(text)) if (letter === letters[at]) at += 1;
  return at === letters.length;
};

describe('club shields', () => {
  it('carry one to three letters of the club\u2019s own name', () => {
    expect(Object.keys(registryLetters)).toEqual(expect.arrayContaining(clubsData.filter((row) => !row.hidden).map((row) => row.id)));
    for (const { club, letters } of lettered) {
      expect(letters, club.id).toMatch(/^[A-Z0-9]{1,3}$/);
      for (const letter of letters) expect(SHIELD_LETTERS[letter], letter).toBeDefined();
      const spelled = [club.value, names[club.id][0], ...names[club.id][12].split('|')];
      expect(spelled.some((name) => inOrder(letters, name)), `${club.value}: ${letters}`).toBe(true);
    }
  });

  it('are the same for a club\u2019s id, its stored name and its hidden twin', () => {
    for (const { club, letters } of lettered) expect(clubLetters(club.value), club.value).toBe(letters);
    for (const row of clubsData) {
      const shown = clubOf(row.id);
      if (shown) expect(clubLetters(row.id), row.id).toBe(clubLetters(shown.id));
    }
  });

  it('never give two clubs of one country the same letters, so never the same letters and colours', () => {
    const seen = new Map<string, string>();
    for (const { club, letters } of lettered) {
      const key = `${club.countryCode} ${letters}`;
      expect(seen.get(key), `${key}: ${club.value}`).toBeUndefined();
      seen.set(key, club.value);
    }
    const drawn = selectableClubs(null).filter((club) => club.shield).map((club) => `${club.countryCode} ${club.logo}`);
    expect(new Set(drawn).size).toBe(rows.length);
  });

  it('do not bring back letters that read as something rude in one of the languages', () => {
    const rude: Record<string, string> = {
      'kashima-antlers': 'KSM', sirius: 'SIR', 'persik-kediri': 'PSK', 'cod-meknes': 'MEK', portimonense: 'PTM',
      'persita-tangerang': 'PTA', 'al-tai': 'TAI', 'fatih-karagumruk': 'FKG', 'ifk-goteborg': 'GOT', huachipato: 'HUA',
      'sport-huancayo': 'HUA', 'niki-volos': 'NIK', 'pohang-steelers': 'POH', hercules: 'HER', 'heracles-almelo': 'HER',
      'cruz-azul': 'CAZ', 'java-united': 'JAV', 'javor-ivanjica': 'JAV', joinville: 'JOI', 'kac-kenitra': 'KEN', sriwijaya: 'SRI',
    };
    for (const [id, letters] of Object.entries(rude)) {
      expect(getClub(id)?.id, id).toBe(id);
      expect(clubLetters(id), id).not.toBe(letters);
    }
  });

  it('write the letters in a colour that can be read on the shield', () => {
    for (const [id, , , first, second] of rows) expect(contrast(first, letterColour(first, second)), id).toBeGreaterThanOrEqual(3);
  });

  it('draw the letters themselves, with no text that needs a font', () => {
    const src = decodeURIComponent(clubShield({ first: '#0B4DA2', second: '#FFFFFF', letters: 'QZX' }));
    expect(src).not.toContain('<text');
    for (const letter of 'QZX') expect(src).toContain(SHIELD_LETTERS[letter][1]);
    expect(clubShield({ first: '#0B4DA2', second: '#FFFFFF', letters: 'QZX' })).not.toBe(clubShield({ first: '#0B4DA2', second: '#FFFFFF', letters: 'QZY' }));
  });

  it('find letters for a club outside the list', () => {
    expect(lettersFromName('FC Northwick')).toBe('NOR');
    expect(lettersFromName('Østvik Harbour Rovers')).toBe('OHR');
    expect(clubLetters('Zorvik')).toBe('ZOR');
    expect(lettersFromName('FC')).toBe('FC');
  });
});
