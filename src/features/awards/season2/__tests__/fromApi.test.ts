import { describe, expect, it } from 'vitest';
import { awardStat, catalogId, gameName, gameStat, packFromRecap, packFromTeam, type SeasonRecap, type SeasonTeam } from '../fromApi';
import { s2Award } from '../catalog';

const me = { nick: 'VARELO9', look: null, country: 'AR', club: null };
const recap = (over: Partial<SeasonRecap> = {}): SeasonRecap => ({
  season: 2, shouldShow: true, open: true, opensAt: '2026-12-10T00:00:00.000Z', closesAt: '2026-12-24T00:00:00.000Z',
  seasonFrom: '2026-07-20T21:27:36.000Z', seasonDays: 143, playersRounded: 21000, days: 30, plays: 300, tier: 'GOAT', rp: 41200,
  story: {
    days: Array.from({ length: 30 }, (_, i) => i), plays: 300, games: 12, top: [{ game: 'quiz_match', plays: 200 }, { game: 'daily:true_false', plays: 30 }],
    streak: { len: 30, from: 0, to: 29 }, bigDay: { day: 3, plays: 20 }, topDaysPct: 1.2, topPlaysPct: 2.4,
    qm: { matches: 120, wins: 80, goals: 260, correct: 900, ms: 4100 }, hours: 6, favHour: 21, favDow: 7,
    rival: { player: { userId: null, nickname: null, country: null, avatar: null, private: true }, n: 7, w: 4, l: 3 },
  },
  awards: [
    { award: 'member', group: 'everyone', scope: '', params: { days: 30 } },
    { award: 'champion', group: 'trophy', scope: '', params: { rp: 41200, wins: 80, matches: 120 } },
    { award: 'cup', group: 'game', scope: 'connections', params: { value: 97, days: 49 } },
    { award: 'ambassador', group: 'medal', scope: 'AR', params: { country: 'AR' } },
  ],
  tots: { slot: 'st', game: 'quiz_match', gameRank: 1, params: { value: 260 } },
  boardTrophies: [],
  ...over,
});

describe('season awards from the API', () => {
  it('maps every award key to a catalog award', () => {
    for (const [award, scope] of [['member', ''], ['frame', ''], ['regular', ''], ['champion', ''], ['tots', ''], ['cup', 'tic_tac_toe'], ['cup', 'daily_classics'], ['daily_hero', ''], ['ambassador', 'AR']] as const) {
      expect(s2Award(catalogId(award, scope)), `${award}:${scope}`).toBeTruthy();
    }
  });

  it('writes real numbers, thin ones as "Top scorer"', () => {
    expect(gameStat('connections', { value: 97, days: 49 })).toBe('Top scorer over 49 days');
    expect(gameStat('darts_501', { value: 32834, days: 41 })).toBe('32,834 points over 41 days');
    expect(gameStat('tic_tac_toe', { value: 700, played: 1041 })).toBe('700 wins of 1,041');
    expect(awardStat({ award: 'champion', scope: '', params: { rp: 58240, wins: 978, matches: 1193 } })).toBe('No. 1 · 58,240 RP · 978 wins (82 %)');
    expect(awardStat({ award: 'ambassador', scope: 'GR', params: {} })).toBe('No. 1 in Greece');
  });

  it('names games for the story', () => {
    expect(gameName('quiz_match')).toBe('Kick Off');
    expect(gameName('daily:true_false')).toBe('True false');
    expect(gameName('room:unknown')).toBe('Room:unknown');
  });

  it('a recap becomes the member’s pack: story, wins, team spot; a private rival keeps no name', () => {
    const pack = packFromRecap(recap(), me);
    const p = pack.players.VARELO9!;
    expect(p.wrapped?.streak).toEqual({ len: 30, from: '2026-07-21', to: '2026-08-19' });
    expect(p.wrapped?.rival?.nick).toBe('A private player');
    expect(pack.players['A private player']?.look).toBeNull();
    expect(pack.wins.map((w) => w.award)).toEqual(['s2-champion', 's2-cup-connections', 's2-ambassador']);
    expect(pack.totals.members).toBe(21000);
    expect(pack.tots).toEqual([{ slot: 'st', nick: 'VARELO9', stat: '260 goals' }]);
  });

  it('without a story (closed window or not active) there is no Wrapped', () => {
    expect(packFromRecap(recap({ story: null, open: false }), me).players.VARELO9!.wrapped).toBeUndefined();
  });

  it('a team keeps every place; private members are distinct and nameless', () => {
    const anon = { userId: null, nickname: null, country: null, avatar: null, private: true };
    const team: SeasonTeam = { season: 2, spots: [
      { slot: 'gk', game: 'minesweeper', gameRank: 2, params: { value: 9449, days: 42 }, player: anon },
      { slot: 'st', game: 'quiz_match', gameRank: 1, params: { value: 2306 }, player: { userId: '00000000-0000-4000-8000-000000000001', nickname: 'VARELO9', country: 'AR', avatar: null, private: false } },
      { slot: 'rb', game: 'tenable', gameRank: 1, params: { value: 574, days: 59 }, player: anon },
    ] };
    const pack = packFromTeam(team);
    expect(pack.tots).toHaveLength(3);
    expect(new Set(pack.tots!.map((t) => t.nick)).size).toBe(3);
    expect(pack.tots!.filter((t) => t.nick.startsWith('A private player'))).toHaveLength(2);
    expect(pack.tots!.find((t) => t.slot === 'rb')!.stat).toBe('Top scorer over 59 days');    // A named member links to their profile; a private member has no link.
    expect(pack.tots!.find((t) => t.slot === 'st')!.userId).toBe('00000000-0000-4000-8000-000000000001');
    expect(pack.tots!.find((t) => t.slot === 'gk')!.userId).toBeUndefined();
  });
});

describe('missing numbers are left out, never shown as 0', () => {
  it('drops a line whose number is missing and keeps real zeroes', () => {
    expect(awardStat({ award: 'champion', scope: '', params: {} })).toBeUndefined();
    expect(gameStat('quiz_match', {})).toBeUndefined();
    expect(gameStat('tic_tac_toe', { value: 0 })).toBe('0 wins');
    expect(awardStat({ award: 'peoples', scope: '', params: { wins: 40 } })).toBe('40 wins');
  });
  it('a recap without a team stat still shows the spot', () => {
    const pack = packFromRecap(recap({ tots: { slot: 'gk', game: 'minesweeper', gameRank: 1, params: {} } }), me);
    expect(pack.tots).toEqual([{ slot: 'gk', nick: 'VARELO9', stat: '' }]);
  });
  it('carries the season board trophies into the rewards', () => {
    const boards = [{ id: '00000000-0000-4000-8000-000000000009', eventSlug: 'lb-s2-country-ar', place: 1 }];
    expect(packFromRecap(recap({ boardTrophies: boards }), me).boards).toEqual(boards);
  });
});
