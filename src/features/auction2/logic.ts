import { playedRating } from './positions';
import type {
  Auction2Tactic,
  Auction2Fixture,
  Auction2Footballer,
  Auction2Lot,
  Auction2MatchEvent,
  Auction2Seat,
  Auction2State,
  Auction2TableRow,
  Auction2Timeline,
  Auction2Tournament,
} from './types';

/** Pure helpers for the Auction 2.0 screens: no React, no clock of their own. */

export type LineFilled = { have: number; need: number };

/** How much of a line a seat has bought, and how many its formation needs. A manager lot: his bench, one place. */
export function lineFilled(seat: Auction2Seat, line: Auction2Lot['positionGroup'], required: Auction2State['required']): LineFilled {
  if (line === 'MGR') return { have: seat.manager ? 1 : 0, need: 1 };
  return { have: seat.squad[line].length, need: (seat.required ?? required)[line] };
}

export type MyLotStatus =
  /** Free to bid. */
  | 'can_bid'
  /** Holding the highest bid. */
  | 'leading'
  /** Folded on this lot. */
  | 'out'
  /** The price has passed what he may bid: not his choice. */
  | 'priced_out'
  /** Already has every player needed in this position. */
  | 'not_needed'
  /** Left the match. */
  | 'forfeited';

export function myLotStatus(seat: Auction2Seat | null, lot: Auction2Lot | null): MyLotStatus | null {
  if (!seat || !lot) return null;
  if (seat.forfeited) return 'forfeited';
  if (!lot.eligibleSeatIds.includes(seat.seatId)) return 'not_needed';
  if (lot.highestBidderSeatId === seat.seatId) return 'leading';
  // The server says which of the seats out of the lot were priced out; one it has not listed yet cannot meet the next bid.
  if (lot.pricedOutSeatIds?.includes(seat.seatId)) return 'priced_out';
  if (lot.outSeatIds.includes(seat.seatId)) return 'out';
  if (seat.maxBid < lot.minBid) return 'priced_out';
  return 'can_bid';
}

/**
 * The raise buttons: the minimum, then round jumps above it, never past what
 * the seat may spend. "All in" is a button of its own, not part of this list.
 */
export function quickBids(lot: Auction2Lot, seat: Auction2Seat, step: number): number[] {
  const floor = lot.minBid;
  if (seat.maxBid < floor) return [];
  const jumps = lot.highestBid >= 40_000_000 ? [0, 5, 10, 20] : lot.highestBid >= 15_000_000 ? [0, 2, 5, 10] : [0, 1, 3, 5];
  const options = jumps
    .map((jump) => floor + jump * 1_000_000)
    .map((amount) => Math.round(amount / step) * step)
    .filter((amount) => amount >= floor && amount <= seat.maxBid);
  return [...new Set(options)];
}

export type TournamentStage =
  | { kind: 'intro'; progress: number; remainingMs: number }
  | { kind: 'matchday'; matchday: number; progress: number; elapsedMs: number }
  /** The league table after `matchday` rounds. */
  | { kind: 'table'; matchday: number; remainingMs: number }
  /** The pause after a matchday's table in which the managers may change their tactic. */
  | { kind: 'change'; matchday: number; remainingMs: number }
  /** Both semi-finals at once (five or six managers), after the league and before the final. */
  | { kind: 'semis'; progress: number; elapsedMs: number }
  /** A semi-final level after 90 minutes: its shootout, played out before the final (both at once). */
  | { kind: 'semiShootout'; progress: number; elapsedMs: number }
  /** Half-time in the knockout being played: its managers may change their tactic. */
  | { kind: 'break'; round: 'semi' | 'final'; remainingMs: number }
  | { kind: 'final'; progress: number; elapsedMs: number }
  | { kind: 'shootout'; progress: number; elapsedMs: number }
  | { kind: 'awards'; progress: number }
  | { kind: 'done' };

/**
 * How long the team talk after this matchday's table lasts. With `changeEvery` there is one before every match
 * still to come, the final included; without it, only after the matchday the timetable names, while league games remain.
 */
export function changeMsAfter(timeline: Auction2Timeline, matchday: number, matchdays: number): number {
  if (timeline.changeAfterMatchday === undefined) return 0;
  const open = timeline.changeEvery
    ? matchday >= timeline.changeAfterMatchday && matchday <= matchdays
    : timeline.changeAfterMatchday === matchday && matchday < matchdays;
  if (!open) return 0;
  // The talk between the two rounds of a home-and-away league is the January transfer window: it lasts longer.
  return timeline.transferAfterMatchday === matchday ? timeline.transferMs ?? timeline.changeMs ?? 0 : timeline.changeMs ?? 0;
}

