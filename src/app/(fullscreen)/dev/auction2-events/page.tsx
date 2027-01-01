'use client';

/**
 * Dev harness: one Auction 2.0 match with nothing in it, and a button for every
 * thing that can happen in a match. Press one and it plays at once, exactly as
 * the real match view shows it: on the pitch, on the scoreboard, in the ticker.
 * The moves the pitch chooses between by itself (a cross, a cutback, a counter…)
 * each have a button too. `?art=stamp,clown` gives both managers those goal
 * celebrations (`?art=all`: every one of them).
 * Guarded by NODE_ENV.
 */

import { useMemo, useState } from 'react';
import { useDevMoments } from '@/features/zone-match/dark-arts/devMoments';
import { Auction2MatchView, teamOf } from '@/features/auction2/components/Auction2MatchView';
import sample from '@/features/auction2/dev/sampleTournament.json';
import { buildMatchScript, kickOutcome, moveNameOf } from '@/features/auction2/matchSim';
import type { Auction2Fixture, Auction2MatchEvent, Auction2PlayerMatch, Auction2Seat, Auction2State, Auction2Tactic, Auction2Tournament, PositionGroup } from '@/features/auction2/types';
import { useServerNow } from '@/features/auction2/useAuction2Match';

/** A ranked matchday, as the server times it. */
const STAGE_MS = 42_000;
const SHOOTOUT_MS = 40_000;
/** How long before the moment itself the match is picked up. */
const LEAD_MS = 900;
/** The clock, read when a button is pressed. */
const stamp = () => new Date().getTime();

const normal = sample.normal as unknown as Auction2Tournament;
const withPenalties = sample.penalties as unknown as Auction2Tournament;
const SELF = sample.seats[0].seatId;
/** The empty match everything is played in: one of my own league games, with its line-ups and nothing else. */
const BASE = normal.league.find((fixture) => fixture.homeSeatId === SELF) ?? normal.league[0];

type Cast = Record<PositionGroup, Auction2PlayerMatch[]>;
const castOf = (seatId: string): Cast => {
  const players = (BASE.players ?? []).filter((player) => player.seatId === seatId);
  const of = (position: PositionGroup) => players.filter((player) => player.positionGroup === position);
  return { GK: of('GK'), DEF: of('DEF'), MID: of('MID'), FWD: of('FWD') };
};

/** What a button puts into the match. `us` attacks, `them` defends. */
type Build = (ctx: { seatId: string; us: Cast; them: Cast }) => Auction2MatchEvent[];
type Extra = Partial<Auction2MatchEvent>;

const by = (player: Auction2PlayerMatch | undefined) => ({ playerId: player?.footballerId ?? null, playerName: player?.name ?? 'Player' });
const other = (player: Auction2PlayerMatch | undefined) => ({ otherId: player?.footballerId ?? null, otherName: player?.name ?? '' });

const goal = (extra: Extra = {}, minute = 2): Build => ({ seatId, us }) => [
  { minute, seatId, type: 'goal', how: 'open_play', ...by(us.FWD[0]), ...other(us.MID[0]), ...extra },
];
const chance = (type: Auction2MatchEvent['type'], extra: Extra = {}): Build => ({ seatId, us, them }) => [
  { minute: 2, seatId, type, how: 'open_play', ...by(us.FWD[0]), ...(type === 'save' ? other(them.GK[0]) : {}), ...extra },
];
const moment = (type: Auction2MatchEvent['type'], position: PositionGroup = 'FWD', extra: Extra = {}): Build => ({ seatId, us }) => [
  { minute: 2, seatId, type, ...by(us[position][0]), ...extra },
];

interface Item {
  label: string;
  build: Build;
  /** Which of the pitch's own moves it is played as (matchSim: moveNameOf). */
  move?: string;
  /** What the two managers play: mine, then the opponent's. */
  tactics?: [Auction2Tactic, Auction2Tactic];
  /** Picked up at this share of the playing time instead of just before the first event. */
  from?: number;
  /** With the real match's man of the match on the full-time board. */
  board?: boolean;
  /** Played as a final with a half-time break: these are the tactics after it (mine, then the opponent's). */
  half?: [Auction2Tactic, Auction2Tactic];
}

