import { describe, expect, it } from 'vitest';
import { podiumPlaces } from '../components/Auction2Podium';
import { TEAM_COLORS } from '../components/MatchPitch';
import { sampleTable } from '../dev/sampleTable';
import { leagueMatchdays, matchdayView, nextMatchOf, restingSeats, tableAfter, tournamentStageAt } from '../logic';

describe('a friendly table of 2 to 10', () => {
  it('has a kit colour of its own for every seat, the ranked four unchanged', () => {
    expect(TEAM_COLORS.slice(0, 4)).toEqual(['#1CB0F6', '#FF4B4B', '#FFC800', '#CE82FF']);
    expect(TEAM_COLORS.length).toBeGreaterThanOrEqual(10);
    expect(new Set(TEAM_COLORS.map((color) => color.toLowerCase())).size).toBe(TEAM_COLORS.length);
  });

  it.each([2, 3, 4, 5, 6, 7, 8, 9, 10])('plays a league for %i squads: twice each up to six, once above', (count) => {
    const { seats, tournament } = sampleTable(count);
    const seatIds = seats.map((seat) => seat.seatId);
    const rounds = count % 2 === 0 ? count - 1 : count;
    expect(leagueMatchdays(tournament)).toBe(count > 6 ? rounds : rounds * 2);
    expect(tournament.league).toHaveLength((count * (count - 1)) / 2 * (count > 6 ? 1 : 2));
    for (let matchday = 1; matchday <= leagueMatchdays(tournament); matchday += 1) {
      const fixtures = tournament.league.filter((fixture) => fixture.matchday === matchday);
      expect(fixtures).toHaveLength(Math.floor(count / 2));
      // With an odd table exactly one squad rests each matchday, and nobody else is left without a game.
      expect(restingSeats(fixtures, seatIds)).toHaveLength(count % 2);
    }
    const table = tableAfter(tournament, leagueMatchdays(tournament));
    expect(table).toHaveLength(count);
    expect(table.map((row) => row.position)).toEqual(seatIds.map((_, index) => index + 1));
    expect(table.every((row) => row.played === (count > 6 ? count - 1 : (count - 1) * 2))).toBe(true);
    // Without semi-finals (four or fewer, seven or more) the final is first against second.
    if (!tournament.semis) expect([tournament.final.homeSeatId, tournament.final.awaySeatId]).toEqual([tournament.table[0].seatId, tournament.table[1].seatId]);
    else expect([tournament.final.homeSeatId, tournament.final.awaySeatId]).toEqual(tournament.semis.map((tie) => tie.winnerSeatId));
  });

  it('shows a resting manager another game of the round, and says so', () => {
    const { seats, tournament } = sampleTable(7);
    const seatIds = seats.map((seat) => seat.seatId);
    const first = tournament.league.filter((fixture) => fixture.matchday === 1);
    const [resting] = restingSeats(first, seatIds);
    expect(resting).toBeDefined();
    expect(matchdayView(first, seatIds, resting)).toEqual({ fixture: first[0], resting: true });

    const playing = first[1].awaySeatId;
    expect(matchdayView(first, seatIds, playing)).toEqual({ fixture: first[1], resting: false });
    // Someone who is not at the table watches the first game; nobody is told they rest.
    expect(matchdayView(first, seatIds, null)).toEqual({ fixture: first[0], resting: false });
    expect(matchdayView(first, seatIds, 'stranger')).toEqual({ fixture: first[0], resting: false });
    expect(matchdayView([], seatIds, resting)).toEqual({ fixture: null, resting: false });
    // Every squad rests once over the league.
    const rests = Array.from({ length: leagueMatchdays(tournament) }, (_, index) => restingSeats(tournament.league.filter((fixture) => fixture.matchday === index + 1), seatIds)[0]);
    expect([...rests].sort()).toEqual([...seatIds].sort());
  });

  it('nobody rests at an even table', () => {
    const { seats, tournament } = sampleTable(10);
    expect(restingSeats(tournament.league.filter((fixture) => fixture.matchday === 1), seats.map((seat) => seat.seatId))).toEqual([]);
  });

  it('counts a resting squad as not having played in the table after a matchday', () => {
    const { seats, tournament } = sampleTable(5);
    const [resting] = restingSeats(tournament.league.filter((fixture) => fixture.matchday === 1), seats.map((seat) => seat.seatId));
    const table = tableAfter(tournament, 1);
    expect(table.find((row) => row.seatId === resting)?.played).toBe(0);
    expect(table.filter((row) => row.played === 1)).toHaveLength(4);
  });

  it('replays as many matchdays as the table has', () => {
    const timeline = { introMs: 1000, matchdayMs: 1000, tableMs: 1000, finalMs: 1000 };
    const { tournament } = sampleTable(10);
    const matchdays = leagueMatchdays(tournament);
    expect(matchdays).toBe(9);
    expect(tournamentStageAt(1000 + 8 * 2000 + 500, timeline, matchdays)).toMatchObject({ kind: 'matchday', matchday: 9 });
    expect(tournamentStageAt(1000 + 9 * 2000 + 500, timeline, matchdays)).toMatchObject({ kind: 'final' });
  });

  it('plays the semi-finals between the league and the final at a table of five or six, and names each manager\'s next game', () => {
    const timeline = { introMs: 1000, matchdayMs: 1000, tableMs: 1000, semiMs: 1000, finalMs: 1000 };
    const { tournament } = sampleTable(6);
    const matchdays = leagueMatchdays(tournament);
    expect(matchdays).toBe(10);
    const at = 1000 + matchdays * 2000;
    expect(tournamentStageAt(at + 500, timeline, matchdays, false, true)).toMatchObject({ kind: 'semis' });
    expect(tournamentStageAt(at + 1500, timeline, matchdays, false, true)).toMatchObject({ kind: 'final' });
    expect(tournamentStageAt(at + 500, timeline, matchdays)).toMatchObject({ kind: 'final' });
    const [one, two, three, four, five] = tournament.table.map((row) => row.seatId);
    expect(tournament.semis!.map((tie) => [tie.homeSeatId, tie.awaySeatId])).toEqual([[one, four], [two, three]]);
    expect(nextMatchOf(tournament, four, matchdays)).toBe(tournament.semis![0]);
    expect(nextMatchOf(tournament, five, matchdays)).toBeNull();
    expect(sampleTable(4).tournament.semis).toBeUndefined();
    expect(sampleTable(7).tournament.semis).toBeUndefined();
  });

  it('puts all of a table of up to four on the podium, and the first three of a bigger one', () => {
    expect([2, 3, 4, 5, 10].map(podiumPlaces)).toEqual([2, 3, 4, 3, 3]);
  });
});