/** The break of a knockout comes when half of its playing time is over. */
export const FIRST_HALF = 0.5;

/** How much of a knockout has been played this long after its kick-off: the clock stands still during its half-time break. */
export function playedMs(sinceStartMs: number, playMs: number, halfTimeMs = 0): number {
  const half = playMs * FIRST_HALF;
  return halfTimeMs <= 0 || sinceStartMs <= half ? sinceStartMs : Math.max(half, sinceStartMs - halfTimeMs);
}

/**
 * Where the replay is, from the server's start time and timetable:
 * intro, then each matchday followed by the table, the semi-finals (when the tournament has them), the final, a
 * shootout when the final ended level, and the awards. A knockout can have a break in the middle.
 */
export function tournamentStageAt(
  elapsedMs: number,
  timeline: Auction2Timeline,
  matchdays: number,
  finalOnPenalties = false,
  semis = false,
  semisOnPenalties = false
): TournamentStage {
  let at = Math.max(0, elapsedMs);
  if (at < timeline.introMs) return { kind: 'intro', progress: at / timeline.introMs, remainingMs: timeline.introMs - at };
  at -= timeline.introMs;
  for (let matchday = 1; matchday <= matchdays; matchday++) {
    if (at < timeline.matchdayMs) return { kind: 'matchday', matchday, progress: at / timeline.matchdayMs, elapsedMs: at };
    at -= timeline.matchdayMs;
    if (at < timeline.tableMs) return { kind: 'table', matchday, remainingMs: timeline.tableMs - at };
    at -= timeline.tableMs;
    const changeMs = changeMsAfter(timeline, matchday, matchdays);
    if (at < changeMs) return { kind: 'change', matchday, remainingMs: changeMs - at };
    at -= changeMs;
  }
  const semiMs = semis ? timeline.semiMs ?? timeline.matchdayMs : 0;
  const breakMs = timeline.halfTimeMs ?? 0;
  /** A knockout with its break, or null once it is over. */
  const knockout = (kind: 'semis' | 'final', playMs: number): TournamentStage | null => {
    const half = playMs * FIRST_HALF;
    if (breakMs > 0 && at >= half && at < half + breakMs) return { kind: 'break', round: kind === 'semis' ? 'semi' : 'final', remainingMs: half + breakMs - at };
    if (at >= playMs + breakMs) return null;
    const elapsed = playedMs(at, playMs, breakMs);
    return { kind, progress: elapsed / playMs, elapsedMs: elapsed };
  };
  if (semiMs > 0) {
    const semi = knockout('semis', semiMs);
    if (semi) return semi;
    at -= semiMs + breakMs;
  }
  const semiShootoutMs = semis && semisOnPenalties ? timeline.shootoutMs ?? 0 : 0;
  if (at < semiShootoutMs) return { kind: 'semiShootout', progress: at / semiShootoutMs, elapsedMs: at };
  at -= semiShootoutMs;
  const final = knockout('final', timeline.finalMs);
  if (final) return final;
  at -= timeline.finalMs + breakMs;
  const shootoutMs = finalOnPenalties ? timeline.shootoutMs ?? 0 : 0;
  if (at < shootoutMs) return { kind: 'shootout', progress: at / shootoutMs, elapsedMs: at };
  at -= shootoutMs;
  const awardsMs = timeline.awardsMs ?? 0;
  if (at < awardsMs) return { kind: 'awards', progress: at / awardsMs };
  return { kind: 'done' };
}

/** The match clock (0–90) shown for a stage's progress: the game is over at 80% so the full-time score can sit. */
export function minuteAt(progress: number): number {
  return Math.max(0, Math.min(90, Math.floor((progress / 0.8) * 90)));
}

export function scoreAtMinute(fixture: Auction2Fixture, minute: number): { home: number; away: number } {
  let home = 0;
  let away = 0;
  for (const goal of fixture.goals) {
    if (goal.minute > minute) continue;
    if (goal.seatId === fixture.homeSeatId) home++;
    else away++;
  }
  return { home, away };
}

