import type { Auction2Fixture, Auction2Seat, Auction2TableRow, Auction2Tournament, PositionGroup } from '../types';
import sample from './sampleTournament.json';

/**
 * Dev only: a table of any size from the canned four-seat sample, for the preview page and the tests. Everything in
 * it is invented. The extra managers are given copies of the sample squads, and every league game is one of the
 * sample's games replayed between two of them, on the calendar the server would draw: everyone twice up to four
 * squads, everyone once above that, and with an odd table one squad resting each matchday.
 */

type SampleSquad = Record<PositionGroup, { id: string; name: string }[]>;
export interface SampleSeat { seatId: string; displayName: string; squad: Auction2Seat['squad'] }

const LINES: PositionGroup[] = ['GK', 'DEF', 'MID', 'FWD'];
/** Invented handles for the seats the sample does not have. */
const EXTRA_NAMES = ['tiki_taka7', 'Anouk', 'big_sam_fc', 'Tomasz', 'reina_del_sur', 'old_trafford'];
const NORMAL = sample.normal as unknown as Auction2Tournament;
const PENALTIES = sample.penalties as unknown as Auction2Tournament;

/** Every pair once, the way the server draws it (a null in the ring is the bye of an odd table). */
export function sampleRoundRobin(seatIds: readonly string[]): [string, string][][] {
  const ring: (string | null)[] = seatIds.length % 2 === 0 ? [...seatIds] : [...seatIds, null];
  const count = ring.length;
  const matchdays: [string, string][][] = [];
  for (let round = 0; round < count - 1; round++) {
    const at = (index: number) => (index === 0 ? ring[0] : ring[((index - 1 + round) % (count - 1)) + 1]);
    const games: [string, string][] = [];
    for (let index = 0; index < count / 2; index++) {
      const a = at(index);
      const b = at(count - 1 - index);
      if (a === null || b === null) continue;
      games.push(round % 2 === 0 ? [a, b] : [b, a]);
    }
    matchdays.push(games);
  }
  return matchdays;
}

/** Every string in `value` that names a seat or a player of the template is swapped for its counterpart. */
export function swap<T>(value: T, names: ReadonlyMap<string, string>): T {
  if (typeof value === 'string') return (names.get(value) ?? value) as T;
  if (Array.isArray(value)) return value.map((entry) => swap(entry, names)) as T;
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([key, entry]) => [key, swap(entry, names)])) as T;
  }
  return value;
}

function buildSeats(count: number): SampleSeat[] {
  return Array.from({ length: count }, (_, index) => {
    const source = sample.seats[index % sample.seats.length];
    const copy = index >= sample.seats.length;
    const squad = source.squad as unknown as Auction2Seat['squad'];
    return {
      seatId: `seat-${index + 1}`,
      displayName: copy ? EXTRA_NAMES[(index - sample.seats.length) % EXTRA_NAMES.length] : source.displayName,
      // A copied squad keeps its players but under ids of its own, as two real squads never share a card.
      squad: copy
        ? Object.fromEntries(LINES.map((line) => [line, squad[line].map((footballer) => ({ ...footballer, id: `${footballer.id}-${index + 1}` }))])) as Auction2Seat['squad']
        : squad,
    };
  });
}

/** From a template seat's ids and names to the seat that takes its place. */
function castOf(names: Map<string, string>, from: SampleSeat, to: SampleSeat): void {
  names.set(from.seatId, to.seatId);
  for (const line of LINES) {
    (from.squad as unknown as SampleSquad)[line].forEach((footballer, at) => {
      const stand = (to.squad as unknown as SampleSquad)[line][at];
      if (!stand) return;
      names.set(footballer.id, stand.id);
      names.set(footballer.name, stand.name);
    });
  }
}

