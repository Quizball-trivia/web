import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import sample from '../dev/sampleTournament.json';
import { fullTimeLine } from '../components/Auction2MatchTactics';
import { playedMs, tournamentStageAt } from '../logic';
import { buildMatchScript, clockAt, formationSpots, frameAt, penaltyGivenAt, scoreAt, tacticsAt, type SimTeam } from '../matchSim';
import type { Auction2Fixture, Auction2MatchEvent, Auction2MatchStats, Auction2Seat, Auction2State, Auction2Timeline, Auction2Tournament, PositionGroup } from '../types';

vi.mock('@/contexts/LocaleContext', () => ({
  useLocale: () => ({ locale: 'en', t: (key: string, params?: Record<string, unknown>) => (params ? `${key} ${JSON.stringify(params)}` : key) }),
}));

import { Auction2HalfTime } from '../components/Auction2HalfTime';

const t = ((key: string, params?: Record<string, unknown>) => (params ? `${key} ${JSON.stringify(params)}` : key)) as Parameters<typeof fullTimeLine>[0];
const ORDER: PositionGroup[] = ['GK', 'DEF', 'MID', 'FWD'];
const PLAY = 64_000, BREAK = 12_000;
const tournaments = [sample.normal, sample.penalties] as unknown as Auction2Tournament[];
const stats = (possession: number): Auction2MatchStats => ({ possession, shots: 4, shotsOnTarget: 2, corners: 2, saves: 1, fouls: 4, offsides: 1, yellowCards: 1 });

/** A knockout with a break as the server tells it: before the second half is decided, and after. */
function told(base: Auction2Fixture, extra: Partial<Auction2Fixture> = {}): { before: Auction2Fixture; after: Auction2Fixture } {
  const early = (base.events ?? []).filter((event) => event.minute <= 45);
  const goals = (seatId: string) => early.filter((event) => event.type === 'goal' && event.seatId === seatId).length;
  const atBreak = { home: goals(base.homeSeatId), away: goals(base.awaySeatId), stats: { home: stats(58), away: stats(42) } };
  const after: Auction2Fixture = { ...base, stage: 'final', tactics: { home: 'balanced', away: 'aggressive' }, atBreak, ...extra };
  return { after, before: { ...after, players: undefined, stats: undefined, secondHalfTactics: undefined, firstHalfOnly: true, events: early, goals: base.goals.filter((goal) => goal.minute <= 45), homeGoals: atBreak.home, awayGoals: atBreak.away } };
}
const teamsOf = (fixture: Auction2Fixture): [SimTeam, SimTeam] => {
  const team = (seatId: string): SimTeam => ({ seatId, players: ORDER.flatMap((position) => (fixture.players ?? []).filter((player) => player.seatId === seatId && player.positionGroup === position).map((player) => ({ id: player.footballerId, name: player.name, position }))) });
  return [team(fixture.homeSeatId), team(fixture.awaySeatId)];
};