/** The league table after the first `matchdays` rounds, in the server's final order for ties it cannot see yet. */
export function tableAfter(
  tournament: Auction2Tournament,
  matchdays: number,
  /** Games in progress, counted at their score so far: the live table. */
  live: { homeSeatId: string; awaySeatId: string; home: number; away: number }[] = [],
  /** Managers who quit: the server ranks them below everyone who stayed, whatever their points. */
  quit: ReadonlySet<string> = new Set(),
): Auction2TableRow[] {
  const rows = new Map<string, Auction2TableRow>(tournament.table.map((row) => [row.seatId, {
    seatId: row.seatId, played: 0, won: 0, drawn: 0, lost: 0, goalsFor: 0, goalsAgainst: 0, points: 0, position: 0,
  }]));
  const record = (seatId: string, scored: number, conceded: number) => {
    const row = rows.get(seatId);
    if (!row) return;
    row.played++;
    row.goalsFor += scored;
    row.goalsAgainst += conceded;
    if (scored > conceded) { row.won++; row.points += 3; }
    else if (scored === conceded) { row.drawn++; row.points += 1; }
    else row.lost++;
  };
  for (const fixture of tournament.league) {
    if (fixture.matchday > matchdays) continue;
    record(fixture.homeSeatId, fixture.homeGoals, fixture.awayGoals);
    record(fixture.awaySeatId, fixture.awayGoals, fixture.homeGoals);
  }
  for (const game of live) {
    record(game.homeSeatId, game.home, game.away);
    record(game.awaySeatId, game.away, game.home);
  }
  const finalOrder = new Map(tournament.table.map((row) => [row.seatId, row.position]));
  return [...rows.values()]
    .sort((a, b) => (
      Number(quit.has(a.seatId)) - Number(quit.has(b.seatId))
      || b.points - a.points
      || (b.goalsFor - b.goalsAgainst) - (a.goalsFor - a.goalsAgainst)
      || b.goalsFor - a.goalsFor
      || (finalOrder.get(a.seatId) ?? 0) - (finalOrder.get(b.seatId) ?? 0)
    ))
    .map((row, index) => ({ ...row, position: index + 1 }));
}

export type FormResult = 'W' | 'D' | 'L';

/** Each side's results so far, oldest first, after the first `matchdays` rounds. */
export function formAfter(tournament: Auction2Tournament, matchdays: number): Record<string, FormResult[]> {
  const form: Record<string, FormResult[]> = {};
  const played = tournament.league.filter((fixture) => fixture.matchday <= matchdays).sort((a, b) => a.matchday - b.matchday);
  for (const fixture of played) {
    const sides: [string, number, number][] = [[fixture.homeSeatId, fixture.homeGoals, fixture.awayGoals], [fixture.awaySeatId, fixture.awayGoals, fixture.homeGoals]];
    for (const [seatId, scored, conceded] of sides) {
      (form[seatId] ??= []).push(scored > conceded ? 'W' : scored === conceded ? 'D' : 'L');
    }
  }
  return form;
}

/** How many of a side's latest results in a row were wins. */
export function winStreak(form: FormResult[] | undefined): number {
  let streak = 0;
  for (let index = (form?.length ?? 0) - 1; index >= 0 && form![index] === 'W'; index--) streak++;
  return streak;
}

/** The first meeting of the two sides of a league fixture, when this one is the return. */
export function firstMeetingOf(tournament: Auction2Tournament, fixture: Auction2Fixture): Auction2Fixture | null {
  if (fixture.stage !== 'league') return null;
  return tournament.league.find((other) => other.matchday < fixture.matchday
    && [other.homeSeatId, other.awaySeatId].includes(fixture.homeSeatId) && [other.homeSeatId, other.awaySeatId].includes(fixture.awaySeatId)) ?? null;
}

/** On the last matchday: one side is in the top two, the other can still take its place by winning. */
export function finalOnTheLine(tournament: Auction2Tournament, fixture: Auction2Fixture, quit: ReadonlySet<string> = new Set()): boolean {
  const last = leagueMatchdays(tournament);
  if (fixture.stage !== 'league' || fixture.matchday !== last) return false;
  const table = tableAfter(tournament, last - 1, [], quit);
  const a = table.find((row) => row.seatId === fixture.homeSeatId);
  const b = table.find((row) => row.seatId === fixture.awaySeatId);
  if (!a || !b) return false;
  const [upper, lower] = a.position < b.position ? [a, b] : [b, a];
  return upper.position <= 2 && lower.position > 2 && upper.points - lower.points <= 3;
}

/** The goals worth a headline, and the ones in the running for goal of the tournament. */
export const SPECTACULAR_STYLES: readonly string[] = ['bicycle', 'solo', 'chip', 'screamer', 'volley', 'curler', 'panenka', 'top_corner'];