const GROUPS: { title: string; items: Item[] }[] = [
  {
    title: 'Moves in open play',
    items: [
      { label: 'Cross', build: goal(), move: 'cross' },
      { label: 'Switch of play', build: goal(), move: 'switch' },
      { label: 'Overlap', build: goal(), move: 'overlap' },
      { label: 'Cutback', build: goal(), move: 'cutback' },
      { label: 'Through ball', build: goal(), move: 'through' },
      { label: 'Long ball over the top', build: goal(), move: 'long_ball' },
      { label: 'Round the keeper', build: goal(), move: 'round_keeper' },
      { label: 'One-two', build: goal(), move: 'one_two' },
      { label: 'Team move', build: goal(), move: 'combination' },
      { label: 'Run in from the wing', build: goal(), move: 'solo' },
      { label: 'Counter-attack', build: goal(), move: 'counter' },
      { label: 'Ball won high up', build: goal(), move: 'press' },
      { label: 'Rebound', build: goal(), move: 'rebound' },
    ],
  },
  {
    title: 'Moves from distance and corners',
    items: [
      { label: 'Laid off to the edge', build: goal({ how: 'long_shot' }), move: 'layoff' },
      { label: 'Cuts inside', build: goal({ how: 'long_shot' }), move: 'cut_inside' },
      { label: 'Carries it forward', build: goal({ how: 'long_shot' }), move: 'carry' },
      { label: 'Half-volley', build: goal({ how: 'long_shot' }), move: 'half_volley' },
      { label: 'Corner, near post', build: goal({ how: 'corner', style: 'header' }), move: 'near_post' },
      { label: 'Corner, far post', build: goal({ how: 'corner', style: 'header' }), move: 'far_post' },
      { label: 'Corner, volley from the edge', build: goal({ how: 'corner' }), move: 'edge_volley' },
      { label: 'Short corner', build: goal({ how: 'corner', style: 'header' }), move: 'short' },
    ],
  },
  {
    title: 'Goals',
    items: [
      { label: 'Open play', build: goal() },
      { label: 'Header', build: goal({ style: 'header' }) },
      { label: 'Bicycle kick', build: goal({ style: 'bicycle' }) },
      { label: 'Solo run', build: goal({ style: 'solo' }) },
      { label: 'Chip', build: goal({ style: 'chip' }) },
      { label: 'Scramble', build: goal({ style: 'scramble' }) },
      { label: 'Keeper error', build: goal({ style: 'keeper_error' }) },
      { label: 'Deflected', build: goal({ deflected: true }) },
      { label: 'Long shot', build: goal({ how: 'long_shot' }) },
      { label: 'Screamer', build: goal({ how: 'long_shot', style: 'screamer' }) },
      { label: 'Volley', build: goal({ style: 'volley' }) },
      { label: 'Curler', build: goal({ style: 'curler' }) },
      { label: 'Penalty, panenka', build: goal({ how: 'penalty', style: 'panenka', otherId: null, otherName: undefined }) },
      { label: 'Free kick, top corner', build: goal({ how: 'free_kick', style: 'top_corner', otherId: null, otherName: undefined }) },
      { label: 'Penalty', build: goal({ how: 'penalty', otherId: null, otherName: undefined }) },
      { label: 'Free kick', build: goal({ how: 'free_kick', otherId: null, otherName: undefined }) },
      { label: 'From a corner', build: goal({ how: 'corner', style: 'header' }) },
      { label: 'Own goal', build: ({ seatId, them }) => [{ minute: 2, seatId, type: 'goal', how: 'open_play', ownGoal: true, ...by(them.DEF[0]) }] },
      { label: 'Goalkeeper scores', build: ({ seatId, us }) => [{ minute: 90, extra: 4, seatId, type: 'goal', how: 'corner', keeperUp: true, ...by(us.GK[0]) }] },
    ],
  },
  {
    title: 'Tactics at kick-off (mine – opponent)',
    items: [
      { label: 'Aggressive – Counter', build: () => [], from: 0, tactics: ['aggressive', 'counter'] },
      { label: 'Counter – Aggressive', build: () => [], from: 0, tactics: ['counter', 'aggressive'] },
      { label: 'Balanced – Balanced', build: () => [], from: 0, tactics: ['balanced', 'balanced'] },
      { label: 'Manager – Counter', build: () => [], from: 0, tactics: ['manager', 'counter'] },
    ],
  },
  {
    title: 'A tactic that works',
    items: [
      { label: 'Counterattack worked', build: goal({ kind: 'through_ball', tactic: 'counter' }), tactics: ['counter', 'aggressive'] },
      { label: 'Attacking worked', build: goal({ kind: 'cross', tactic: 'aggressive', style: 'header' }), tactics: ['aggressive', 'balanced'] },
      { label: 'Balanced worked', build: goal({ kind: 'box', tactic: 'balanced' }), tactics: ['balanced', 'counter'] },
      { label: 'Hat-trick from it', build: (ctx) => [...goal({}, 2)(ctx), ...goal({ style: 'header' }, 4)(ctx), ...goal({ kind: 'through_ball', tactic: 'counter' }, 6)(ctx)], tactics: ['counter', 'aggressive'], from: 0.36 },
      { label: 'Said at full time', build: goal({ kind: 'through_ball', tactic: 'counter' }), tactics: ['counter', 'aggressive'], from: 0.95, board: true },
    ],
  },
  {
    title: 'Half-time in a final',
    items: [
      { label: 'Break, both change', build: goal({}, 30), tactics: ['balanced', 'aggressive'], half: ['counter', 'balanced'], from: 0.44 },
      { label: 'My change worked', build: (ctx) => [...goal({}, 60)(ctx), ...goal({ kind: 'through_ball', tactic: 'counter' }, 70)(ctx)], tactics: ['balanced', 'aggressive'], half: ['counter', 'aggressive'], from: 0.98, board: true },
    ],
  },
  {
    title: 'VAR',
    items: [
      { label: 'Goal stands', build: goal({ var: true }) },
      { label: 'No goal: offside', build: chance('disallowed', { reason: 'offside' }) },
      { label: 'No goal: handball', build: chance('disallowed', { reason: 'handball' }) },
      { label: 'No goal: foul', build: chance('disallowed', { reason: 'foul' }) },
    ],
  },
  {
    title: 'Chances',
    items: [
      { label: 'Save', build: chance('save') },
      { label: 'Miss', build: chance('miss') },
      { label: 'Blocked', build: chance('block') },
      { label: 'Woodwork', build: chance('woodwork') },
      { label: 'Penalty saved', build: chance('save', { how: 'penalty' }) },
      { label: 'Penalty missed', build: chance('miss', { how: 'penalty' }) },
      { label: 'Free kick saved', build: chance('save', { how: 'free_kick' }) },
      { label: 'Free kick on the bar', build: chance('woodwork', { how: 'free_kick' }) },
      { label: 'Long shot saved', build: chance('save', { how: 'long_shot' }) },
    ],
  },
  {
    title: 'Cards and stoppages',
    items: [
      { label: 'Yellow card', build: moment('yellow', 'MID') },
      { label: 'Red card', build: moment('red', 'DEF') },
      {
        label: 'Second yellow',
        build: ({ seatId, us }) => [
          { minute: 1, seatId, type: 'yellow', ...by(us.DEF[0]) },
          { minute: 3, seatId, type: 'red', second: true, ...by(us.DEF[0]) },
        ],
      },
      { label: 'Offside', build: moment('offside') },
      { label: 'Corner', build: moment('corner', 'MID') },
    ],
  },
  {
    title: 'Headlines',
    items: [
      { label: 'Hat-trick', build: (ctx) => [...goal({}, 2)(ctx), ...goal({ style: 'header' }, 4)(ctx), ...goal({ how: 'long_shot' }, 6)(ctx)] },
      { label: 'Winner at the death', build: goal({ extra: 3 }, 90) },
      { label: 'Late equaliser', build: ({ seatId, us, them }) => [{ minute: 20, seatId: them.GK[0].seatId, type: 'goal', how: 'open_play', ...by(them.FWD[0]) }, ...goal({ extra: 2 }, 90)({ seatId, us, them })], from: 0.79 },
    ],
  },
  {
    title: 'The clock',
    items: [
      { label: 'Kick-off and open play', build: () => [], from: 0 },
      { label: 'Half-time', build: () => [], from: 0.45 },
      { label: 'Full time, a draw', build: () => [], from: 0.95, board: true },
      { label: 'Full time, a win', build: goal(), from: 0.95, board: true },
    ],
  },
];