describe('the half-time break', () => {
  const timeline: Auction2Timeline = { introMs: 0, matchdayMs: 1000, tableMs: 0, semiMs: 44_000, finalMs: PLAY, halfTimeMs: BREAK, shootoutMs: 40_000, awardsMs: 0 } as Auction2Timeline;

  it('stops the match clock for its length, and only then', () => {
    expect(playedMs(31_999, PLAY, BREAK)).toBe(31_999);
    expect(playedMs(38_000, PLAY, BREAK)).toBe(32_000);
    expect(playedMs(45_000, PLAY, BREAK)).toBe(33_000);
    // An older server sends no break.
    expect(playedMs(45_000, PLAY)).toBe(45_000);
  });

  it('comes in the middle of the semi-finals and of the final, and moves what follows back', () => {
    const at = (ms: number) => tournamentStageAt(1000 + ms, timeline, 1, false, true);
    expect(at(21_999)).toMatchObject({ kind: 'semis', elapsedMs: 21_999 });
    expect(at(22_000)).toEqual({ kind: 'break', round: 'semi', remainingMs: BREAK });
    expect(at(34_000)).toMatchObject({ kind: 'semis', elapsedMs: 22_000 });
    expect(at(56_000)).toMatchObject({ kind: 'final', elapsedMs: 0 });
    expect(at(56_000 + 32_000 + 11_999)).toEqual({ kind: 'break', round: 'final', remainingMs: 1 });
    expect(at(56_000 + PLAY + BREAK)).toEqual({ kind: 'done' });
  });

  it('shows the very same first half before and after the second is decided', () => {
    for (const base of tournaments.flatMap((tournament) => [tournament.final, ...tournament.league.slice(0, 6)])) {
      const { before, after } = told(base, { secondHalfTactics: { home: 'counter', away: 'balanced' } });
      const teams = teamsOf(base);
      const [one, two] = [before, after].map((fixture) => buildMatchScript(fixture, teams, PLAY, { halfTime: true }));
      const spots = teams.map(formationSpots);
      for (let ms = 0; ms < PLAY / 2; ms += 400) {
        expect(frameAt(two, spots, ms)).toEqual(frameAt(one, spots, ms));
        expect(scoreAt(two, after, ms)).toEqual(scoreAt(one, before, ms));
        expect(clockAt(two, ms)).toEqual(clockAt(one, ms));
      }
    }
  });

  it('kicks the second half off again, with the tactics chosen for it, and ends on the right score', () => {
    const { after } = told(tournaments[0].final, { secondHalfTactics: { home: 'counter', away: 'balanced' } });
    const script = buildMatchScript(after, teamsOf(after), PLAY, { halfTime: true });
    expect(clockAt(script, PLAY / 2 + 100)).toMatchObject({ half: 1 });
    expect(clockAt(script, PLAY / 2 + 100).halfTime).toBeFalsy();
    expect(clockAt(script, PLAY / 2 + 100).kickoff).toBeDefined();
    expect(tacticsAt(script, 45)).toEqual(['balanced', 'aggressive']);
    expect(tacticsAt(script, 46)).toEqual(['counter', 'balanced']);
    // Nothing of the second half is told before it is on.
    for (const entry of script.timeline) expect(entry.event.minute > 45).toBe(entry.atMs > PLAY / 2);
    expect(scoreAt(script, after, script.playMs)).toEqual({ home: after.homeGoals, away: after.awayGoals });
  });
});

describe('a penalty', () => {
  it('is given before it is taken, whatever comes of it', () => {
    const base = tournaments[0].league[0];
    const teams = teamsOf(base);
    const taker = teams[0].players.find((player) => player.position === 'FWD')!;
    for (const type of ['goal', 'save', 'miss'] as const) {
      const events: Auction2MatchEvent[] = [{ minute: 30, seatId: base.homeSeatId, type, how: 'penalty', playerId: taker.id, playerName: taker.name }];
      const script = buildMatchScript({ ...base, events, homeGoals: type === 'goal' ? 1 : 0, awayGoals: 0 }, teams, 42_000);
      const [entry] = script.highlights;
      expect(entry.leadMs).toBeGreaterThan(2000);
      expect(entry.leadMs).toBeLessThan(entry.buildMs);
      expect(penaltyGivenAt(entry)).toBeGreaterThan(entry.startMs);
      // The whistle goes well before the ball is struck, and the ball then waits on the spot.
      expect(entry.startMs + entry.buildMs - penaltyGivenAt(entry)).toBeGreaterThan(1500);
      const frame = frameAt(script, teams.map(formationSpots), entry.startMs + entry.buildMs - 120);
      expect(frame.ball.x).toBeGreaterThan(85);
      expect(Math.abs(frame.ball.y - 50)).toBeLessThan(2);
    }
  });
});