/**
 * The goal of the tournament. Points: a goalkeeper's goal 10, a spectacular one
 * 5, a long shot or a free kick 3; plus 3 for a goal from the 88th minute that
 * won or saved the match, plus 2 in the final. Own goals and penalties never win.
 */
export function goalOfTournament(tournament: Auction2Tournament): { fixture: Auction2Fixture; goal: Auction2MatchEvent } | null {
  let best: { fixture: Auction2Fixture; goal: Auction2MatchEvent; points: number } | null = null;
  for (const fixture of [...tournament.league, ...(tournament.semis ?? []), tournament.final]) {
    let home = 0, away = 0;
    for (const event of fixture.events ?? []) {
      if (event.type !== 'goal') continue;
      const isHome = event.seatId === fixture.homeSeatId;
      if (isHome) home++; else away++;
      if (event.ownGoal || event.how === 'penalty' || !event.playerId) continue;
      const lead = isHome ? home - away : away - home;
      // A late goal earns its bonus only if it stood up: his side did not go on to lose.
      const notLost = isHome ? fixture.homeGoals >= fixture.awayGoals : fixture.awayGoals >= fixture.homeGoals;
      const points = (event.keeperUp ? 10 : event.style && SPECTACULAR_STYLES.includes(event.style) ? 5 : event.how === 'long_shot' || event.how === 'free_kick' ? 3 : event.style === 'header' ? 1 : 0)
        + (event.minute >= 88 && (lead === 1 || lead === 0) && notLost ? 3 : 0)
        + (fixture.stage === 'final' ? 2 : fixture.stage === 'semi' ? 1 : 0);
      if (!best || points > best.points) best = { fixture, goal: event, points };
    }
  }
  return best ? { fixture: best.fixture, goal: best.goal } : null;
}

export interface TeamTournamentStats {
  seatId: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  cleanSheets: number;
  shots: number;
  shotsOnTarget: number;
  possession: number;
  expectedGoals: number;
  yellowCards: number;
}

export interface TournamentStats {
  teams: TeamTournamentStats[];
  matches: number;
  totalGoals: number;
  biggestWin: Auction2Fixture | null;
  mostGoals: Auction2Fixture | null;
}

/** The whole tournament in numbers: every league game, the semi-finals and the final (90 minutes each; shootouts do not count). */
export function tournamentStats(tournament: Auction2Tournament): TournamentStats {
  const fixtures = [...tournament.league, ...(tournament.semis ?? []), tournament.final];
  const rows = new Map<string, TeamTournamentStats>(tournament.table.map((row) => [row.seatId, {
    seatId: row.seatId, played: 0, won: 0, drawn: 0, lost: 0, goalsFor: 0, goalsAgainst: 0, cleanSheets: 0,
    shots: 0, shotsOnTarget: 0, possession: 0, expectedGoals: 0, yellowCards: 0,
  }]));
  let biggestWin: Auction2Fixture | null = null;
  let mostGoals: Auction2Fixture | null = null;
  let totalGoals = 0;
  for (const fixture of fixtures) {
    const sides = [
      { seatId: fixture.homeSeatId, scored: fixture.homeGoals, conceded: fixture.awayGoals, stats: fixture.stats?.home },
      { seatId: fixture.awaySeatId, scored: fixture.awayGoals, conceded: fixture.homeGoals, stats: fixture.stats?.away },
    ];
    for (const side of sides) {
      const row = rows.get(side.seatId);
      if (!row) continue;
      row.played++;
      row.goalsFor += side.scored;
      row.goalsAgainst += side.conceded;
      if (side.scored > side.conceded) row.won++; else if (side.scored === side.conceded) row.drawn++; else row.lost++;
      if (side.conceded === 0) row.cleanSheets++;
      row.shots += side.stats?.shots ?? 0;
      row.shotsOnTarget += side.stats?.shotsOnTarget ?? 0;
      row.possession += side.stats?.possession ?? 50;
      row.expectedGoals += side.stats?.expectedGoals ?? 0;
      row.yellowCards += side.stats?.yellowCards ?? 0;
    }
    const goals = fixture.homeGoals + fixture.awayGoals;
    const margin = Math.abs(fixture.homeGoals - fixture.awayGoals);
    totalGoals += goals;
    if (margin > 0 && (!biggestWin || margin > Math.abs(biggestWin.homeGoals - biggestWin.awayGoals))) biggestWin = fixture;
    if (goals > 0 && (!mostGoals || goals > mostGoals.homeGoals + mostGoals.awayGoals)) mostGoals = fixture;
  }
  const order = new Map(tournament.table.map((row) => [row.seatId, row.position]));
  const teams = [...rows.values()]
    .map((row) => ({ ...row, possession: row.played ? Math.round(row.possession / row.played) : 50, expectedGoals: Math.round(row.expectedGoals * 10) / 10 }))
    .sort((a, b) => (order.get(a.seatId) ?? 0) - (order.get(b.seatId) ?? 0));
  return { teams, matches: fixtures.length, totalGoals, biggestWin, mostGoals };
}