export function sampleTable(count: number, penalties = false): { seats: SampleSeat[]; tournament: Auction2Tournament } {
  const size = Math.max(2, Math.min(10, Math.floor(count)));
  const base = buildSeats(sample.seats.length);
  const seats = buildSeats(size);
  const seatOf = (seatId: string) => seats.find((seat) => seat.seatId === seatId)!;
  const baseOf = (seatId: string) => base.find((seat) => seat.seatId === seatId)!;
  const replay = (template: Auction2Fixture, homeId: string, awayId: string): Auction2Fixture => {
    const names = new Map<string, string>();
    castOf(names, baseOf(template.homeSeatId), seatOf(homeId));
    castOf(names, baseOf(template.awaySeatId), seatOf(awayId));
    return swap(template, names);
  };

  const once = sampleRoundRobin(seats.map((seat) => seat.seatId));
  // Up to six managers meet home and away, as on the server.
  const calendar = size > 6 ? once : [...once, ...once.map((games) => games.map(([home, away]): [string, string] => [away, home]))];
  let played = 0;
  const league = calendar.flatMap((games, round) => games.map(([homeId, awayId], game): Auction2Fixture => ({
    ...replay(NORMAL.league[played++ % NORMAL.league.length], homeId, awayId),
    fixtureId: `league-${round + 1}-${game + 1}`,
    stage: 'league',
    matchday: round + 1,
  })));

  const rows = new Map<string, Auction2TableRow>(seats.map((seat) => [seat.seatId, { seatId: seat.seatId, played: 0, won: 0, drawn: 0, lost: 0, goalsFor: 0, goalsAgainst: 0, points: 0, position: 0 }]));
  const record = (seatId: string, scored: number, conceded: number) => {
    const row = rows.get(seatId)!;
    row.played++;
    row.goalsFor += scored;
    row.goalsAgainst += conceded;
    if (scored > conceded) { row.won++; row.points += 3; } else if (scored === conceded) { row.drawn++; row.points += 1; } else row.lost++;
  };
  for (const fixture of league) {
    record(fixture.homeSeatId, fixture.homeGoals, fixture.awayGoals);
    record(fixture.awaySeatId, fixture.awayGoals, fixture.homeGoals);
  }
  const table = [...rows.values()]
    .sort((a, b) => b.points - a.points || (b.goalsFor - b.goalsAgainst) - (a.goalsFor - a.goalsAgainst) || b.goalsFor - a.goalsFor || a.seatId.localeCompare(b.seatId, 'en', { numeric: true }))
    .map((row, index) => ({ ...row, position: index + 1 }));

  const source = penalties ? PENALTIES : NORMAL;
  // Five or six managers: 1st v 4th and 2nd v 3rd, a level game settled on penalties; the winners play the final.
  const semis = size >= 5 && size <= 6
    ? ([[0, 3], [1, 2]] as const).map(([a, b], index): Auction2Fixture => {
      // On penalties (the dev toggle), the first semi-final is the sample's shootout final, kicks and all.
      const template = penalties && index === 0 ? PENALTIES.final : NORMAL.league[index];
      const tie: Auction2Fixture = { ...replay(template, table[a].seatId, table[b].seatId), fixtureId: `semi-${index + 1}`, stage: 'semi', matchday: 0 };
      return tie.winnerSeatId ? tie : { ...tie, penalties: { home: 4, away: 3 }, winnerSeatId: tie.homeSeatId };
    })
    : null;
  const finalists = semis ? semis.map((tie) => tie.winnerSeatId!) : [table[0].seatId, table[1].seatId];
  const final: Auction2Fixture = { ...replay(source.final, finalists[0], finalists[1]), fixtureId: 'final', stage: 'final', matchday: 0 };
  // The awards go to the finalists' players and, for the rest of the sample's rows, to whoever stands in for them.
  const awardNames = new Map<string, string>();
  base.forEach((seat, index) => castOf(awardNames, seat, seats[index % size]));
  castOf(awardNames, baseOf(source.final.homeSeatId), seatOf(finalists[0]));
  castOf(awardNames, baseOf(source.final.awaySeatId), seatOf(finalists[1]));
  const champion = awardNames.get(source.championSeatId) ?? finalists[0];
  // A table smaller than the sample folds two of its squads into one: each player is listed once.
  const awards = source.awards ? swap(source.awards, awardNames) : null;

  return {
    seats,
    tournament: {
      seed: 'dev',
      teams: seats.map((seat, index) => {
        const team = NORMAL.teams[index % NORMAL.teams.length];
        // Later copies are a touch weaker, so the squads do not all read the same.
        const drop = Math.floor(index / NORMAL.teams.length) * 1.5;
        return { seatId: seat.seatId, gk: team.gk - drop, def: team.def - drop, mid: team.mid - drop, att: team.att - drop, overall: team.overall - drop };
      }),
      league,
      table,
      ...(semis ? { semis } : {}),
      final,
      championSeatId: champion,
      ...(awards ? { awards: { ...awards, players: awards.players.filter((row, at) => awards.players.findIndex((other) => other.footballerId === row.footballerId) === at) } } : {}),
    },
  };
}