interface Run { id: number; fixture: Auction2Fixture; startedAt: number; shootoutAt: number | null; halfTimeMs?: number }
/** The break is only waited out here: its own screen is on /dev/auction2-match. */
const BREAK_MS = 2_500;

export default function DevAuction2EventsPage() {
  const now = useServerNow(0, 200);
  const [mine, setMine] = useState(true);
  const [run, setRun] = useState<Run | null>(null);
  const [last, setLast] = useState<string | null>(null);
  const arts = useDevMoments();

  const state = useMemo<Auction2State>(() => ({
    matchId: 'dev-events', version: 1, phase: 'tournament', formation: '4-3-3',
    required: sample.required as Auction2State['required'],
    category: null,
    rules: { minBid: 0, bidStep: 0, bidClockMs: 0 },
    seats: sample.seats.map((seat): Auction2Seat => ({
      seatId: seat.seatId, userId: seat.seatId, displayName: seat.displayName, avatarUrl: null, avatarCustomization: null,
      tier: null, rp: null, budget: 0, maxBid: 0, emptySlots: 0, forfeited: false,
      squad: seat.squad as unknown as Auction2Seat['squad'], paid: {}, moments: arts,
    })),
    currentLot: null, lotsPlayed: 0, lotsRemaining: 0, firstLotAt: null,
    tournament: normal, tournamentStartedAt: null, tournamentTimeline: { introMs: 0, matchdayMs: STAGE_MS, tableMs: 0, finalMs: STAGE_MS, shootoutMs: SHOOTOUT_MS, awardsMs: 0 },
    rankings: null, createdAt: '', updatedAt: '',
  }), [arts]);

  if (process.env.NODE_ENV !== 'development') {
    return <div className="flex min-h-dvh items-center justify-center bg-surface-page font-poppins text-white">Dev only</div>;
  }

  const seatOf = (seatId: string) => state.seats.find((seat) => seat.seatId === seatId) ?? null;

  const play = ({ label, build, move, from, board, tactics, half }: Item) => {
    const seatId = mine ? BASE.homeSeatId : BASE.awaySeatId;
    const rival = mine ? BASE.awaySeatId : BASE.homeSeatId;
    const events = build({ seatId, us: castOf(seatId), them: castOf(rival) });
    const goals = events.filter((event) => event.type === 'goal');
    const goalsOf = (seat: string, until: number) => goals.filter((event) => event.seatId === seat && event.minute <= until).length;
    // (Always mine first in the list: the side that plays them is the other way round when the opponent does it.)
    const sided = (pair: [Auction2Tactic, Auction2Tactic]) => (mine ? { home: pair[0], away: pair[1] } : { home: pair[1], away: pair[0] });
    const id = stamp();
    const fixture: Auction2Fixture = {
      ...BASE,
      // A tactic makes a side favour its own move: one that has to be found is looked for without.
      tactics: move ? undefined : sided(tactics ?? ['balanced', 'aggressive']),
      ...(half ? {
        stage: 'final' as const, secondHalfTactics: sided(half),
        atBreak: { home: goalsOf(BASE.homeSeatId, 45), away: goalsOf(BASE.awaySeatId, 45), stats: BASE.stats! },
      } : {}),
      fixtureId: `dev-events-${id}`,
      events,
      goals: goals.map((event) => ({ minute: event.minute, seatId: event.seatId, footballerId: event.playerId, scorerName: event.playerName, how: event.how, assistId: event.otherId ?? null, assistName: event.otherName ?? null })),
      homeGoals: goals.filter((event) => event.seatId === BASE.homeSeatId).length,
      awayGoals: goals.filter((event) => event.seatId === BASE.awaySeatId).length,
      // The base match's numbers belong to its own ninety minutes, not to this one moment: the sheet is left out.
      stats: undefined, odds: undefined,
      penalties: null, shootout: undefined, winnerSeatId: null, inForm: [], manOfTheMatchId: board ? BASE.manOfTheMatchId : null,
    };
    // Pick the match up just before its first moment, wherever in the ninety minutes that is.
    const scriptOf = () => buildMatchScript(
      fixture,
      [teamOf(fixture, seatOf(fixture.homeSeatId), fixture.homeSeatId, state.required), teamOf(fixture, seatOf(fixture.awaySeatId), fixture.awaySeatId, state.required)],
      STAGE_MS, { halfTime: Boolean(half) },
    );
    let script = scriptOf();
    // The pitch draws the move from the fixture's id: try ids until it is the one asked for.
    for (let n = 0; move && n < 500 && script.highlights[0] && moveNameOf(script, script.highlights[0]) !== move; n += 1) {
      fixture.fixtureId = `dev-events-${id}-${n}`;
      script = scriptOf();
    }
    const firstAt = from !== undefined ? from * script.playMs + (from > 0 ? LEAD_MS : 0) : Math.min(...script.highlights.map((entry) => entry.startMs), ...script.timeline.map((entry) => entry.atMs));
    setRun({ id, fixture, startedAt: id - Math.max(0, firstAt - LEAD_MS) - (half && firstAt > STAGE_MS / 2 ? BREAK_MS : 0), shootoutAt: null, halfTimeMs: half ? BREAK_MS : 0 });
    setLast(label);
  };

  const playShootout = () => {
    const id = stamp();
    // The final that went to penalties, joined at the whistle.
    const fixture = { ...withPenalties.final, fixtureId: `dev-events-${id}` };
    // One of the first kicks is saved and another put wide, so both are seen early.
    const kicks = fixture.shootout ?? [];
    const early = () => {
      const script = buildMatchScript(fixture, [teamOf(fixture, seatOf(fixture.homeSeatId), fixture.homeSeatId, state.required), teamOf(fixture, seatOf(fixture.awaySeatId), fixture.awaySeatId, state.required)], STAGE_MS);
      return kicks.slice(0, 4).map((_, index) => kickOutcome(script, kicks, index));
    };
    for (let n = 0; n < 200 && !(early().includes('save') && early().includes('miss')); n += 1) fixture.fixtureId = `dev-events-${id}-${n}`;
    setRun({ id, fixture, startedAt: id - STAGE_MS, shootoutAt: id });
    setLast('Penalty shootout');
  };

  const playFullMatch = () => {
    const id = stamp();
    setRun({ id, fixture: { ...BASE, fixtureId: `dev-events-${id}` }, startedAt: id, shootoutAt: null });
    setLast('Whole match');
  };

  const button = 'rounded-lg bg-white/10 px-2.5 py-1.5 text-left text-xs text-white hover:bg-white/20';
  return (
    <div className="min-h-dvh bg-surface-page font-poppins text-white lg:pr-80">
      <div className="mx-auto w-full max-w-3xl px-3 py-4">
        {run ? (
          <Auction2MatchView
            key={run.id}
            state={state}
            fixture={run.fixture}
            stageMs={STAGE_MS}
            halfTimeMs={run.halfTimeMs}
            stageStartedAt={run.startedAt}
            now={now}
            serverOffsetMs={0}
            selfSeatId={SELF}
            shootout={run.shootoutAt ? { startedAt: run.shootoutAt, durationMs: SHOOTOUT_MS } : null}
          />
        ) : (
          <p className="py-24 text-center text-sm text-white/60">Pick something on the right to see it played.</p>
        )}
      </div>

      <aside className="border-t border-white/10 bg-black/60 p-3 lg:fixed lg:inset-y-0 lg:right-0 lg:w-80 lg:overflow-y-auto lg:border-l lg:border-t-0">
        <p className="text-sm uppercase tracking-wide text-brand-yellow">Match events</p>
        <p className="mt-1 text-[11px] leading-snug text-white/60">Each button plays that one thing in an empty match, the way a real match shows it.{last ? ` Playing: ${last}.` : ''}</p>
        <div className="mt-3 grid grid-cols-2 gap-1 rounded-xl bg-white/5 p-1 text-xs" role="radiogroup" aria-label="Which side it happens to">
          {[true, false].map((value) => (
            <button key={String(value)} type="button" role="radio" aria-checked={mine === value} onClick={() => setMine(value)} className={`rounded-lg px-2 py-1.5 ${mine === value ? 'bg-white text-black' : 'text-white/70 hover:bg-white/10'}`}>
              {value ? 'My team does it' : 'Opponent does it'}
            </button>
          ))}
        </div>
        {GROUPS.map((group) => (
          <section key={group.title} className="mt-4">
            <p className="mb-1.5 text-[11px] uppercase tracking-widest text-white/50">{group.title}</p>
            <div className="grid grid-cols-2 gap-1.5">
              {group.items.map((item) => (
                <button key={item.label} type="button" onClick={() => play(item)} className={`${button} ${last === item.label ? 'ring-2 ring-brand-yellow' : ''}`}>{item.label}</button>
              ))}
            </div>
          </section>
        ))}
        <section className="mt-4">
          <p className="mb-1.5 text-[11px] uppercase tracking-widest text-white/50">Longer</p>
          <div className="grid grid-cols-2 gap-1.5">
            <button type="button" onClick={playShootout} className={`${button} ${last === 'Penalty shootout' ? 'ring-2 ring-brand-yellow' : ''}`}>Penalty shootout</button>
            <button type="button" onClick={playFullMatch} className={`${button} ${last === 'Whole match' ? 'ring-2 ring-brand-yellow' : ''}`}>Whole match</button>
          </div>
        </section>
      </aside>
    </div>
  );
}