/**
 * The game a manager watches on a matchday. A table with an odd number of squads leaves one of them without a
 * fixture each round: that manager is shown another game of the round and told they are resting. Someone who is
 * not at the table at all simply watches the first game.
 */
export function matchdayView(
  fixtures: readonly Auction2Fixture[],
  seatIds: readonly string[],
  selfSeatId: string | null,
): { fixture: Auction2Fixture | null; resting: boolean } {
  const own = selfSeatId ? fixtures.find((fixture) => fixture.homeSeatId === selfSeatId || fixture.awaySeatId === selfSeatId) : undefined;
  if (own) return { fixture: own, resting: false };
  return { fixture: fixtures[0] ?? null, resting: selfSeatId !== null && seatIds.includes(selfSeatId) && fixtures.length > 0 };
}

/** The squads with no game on a matchday, in table order: one with an odd table, none with an even one. */
export function restingSeats(fixtures: readonly Auction2Fixture[], seatIds: readonly string[]): string[] {
  if (fixtures.length === 0) return [];
  const playing = new Set(fixtures.flatMap((fixture) => [fixture.homeSeatId, fixture.awaySeatId]));
  return seatIds.filter((seatId) => !playing.has(seatId));
}

export function leagueMatchdays(tournament: Auction2Tournament): number {
  return new Set(tournament.league.map((fixture) => fixture.matchday)).size;
}

export function seatOf(state: Auction2State, seatId: string | null | undefined): Auction2Seat | null {
  return state.seats.find((seat) => seat.seatId === seatId) ?? null;
}

export function squadCount(seat: Auction2Seat): number {
  return seat.squad.GK.length + seat.squad.DEF.length + seat.squad.MID.length + seat.squad.FWD.length;
}

/** Average rating of the players a seat has signed so far; null with an empty squad. */
export function squadAverage(seat: Auction2Seat): number | null {
  const ratings = [...seat.squad.GK, ...seat.squad.DEF, ...seat.squad.MID, ...seat.squad.FWD]
    // As they count on the pitch: a player out of position is a point down.
    .map(playedRating)
    .filter((rating): rating is number => rating !== null);
  if (ratings.length === 0) return null;
  return Math.round((ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length) * 10) / 10;
}

/**
 * How the league is split: a table of up to four meets everyone twice, so its calendar is two rounds (the second
 * mirrors the first); a bigger friendly table meets once, one round.
 */
export function leagueRounds(tournament: Auction2Tournament): { rounds: 1 | 2; perRound: number } {
  const matchdays = leagueMatchdays(tournament);
  const pairs = new Map<string, number>();
  for (const fixture of tournament.league) {
    const key = [fixture.homeSeatId, fixture.awaySeatId].sort().join('|');
    pairs.set(key, (pairs.get(key) ?? 0) + 1);
  }
  const twice = matchdays > 1 && matchdays % 2 === 0 && [...pairs.values()].some((count) => count > 1);
  return twice ? { rounds: 2, perRound: matchdays / 2 } : { rounds: 1, perRound: matchdays };
}

/** The round (1-based) a league matchday belongs to. */
export const roundOfMatchday = (matchday: number, perRound: number): number => Math.max(1, Math.ceil(matchday / Math.max(1, perRound)));

/**
 * A manager's next game once `completed` matchdays have been shown: the league fixture of the next matchday, or after
 * the last one his semi-final (when the tournament has them) or the final (null when he is not in it, or rests that matchday).
 */
export function nextMatchOf(tournament: Auction2Tournament, seatId: string | null, completed: number): Auction2Fixture | null {
  if (!seatId) return null;
  const has = (fixture: Auction2Fixture) => fixture.homeSeatId === seatId || fixture.awaySeatId === seatId;
  if (completed >= leagueMatchdays(tournament)) {
    if (tournament.semis?.length) return tournament.semis.find(has) ?? null;
    return has(tournament.final) ? tournament.final : null;
  }
  return tournament.league.find((fixture) => fixture.matchday === completed + 1 && has(fixture)) ?? null;
}

