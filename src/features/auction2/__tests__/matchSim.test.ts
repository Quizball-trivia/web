import { describe, expect, it } from 'vitest';
import sample from '../dev/sampleTournament.json';
import { buildMatchScript, clockAt, formationSpots, frameAt, KICKOFF_MS, kickoffMsOf, moveNameOf, redShownAt, scoreAt, shootoutClock, shootoutFrameAt, shootoutRows, type SimTeam } from '../matchSim';
import { closeTo, CONTACT, meeting, movementAt, reachOf, type StrikeMove } from '../strike';
import type { Auction2Fixture, Auction2GoalStyle, Auction2MatchEvent, Auction2Tactic, Auction2Tournament, PositionGroup } from '../types';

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

  it('has the man meet the ball in the middle of his movement as the shot begins', () => {
    let seen = 0;
    for (const fixture of fixtures) {
      const script = scriptOf(fixture);
      const spots = script.teams.map(formationSpots);
      for (const entry of script.highlights) {
        const shot = entry.startMs + entry.buildMs;
        const [before, at, after] = [-200, 0, 200].map((ms) => frameAt(script, spots, shot + ms).strike);
        if (!before || !at || !after) continue;
        seen += 1;
        expect(movementAt(at.k, at.hit)).toBeCloseTo(CONTACT, 1);
        expect(movementAt(before.k, before.hit)).toBeLessThan(CONTACT);
        expect(movementAt(after.k, after.hit)).toBeGreaterThan(CONTACT);
      }
    }
    expect(seen).toBeGreaterThan(5);
    expect([movementAt(0, 0.3), movementAt(1, 0.3)]).toEqual([0, 1]);
  });

  it('brings man and ball together, half the way each', () => {
    for (const move of ['foot', 'volley', 'header', 'bicycle', 'freekick', 'chip'] satisfies StrikeMove[]) for (const angle of [0, 2.5]) {
      const gap = { x: 1.2, y: -0.4 }, reach = reachOf(move, angle, 1.5);
      const { man, ball } = meeting(move, angle, 1.5, gap, 1, 1);
      expect(man.x + reach.x).toBeCloseTo(gap.x + ball.x); expect(man.y + reach.y).toBeCloseTo(gap.y + ball.y);
      expect(Math.hypot(man.x, man.y)).toBeCloseTo(Math.hypot(ball.x, ball.y));
      expect(meeting(move, angle, 1.5, gap, 0, 0)).toEqual({ man: { x: expect.closeTo(0), y: expect.closeTo(0) }, ball: { x: expect.closeTo(0), y: expect.closeTo(0) } });
    }
    expect([closeTo(0), closeTo(CONTACT), closeTo(1)]).toEqual([0, 1, 0]);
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
              const net = at(entry.buildMs + entry.shotMs + entry.afterMs * 0.64);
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

  /** An empty match with these events in it. */
  const matchWith = (events: Auction2MatchEvent[], extra: Partial<Auction2Fixture> = {}): Auction2Fixture => {
    const goals = (seatId: string) => events.filter((event) => event.type === 'goal' && event.seatId === seatId).length;
    return { ...fixtures[0], events, homeGoals: goals(fixtures[0].homeSeatId), awayGoals: goals(fixtures[0].awaySeatId), tactics: undefined, ...extra };
  };
  const manOf = (seatId: string, position: PositionGroup, at = 0) => {
    const player = teamOf(fixtures[0], seatId).players.filter((entry) => entry.position === position)[at];
    return { playerId: player.id, playerName: player.name };
  };
  const { homeSeatId, awaySeatId } = fixtures[0];

  it('lines both teams up before the clock starts, each in its own half', () => {
    const script = scriptOf(fixtures[0]);
    const spots = script.teams.map(formationSpots);
    expect(clockAt(script, 0)).toMatchObject({ kickoff: 0, minute: 0 });
    expect(clockAt(script, KICKOFF_MS).kickoff).toBeUndefined();
    const frame = frameAt(script, spots, KICKOFF_MS * 0.7);
    for (const dot of frame.dots) expect(dot.side === 0 ? dot.x : 100 - dot.x).toBeLessThan(53);
    expect(Math.hypot(frame.ball.x - 50, frame.ball.y - 50)).toBeLessThan(2);
    // No event is shown before the match is on.
    for (const fixture of fixtures) expect(Math.min(...scriptOf(fixture).timeline.map((entry) => entry.atMs))).toBeGreaterThanOrEqual(kickoffMsOf(fixture));
    // Seen once, the card is shorter from the second matchday on.
    expect(kickoffMsOf({ stage: 'league', matchday: 2 })).toBeLessThan(KICKOFF_MS);
  });

  it('plays a sending-off out: the card is held up to him, he walks, and he does not come back', () => {
    for (const [side, seatId] of [[0, homeSeatId], [1, awaySeatId]] as const) {
      for (const second of [false, true]) {
        for (const minute of [1, 30, 67, 89]) {
          const man = manOf(seatId, 'DEF');
          const script = scriptOf(matchWith([{ minute, seatId, type: 'red', ...(second ? { second } : {}), ...man }]));
          const spots = script.teams.map(formationSpots);
          const [entry] = script.highlights;
          const index = script.teams[side].players.findIndex((player) => player.id === man.playerId);
          const before = frameAt(script, spots, redShownAt(entry) - 60);
          const shown = frameAt(script, spots, redShownAt(entry) + 30);
          expect(before.referee?.card ?? null).toBe(second ? 'yellow' : null);
          expect(shown.referee?.card).toBe('red');
          const booked = shown.dots.find((dot) => dot.side === side && dot.index === index)!;
          expect(Math.hypot(booked.x - shown.referee!.x, booked.y - shown.referee!.y)).toBeLessThan(9);
          const end = entry.startMs + entry.buildMs + entry.shotMs + entry.afterMs;
          const leaving = frameAt(script, spots, end - 20).dots.find((dot) => dot.side === side && dot.index === index)!;
          expect(leaving.y < 1 || leaving.y > 99).toBe(true);
          for (let ms = end; ms < script.playMs; ms += 500) expect(frameAt(script, spots, ms).dots).toHaveLength(21);
        }
      }
    }
  });

  it('never drops a goal or a sending-off, however full the match', () => {
    const events = Array.from({ length: 40 }, (_, index): Auction2MatchEvent => ({
      minute: 2 + index * 2, seatId: homeSeatId, how: 'open_play', type: index % 8 === 0 ? 'goal' : index === 13 ? 'red' : 'save', ...manOf(homeSeatId, index === 13 ? 'DEF' : 'FWD'),
    }));
    const kinds = scriptOf(matchWith(events), 44_000).highlights.map((entry) => entry.event.type);
    expect(kinds.filter((type) => type === 'goal')).toHaveLength(5);
    expect(kinds).toContain('red');
  });

  it('builds a chance the way the server says it came about, and the way the side set out to play', () => {
    const chances = (seatId: string, extra: Partial<Auction2MatchEvent>) => Array.from({ length: 6 }, (_, index): Auction2MatchEvent => ({ minute: 5 + index * 12, seatId, type: 'save', how: 'open_play', ...manOf(seatId, 'FWD'), ...extra }));
    const moves = (events: Auction2MatchEvent[], tactics?: [Auction2Tactic, Auction2Tactic]) => {
      const script = scriptOf(matchWith(events, tactics ? { tactics: { home: tactics[0], away: tactics[1] } } : {}), 120_000);
      return script.highlights.map((entry) => moveNameOf(script, entry));
    };
    expect(new Set(moves(chances(homeSeatId, { kind: 'cutback' })))).toEqual(new Set(['cutback', 'overlap']));
    expect(new Set(moves(chances(homeSeatId, { kind: 'cross' })))).toEqual(new Set(['cross', 'switch']));
    // Without a word from the server every chance of the match is a different move.
    expect(new Set(moves(chances(homeSeatId, {}))).size).toBe(6);
    const share = (list: string[], name: string) => list.filter((move) => move === name).length;
    expect(share(moves(chances(awaySeatId, {}), ['aggressive', 'counter']), 'counter')).toBe(3);
    expect(share(moves(chances(homeSeatId, {}), ['aggressive', 'counter']), 'press')).toBe(3);
  });

  it('moves everybody without a jump, whatever the move', () => {
    const styles: (Auction2GoalStyle | undefined)[] = [undefined, 'header', 'scramble', 'bicycle', 'solo', 'chip', 'volley', 'curler', 'keeper_error'];
    const events: Partial<Auction2MatchEvent>[] = [
      ...styles.map((style) => ({ type: 'goal' as const, how: 'open_play' as const, ...(style ? { style } : {}) })),
      ...(['goal', 'save', 'miss', 'block', 'woodwork'] as const).flatMap((type) => (['open_play', 'long_shot', 'corner', 'free_kick', 'penalty'] as const).map((how) => ({ type, how }))),
      { type: 'goal', how: 'long_shot', style: 'screamer' }, { type: 'goal', how: 'free_kick', style: 'top_corner' }, { type: 'goal', how: 'penalty', style: 'panenka' }, { type: 'goal', how: 'corner', style: 'header' }, { type: 'red' },
    ];
    const seen = new Set<string>();
    const jumps: string[] = [];
    for (const event of events) {
      for (let n = 0; n < 14; n++) {
        const seatId = n % 2 ? awaySeatId : homeSeatId;
        const script = scriptOf(matchWith([{ minute: 30 + n, seatId, ...manOf(seatId, event.type === 'red' ? 'DEF' : 'FWD'), ...event } as Auction2MatchEvent], { fixtureId: `m-${events.indexOf(event)}-${n}` }));
        const spots = script.teams.map(formationSpots);
        const [entry] = script.highlights;
        const name = moveNameOf(script, entry);
        seen.add(name);
        const end = entry.startMs + entry.buildMs + entry.shotMs + entry.afterMs;
        const frames = Array.from({ length: Math.ceil((end - entry.startMs + 200) / 20) }, (_, step) => frameAt(script, spots, entry.startMs - 100 + step * 20));
        const step = (at: number, side: number, index: number) => {
          const [from, to] = [frames[at - 1], frames[at]].map((frame) => frame?.dots.find((dot) => dot.side === side && dot.index === index));
          return from && to ? Math.hypot(to.x - from.x, (to.y - from.y) * 0.66) : 0;
        };
        frames.forEach((frame, at) => {
          for (const { side, index } of frame.dots) {
            const now = step(at, side, index);
            // One frame far longer than the ones around it: he was put somewhere else instead of running there.
            if (now > 1 && now > 2.5 * Math.max(step(at - 1, side, index), step(at + 1, side, index))) jumps.push(`${name}/${event.type}/${event.style ?? ''} ${side}-${index} ${now.toFixed(1)} at ${(at * 0.02 - 0.1).toFixed(2)} of ${((entry.buildMs) / 1000).toFixed(2)}`);
          }
        });
      }
    }
    expect([...new Set(jumps)].slice(0, 40)).toEqual([]);
    expect([...seen].sort()).toEqual(expect.arrayContaining(['cross', 'switch', 'through', 'long_ball', 'counter', 'round_keeper', 'one_two', 'combination', 'solo', 'rebound', 'press', 'cutback', 'overlap', 'layoff', 'cut_inside', 'carry', 'half_volley', 'short', 'volley', 'curler', 'red']));
  }, 30_000);

  it('plays a goal of a kind it does not know as an ordinary one', () => {
    for (const style of ['panenka', 'top_corner', 'invented'] as Auction2GoalStyle[]) {
      const script = scriptOf(matchWith([{ minute: 30, seatId: homeSeatId, type: 'goal', style, ...manOf(homeSeatId, 'FWD') }]));
      const [entry] = script.highlights;
      expect(frameAt(script, script.teams.map(formationSpots), entry.startMs + 1000).dots).toHaveLength(22);
    }
  });

  it('never gives the ball to a man who has been sent off', () => {
    for (const at of [0, 1, 2, 3]) {
      const man = manOf(homeSeatId, 'DEF', at);
      const stops = (['corner', 'offside', 'yellow'] as const).flatMap((type, n) => Array.from({ length: 4 }, (_, k): Auction2MatchEvent => ({ minute: 14 + n * 24 + k * 6, seatId: awaySeatId, type, ...manOf(awaySeatId, 'MID') })));
      const script = scriptOf(matchWith([{ minute: 5, seatId: homeSeatId, type: 'red', ...man }, ...stops]), 120_000);
      const index = script.teams[0].players.findIndex((player) => player.id === man.playerId);
      expect(script.cues.size).toBeGreaterThan(10);
      for (const cue of script.cues.values()) for (const who of [cue, cue.with]) expect(who?.side === 0 && who.index === index).toBe(false);
    }
  });

  it('takes a man out of a corner, an offside or a foul when he is sent off right after it', () => {
    const index = (side: 0 | 1, id: string) => scriptOf(fixtures[0]).teams[side].players.findIndex((player) => player.id === id);
    let removed = 0;
    for (const type of ['corner', 'offside', 'yellow'] as const) {
      for (let minute = 10; minute < 80; minute += 3) {
        const stop: Auction2MatchEvent = { minute, seatId: awaySeatId, type, ...manOf(awaySeatId, 'MID') };
        const before = scriptOf(matchWith([stop]), 120_000);
        // Whoever has the last touch of it, and for a foul the man who made it, sees red a minute later.
        for (const cue of before.cues.values()) {
          for (const who of [cue, cue.with]) {
            if (!who) continue;
            const player = before.teams[who.side].players[who.index];
            const script = scriptOf(matchWith([stop, { minute: minute + 1, seatId: before.teams[who.side].seatId, type: 'red', playerId: player.id, playerName: player.name }]), 120_000);
            expect(index(who.side, player.id)).toBe(who.index);
            for (const [slot, left] of script.cues) {
              if (slot * 950 < script.reds[0].openMs) continue;
              for (const one of [left, left.with]) expect(one?.side === who.side && one.index === who.index).toBe(false);
            }
            removed += before.cues.size - script.cues.size;
          }
        }
      }
    }
    expect(removed).toBeGreaterThan(0);
  });
});
