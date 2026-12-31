import { describe, expect, it } from 'vitest';
import sample from '../dev/sampleTournament.json';
import { buildMatchScript, clockAt, formationSpots, frameAt, scoreAt, shootoutClock, shootoutFrameAt, shootoutRows, type SimTeam } from '../matchSim';
import type { Auction2Fixture, Auction2Tournament, PositionGroup } from '../types';

const ORDER: PositionGroup[] = ['GK', 'DEF', 'MID', 'FWD'];
const teamOf = (fixture: Auction2Fixture, seatId: string): SimTeam => ({
  seatId,
  players: ORDER.flatMap((position) => (fixture.players ?? [])
    .filter((player) => player.seatId === seatId && player.positionGroup === position)
    .map((player) => ({ id: player.footballerId, name: player.name, position }))),
});
const tournaments = [sample.normal, sample.penalties] as unknown as Auction2Tournament[];
const fixtures = tournaments.flatMap((tournament) => [...tournament.league, tournament.final]);
const scriptOf = (fixture: Auction2Fixture, stageMs = 48_000) => buildMatchScript(fixture, [teamOf(fixture, fixture.homeSeatId), teamOf(fixture, fixture.awaySeatId)], stageMs);

describe('match simulation', () => {
  it('keeps all 22 players and the ball on the pitch for the whole replay', () => {
    for (const fixture of fixtures) {
      const script = scriptOf(fixture);
      const spots = script.teams.map(formationSpots);
      for (let ms = 0; ms <= 48_000; ms += 120) {
        const frame = frameAt(script, spots, ms);
        // Everyone is on the pitch, less anyone who has been sent off by now.
        expect(frame.dots).toHaveLength(22 - script.reds.filter((red) => ms >= red.atMs).length);
        for (const dot of frame.dots) {
          expect(Number.isFinite(dot.x) && Number.isFinite(dot.y)).toBe(true);
          expect(dot.x).toBeGreaterThanOrEqual(0);
          expect(dot.x).toBeLessThanOrEqual(100);
        }
        expect(frame.ball.x).toBeGreaterThan(-6);
        expect(frame.ball.x).toBeLessThan(106);
        expect(frame.ball.y).toBeGreaterThan(-6);
        expect(frame.ball.y).toBeLessThan(106);
      }
    }
  // Hundreds of frames for every sample match: slow when the whole suite runs at once.
  }, 30_000);

  it('shows every goal, and the right score at the whistle', () => {
    for (const fixture of fixtures) {
      const script = scriptOf(fixture);
      const shown = script.highlights.filter((entry) => entry.event.type === 'goal');
      expect(shown).toHaveLength(fixture.homeGoals + fixture.awayGoals);
      expect(scoreAt(script, fixture, script.playMs)).toEqual({ home: fixture.homeGoals, away: fixture.awayGoals });
      expect(clockAt(script, script.playMs).fullTime).toBe(true);
      // The ball is in the net at the end of each goal's shot.
      const spots = script.teams.map(formationSpots);
      for (const entry of shown) {
        const frame = frameAt(script, spots, entry.startMs + entry.buildMs + entry.shotMs + 5);
        expect(entry.side === 0 ? frame.ball.x : 100 - frame.ball.x).toBeGreaterThan(98);
      }
    }
  });

  it('does not build two chances of a kind the same way', () => {
    // The route the ball takes into the box, sampled through the build-up, differs between open-play chances of a match.
    let compared = 0;
    for (const fixture of fixtures) {
      const script = scriptOf(fixture, 60_000);
      const spots = script.teams.map(formationSpots);
      // A goal with a style of its own (a header, a scramble) is always built the way that style needs.
      const open = script.highlights.filter((entry) => (entry.event.how ?? 'open_play') === 'open_play' && !entry.event.style).slice(0, 5);
      const routes = open.map((entry) => [0.3, 0.5, 0.7, 0.9].map((k) => {
        const ball = frameAt(script, spots, entry.startMs + entry.buildMs * k).ball;
        return { u: entry.side === 0 ? ball.x : 100 - ball.x, off: Math.abs(ball.y - 50) };
      }));
      for (let a = 0; a < routes.length; a++) {
        for (let b = a + 1; b < routes.length; b++) {
          const gap = Math.max(...routes[a].map((point, index) => Math.abs(point.u - routes[b][index].u) + Math.abs(point.off - routes[b][index].off)));
          expect(gap).toBeGreaterThan(4);
          compared++;
        }
      }
    }
    expect(compared).toBeGreaterThan(10);
  });

  it('never shows how many kicks are still to come', () => {
    // Before the first kick, during the five each, at a shootout decided early, then sudden death round by round.
    expect([-1, 0, 5, 9].map((index) => shootoutRows({ index }))).toEqual([5, 5, 5, 5]);
    expect([10, 11, 12].map((index) => shootoutRows({ index }))).toEqual([6, 6, 7]);
  });

  it('plays a shootout kick by kick on the same pitch', () => {
    const final = tournaments[1].final;
    const script = scriptOf(final, 60_000);
    const spots = script.teams.map(formationSpots);
    const kicks = final.shootout!;
    expect(shootoutClock(kicks.length, 0, 40_000)).toMatchObject({ index: -1, decided: 0 });
    expect(shootoutClock(kicks.length, 40_000, 40_000)).toMatchObject({ decided: kicks.length, over: true });
    let last = 0;
    for (let ms = 0; ms <= 40_000; ms += 100) {
      const clock = shootoutClock(kicks.length, ms, 40_000);
      expect(clock.decided).toBeGreaterThanOrEqual(last);
      last = clock.decided;
      const frame = shootoutFrameAt(script, spots, kicks, ms, 40_000);
      expect(frame.dots).toHaveLength(22);
      for (const dot of frame.dots) expect(Number.isFinite(dot.x + dot.y)).toBe(true);
    }
  });

  it('lights up the side that scored each kick of a shootout, never the other', () => {
    const final = tournaments[1].final;
    const script = scriptOf(final, 60_000);
    const spots = script.teams.map(formationSpots);
    const kicks = final.shootout!;
    const seen = new Set<string>();
    for (let ms = 0; ms <= 40_000; ms += 50) {
      const clock = shootoutClock(kicks.length, ms, 40_000);
      const frame = shootoutFrameAt(script, spots, kicks, ms, 40_000);
      const kick = clock.index >= 0 ? kicks[clock.index] : null;
      const side = kick?.seatId === final.homeSeatId ? 0 : 1;
      if (kick?.scored && clock.decided > clock.index) {
        expect(frame.goalSide).toBe(side);
        // Both sides shoot at the right-hand goal.
        expect(frame.ball.x).toBeGreaterThan(100);
        seen.add(`${side}`);
      } else expect(frame.goalSide).toBeNull();
    }
    expect([...seen].sort()).toEqual(['0', '1']);
  });

  it('has an own goal put in by the player who gets the blame, and celebrated by the other side', () => {
    const base = fixtures[0];
    for (const [side, scoring, blamed] of [[0, base.homeSeatId, base.awaySeatId], [1, base.awaySeatId, base.homeSeatId]] as const) {
      for (const how of ['open_play', 'corner', 'long_shot'] as const) {
        for (const position of ['DEF', 'MID', 'GK'] as const) {
          for (const reviewed of [false, true]) {
            for (let minute = 3; minute < 90; minute += 9) {
              const culprit = teamOf(base, blamed).players.find((player) => player.position === position)!;
              const fixture: Auction2Fixture = {
                ...base, homeGoals: side === 0 ? 1 : 0, awayGoals: side === 1 ? 1 : 0,
                events: [{ minute, seatId: scoring, type: 'goal', how, ownGoal: true, playerId: culprit.id, playerName: culprit.name, ...(reviewed ? { var: true } : {}) }],
              };
              const script = scriptOf(fixture);
              const spots = script.teams.map(formationSpots);
              const [entry] = script.highlights;
              const at = (ms: number) => frameAt(script, spots, entry.startMs + ms);
              // Nobody is picked out while the move is on.
              expect(at(entry.buildMs * 0.5).focus).toBeNull();
              // The last touch is his, in front of his own goal.
              const touch = at(entry.buildMs);
              const man = touch.dots[touch.focus!];
              expect([man.side, script.teams[man.side].players[man.index].id]).toEqual([1 - side, culprit.id]);
              expect(Math.hypot(man.x - touch.ball.x, man.y - touch.ball.y)).toBeLessThan(1.5);
              expect(side === 0 ? man.x : 100 - man.x).toBeGreaterThan(88);
              // Then it is in, and the joy belongs to the side that gets the goal.
              const net = at(entry.buildMs + entry.shotMs + entry.afterMs * 0.7);
              expect(net.goalSide).toBe(side);
              expect(side === 0 ? net.ball.x : 100 - net.ball.x).toBeGreaterThan(100);
              const left = net.dots[net.focus!];
              expect(Math.hypot(left.x - man.x, left.y - man.y)).toBeLessThan(0.5);
            }
          }
        }
      }
    }
  });
});