/** The league games two managers have already played against each other, up to `completed` matchdays, oldest first. */
export function meetingsSoFar(tournament: Auction2Tournament, a: string, b: string, completed: number): Auction2Fixture[] {
  return tournament.league
    .filter((fixture) => fixture.matchday <= completed
      && [fixture.homeSeatId, fixture.awaySeatId].includes(a) && [fixture.homeSeatId, fixture.awaySeatId].includes(b))
    .sort((x, y) => x.matchday - y.matchday);
}

/** A manager's latest league game among the first `completed` matchdays. */
export function lastMatchOf(tournament: Auction2Tournament, seatId: string, completed: number): Auction2Fixture | null {
  return tournament.league
    .filter((fixture) => fixture.matchday <= completed && (fixture.homeSeatId === seatId || fixture.awaySeatId === seatId))
    .sort((x, y) => y.matchday - x.matchday)[0] ?? null;
}

export interface MarketPick { seatId: string; footballer: Auction2Footballer; price: number }
export interface MarketReport {
  /** The best value: far better than what he cost, against every other signing. */
  steal: MarketPick | null;
  /** The worst value: a lot of money for what he turned out to be. */
  flop: MarketPick | null;
  priciest: MarketPick | null;
  /** The highest-rated player bought. */
  best: MarketPick | null;
  /** Who spent the most, and who kept the most. */
  spender: { seatId: string; spent: number } | null;
  saver: { seatId: string; left: number } | null;
}

/**
 * The market once bidding is over (ratings are on the table): each signing's value is how far his rating stands above
 * the field less how far his price does (both in standard deviations), so a cheap 85 is a steal and a dear 72 a flop.
 */
export function marketReport(state: Pick<Auction2State, 'seats'>): MarketReport {
  const picks: MarketPick[] = [];
  for (const seat of state.seats) {
    for (const line of Object.values(seat.squad)) {
      for (const footballer of line) {
        const price = seat.paid[footballer.id] ?? 0;
        if (price > 0 && typeof footballer.rating === 'number' && !footballer.academy) picks.push({ seatId: seat.seatId, footballer, price });
      }
    }
  }
  const spender = state.seats.reduce<MarketReport['spender']>((top, seat) => {
    const spent = Object.values(seat.paid).reduce((sum, price) => sum + price, 0);
    return !top || spent > top.spent ? { seatId: seat.seatId, spent } : top;
  }, null);
  const saver = state.seats.reduce<MarketReport['saver']>((top, seat) => (!top || seat.budget > top.left ? { seatId: seat.seatId, left: seat.budget } : top), null);
  if (picks.length === 0) return { steal: null, flop: null, priciest: null, best: null, spender, saver };
  const spread = (values: number[]) => {
    const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
    const sd = Math.sqrt(values.reduce((sum, value) => sum + (value - mean) ** 2, 0) / values.length) || 1;
    return (value: number) => (value - mean) / sd;
  };
  const rating = spread(picks.map((pick) => pick.footballer.rating!));
  const price = spread(picks.map((pick) => pick.price));
  const value = (pick: MarketPick) => rating(pick.footballer.rating!) - price(pick.price);
  const by = (score: (pick: MarketPick) => number) => picks.reduce((top, pick) => (score(pick) > score(top) ? pick : top));
  const steal = picks.length >= 3 ? by(value) : null;
  const flop = picks.length >= 3 ? by((pick) => -value(pick)) : null;
  return {
    steal,
    flop: flop && flop !== steal ? flop : null,
    priciest: by((pick) => pick.price),
    best: by((pick) => pick.footballer.rating!),
    spender,
    saver,
  };
}

/** What each tactic has the edge over. A manager's own style is outside this: it neither beats nor loses to anything. */
const TACTIC_BEATS: Partial<Record<Auction2Tactic, Auction2Tactic>> = { aggressive: 'balanced', balanced: 'counter', counter: 'aggressive' };

/** Whose tactic beats the other's: the home side's (0), the away side's (1), or neither. */
export function tacticEdge(home: Auction2Tactic, away: Auction2Tactic): 0 | 1 | null {
  return TACTIC_BEATS[home] === away ? 0 : TACTIC_BEATS[away] === home ? 1 : null;
}