const seat = (seatId: string, displayName: string) => ({ seatId, displayName, tactic: 'balanced', squad: { GK: [], DEF: [], MID: [], FWD: [] } }) as unknown as Auction2Seat;
const base = tournaments[0].final;
const home = seat(base.homeSeatId, 'Home'), away = seat(base.awaySeatId, 'Away');

describe('the line at full time', () => {
  const played = (extra: Partial<Auction2Fixture>): Auction2Fixture => ({ ...base, events: [], homeGoals: 0, awayGoals: 0, atBreak: undefined, tactics: { home: 'counter', away: 'aggressive' }, ...extra });
  const worked = (seatId: string): Auction2MatchEvent => ({ minute: 60, seatId, type: 'goal', how: 'open_play', playerId: 'x', playerName: 'X', tactic: 'counter' });
  const line = (fixture: Auction2Fixture, self: string | null = home.seatId) => fullTimeLine(t, fixture, home, away, self);

  it('says first what my change at half-time did', () => {
    const changed = (homeGoals: number, awayGoals: number) => played({ secondHalfTactics: { home: 'balanced', away: 'aggressive' }, atBreak: { home: 0, away: 1, stats: { home: stats(50), away: stats(50) } }, homeGoals, awayGoals });
    expect(line(changed(2, 1))).toContain('auction2.ftChangeWorked');
    expect(line(changed(0, 2))).toContain('auction2.ftChangeFailed');
    // It was not the other manager's doing.
    expect(line(changed(2, 1), away.seatId)).not.toContain('auction2.ftChange');
  });
  it('then the goals a tactic made, from where I sit', () => {
    const fixture = played({ events: [worked(home.seatId), worked(home.seatId)], homeGoals: 2 });
    expect(line(fixture)).toContain('auction2.ftTacticMine');
    expect(line(fixture)).toContain('"count":2');
    expect(line(fixture, away.seatId)).toContain('auction2.ftTacticAgainst');
    expect(line(fixture, 'somebody')).toContain('auction2.ftTacticOther');
  });
  it('counts only the goals of the tactic it names', () => {
    const other = { ...worked(home.seatId), tactic: 'balanced' as const };
    expect(line(played({ events: [worked(home.seatId), other], homeGoals: 2 }))).toContain('"tactic":"auction2.tacticCounter","count":1');
    expect(line(played({ events: [worked(home.seatId), other, other], homeGoals: 3 }))).toContain('"tactic":"auction2.tacticBalanced","count":2');
  });
  it('and otherwise who chose better, or nothing from a server that does not say', () => {
    expect(line(played({}))).toContain('auction2.ftEdgeMine');
    expect(line(played({}), away.seatId)).toContain('auction2.ftEdgeOther');
    expect(line(played({ tactics: { home: 'balanced', away: 'balanced' } }))).toBe('auction2.edgeNone');
    expect(line(played({ tactics: undefined }))).toBeNull();
  });
});

describe('the half-time screen', () => {
  const state = { matchId: 'm', seats: [home, away, seat('third', 'Third')] } as unknown as Auction2State;
  const { before } = told(base);

  it('lets a manager of this match change the tactic', () => {
    const onTactic = vi.fn();
    render(<Auction2HalfTime state={state} fixture={before} selfSeatId={home.seatId} tactic={null} onTactic={onTactic} />);
    expect(screen.getByText(`${before.atBreak!.home} – ${before.atBreak!.away}`)).toBeTruthy();
    expect(screen.getAllByRole('radio')).toHaveLength(3);
    fireEvent.click(screen.getByRole('radio', { name: /tacticAggressive/ }));
    expect(onTactic).toHaveBeenCalledWith('aggressive');
  });
  it('only tells everybody else to wait', () => {
    render(<Auction2HalfTime state={state} fixture={before} selfSeatId="third" tactic={null} />);
    expect(screen.queryAllByRole('radio')).toHaveLength(0);
    expect(screen.getByText('auction2.halfTimeWatch')).toBeTruthy();
  });
});
