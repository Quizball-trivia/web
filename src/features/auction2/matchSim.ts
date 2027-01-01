import { FIRST_HALF } from './logic';
import type { Auction2Fixture, Auction2MatchEvent, Auction2Tactic, PositionGroup } from './types';

/**
 * Turns a finished match (its events, already decided by the server) into
 * movement: where the 22 players and the ball are at any moment of the replay.
 * Pure and seeded by the fixture, so every manager watching the same game sees
 * the same pass at the same instant.
 *
 * Pitch coordinates: x 0 → 100 along the length (home defends x = 0), y 0 → 100
 * across. The match clock is not linear: it runs quickly through open play and
 * stops for each highlight (a goal, a save, a near miss), which is played out.
 */

export interface SimPlayer { id: string; name: string; position: PositionGroup }
export interface SimTeam { seatId: string; players: SimPlayer[] }

export interface Highlight {
  event: Auction2MatchEvent;
  /** 0 = home, 1 = away: the attacking side. */
  side: 0 | 1;
  /** How many highlights of the same kind came before it in this match: no two alike in a row. */
  variant: number;
  startMs: number;
  /** Everything before the ball is struck, `leadMs` included. */
  buildMs: number;
  shotMs: number;
  afterMs: number;
  /** A penalty: the foul, the whistle and the referee pointing to the spot come first, for this much of `buildMs`. */
  leadMs: number;
}

/** A stretch of the match played without a break: all of it, or one half when the managers get to change their tactics in between. */
export interface MatchHalf {
  startMs: number;
  /** The teams line up for this long before the clock runs. */
  introMs: number;
  /** The whistle. */
  endMs: number;
  /** Minutes on the clock when it starts and when it ends. */
  from: number;
  to: number;
  /** Open-play time in it, and before it. */
  fillerMs: number;
  openBefore: number;
}

export interface MatchScript {
  fixtureId: string;
  /** The kick-off: both teams line up while the tactics are shown. The clock starts after it. */
  introMs: number;
  /** Real time until the final whistle, the kick-off included: the ninety minutes take; the rest of the stage is the full-time board. */
  playMs: number;
  fillerMs: number;
  highlights: Highlight[];
  /** Every event with the real time it shows up in the ticker. */
  timeline: { atMs: number; event: Auction2MatchEvent }[];
  teams: [SimTeam, SimTeam];
  seed: number;
  /** The home side's share of the ball, by half. */
  homePossession: [first: number, second: number];
  /** Players sent off, and the real time they leave the pitch (and the open-play time, for who can still get the ball). */
  reds: { side: 0 | 1; index: number; atMs: number; openMs: number }[];
  /** What each side played, when the server says so: how high it stands and the way it likes to attack. */
  tactics: [Auction2Tactic, Auction2Tactic] | null;
  /** The same for the second half, when a break let the managers change it. */
  secondTactics?: [Auction2Tactic, Auction2Tactic] | null;
  halves: MatchHalf[];
  /** Open-play time at half-time. */
  halfOpenMs: number;
  /** The second half has still to be decided: the replay waits at the break. */
  firstHalfOnly: boolean;
  /** Corners, offsides and bookings happen where the ball is: who has it, by pass of open play. */
  cues: Map<number, Cue>;
  /** Bookings in open play: the card over his head, from this moment of open-play time. */
  bookings: { side: 0 | 1; index: number; openMs: number }[];
}

interface Cue {
  side: 0 | 1; index: number; u: number; y: number;
  /** Somebody else who is there too: the man who fouls him. */
  with?: { side: 0 | 1; index: number };
}

const HIGHLIGHT_MS: Record<string, [build: number, shot: number, after: number]> = {
  goal: [3000, 520, 2300],
  disallowed: [3000, 520, 5600],
  save: [2300, 480, 900],
  woodwork: [1900, 480, 900],
  miss: [1600, 480, 600],
  block: [1500, 360, 500],
  // The run, the foul, then the card and the long walk.
  red: [1500, 420, 3700],
};
/** A penalty is given before it is taken: the foul in the box, the whistle, the wait. */
const PENALTY_LEAD_MS = 2800;
const isPenalty = (event: Auction2MatchEvent) => event.how === 'penalty' && event.type !== 'red';
/** The most important first. Goals and sendings-off are always played out. */
const PRIORITY = ['goal', 'red', 'disallowed', 'save', 'woodwork', 'miss', 'block'];
/** A goal the video referee looks at takes as long as one he rules out. */
const timing = (event: Auction2MatchEvent): [lead: number, build: number, shot: number, after: number] => [isPenalty(event) ? PENALTY_LEAD_MS : 0, ...HIGHLIGHT_MS[event.type === 'goal' && event.var ? 'disallowed' : event.type]];
/** The ball ends up in the net, whether or not it counts. */
const inNet = (event: Auction2MatchEvent) => event.type === 'goal' || event.type === 'disallowed';
/** Under review: this far into the time after the ball went in the referee signals for the screen, and gives his verdict. */
export const VAR_GOAL_CALL = 0.2;
export const VAR_VERDICT = 0.62;
/** The teams line up and the tactics are read before the clock starts: longer in a league's first match, when it is new. */
export const KICKOFF_MS = 3600;
export const KICKOFF_AGAIN_MS = 2000;
export const kickoffMsOf = (fixture: Pick<Auction2Fixture, 'stage' | 'matchday'>): number => (fixture.stage === 'league' && fixture.matchday <= 1 ? KICKOFF_MS : KICKOFF_AGAIN_MS);
/** With a half-time break: the players leave the pitch for this long, and what both chose is read for this long before the second half. */
const WALK_OFF_MS = 1200;
export const SECOND_HALF_MS = 2600;
/** The full-time board of a match with a break. */
const BOARD_MS = 5600;
export const underReview = (event: Auction2MatchEvent) => event.type === 'disallowed' || (event.type === 'goal' && event.var === true);

function hash(text: string): number {
  let h = 2166136261;
  for (let index = 0; index < text.length; index++) {
    h ^= text.charCodeAt(index);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** A stable number in [0, 1) for a seed and any integer keys. */
export function noise(seed: number, a: number, b = 0): number {
  let t = (seed + Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) >>> 0;
  t = Math.imul(t ^ (t >>> 13), 1274126177) >>> 0;
  t = (t ^ (t >>> 16)) >>> 0;
  return t / 4294967296;
}

/** How far into the time after the foul the card goes up: a second yellow is shown first, then the red. */
const CARD_UP = 0.14, SECOND_CARD = 0.13;
/** Which touchline he walks off over: -1 the top one, 1 the bottom one. */
export const walksOff = (script: Pick<MatchScript, 'seed'>, entry: Pick<Highlight, 'event' | 'side'>): -1 | 1 => (noise(script.seed, entry.event.minute * 7 + entry.side, 41) < 0.5 ? -1 : 1);
/** Real time the red card itself is held up. */
export const redShownAt = (entry: Highlight) => entry.startMs + entry.buildMs + entry.shotMs + entry.afterMs * (CARD_UP + (entry.event.second ? SECOND_CARD : 0));

export function buildMatchScript(fixture: Auction2Fixture, teams: [SimTeam, SimTeam], stageMs: number, options: {
  /** The match stops at half-time (`stageMs` does not count the break): its first half is played out the same whatever comes after it. */
  halfTime?: boolean;
} = {}): MatchScript {
  const kickoffMs = kickoffMsOf(fixture);
  const middle = stageMs * FIRST_HALF;
  const short = (ms: number) => Math.min(ms, middle * 0.3);
  const halves: MatchHalf[] = options.halfTime
    ? [
      { startMs: 0, introMs: short(kickoffMs), endMs: Math.round(middle - short(WALK_OFF_MS)), from: 0, to: 45, fillerMs: 0, openBefore: 0 },
      { startMs: middle, introMs: short(SECOND_HALF_MS), endMs: Math.round(stageMs - short(BOARD_MS)), from: 45, to: 90, fillerMs: 0, openBefore: 0 },
    ]
    : [{ startMs: 0, introMs: kickoffMs, endMs: Math.round(stageMs * 0.88), from: 0, to: 90, fillerMs: 0, openBefore: 0 }];
  const events = fixture.events ?? fixture.goals.map((goal): Auction2MatchEvent => ({
    minute: goal.minute, seatId: goal.seatId, type: 'goal', playerId: goal.footballerId, playerName: goal.scorerName,
  }));
  const halfOf = (event: Auction2MatchEvent) => (halves.length > 1 && event.minute > 45 ? 1 : 0);
  const highlights: Highlight[] = [];
  /** Highlight time played before each highlight's own half began does not count in it. */
  const inHalf: Highlight[][] = [];
  const cost = (list: Auction2MatchEvent[]) => list.reduce((sum, event) => sum + timing(event).reduce((a, b) => a + b, 0), 0);
  halves.forEach((half, at) => {
    const span = half.endMs - half.startMs - half.introMs;
    // Keep as many highlights as fit in about two thirds of the time, the most important first.
    let chosen = events.filter((event) => event.type in HIGHLIGHT_MS && halfOf(event) === at);
    const budget = span * 0.66;
    for (let drop = PRIORITY.length - 1; drop > 1 && cost(chosen) > budget; drop--) {
      while (cost(chosen) > budget) {
        const last = chosen.map((event) => event.type as string).lastIndexOf(PRIORITY[drop]);
        if (last < 0) break;
        chosen = chosen.filter((_, index) => index !== last);
      }
    }
    half.fillerMs = Math.max(span * 0.3, span - cost(chosen));
    half.openBefore = at === 0 ? 0 : halves[at - 1].openBefore + halves[at - 1].fillerMs;
    const scale = (span - half.fillerMs) / Math.max(1, cost(chosen));
    let used = 0;
    inHalf.push([]);
    for (const event of chosen) {
      const [lead, build, shot, after] = timing(event).map((ms) => ms * Math.min(1, scale));
      const startMs = half.startMs + half.introMs + ((event.minute - half.from) / (half.to - half.from)) * half.fillerMs + used;
      const kind = (of: Auction2MatchEvent) => `${of.how ?? 'open_play'}|${of.kind ?? ''}`;
      const variant = highlights.filter((entry) => entry.event.type !== 'red' && kind(entry.event) === kind(event)).length;
      const entry: Highlight = { event, side: event.seatId === fixture.homeSeatId ? 0 : 1, variant, startMs, buildMs: lead + build, shotMs: shot, afterMs: after, leadMs: lead };
      highlights.push(entry);
      inHalf[at].push(entry);
      used += lead + build + shot + after;
    }
  });
  /** Open-play time at a minute of the match. */
  const openAt = (minute: number): number => {
    const half = halves.find((entry) => minute <= entry.to) ?? halves[halves.length - 1];
    return half.openBefore + ((minute - half.from) / (half.to - half.from)) * half.fillerMs;
  };
  // A reviewed goal reaches the scoreboard and the ticker with the verdict, not with the shot; a sending-off with the card, not the foul.
  const shown = new Map(highlights.map((entry) => [entry.event, entry.event.type === 'red' ? redShownAt(entry) : entry.startMs + entry.buildMs + entry.shotMs + (underReview(entry.event) ? entry.afterMs * VAR_VERDICT : 0)]));
  const timeline = events.map((event, index) => {
    const at = halfOf(event), half = halves[at];
    return {
      event,
      // Placed by its full match position (minute, then added time), so it never jumps ahead of a highlight that came before it.
      atMs: shown.get(event) ?? half.startMs + half.introMs + openAt(event.minute) - half.openBefore + inHalf[at].filter((entry) => entry.event.minute < event.minute || (entry.event.minute === event.minute && ((entry.event.extra ?? 0) < (event.extra ?? 0) || ((entry.event.extra ?? 0) === (event.extra ?? 0) && events.indexOf(entry.event) < index)))).reduce((sum, entry) => sum + entry.buildMs + entry.shotMs + entry.afterMs, 0),
    };
  }).sort((a, b) => a.atMs - b.atMs);
  const sideOf = (event: Auction2MatchEvent): 0 | 1 => (event.seatId === fixture.homeSeatId ? 0 : 1);
  const placeOf = (event: Auction2MatchEvent) => teams[sideOf(event)].players.findIndex((player) => player.id === event.playerId);
  // He walks off the pitch while the moment is played out, and is gone when it is over.
  const reds = highlights.filter((entry) => entry.event.type === 'red').map((entry) => ({
    side: entry.side, index: placeOf(entry.event), atMs: entry.startMs + entry.buildMs + entry.shotMs + entry.afterMs,
    openMs: openAt(entry.event.minute),
  })).filter((red) => red.index >= 0);
  const seed = hash(fixture.fixtureId + fixture.homeSeatId + fixture.awaySeatId);
  const bookings = events.filter((event) => event.type === 'yellow')
    .map((event) => ({ side: sideOf(event), index: placeOf(event), openMs: openAt(event.minute) })).filter((card) => card.index >= 0);
  const pair = (of: Auction2Fixture['tactics']): [Auction2Tactic, Auction2Tactic] | null => (of ? [of.home, of.away] : null);
  const possession = fixture.stats?.home.possession ?? 50;
  return {
    reds, bookings, cues: cuesFor(events, teams, sideOf, openAt, seed, halves.length > 1 ? openAt(45) : 0),
    tactics: pair(fixture.tactics), secondTactics: pair(fixture.secondHalfTactics),
    halves, halfOpenMs: openAt(45), firstHalfOnly: options.halfTime === true && fixture.firstHalfOnly === true,
    fixtureId: fixture.fixtureId, introMs: halves[0].introMs, playMs: halves[halves.length - 1].endMs,
    fillerMs: halves.reduce((sum, half) => sum + half.fillerMs, 0), highlights, timeline, teams,
    seed,
    // (At the break the first half's own numbers: the ball goes the same way before and after the rest is known.)
    homePossession: [fixture.atBreak?.stats.home.possession ?? possession, possession],
  };
}

/** What both sides play at a minute of the match. */
export const tacticsAt = (script: Pick<MatchScript, 'tactics' | 'secondTactics'>, minute: number): [Auction2Tactic, Auction2Tactic] | null => (minute > 45 && script.secondTactics ? script.secondTactics : script.tactics);

/** Where the ball has to be for a corner, an offside or a booking, so the pitch and the line under it tell the same story. */
function cuesFor(events: Auction2MatchEvent[], teams: [SimTeam, SimTeam], sideOf: (event: Auction2MatchEvent) => 0 | 1, openAt: (minute: number) => number, seed: number, breakAt: number): Map<number, Cue> {
  const cues = new Map<number, Cue>();
  for (const event of events) {
    if (event.type !== 'corner' && event.type !== 'offside' && event.type !== 'yellow') continue;
    const side = sideOf(event);
    const other = (1 - side) as 0 | 1;
    const index = teams[side].players.findIndex((player) => player.id === event.playerId);
    if (index < 0) continue;
    const at = Math.round(openAt(event.minute) / PASS_MS);
    const r = (n: number) => noise(seed, event.minute * 11 + side, 60 + n);
    const wide = r(0) < 0.5 ? -1 : 1;
    // Nobody who has been sent off by then: he is not on the pitch to get the ball.
    const gone = (team: 0 | 1) => events.filter((red) => red.type === 'red' && sideOf(red) === team && red.minute <= event.minute)
      .map((red) => teams[team].players.findIndex((player) => player.id === red.playerId));
    const from = (team: 0 | 1, line: PositionGroup, salt: number) => indexOfPlayer(teams[team], null, line, event.minute + salt, seed, gone(team));
    const list: [number, Cue][] = [];
    if (event.type === 'corner') {
      const flag: Cue = { side, index, u: 99, y: 50 + wide * 48 };
      // Placed, swung in, headed clear.
      list.push([at, flag], [at + 1, flag], [at + 2, { side, index: from(side, 'FWD', 1), u: 91, y: 50 + wide * 5 }], [at + 3, { side: other, index: from(other, 'DEF', 2), u: 24, y: 50 - wide * 16 }]);
    } else if (event.type === 'offside') {
      const u = 82 + r(1) * 5, y = 50 + wide * (6 + r(2) * 14);
      // Played through too late; the other side restarts from there.
      list.push([at - 1, { side, index: from(side, 'MID', 1), u: 60, y: 50 - wide * 6 }], [at, { side, index, u, y }], [at + 1, { side: other, index: from(other, 'DEF', 2), u: 100 - u, y }]);
    } else {
      const u = 40 + r(1) * 25, y = 50 + wide * (10 + r(2) * 24);
      // Brought down where he had the ball; it is his side's free kick.
      const fouled: Cue = { side: other, index: from(other, r(3) < 0.5 ? 'MID' : 'FWD', 1), u, y, with: { side, index } };
      list.push([at, fouled], [at + 1, fouled]);
    }
    // Two of them at the same moment: the first one is shown.
    if (!list.every(([slot]) => slot >= 0 && !cues.has(slot))) continue;
    // Someone sent off between the event and this pass has no more part in it: then it is a pass like any other.
    const out = (slot: number, who: { side: 0 | 1; index: number }) => events.some((red) => red.type === 'red' && sideOf(red) === who.side
      && teams[who.side].players[who.index]?.id === red.playerId && openAt(red.minute) <= slot * PASS_MS);
    // (One after the break leaves the passes before it alone.)
    for (const [slot, cue] of list) if (!(event.minute > 45 && slot * PASS_MS < breakAt) && !out(slot, cue)) cues.set(slot, cue.with && out(slot, cue.with) ? { ...cue, with: undefined } : cue);
  }
  return cues;
}

export interface ClockAt {
  minute: number;
  /** 0 → 1 while the teams line up, before the clock starts. */
  kickoff?: number;
  /** Minutes into added time while a 45+ or 90+ moment is on. */
  extra?: number;
  /** Open-play time elapsed (highlights excluded): drives the passing. */
  openMs: number;
  highlight: Highlight | null;
  /** Milliseconds into the highlight. */
  into: number;
  fullTime: boolean;
  /** The whistle for the break has gone; `into` counts from it. */
  halfTime?: boolean;
  /** The half being kicked off or played: 0 or 1 (always 0 without a break). */
  half: number;
}

export function clockAt(script: MatchScript, elapsedMs: number): ClockAt {
  const ms = Math.max(0, elapsedMs);
  const none = { highlight: null, into: 0, fullTime: false };
  const second = script.halves[1];
  const at = second && ms >= second.startMs && !script.firstHalfOnly ? 1 : 0;
  const half = script.halves[at];
  const openEnd = half.openBefore + half.fillerMs;
  if (ms >= half.endMs) {
    return second && at === 0
      ? { ...none, minute: half.to, openMs: openEnd, half: at, halfTime: true, into: ms - half.endMs }
      : { ...none, minute: 90, openMs: openEnd, half: at, fullTime: true };
  }
  const sinceStart = ms - half.startMs;
  if (sinceStart < half.introMs) return { ...none, minute: half.from, kickoff: sinceStart / half.introMs, openMs: half.openBefore, half: at };
  // Open play in this half so far: the time since its kick-off without the highlights.
  let before = half.startMs + half.introMs;
  for (const entry of script.highlights) {
    const length = entry.buildMs + entry.shotMs + entry.afterMs;
    if (entry.startMs < half.startMs) continue;
    if (ms < entry.startMs) break;
    if (ms < entry.startMs + length) {
      return { minute: entry.event.minute, extra: entry.event.extra, openMs: half.openBefore + entry.startMs - before, highlight: entry, into: ms - entry.startMs, fullTime: false, half: at };
    }
    before += length;
  }
  const openMs = ms - before;
  return { ...none, minute: Math.min(half.to, half.from + (openMs / half.fillerMs) * (half.to - half.from)), openMs: half.openBefore + openMs, half: at };
}

export function scoreAt(script: MatchScript, fixture: Auction2Fixture, elapsedMs: number): { home: number; away: number } {
  let home = 0, away = 0;
  for (const entry of script.timeline) {
    if (entry.event.type !== 'goal' || entry.atMs > elapsedMs) continue;
    if (entry.event.seatId === fixture.homeSeatId) home++; else away++;
  }
  if (elapsedMs >= script.playMs && !script.firstHalfOnly) return { home: fixture.homeGoals, away: fixture.awayGoals };
  return { home, away };
}

/* ── positions ─────────────────────────────────────────────────────────── */

/** What somebody is doing besides running: on the floor, lunging in, sliding on his knees, arms out like a plane, being booked. */
export type Act = 'down' | 'tackle' | 'slide' | 'plane' | 'yellow';
export interface Dot { x: number; y: number; side: 0 | 1; index: number; keeper: boolean }
export interface Frame {
  dots: Dot[];
  ball: { x: number; y: number; height: number };
  /** Index into `dots` of the player the camera and the name tag follow, if any. */
  focus: number | null;
  /** 0 → 1: how much of the picture is the highlight (for the zoom). */
  drama: number;
  /** The side that scored, while the ball is in the net after a goal: its players throw their arms up. */
  goalSide: 0 | 1 | null;
  /** The focused player striking the ball: with his foot, his head, or upside down in the air. `k` runs 0 → 1 through the strike. */
  strike?: { kind: 'foot' | 'head' | 'bicycle' | 'volley' | 'freekick' | 'chip'; k: number; /** The `k` at which he meets the ball, and where the ball is then. */ hit: number; ball: { x: number; y: number } } | null;
  /** Where the picture is centred when that is not the ball: the scorer running off, a man being sent off. */
  camera?: { x: number; y: number };
  /** 0 → 1: closer still, for a face-to-face moment. */
  close?: number;
  /** By `side-index`. */
  acts?: Record<string, Act>;
  /** The side with its arms up when no ball is in the net: the winners of a shootout. */
  joySide?: 0 | 1;
  referee?: {
    x: number; y: number; card: 'yellow' | 'red' | null;
    /** What he is pointing at: the penalty spot, the centre circle. */
    point?: { x: number; y: number };
    /** Drawing a screen in the air: he is going to look at it again. */
    signal?: boolean;
  };
  /** The video referee's screen beside the pitch, and whether the replay is on it. */
  monitor?: { x: number; y: number };
}

const LINE_U: Record<PositionGroup, number> = { GK: 4.5, DEF: 21, MID: 43, FWD: 66 };
const smooth = (k: number) => { const c = Math.max(0, Math.min(1, k)); return c * c * (3 - 2 * c); };
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));

/** Home spots for a team, in attack coordinates (u = distance from own goal). */
export function formationSpots(team: SimTeam): { u: number; y: number }[] {
  const counts: Record<string, number> = {};
  const seen: Record<string, number> = {};
  for (const player of team.players) counts[player.position] = (counts[player.position] ?? 0) + 1;
  return team.players.map((player) => {
    const n = counts[player.position];
    const i = seen[player.position] = (seen[player.position] ?? -1) + 1;
    const y = n === 1 ? 50 : 14 + (72 * i) / (n - 1);
    // Full-backs and wingers sit a touch deeper/wider than the middle of their line.
    const bow = player.position === 'GK' || n < 3 ? 0 : Math.abs(i - (n - 1) / 2) / ((n - 1) / 2) * (player.position === 'FWD' ? -5 : 3);
    return { u: LINE_U[player.position] + bow, y };
  });
}

const toX = (side: 0 | 1, u: number) => (side === 0 ? u : 100 - u);

/** The swing at the ball starts this long before it is struck. */
const STRIKE_LEAD_MS = 260;
const PASS_MS = 950;
/** How long the yellow card hangs over the man who was booked (open-play time). */
const BOOKED_MS = 2200;
const SPELL_PASSES = 5;

/** Who has the ball at a pass of open play, and where: spells of possession, a pass a second, working upfield. */
function holderAt(script: MatchScript, spots: { u: number; y: number }[][], n: number): Cue {
  const cue = script.cues.get(n);
  if (cue) return cue;
  const spell = Math.floor(n / SPELL_PASSES);
  const step = n % SPELL_PASSES;
  const side: 0 | 1 = noise(script.seed, spell, 1) * 100 < script.homePossession[n * PASS_MS < script.halfOpenMs ? 0 : 1] ? 0 : 1;
  const team = script.teams[side];
  // Each pass of a spell goes to a line further up: defence, midfield, attack.
  const want: PositionGroup = step < 2 ? 'DEF' : step < 4 ? 'MID' : 'FWD';
  const pool = team.players.map((player, index) => ({ player, index })).filter((entry) => entry.player.position === want && !script.reds.some((red) => red.side === side && red.index === entry.index && red.openMs <= n * PASS_MS));
  const choice = pool.length ? pool[Math.floor(noise(script.seed, n, 2) * pool.length)].index : 0;
  const spot = spots[side][choice];
  const push = 6 + step * 5 + noise(script.seed, n, 3) * 6;
  return { side, index: choice, u: clamp(spot.u + push, 6, 90), y: clamp(spot.y + (noise(script.seed, n, 4) - 0.5) * 14, 5, 95) };
}

/** A pass takes this share of the time between two of them; then the man who got it has it at his feet. */
const PASS_TRAVEL = 0.6;

/** The last pass anybody looks ahead to: with a break, nobody runs for one that is only played after it (it may not be decided yet). */
const lastPassOf = (script: MatchScript, half: number) => (script.halves.length > 1 && half === 0 ? Math.max(0, Math.ceil(script.halfOpenMs / PASS_MS) - 1) : Infinity);

function openBall(script: MatchScript, spots: { u: number; y: number }[][], openMs: number, last: number): { x: number; y: number } {
  const slot = Math.min(last, Math.floor(openMs / PASS_MS));
  const from = holderAt(script, spots, slot);
  const to = holderAt(script, spots, Math.min(last, slot + 1));
  const travel = smooth((openMs % PASS_MS) / PASS_MS / PASS_TRAVEL);
  return { x: lerp(toX(from.side, from.u), toX(to.side, to.u), travel), y: lerp(from.y, to.y, travel) };
}

function openFrame(script: MatchScript, spots: { u: number; y: number }[][], openMs: number, half: number): Frame {
  const last = lastPassOf(script, half);
  const ball = openBall(script, spots, openMs, last);
  const lag = openBall(script, spots, Math.max(0, openMs - 700), last);
  const fx = (ball.x + lag.x) / 2, fy = (ball.y + lag.y) / 2;
  const dots: Dot[] = [];
  // Everybody the ball goes to runs to where he gets it, is there when it arrives, and drops back once he has passed it on.
  const now = openMs / PASS_MS;
  const visits = [-1, 0, 1, 2, 3].flatMap((ahead) => {
    const n = Math.floor(now) + ahead;
    if (n < 0 || n > last) return [];
    const arrives = n + PASS_TRAVEL - 1;
    const near = now < arrives ? smooth(1 - (arrives - now) / 1.6) : now <= n ? 1 : smooth(1 - (now - n) / 1.2);
    const at = holderAt(script, spots, n);
    // The man who fouls him comes across with him.
    return [{ side: at.side, index: at.index, u: at.u, y: at.y, near }, ...(at.with ? [{ ...at.with, u: 98 - at.u, y: at.y + 1.5, near }] : [])];
  });
  script.teams.forEach((team, sideIndex) => {
    const side = sideIndex as 0 | 1;
    const focusU = side === 0 ? fx : 100 - fx;
    // An aggressive side stands higher up the pitch, one that waits for the counter sits deeper.
    const tactic = (openMs > script.halfOpenMs ? script.secondTactics ?? script.tactics : script.tactics)?.[side];
    const height = tactic === 'aggressive' ? 5 : tactic === 'counter' ? -5 : 0;
    team.players.forEach((player, index) => {
      const spot = spots[side][index];
      const keeper = player.position === 'GK';
      const wobble = (axis: number) => Math.sin(openMs / (620 + noise(script.seed, index, 10 + axis + side * 5) * 500) + noise(script.seed, index, 20 + axis + side * 5) * 6.28);
      let u = spot.u + (focusU - 50) * (keeper ? 0.06 : 0.42) + (keeper ? 0 : height) + wobble(0) * 1.3;
      let y = spot.y + (fy - 50) * (keeper ? 0.1 : 0.16) + wobble(1) * 1.5;
      if (!keeper) {
        for (const visit of visits) {
          if (visit.side !== side || visit.index !== index) continue;
          u = lerp(u, visit.u, visit.near); y = lerp(y, visit.y, visit.near);
        }
      }
      dots.push({ x: toX(side, clamp(u, 2, 97)), y: clamp(y, 3, 97), side, index, keeper });
    });
  });
  const acts: Record<string, Act> = {};
  for (const card of script.bookings) if (openMs >= card.openMs && openMs < card.openMs + BOOKED_MS) acts[`${card.side}-${card.index}`] = 'yellow';
  return { dots, ball: { x: ball.x, y: ball.y, height: 0 }, focus: null, drama: 0, goalSide: null, acts };
}

/** The teams in their own halves, the ball on the spot; as the clock starts they fall into the game. */
function kickoffFrame(script: MatchScript, spots: { u: number; y: number }[][], k: number, half: number): Frame {
  const open = openFrame(script, spots, script.halves[half].openBefore, half);
  // The home side kicks off, the other one after the break.
  const starts = half === 0 ? 0 : 1;
  const walk = smooth(k / 0.45);
  const go = smooth((k - 0.82) / 0.18);
  // Two of its men at the ball.
  const kickers = script.teams[starts].players.map((player, index) => ({ player, index })).filter((entry) => entry.player.position !== 'GK').slice(-2).map((entry) => entry.index);
  const dots = open.dots.map((dot): Dot => {
    const spot = spots[dot.side][dot.index];
    const taking = dot.side === starts ? kickers.indexOf(dot.index) : -1;
    const at = dot.keeper ? { x: toX(dot.side, 4), y: 50 }
      : taking === 0 ? { x: toX(starts, 49), y: 48.6 } : taking === 1 ? { x: toX(starts, 48.4), y: 53 }
        : { x: toX(dot.side, Math.min(45, 6 + spot.u * 0.6)), y: spot.y };
    // They come on from the middle of their own half and spread out.
    const x = lerp(toX(dot.side, 30 + (dot.index % 3) * 2), at.x, walk), y = lerp(38 + dot.index * 2.4, at.y, walk);
    return { ...dot, x: lerp(x, dot.x, go), y: lerp(y, dot.y, go) };
  });
  return { ...open, acts: {}, dots, ball: { x: lerp(50, open.ball.x, go), y: lerp(50, open.ball.y, go), height: 0 } };
}

/** The whistle for the break: everybody makes for the tunnel, halfway along the near touchline. */
function walkOffFrame(open: Frame, into: number): Frame {
  const walk = Math.min(0.75, into / 4200);
  return { ...open, acts: {}, dots: open.dots.map((dot) => ({ ...dot, x: lerp(dot.x, 50 + (dot.side === 0 ? -3 : 3), walk), y: lerp(dot.y, 96, walk) })) };
}

function indexOfPlayer(team: SimTeam, id: string | null | undefined, fallback: PositionGroup, salt: number, seed: number, gone: number[] = []): number {
  const found = id ? team.players.findIndex((player) => player.id === id) : -1;
  if (found >= 0) return found;
  const pool = team.players.map((player, index) => ({ player, index })).filter((entry) => entry.player.position === fallback && !gone.includes(entry.index));
  return pool.length ? pool[Math.floor(noise(seed, salt, 31) * pool.length)].index : Math.max(0, team.players.length - 1);
}

/** A keyframe of a move in attack coordinates: [share of the build-up, distance from own goal, across, ball height]. */
type Key = [k: number, u: number, y: number, air?: number];

function along(keys: Key[], k: number): { u: number; y: number; height: number } {
  if (k <= keys[0][0]) return { u: keys[0][1], y: keys[0][2], height: 0 };
  for (let index = 1; index < keys.length; index++) {
    const from = keys[index - 1];
    const to = keys[index];
    if (k > to[0]) continue;
    const part = smooth((k - from[0]) / Math.max(0.0001, to[0] - from[0]));
    return { u: lerp(from[1], to[1], part), y: lerp(from[2], to[2], part), height: Math.sin(part * Math.PI) * (to[3] ?? 0) };
  }
  const last = keys[keys.length - 1];
  return { u: last[1], y: last[2], height: 0 };
}

interface Move {
  ball: Key[];
  shooter: Key[];
  helper: Key[];
  /** Where the shot is struck from. */
  shotU: number;
  shotY: number;
  /** A break: the defence is caught upfield and chases back. */
  counter?: boolean;
  /** Where the keeper is drawn to before the finish (a first shot he parries). */
  keeperY?: (build: number) => number;
  /** Defenders in a wall, for a free kick. */
  wall?: boolean;
  /** Everyone but the taker outside the box. */
  cleared?: boolean;
  /** How high the shot flies (a chip, a bicycle kick, a strike from distance). */
  lift?: number;
  /** The keeper is off his line. */
  keeperOut?: boolean;
  /** The keeper gets to it and lets it through. */
  fumble?: boolean;
  /** One more attacker in the move, and a defender who has a part in it (he loses the ball, or heads it out). */
  third?: Key[];
  loser?: Key[];
  /** Everything the keeper does until the shot. */
  keeper?: Key[];
  /** Where in the goal a scored shot ends up, and how far it bends on the way. */
  goalY?: number;
  curl?: number;
  /** Met with the head. */
  headed?: boolean;
  /** Defenders he goes past: each waits by the run until this share of the build-up, then lunges and is left behind. */
  beats?: number[];
}

export type OpenMove = 'cross' | 'switch' | 'through' | 'long_ball' | 'counter' | 'round_keeper' | 'one_two' | 'combination' | 'solo' | 'rebound' | 'press' | 'cutback' | 'overlap';
const OPEN_MOVES: readonly OpenMove[] = ['cross', 'through', 'one_two', 'solo', 'cutback', 'counter', 'rebound', 'overlap', 'long_ball', 'combination', 'switch', 'press', 'round_keeper'];
/** The engine says what kind of chance it was: these are the ways to get to each. */
const MOVES_OF: Record<NonNullable<Auction2MatchEvent['kind']>, readonly OpenMove[]> = {
  through_ball: ['through', 'long_ball', 'round_keeper', 'counter'],
  box: ['one_two', 'combination', 'solo', 'rebound', 'press'],
  cutback: ['cutback', 'overlap'],
  cross: ['cross', 'switch'],
};
/** What a tactic likes: a side waiting for the counter breaks, an aggressive one wins the ball high up. */
const MOVE_OF_TACTIC: Partial<Record<Auction2Tactic, OpenMove>> = { counter: 'counter', aggressive: 'press', balanced: 'combination' };
const LONG_MOVES = ['layoff', 'cut_inside', 'carry', 'half_volley'] as const;
const CORNER_MOVES = ['near_post', 'far_post', 'edge_volley', 'short'] as const;
const HEADED_CORNERS = ['near_post', 'far_post', 'short'] as const;

/** Goals with a move of their own. Any other style, one a newer server made up included, is built like an ordinary chance. */
const STYLED_MOVES: readonly string[] = ['bicycle', 'solo', 'chip', 'screamer', 'volley', 'curler', 'keeper_error'];

/** Which of the ways to get there this chance is played as: the name of its move. */
export function moveNameOf(script: Pick<MatchScript, 'seed' | 'tactics' | 'secondTactics'>, entry: Pick<Highlight, 'event' | 'side' | 'variant'>): string {
  const { event, side, variant } = entry;
  const how = event.how ?? 'open_play';
  // Walk the list from a seeded start, so a match runs through every move before one comes round again.
  const pick = <T,>(list: readonly T[], step: number): T => list[(Math.floor(noise(script.seed, how.length + (event.kind?.length ?? 0) * 3, 90) * list.length) + variant * step) % list.length];
  if (event.type === 'red') return 'red';
  if (event.type === 'goal' && event.ownGoal) return 'own_goal';
  if (how === 'penalty' || how === 'free_kick') return how;
  if (event.style === 'volley' && how === 'corner') return 'edge_volley';
  if (event.keeperUp) return pick(CORNER_MOVES.slice(0, 2), 1);
  // A header is met in the six-yard box, never at the edge.
  if (how === 'corner' && event.style !== 'bicycle') return pick(event.style === 'header' ? HEADED_CORNERS : CORNER_MOVES, 1);
  if (event.style && STYLED_MOVES.includes(event.style)) return event.style;
  if (how === 'long_shot') return pick(LONG_MOVES, 1);
  // A header needs a cross; a scramble is a first shot parried and bundled in.
  if (event.style === 'scramble') return 'rebound';
  // (Nobody goes round the keeper and has it saved.)
  const list = event.style === 'header' ? MOVES_OF.cross : ((event.kind && MOVES_OF[event.kind]) || OPEN_MOVES).filter((move) => move !== 'round_keeper' || event.type === 'goal');
  // Every other time a side attacks the way it set out to, when the chance allows it; and always when its tactic made the chance.
  const played = event.tactic ?? tacticsAt(script, event.minute)?.[side];
  const own = played ? MOVE_OF_TACTIC[played] : undefined;
  if (own && list.includes(own) && (event.tactic || variant % 2 === 0)) return own;
  const rest = own && list.length > 1 ? list.filter((move) => move !== own) : list;
  return pick(rest, rest.length % 5 === 0 ? 3 : 5);
}

/** How this chance comes about. `w` is the side of the pitch it develops on (+1 / -1), `r` a seeded 0–1 draw. */
function moveFor(name: string, entry: Highlight, w: number, r: (n: number) => number): Move {
  const { event } = entry;
  const carried = (run: Key[]): Key[] => run.map(([k, u, y]): Key => [k, u + 1.2, y]);
  switch (name) {
    case 'penalty': {
      // He picks a side; the panenka goes down the middle while the keeper goes for one.
      const side = r(9) < 0.5 ? -1 : 1;
      const stutter = r(10) < 0.4;
      const shooter: Key[] = stutter
        ? [[0, 80, 53], [0.45, 81, 52.6], [0.7, 85.4, 51.2], [0.84, 85.8, 51], [1, 88.3, 50.2]]
        : [[0, 82, 51], [0.5, 83.5, 50.6], [1, 88.3, 50.2]];
      return {
        ball: [[0, 89.5, 50]], shooter, helper: [[0, 76, 50 + w * 16]], shotU: 88.3, shotY: 50, cleared: true,
        goalY: event.style === 'panenka' ? 50 : 50 + side * (2.4 + r(11) * 2.4), curl: 0, ...(event.style === 'panenka' ? { lift: 8 } : {}),
      };
    }
    case 'free_kick': {
      const su = 71 + r(3) * 9;
      const sy = 50 + (r(2) - 0.5) * 34;
      // Over the wall and into the far corner, or driven under it as they jump.
      const top = event.style === 'top_corner';
      const under = !top && r(9) < 0.25;
      const far = sy > 50 ? -1 : 1;
      return {
        ball: [[0, su + 1.2, sy]], shooter: [[0, su - 6, sy + w * 3], [0.55, su - 5.5, sy + w * 2.8], [1, su, sy]], helper: [[0, su - 2, sy - w * 5]], shotU: su, shotY: sy, wall: true,
        ...(top ? { goalY: 50 + far * 4.7, curl: -far * 8, lift: 9 } : under ? { lift: 0.3, curl: 0 } : {}),
      };
    }
    // The goals people remember, and the ones the keeper would rather forget.
    case 'solo': {
      if (event.style !== 'solo') {
        const sy = 50 + (r(2) - 0.5) * 14;
        const run: Key[] = [[0, 56, 50 + w * 22], [0.28, 67, 50 + w * 9], [0.52, 75, 50 + w * 16], [0.78, 82, sy + w * 4], [1, 87, sy]];
        return { ball: carried(run), shooter: run, helper: [[0, 66, 50 - w * 20], [1, 84, 50 - w * 16]], shotU: 87, shotY: sy, beats: [0.32, 0.58] };
      }
      // From the halfway line, past three of them.
      const fy = 50 + (r(2) - 0.5) * 10;
      const run: Key[] = [[0, 47, 50 + w * 20], [0.22, 58, 50 + w * 6], [0.42, 67, 50 + w * 15], [0.62, 76, 50 - w * 3], [0.82, 83, fy + w * 5], [1, 88, fy]];
      return { ball: carried(run), shooter: run, helper: [[0, 60, 50 - w * 24], [1, 82, 50 - w * 20]], shotU: 88, shotY: fy, counter: true, beats: [0.26, 0.46, 0.66] };
    }
    case 'chip': {
      // Through on goal, the keeper rushes out, the ball floats over him.
      const fy = 50 + (r(2) - 0.5) * 8;
      return {
        ball: [[0, 54, 50 + w * 12], [0.5, 66, 50 + w * 6], [1, 80.2, fy]],
        helper: [[0, 53, 50 + w * 12], [0.5, 65, 50 + w * 6], [1, 70, 50 + w * 6]],
        shooter: [[0, 68, fy - w * 8], [0.5, 72, fy - w * 5], [1, 79, fy]], shotU: 79, shotY: fy, lift: 11, keeperOut: true,
      };
    }
    case 'bicycle': {
      // A cross hung up behind him; he meets it in the air with his back to goal.
      const fy = 50 + (r(2) - 0.5) * 8;
      return {
        ball: [[0, 60, 50 - w * 10], [0.45, 82, 50 + w * 34], [0.52, 82, 50 + w * 34], [1, 90.2, fy, 13]],
        helper: [[0, 72, 50 + w * 31], [0.45, 81, 50 + w * 34], [1, 83, 50 + w * 34]],
        shooter: [[0, 84, fy - w * 7], [0.6, 87, fy - w * 3], [1, 89.5, fy]], shotU: 89.5, shotY: fy, lift: 6,
      };
    }
    case 'volley': {
      // Hung up to the edge of the box; he does not let it drop.
      const fy = 50 - w * (2 + r(2) * 8);
      return {
        ball: [[0, 60, 50 - w * 10], [0.4, 79, 50 + w * 33], [0.48, 79, 50 + w * 33], [1, 81.2, fy, 14]],
        helper: [[0, 70, 50 + w * 31], [0.4, 78, 50 + w * 33], [1, 80, 50 + w * 32]],
        shooter: [[0, 68, fy - w * 6], [0.6, 76, fy - w * 2], [1, 80, fy]], shotU: 80, shotY: fy, lift: 3,
      };
    }
    case 'curler': {
      // In from the wing onto his better foot, and bent round everybody into the far corner.
      const run: Key[] = [[0, 60, 50 + w * 34], [0.42, 74, 50 + w * 28], [0.78, 77, 50 + w * 19], [1, 79, 50 + w * 13]];
      return { ball: carried(run), shooter: run, helper: [[0, 68, 50 + w * 20], [0.4, 84, 50 + w * 33], [1, 90, 50 + w * 30]], shotU: 79, shotY: 50 + w * 13, lift: 7, goalY: 50 - w * 4.6, curl: -w * 8, beats: [0.5] };
    }
    case 'screamer': {
      // Thirty metres out, nobody closes him down.
      const fy = 50 + (r(2) - 0.5) * 26;
      const run: Key[] = [[0, 50, fy - w * 8], [0.6, 62, fy + w * 3], [1, 67, fy]];
      return { ball: carried(run), shooter: run, helper: [[0, 62, fy + w * 20], [1, 76, fy + w * 22]], shotU: 67, shotY: fy, lift: 9 };
    }
    case 'keeper_error': {
      // A tame shot, straight at him, and it squirms through.
      const fy = 50 + (r(2) - 0.5) * 12;
      const run: Key[] = [[0, 58, fy + w * 10], [0.6, 70, fy + w * 3], [1, 76, fy]];
      return { ball: carried(run), shooter: run, helper: [[0, 66, fy - w * 18], [1, 80, fy - w * 16]], shotU: 76, shotY: fy, lift: 0.6, fumble: true };
    }
    // Corners.
    case 'near_post':
    case 'far_post':
    case 'edge_volley': {
      const cy = w > 0 ? 99 : 1;
      const edge = name === 'edge_volley';
      const su = edge ? 82.5 : name === 'near_post' ? 94 : 92.5;
      const sy = edge ? 50 + (r(2) - 0.5) * 10 : name === 'near_post' ? 50 + w * 5 : 50 - w * 6;
      return {
        ball: [[0, 99.5, cy], [0.5, 99.5, cy], [1, su + 0.8, sy, edge ? 12 : 9]],
        shooter: [[0, su - (edge ? 3 : 8), sy - w * (name === 'near_post' ? -6 : 5)], [0.55, su - 6, sy - w * 3], [1, su, sy]],
        helper: [[0, 98.6, cy - w * 1.2]], shotU: su, shotY: sy, headed: !edge,
      };
    }
    case 'short': {
      // Played short, and crossed from a better angle.
      const cy = w > 0 ? 99 : 1;
      const sy = 50 - w * 5;
      return {
        ball: [[0, 99.5, cy], [0.22, 99.5, cy], [0.4, 90, cy - w * 15], [0.52, 91, cy - w * 17], [1, 93.3, sy, 9]],
        third: [[0, 98.6, cy - w * 1.2], [1, 96, cy - w * 4]],
        helper: [[0, 87, cy - w * 17], [0.4, 89, cy - w * 15], [0.52, 90, cy - w * 17], [1, 90, cy - w * 18]],
        shooter: [[0, 84, sy - w * 6], [0.6, 87, sy - w * 3], [1, 92.5, sy]], shotU: 92.5, shotY: sy, headed: true,
      };
    }
    // From distance.
    case 'layoff': {
      const su = 70 + r(3) * 6, sy = 50 + (r(2) - 0.5) * 24;
      return {
        ball: [[0, 62, sy + w * 20], [0.35, 80, sy + w * 10], [0.6, 80, sy + w * 10], [1, su + 1.2, sy]],
        shooter: [[0, su - 10, sy - w * 3], [0.6, su - 4, sy - w], [1, su, sy]],
        helper: [[0, 76, sy + w * 12], [0.35, 79, sy + w * 10], [1, 81, sy + w * 9]], shotU: su, shotY: sy,
      };
    }
    case 'cut_inside': {
      const su = 72 + r(3) * 6;
      const run: Key[] = [[0, 64, 50 + w * 34], [0.45, 74, 50 + w * 28], [0.8, 75, 50 + w * 14], [1, su, 50 + w * 8]];
      return { ball: carried(run), shooter: run, helper: [[0, 70, 50 - w * 10], [1, 84, 50 - w * 12]], shotU: su, shotY: 50 + w * 8, beats: [0.55] };
    }
    case 'carry': {
      const su = 70 + r(3) * 6, sy = 50 + (r(2) - 0.5) * 24;
      const run: Key[] = [[0, 50, sy - w * 6], [0.5, 62, sy + w * 3], [1, su, sy]];
      return { ball: carried(run), shooter: run, helper: [[0, 60, sy + w * 22], [1, 78, sy + w * 24]], shotU: su, shotY: sy };
    }
    case 'half_volley': {
      // A cross headed out as far as him: he hits it as it comes down.
      const su = 72 + r(3) * 5, sy = 50 + (r(2) - 0.5) * 16;
      return {
        ball: [[0, 84, 50 + w * 34], [0.35, 93, 50 + w * 5, 9], [1, su + 1.2, sy, 15]],
        loser: [[0, 89, 50 + w * 1], [0.35, 92.4, 50 + w * 5], [1, 90, 50 + w * 4]],
        helper: [[0, 83, 50 + w * 34], [1, 85, 50 + w * 31]],
        shooter: [[0, su - 9, sy - w * 5], [0.6, su - 4, sy - w * 2], [1, su, sy]], shotU: su, shotY: sy, lift: 5,
      };
    }
    default: return openMove(name as OpenMove, w, r);
  }
}

/** The ways to a chance in open play. */
function openMove(kind: OpenMove, w: number, r: (n: number) => number): Move {
  const sy = 50 + (r(2) - 0.5) * 14;
  switch (kind) {
    case 'through': return {
      ball: [[0, 55, 50 + w * 10], [0.45, 65, 50 + w * 5], [1, 88.2, sy]],
      helper: [[0, 54, 50 + w * 10], [0.45, 64, 50 + w * 5], [1, 70, 50 + w * 5]],
      shooter: [[0, 73, sy - w * 9], [0.45, 76, sy - w * 7], [1, 87, sy]], shotU: 87, shotY: sy,
    };
    // Over the top of everybody, from deep; he takes it down in his stride.
    case 'long_ball': return {
      ball: [[0, 32, 50 - w * 8], [0.12, 33, 50 - w * 8], [0.62, 77, 50 + w * 7, 17], [1, 88.2, sy]],
      helper: [[0, 31, 50 - w * 8], [0.12, 32, 50 - w * 8], [1, 42, 50 - w * 7]],
      shooter: [[0, 58, 50 + w * 3], [0.62, 76, 50 + w * 7], [1, 87, sy]], shotU: 87, shotY: sy,
    };
    // The keeper comes, he goes past him and has the goal to himself.
    case 'round_keeper': return {
      ball: [[0, 55, 50 + w * 9], [0.38, 72, 50 + w * 4], [0.68, 85, 50 + w * 3], [1, 94.2, 50 + w * 9]],
      helper: [[0, 54, 50 + w * 9], [0.2, 60, 50 + w * 7], [1, 68, 50 + w * 6]],
      shooter: [[0, 68, 50 - w * 2], [0.38, 71, 50 + w * 3], [0.68, 84, 50 + w * 3], [1, 93, 50 + w * 9]], shotU: 93, shotY: 50 + w * 9,
      keeper: [[0, 97.4, 50], [0.35, 96, 50 + w * 1], [0.72, 88, 50 + w * 1.5], [1, 89, 50 - w * 1]], goalY: 50 + w * 1.5, curl: 0, lift: 0.4,
    };
    case 'one_two': return {
      ball: [[0, 63.2, sy + w * 8], [0.3, 71.2, sy + w * 5], [0.6, 80, sy - w * 8], [0.68, 80, sy - w * 8], [1, 86.2, sy]],
      shooter: [[0, 62, sy + w * 8], [0.3, 70, sy + w * 5], [1, 85, sy]],
      helper: [[0, 79, sy - w * 11], [0.6, 79, sy - w * 8], [1, 81, sy - w * 9]], shotU: 85, shotY: sy,
    };
    // Four quick passes on the edge of the box before anybody can get near it.
    case 'combination': return {
      ball: [[0, 58.2, 50 + w * 14], [0.14, 68, 50 + w * 4], [0.2, 68, 50 + w * 4], [0.36, 73, 50 - w * 10], [0.42, 73, 50 - w * 10], [0.6, 78, 50 + w * 2], [0.68, 78, 50 + w * 2], [1, 88.2, sy]],
      helper: [[0, 67, 50 + w * 4], [0.2, 67, 50 + w * 4], [0.6, 77, 50 + w * 2], [1, 80, 50 + w * 1]],
      third: [[0, 71, 50 - w * 12], [0.36, 72, 50 - w * 10], [1, 75, 50 - w * 12]],
      shooter: [[0, 57, 50 + w * 14], [0.14, 58, 50 + w * 14], [0.7, 80, sy - w * 7], [1, 87, sy]], shotU: 87, shotY: sy,
    };
    case 'solo': {
      const run: Key[] = [[0, 56, 50 + w * 22], [0.28, 67, 50 + w * 9], [0.52, 75, 50 + w * 16], [0.78, 82, sy + w * 4], [1, 87, sy]];
      return { ball: run.map(([k, u, y]): Key => [k, u + 1.2, y]), shooter: run, helper: [[0, 66, 50 - w * 20], [1, 84, 50 - w * 16]], shotU: 87, shotY: sy, beats: [0.32, 0.58] };
    }
    // The defender dwells on it in front of his own box and has it taken off him.
    case 'press': return {
      ball: [[0, 85, 50 + w * 21], [0.34, 83, 50 + w * 11], [0.5, 79, 50 + w * 7], [0.58, 79, 50 + w * 7], [1, 88.2, sy]],
      loser: [[0, 86, 50 + w * 21], [0.34, 84.4, 50 + w * 11], [0.55, 83.5, 50 + w * 11], [1, 85, 50 + w * 7]],
      helper: [[0, 66, 50 + w * 20], [0.36, 80.6, 50 + w * 10], [0.55, 78, 50 + w * 7], [1, 80, 50 + w * 6]],
      shooter: [[0, 68, 50 - w * 8], [0.5, 77, 50 - w * 4], [1, 87, sy]], shotU: 87, shotY: sy,
    };
    case 'cutback': {
      const spot = 50 + (r(2) - 0.5) * 6;
      return {
        ball: [[0, 70, 50 + w * 31], [0.55, 96.5, 50 + w * 23], [0.62, 96.5, 50 + w * 23], [1, 89.2, spot]],
        helper: [[0, 69, 50 + w * 31], [0.55, 95.5, 50 + w * 23], [1, 95, 50 + w * 24]],
        shooter: [[0, 72, 50 - w * 8], [0.6, 81, 50 - w * 3], [1, 88, spot]], shotU: 88, shotY: spot,
      };
    }
    // The winger waits, his full-back runs outside him, and it is fired across the near post.
    case 'overlap': return {
      ball: [[0, 63, 50 + w * 25], [0.28, 72, 50 + w * 24], [0.56, 91, 50 + w * 35], [0.62, 91, 50 + w * 35], [1, 91.8, 50 + w * 4]],
      third: [[0, 62, 50 + w * 25], [0.28, 71, 50 + w * 24], [1, 76, 50 + w * 20]],
      helper: [[0, 50, 50 + w * 40], [0.56, 90, 50 + w * 35], [1, 92, 50 + w * 34]],
      shooter: [[0, 74, 50 - w * 5], [0.6, 83, 50 - w * 1], [1, 90.6, 50 + w * 4]], shotU: 90.6, shotY: 50 + w * 4,
    };
    case 'counter': return {
      ball: [[0, 28, 50 - w * 12], [0.18, 33, 50 - w * 11], [0.62, 72, 50 + w * 11, 10], [1, 87.2, sy]],
      helper: [[0, 27, 50 - w * 12], [0.18, 32, 50 - w * 11], [1, 50, 50 - w * 10]],
      shooter: [[0, 50, 50 + w * 16], [0.62, 71, 50 + w * 11], [1, 86, sy]], shotU: 86, shotY: sy, counter: true,
    };
    case 'rebound': {
      const tap = 50 + w * 3.5;
      return {
        ball: [[0, 66, 50 - w * 16], [0.38, 80.5, 50 - w * 7], [0.45, 80.5, 50 - w * 7], [0.68, 97, 50 - w * 3.2, 3], [1, 94.5, tap, 2]],
        helper: [[0, 71, 50 - w * 12], [0.38, 79.5, 50 - w * 7], [1, 82, 50 - w * 7]],
        shooter: [[0, 79, 50 + w * 13], [0.68, 88, 50 + w * 6], [1, 93.5, tap]], shotU: 93.5, shotY: tap,
        keeperY: (build) => lerp(50, 50 - w * 3.2, smooth((build - 0.45) / 0.23)),
      };
    }
    // From one wing to the other in one ball, taken down there and put back in.
    case 'switch': {
      const su = 89 + r(3) * 3;
      return {
        ball: [[0, 54, 50 - w * 34], [0.1, 55, 50 - w * 33], [0.5, 82, 50 + w * 33, 15], [0.62, 84, 50 + w * 32], [1, su + 1.2, sy, 6]],
        third: [[0, 53, 50 - w * 34], [0.1, 54, 50 - w * 33], [1, 62, 50 - w * 30]],
        helper: [[0, 62, 50 + w * 35], [0.5, 81, 50 + w * 33], [0.62, 83, 50 + w * 32], [1, 85, 50 + w * 32]],
        shooter: [[0, 74, sy - w * 9], [0.62, 83, sy - w * 4], [1, su, sy]], shotU: su, shotY: sy,
      };
    }
    // The ball goes wide and is crossed.
    case 'cross': {
      const su = 88 + r(3) * 4;
      return {
        ball: [[0, 58, 50 - w * 12], [0.5, 80, 50 + w * 33], [0.56, 80, 50 + w * 33], [1, su + 1.2, sy, 6]],
        helper: [[0, 70, 50 + w * 31], [0.5, 79, 50 + w * 33], [1, 81, 50 + w * 33]],
        shooter: [[0, su - 9, sy - w * 5], [0.55, su - 6, sy - w * 3], [1, su, sy]], shotU: su, shotY: sy,
      };
    }
  }
}

/**
 * An own goal: the side on the attack puts the ball in (`helper`), and the player who gets the blame (`shooter`, still in
 * the attacking side's coordinates) turns it past his own keeper. A goalkeeper lets it squirm through his hands on the line.
 */
function ownGoalMove(event: Auction2MatchEvent, keeper: boolean, w: number, r: (n: number) => number): Move {
  const su = keeper ? 96.6 : 92 + r(3) * 2;
  const sy = 50 + w * (keeper ? 1 + r(2) * 2 : 2 + r(2) * 4);
  const line: Key[] = [[0, 97.4, 50], [0.6, 97.4, 50 + w], [1, su + 0.8, sy]];
  if (event.how === 'corner') {
    const cy = w > 0 ? 99 : 1;
    return {
      ball: [[0, 99.5, cy], [0.5, 99.5, cy], [1, su, sy, 9]],
      shooter: keeper ? line : [[0, 87, sy - w * 5], [0.55, 88.5, sy - w * 3], [1, su - 0.8, sy]],
      helper: [[0, 98.6, cy - w * 1.2]], shotU: su, shotY: sy, lift: 1,
    };
  }
  if (event.how === 'long_shot') {
    // Struck from distance; it hits him on the way through.
    const from = 50 + w * (6 + r(5) * 8);
    const run: Key[] = [[0, 56, from + w * 8], [0.5, 66, from + w * 3], [0.82, 72, from]];
    return {
      ball: [...run.map(([k, u, y]): Key => [k, u + 1.2, y]), [1, su, sy]],
      shooter: keeper ? line : [[0, 84, sy - w * 7], [0.7, 88, sy - w * 4], [1, su - 0.8, sy]],
      helper: run, shotU: su, shotY: sy, lift: 1,
    };
  }
  // A low ball across the six-yard box; he runs back towards his own goal and gets there first.
  return {
    ball: [[0, 60, 50 - w * 8], [0.45, 86, 50 + w * 30], [0.6, 88, 50 + w * 28], [1, su, sy]],
    shooter: keeper ? line : [[0, 72, sy - w * 7], [0.6, 85, sy - w * 4], [1, su - 0.8, sy]],
    helper: [[0, 72, 50 + w * 30], [0.45, 85, 50 + w * 30], [0.6, 87, 50 + w * 28], [1, 88, 50 + w * 27]],
    shotU: su, shotY: sy, lift: 0.6,
  };
}

function highlightFrame(script: MatchScript, spots: { u: number; y: number }[][], entry: Highlight, into: number): Frame {
  const { event, side } = entry;
  const other = (1 - side) as 0 | 1;
  const attack = script.teams[side];
  const defend = script.teams[other];
  const salt = event.minute * 7 + side;
  const r = (n: number) => noise(script.seed, salt, 40 + n);
  // An own goal is put in by a player of the other side: nobody in the attack shoots.
  const culprit = event.type === 'goal' && event.ownGoal ? indexOfPlayer(defend, event.playerId, 'DEF', salt, script.seed) : -1;
  const own = culprit >= 0;
  const ownKeeper = own && defend.players[culprit].position === 'GK';
  const shooter = own ? -1 : indexOfPlayer(attack, event.playerId, 'FWD', salt, script.seed);
  const helperId = inNet(event) ? event.otherId : null;
  // Someone already sent off cannot be the one who puts it in.
  const gone = script.reds.filter((red) => red.side === side && red.atMs <= entry.startMs).map((red) => red.index);
  let helper = indexOfPlayer(attack, helperId, 'MID', salt + 1, script.seed, gone);
  if (helper === shooter) helper = (shooter + attack.players.length - 1) % attack.players.length;
  // Down the flank the engine says it came down. Up the pitch the home side's left is the top touchline, the away side's the bottom.
  const flank = event.channel ? (event.channel === 'right' ? 1 : -1) * (side === 0 ? 1 : -1) : 0;
  const wing = flank !== 0 ? flank : r(1) < 0.5 ? 1 : -1;
  const name = moveNameOf(script, entry);
  const move = own ? ownGoalMove(event, ownKeeper, wing, r) : moveFor(name, entry, wing, r);
  const { shotU, shotY } = move;

  const build = clamp(into / entry.buildMs, 0, 1);
  const shot = clamp((into - entry.buildMs) / entry.shotMs, 0, 1);
  const after = clamp((into - entry.buildMs - entry.shotMs) / entry.afterMs, 0, 1);
  const phase = into < entry.buildMs ? 0 : into < entry.buildMs + entry.shotMs ? 1 : 2;
  // Who leads the celebration: the scorer, or whoever put the ball in for an own goal.
  const hero = own ? helper : shooter;
  // The scorer runs off somewhere different each time: a corner flag (on his knees), the touchline with his arms out, back
  // towards his own half, or he just stands there and lets them come.
  const party = ([
    { u: 95, y: wing > 0 ? 8 : 92, act: 'slide' }, { u: 95, y: wing > 0 ? 92 : 8, act: 'slide' }, { u: 74, y: wing > 0 ? 5 : 95, act: 'plane' },
    { u: 66, y: 50, act: 'plane' }, { u: shotU - 5, y: shotY, act: null },
  ] as const)[Math.floor(r(6) * 5)];
  const line = (team: SimTeam, position: PositionGroup) => team.players.flatMap((player, index) => (player.position === position ? [index] : []));
  // A third man in the move: somebody from the midfield (or the back) who is not already in it.
  const third = move.third ? [...line(attack, 'MID'), ...line(attack, 'DEF')].find((index) => index !== shooter && index !== helper && !gone.includes(index)) ?? -1 : -1;
  const left = script.reds.filter((red) => red.side === other && red.atMs <= entry.startMs).map((red) => red.index);
  const backs = line(defend, 'DEF').filter((index) => index !== culprit && !left.includes(index));
  const firstDefender = backs[0] ?? -1;
  const loser = move.loser ? backs[backs.length - 1] ?? -1 : -1;
  // The ones he runs past, and one more who chases whoever shoots.
  const beaten = (move.beats ?? []).map((k, n) => ({ k, index: backs[n] ?? -1 }));
  const chaser = own || move.wall || move.cleared || move.beats || name === 'round_keeper' ? -1 : backs.find((index) => index !== loser && index !== firstDefender) ?? -1;
  const acts: Record<string, Act> = {};

  const dots: Dot[] = [];
  const place = (teamSide: 0 | 1, index: number, u: number, y: number, isKeeper: boolean) => {
    dots.push({ x: toX(teamSide, clamp(u, 1, 99)), y: clamp(y, 2, 98), side: teamSide, index, keeper: isKeeper });
  };
  attack.players.forEach((player, index) => {
    const spot = spots[side][index];
    const sway = Math.sin(into / 500 + index) * 0.8;
    // The keeper stays home, unless this is the night he comes up for the corner and scores.
    const keeperUp = player.position === 'GK' && event.keeperUp === true && index === shooter;
    if (player.position === 'GK' && !keeperUp) return place(side, index, 12, 50, true);
    let u = player.position === 'DEF' ? 50 + spot.u * 0.3 : player.position === 'MID' ? 66 + (spot.u - 43) * 0.2 : 84 + (spot.u - 66) * 0.4;
    let y = lerp(spot.y, 50, player.position === 'FWD' ? 0.45 : 0.2) + sway;
    if (move.counter) u = lerp(u * 0.52, u * 0.9, smooth(build));
    if (move.cleared) u = Math.min(u, 80);
    if (index === shooter) ({ u, y } = along(move.shooter, build));
    else if (index === helper) ({ u, y } = along(move.helper, build));
    else if (index === third && move.third) ({ u, y } = along(move.third, build));
    if (inNet(event) && phase === 2) {
      const mine = index === hero ? 1 : 0.75;
      // Ruled out: the celebration starts, then everybody trudges back.
      const joy = event.type === 'goal'
        ? smooth(underReview(event) ? after / 0.3 : after)
        : smooth(after / 0.25) * (1 - smooth((after - VAR_VERDICT) / 0.3));
      // They get to him one after another and end up round him.
      const angle = index * 2.4;
      u = lerp(u, party.u - (index === hero ? 0 : 3 + Math.abs(Math.cos(angle)) * 4), joy * mine);
      y = lerp(y, party.y + (index === hero ? 0 : Math.sin(angle) * 7), joy * mine);
      if (index === hero && event.type === 'goal' && party.act && joy > (party.act === 'slide' ? 0.62 : 0.12) && joy < 0.995) acts[`${side}-${index}`] = party.act;
    }
    place(side, index, u, y, keeperUp);
  });
  const keeperBase = move.keeperY ? move.keeperY(build) : 50;
  // A penalty: he has to choose. The right way for a save, mostly the wrong way for a goal.
  const isPenalty = name === 'penalty';
  const aimed = move.goalY ?? 50;
  const guess = isPenalty ? (event.type === 'save' ? aimed : aimed === 50 ? 50 + wing * 4.5 : r(12) < 0.7 ? 100 - aimed : 50 + (aimed - 50) * 0.35) : 50;
  defend.players.forEach((player, index) => {
    const spot = spots[other][index];
    if (index === culprit) {
      // He is left standing where he turned it in.
      const on = along(move.shooter, build);
      return place(other, index, 100 - on.u, on.y, ownKeeper);
    }
    if (player.position === 'GK') {
      let y = keeperBase;
      if (move.keeper) { const on = along(move.keeper, build); return place(other, index, 100 - on.u, on.y, true); }
      if (isPenalty) return place(other, index, 2.6, lerp(50 + Math.sin(into / 170) * 0.7 * (1 - shot), guess, smooth(shot * 1.3)), true);
      // The keeper goes with the shot; he gets there for a save.
      if (phase >= 1 && event.type !== 'block' && !move.keeperY) y = lerp(50, lerp(50, shotY, event.type === 'save' || move.fumble ? 1 : 0.45), smooth(shot));
      // After parrying the first effort he is on the floor: he only gets back across for a second save.
      if (phase >= 1 && move.keeperY && event.type === 'save') y = lerp(keeperBase, shotY, smooth(shot));
      return place(other, index, move.keeperOut ? lerp(2.6, 12, smooth(build * 1.4 - 0.4)) : 2.6, move.keeperOut ? lerp(50, shotY, smooth(build) * 0.6) : y, true);
    }
    let u = player.position === 'DEF' ? 13 + (index % 2) * 2 : player.position === 'MID' ? 25 : 40;
    let y = lerp(spot.y, 50, player.position === 'DEF' ? 0.35 : 0.15) + Math.sin(into / 450 + index * 2) * 0.9;
    if (move.counter) u = lerp(u + (player.position === 'DEF' ? 30 : 34), u + 4, smooth(build));
    if (move.wall && player.position === 'DEF' && index % 4 !== 3) { u = 100 - shotU - 9; y = shotY + ((index % 3) - 1) * 2.4; }
    if (move.cleared) u = Math.max(u, 20);
    if (event.type === 'block' && index === firstDefender) {
      // He throws himself in the way.
      const lunge = smooth((build - 0.6) / 0.4);
      u = lerp(u, 100 - shotU - 4, lunge); y = lerp(y, shotY, lunge);
      if (build > 0.92 && after < 0.5) acts[`${other}-${index}`] = 'tackle';
    } else if (index === loser && move.loser) {
      const on = along(move.loser, build);
      u = 100 - on.u; y = on.y;
    } else if (index === chaser) {
      // Somebody always goes with him, a yard short.
      const on = along(move.shooter, Math.max(0, build - 0.07));
      const near = smooth(build * 1.6) * 0.92;
      // On the inside of him: between him and the middle, dropping off as they cross it.
      const inside = clamp((50 - on.y) / 5, -1, 1);
      u = lerp(u, 100 - on.u - 1.2 - (1 - Math.abs(inside)) * 1.6, near); y = lerp(y, on.y + inside * 3.4, near);
    }
    const past = beaten.find((entry) => entry.index === index);
    if (past) {
      const on = along(move.shooter, past.k);
      const near = smooth(build / past.k);
      u = lerp(u, 100 - on.u - 1.6, near); y = lerp(y, on.y + (index % 2 ? 1.6 : -1.6), near);
      // He goes to ground for it, and the ball is gone.
      if (build > past.k - 0.05 && build < past.k + 0.3) acts[`${other}-${index}`] = 'tackle';
    }
    place(other, index, u, y, false);
  });

  // The ball.
  const at = (u: number, y: number) => ({ x: toX(side, u), y });
  const feet = at(move.ball[move.ball.length - 1][1], move.ball[move.ball.length - 1][2]);
  const drawnY = event.type === 'miss' ? 50 + (r(4) < 0.5 ? -1 : 1) * (8 + r(5) * 6) : event.type === 'woodwork' ? 50 + (r(4) < 0.5 ? -1 : 1) * 5.6 : 50 + (r(4) - 0.5) * 9;
  const goalY = move.goalY !== undefined && inNet(event) ? move.goalY : drawnY;
  // What the keeper does with it: holds it, turns it round the post, or beats it back out.
  const saved = r(13) < 0.34 ? 'held' : r(13) < 0.62 ? 'tipped' : 'parried';
  const end = inNet(event) ? at(101.6, move.keeperY ? shotY + (shotY - keeperBase) * 0.2 : goalY)
    : event.type === 'save' ? at(97.2, isPenalty ? aimed : shotY)
    : event.type === 'block' ? at(shotU + 4.5, shotY)
    : event.type === 'woodwork' ? at(100, goalY)
    : at(104, goalY);
  const far = shotU < 80;
  const curl = move.curl ?? (r(7) - 0.5) * (far ? 9 : 3);
  const lift = move.lift ?? (far ? 5 + r(8) * 5 : r(8) < 0.3 ? 5 : 1.5 + r(8) * 2);
  let ball: { x: number; y: number; height: number };
  if (phase === 0) {
    const on = along(move.ball, build);
    ball = { ...at(on.u, on.y), height: on.height };
  } else if (phase === 1) {
    ball = { x: lerp(feet.x, end.x, shot), y: lerp(feet.y, end.y, shot) + Math.sin(shot * Math.PI) * curl, height: Math.sin(shot * Math.PI) * lift };
  } else if (event.type === 'save' || event.type === 'woodwork' || event.type === 'block') {
    // Parried, off the post or off a defender: the ball comes back out.
    const out = event.type === 'save' && saved === 'held' ? end
      : event.type === 'save' && saved === 'tipped' ? at(103, 50 + (shotY >= 50 ? 13 : -13))
        : at(event.type === 'block' ? shotU - 6 : 90, shotY + wing * (event.type === 'block' ? 6 : 22));
    const k = smooth(after);
    ball = { x: lerp(end.x, out.x, k), y: lerp(end.y, out.y, k), height: Math.sin(k * Math.PI) * (event.type === 'save' && saved === 'held' ? 0 : 4) };
  } else if (event.type === 'miss') {
    // Wide or over, it keeps going.
    ball = { ...at(lerp(104, 105.8, smooth(after * 2)), goalY), height: 0 };
  } else {
    ball = { ...end, height: 0 };
  }

  const striking = into > entry.buildMs - STRIKE_LEAD_MS;
  // The name of the man an own goal goes down to comes up as he touches it: before that he is just another defender.
  const dotIndex = own
    ? (striking ? dots.findIndex((dot) => dot.side === other && dot.index === culprit) : -1)
    : dots.findIndex((dot) => dot.side === side && dot.index === shooter);
  const headed = event.style === 'header' || (own && event.how === 'corner') || (move.headed && !event.keeperUp && !event.style) || (event.kind === 'cross' && !event.style);
  const counts = event.type === 'goal' && phase === 2 && (!underReview(event) || after >= VAR_VERDICT);
  // Once it counts the picture leaves the net and goes with the man it is about.
  const runs = counts ? smooth((underReview(event) ? (after - VAR_VERDICT) / (1 - VAR_VERDICT) : after) / 0.3 - 0.25) : 0;
  const man = dotIndex >= 0 ? dots[dotIndex] : null;
  const edge = Math.min(smooth(into / 450), smooth((entry.buildMs + entry.shotMs + entry.afterMs - into) / (inNet(event) || event.type === 'red' ? 750 : 450)));
  const review = underReview(event) && phase === 2 ? reviewScene(side, after, event.type === 'goal', ball) : null;
  const looksAt = review?.camera ?? ball;
  return {
    dots, ball, focus: dotIndex >= 0 ? dotIndex : null, drama: edge, ...(review ?? {}),
    // A goal under review looks the same as one about to be ruled out until the verdict: no lit net, no celebration.
    goalSide: counts ? side : null,
    acts, ...(man && runs > 0 ? { camera: { x: lerp(looksAt.x, man.x, runs), y: lerp(looksAt.y, man.y, runs) }, close: Math.max(review?.close ?? 0, runs * 0.6) } : {}),
    strike: striking && !ownKeeper && into < entry.buildMs + entry.shotMs * 0.7
      ? {
        kind: event.style === 'bicycle' ? 'bicycle' : headed ? 'head' : event.style === 'volley' || name === 'edge_volley' || name === 'half_volley' ? 'volley' : name === 'free_kick' ? 'freekick' : name === 'chip' ? 'chip' : 'foot',
        k: clamp((into - (entry.buildMs - STRIKE_LEAD_MS)) / (STRIKE_LEAD_MS + entry.shotMs * 0.7), 0, 1),
        hit: STRIKE_LEAD_MS / (STRIKE_LEAD_MS + entry.shotMs * 0.7),
        ball: feet,
      }
      : null,
  };
}

/** Shares of a penalty's lead: he is brought down, the whistle goes. */
const FOULED = 0.36, WHISTLE = 0.5;
/** Real time the referee gives the penalty: the whistle, and the word goes up. */
export const penaltyGivenAt = (entry: Highlight) => entry.startMs + entry.leadMs * WHISTLE;

/** The penalty is given: somebody is brought down in the box, the referee comes over and points to the spot, the others clear it. */
function penaltyCallFrame(script: MatchScript, open: Frame, taking: Frame, entry: Highlight, k: number): Frame {
  const { event, side } = entry;
  const other = (1 - side) as 0 | 1;
  const salt = event.minute * 7 + side;
  const r = (n: number) => noise(script.seed, salt, 40 + n);
  const out = (team: 0 | 1) => script.reds.filter((red) => red.side === team && red.atMs <= entry.startMs).map((red) => red.index);
  const taker = script.teams[side].players.findIndex((player) => player.id === event.playerId);
  const victim = indexOfPlayer(script.teams[side], null, r(20) < 0.65 ? 'FWD' : 'MID', salt + 3, script.seed, [...out(side), taker]);
  const culprit = indexOfPlayer(script.teams[other], null, 'DEF', salt + 4, script.seed, out(other));
  const w = r(21) < 0.5 ? -1 : 1;
  const at = (u: number, y: number) => ({ x: toX(side, u), y });
  const spot = { u: 88 + r(22) * 3, y: 50 + w * (9 + r(23) * 6) };
  const run = smooth(k / FOULED);
  const fall = smooth((k - FOULED) / 0.1);
  const clear = smooth((k - 0.62) / 0.38);
  const acts: Record<string, Act> = {};
  const takingAt = new Map(taking.dots.map((dot) => [`${dot.side}-${dot.index}`, dot]));
  const dots = open.dots.map((dot): Dot => {
    const key = `${dot.side}-${dot.index}`;
    const end = takingAt.get(key) ?? dot;
    const from = (point: { x: number; y: number }): Dot => ({ ...dot, x: lerp(point.x, end.x, clear), y: lerp(point.y, end.y, clear) });
    if (dot.side === side && dot.index === victim) {
      if (k > FOULED + 0.02 && k < 0.8) acts[key] = 'down';
      return from(at(lerp(spot.u - 17, spot.u, run) + fall * 1.8, lerp(spot.y + w * 12, spot.y, run)));
    }
    if (dot.side === other && dot.index === culprit) {
      if (k > FOULED - 0.08 && k < FOULED + 0.16) acts[key] = 'tackle';
      return from(at(lerp(spot.u - 4, spot.u - 1.2, run) + fall * 0.8, lerp(spot.y - w * 13, spot.y - w * 1.6, run)));
    }
    // Everybody else has come up with the attack, and then stands outside the box.
    const near = smooth(0.3 + k * 0.7);
    return { ...dot, x: lerp(dot.x, end.x, near), y: lerp(dot.y, end.y, near) };
  });
  const loose = at(spot.u + 1.2 + fall * 3, spot.y - w * fall * 4);
  const ball = k < FOULED ? at(lerp(spot.u - 15.8, spot.u + 1.2, run), lerp(spot.y + w * 12, spot.y, run)) : { x: lerp(loose.x, taking.ball.x, clear), y: lerp(loose.y, taking.ball.y, clear) };
  const comes = smooth((k - FOULED) / 0.2);
  const leaves = smooth((k - 0.86) / 0.14);
  return {
    dots, acts, ball: { ...ball, height: 0 }, focus: null, goalSide: null, drama: smooth((k * entry.leadMs) / 450),
    referee: { ...at(lerp(lerp(70, 84, comes), 79, leaves), lerp(lerp(50 - w * 6, 50 - w * 2, comes), 50 - w * 14, leaves)), card: null, ...(k > WHISTLE && k < 0.9 ? { point: { x: toX(side, 89.5), y: 50 } } : {}) },
    camera: { x: lerp(at(spot.u - 3, 0).x, taking.ball.x, clear), y: lerp(lerp(spot.y, 50, 0.4), 50, clear) }, close: 0.4 * (1 - clear),
  };
}

/** The video review as shares of the time after the ball went in: off to the screen, there, and back with the decision. */
const AT_SCREEN = VAR_GOAL_CALL + 0.13, LEAVES_SCREEN = VAR_VERDICT - 0.05;

/** The referee goes over to the screen beside the pitch, looks, and comes back to give it or not. */
function reviewScene(side: 0 | 1, after: number, stands: boolean, ball: { x: number; y: number }): Pick<Frame, 'referee' | 'monitor' | 'camera' | 'close'> {
  const screen = { x: toX(side, 80), y: -1.6 };
  const from = { x: toX(side, 82), y: 36 }, back = { x: toX(side, 80), y: 17 };
  const goes = smooth((after - VAR_GOAL_CALL) / (AT_SCREEN - VAR_GOAL_CALL));
  const returns = smooth((after - LEAVES_SCREEN) / 0.12);
  const look = smooth((after - VAR_GOAL_CALL) / 0.1) * (1 - smooth((after - VAR_VERDICT) / 0.12));
  const place = { x: lerp(lerp(from.x, screen.x, goes), back.x, returns), y: lerp(lerp(from.y, 4.6, goes), back.y, returns) };
  return {
    monitor: screen,
    referee: {
      ...place, card: null,
      ...(after > VAR_GOAL_CALL - 0.08 && after < VAR_GOAL_CALL + 0.04 ? { signal: true } : {}),
      // Given: he points to the centre. Not given: back towards the goal it was scored in.
      ...(after >= VAR_VERDICT ? { point: stands ? { x: 50, y: 50 } : { x: toX(side, 94), y: 50 } } : {}),
    },
    camera: { x: lerp(ball.x, lerp(place.x, screen.x, 0.5), look), y: lerp(ball.y, 9, look) }, close: look * 1.1,
  };
}

/**
 * A sending-off, played out: the foul, the man on the floor, the referee over with the card, and the walk. Everybody else
 * stays where the game had them; a second yellow is shown as the yellow, then the red.
 */
function redFrame(script: MatchScript, open: Frame, entry: Highlight, into: number): Frame {
  const { event, side } = entry;
  const other = (1 - side) as 0 | 1;
  const salt = event.minute * 7 + side;
  const r = (n: number) => noise(script.seed, salt, 40 + n);
  const culprit = indexOfPlayer(script.teams[side], event.playerId, 'DEF', salt, script.seed);
  const gone = (team: 0 | 1) => script.reds.filter((red) => red.side === team && red.atMs <= entry.startMs).map((red) => red.index);
  const victim = indexOfPlayer(script.teams[other], null, r(0) < 0.6 ? 'FWD' : 'MID', salt, script.seed, gone(other));
  const build = clamp(into / entry.buildMs, 0, 1);
  const foul = clamp((into - entry.buildMs) / entry.shotMs, 0, 1);
  const after = clamp((into - entry.buildMs - entry.shotMs) / entry.afterMs, 0, 1);
  // Near a touchline, so the walk is short enough to see all of it.
  const near = walksOff(script, entry);
  const place = { u: 58 + r(2) * 14, y: 50 + near * (18 + r(3) * 6) };
  const at = (u: number, y: number) => ({ x: toX(other, u), y });
  const spot = at(place.u, place.y);
  const run = smooth(build);
  const acts: Record<string, Act> = {};
  const SHOWN = CARD_UP, WALK_FROM = 0.42;
  const referee = after > 0 || foul > 0
    ? { ...at(lerp(place.u - 20, place.u - 1, smooth(foul * 0.5 + after / SHOWN * 0.5)), lerp(place.y - near * 14, place.y - near * 4.2, smooth(foul * 0.5 + after / SHOWN * 0.5))) }
    : at(place.u - 20, place.y - near * 14);
  const card: 'yellow' | 'red' | null = after < SHOWN || after > 0.72 ? null : event.second && after < SHOWN + SECOND_CARD ? 'yellow' : 'red';
  // His team-mates who come to argue, and the one who sees to the man on the ground.
  const outfield = (team: 0 | 1, not: number) => script.teams[team].players.flatMap((player, index) => (player.position !== 'GK' && index !== not && !gone(team).includes(index) ? [index] : []));
  const argue = outfield(side, culprit).slice(-3, -1);
  const helps = outfield(other, victim).slice(-2, -1);
  const dots = open.dots.map((dot): Dot => {
    const to = (point: { x: number; y: number }, k: number): Dot => ({ ...dot, x: lerp(dot.x, point.x, k), y: lerp(dot.y, point.y, k) });
    if (dot.side === other && dot.index === victim) {
      if (foul > 0.35 && after < 0.62) acts[`${dot.side}-${dot.index}`] = 'down';
      const down = at(place.u + foul * 2.4, place.y);
      return build < 1 ? { ...dot, ...at(lerp(place.u - 15, place.u, run), lerp(place.y - near * 5, place.y, run)) } : { ...dot, ...down };
    }
    if (dot.side === side && dot.index === culprit) {
      if (build > 0.86 && after < 0.05) acts[`${dot.side}-${dot.index}`] = 'tackle';
      const walk = smooth((after - WALK_FROM) / (1 - WALK_FROM));
      const from = at(lerp(place.u + 13, place.u + 1.4, run) - foul * 1.6, lerp(place.y + near * 7, place.y + near * 0.8, run));
      return { ...dot, ...(after === 0 ? from : { x: lerp(from.x, spot.x, walk), y: lerp(from.y, near > 0 ? 106 : -6, walk) }) };
    }
    if (dot.side === side && argue.includes(dot.index)) return to(at(place.u + 1.5, place.y - near * (3 + argue.indexOf(dot.index) * 4)), smooth((after - 0.12) / 0.2));
    if (dot.side === other && helps.includes(dot.index)) return to(at(place.u + 4.5, place.y - near * 1), smooth((after - 0.05) / 0.2));
    return dot;
  });
  const man = dots.findIndex((dot) => dot.side === side && dot.index === culprit);
  const loose = smooth(foul);
  const edge = Math.min(smooth(into / 450), smooth((entry.buildMs + entry.shotMs + entry.afterMs - into) / (inNet(event) || event.type === 'red' ? 750 : 450)));
  return {
    dots, acts, referee: { ...referee, card },
    ball: { ...at(lerp(place.u - 13.6, place.u + 1.4, run) + loose * 7, lerp(place.y - near * 5, place.y, run) - near * loose * 5), height: 0 },
    // His name comes up as he goes in.
    focus: into > entry.buildMs - STRIKE_LEAD_MS && man >= 0 ? man : null,
    drama: edge, goalSide: null, camera: { x: spot.x, y: lerp(spot.y, near > 0 ? 78 : 22, 0.3) }, close: smooth(foul + after),
  };
}

/** Ten men: a player who has been sent off is no longer drawn. */
function withoutSentOff(frame: Frame, script: MatchScript, elapsedMs: number): Frame {
  const gone = script.reds.filter((red) => elapsedMs >= red.atMs);
  if (gone.length === 0) return frame;
  const focused = frame.focus === null ? null : frame.dots[frame.focus];
  const dots = frame.dots.filter((dot) => !gone.some((red) => red.side === dot.side && red.index === dot.index));
  const focus = focused ? dots.indexOf(focused) : -1;
  return { ...frame, dots, focus: focus >= 0 ? focus : null };
}

/** The whole picture at one instant of the replay. */
export function frameAt(script: MatchScript, spots: { u: number; y: number }[][], elapsedMs: number): Frame {
  return withoutSentOff(frameWithEveryone(script, spots, elapsedMs), script, elapsedMs);
}

/** A penalty from the foul to the finish: first how it was given, then the kick. */
function penaltyFrame(script: MatchScript, spots: { u: number; y: number }[][], open: Frame, entry: Highlight, into: number): Frame {
  const kick: Highlight = { ...entry, startMs: entry.startMs + entry.leadMs, buildMs: entry.buildMs - entry.leadMs, leadMs: 0 };
  if (into < entry.leadMs) return penaltyCallFrame(script, open, highlightFrame(script, spots, kick, 0), entry, into / entry.leadMs);
  // (The picture is already on it: it does not open out again before the kick.)
  const sinceCall = into - entry.leadMs;
  const taken = highlightFrame(script, spots, kick, sinceCall);
  return sinceCall < 500 ? { ...taken, drama: 1 } : taken;
}

function frameWithEveryone(script: MatchScript, spots: { u: number; y: number }[][], elapsedMs: number): Frame {
  const clock = clockAt(script, elapsedMs);
  if (clock.kickoff !== undefined) return kickoffFrame(script, spots, clock.kickoff, clock.half);
  const open = openFrame(script, spots, clock.openMs, clock.half);
  if (clock.halfTime) return walkOffFrame(open, clock.into);
  if (!clock.highlight) return open;
  const red = clock.highlight.event.type === 'red';
  const staged = red ? redFrame(script, open, clock.highlight, clock.into) : clock.highlight.leadMs > 0 ? penaltyFrame(script, spots, open, clock.highlight, clock.into) : highlightFrame(script, spots, clock.highlight, clock.into);
  // Blend in and out of the set piece so nobody teleports.
  const k = staged.drama;
  const leaves = red ? script.teams[clock.highlight.side].players.findIndex((player) => player.id === clock.highlight!.event.playerId) : -1;
  const byKey = new Map(open.dots.map((dot) => [`${dot.side}-${dot.index}`, dot]));
  return {
    ...staged,
    dots: staged.dots.map((dot) => {
      const from = byKey.get(`${dot.side}-${dot.index}`) ?? dot;
      // The man sent off does not come back on as the game picks up again.
      if (red && dot.side === clock.highlight!.side && dot.index === leaves && clock.into > clock.highlight!.buildMs) return dot;
      return { ...dot, x: lerp(from.x, dot.x, k), y: lerp(from.y, dot.y, k) };
    }),
    ball: { x: lerp(open.ball.x, staged.ball.x, k), y: lerp(open.ball.y, staged.ball.y, k), height: staged.ball.height * k },
  };
}

/** A stat that climbs to its full-time value as the minutes pass. */
export function statAt(total: number, minute: number): number {
  return minute >= 90 ? total : Math.floor((total * Math.max(0, minute)) / 90);
}

/* ── penalty shootout ──────────────────────────────────────────────────── */

export interface SimKick { seatId: string; playerId: string | null; playerName: string; scored: boolean }
export type KickOutcome = 'goal' | 'save' | 'miss';

/** The whistle, the banner and the walk to the centre circle before the first kick. */
export const SHOOTOUT_INTRO_MS = 3400;
const WALK = 0.46;
const RUN = 0.6;
const STRUCK = 0.7;

export interface ShootoutClock {
  /** 0 → 1 through the intro; 1 once the kicks are on. */
  intro: number;
  /** The kick being taken, -1 during the intro. */
  index: number;
  /** 0 → 1 inside that kick. */
  k: number;
  /** Kicks whose outcome is known on screen. */
  decided: number;
  /** Kicks whose ball has been struck. */
  struck: number;
  over: boolean;
}

export function shootoutClock(count: number, elapsedMs: number, totalMs: number): ShootoutClock {
  const kickMs = (totalMs * 0.94 - SHOOTOUT_INTRO_MS) / Math.max(1, count);
  const t = elapsedMs - SHOOTOUT_INTRO_MS;
  if (t < 0 || count === 0) return { intro: clamp(elapsedMs / SHOOTOUT_INTRO_MS, 0, 1), index: -1, k: 0, decided: 0, struck: 0, over: false };
  if (t >= count * kickMs) return { intro: 1, index: count - 1, k: 1, decided: count, struck: count, over: true };
  const index = Math.floor(t / kickMs);
  const k = (t - index * kickMs) / kickMs;
  return { intro: 1, index, k, decided: index + (k >= STRUCK ? 1 : 0), struck: index + (k >= RUN ? 1 : 0), over: false };
}

/**
 * How many kicks each side's row shows: five, and one more as each round of sudden death begins. Never the number
 * still to come, which would tell how the shootout ends.
 */
export function shootoutRows(clock: Pick<ShootoutClock, 'index'>): number {
  return Math.max(5, Math.floor(Math.max(0, clock.index) / 2) + 1);
}

/** A kick that stayed out is saved more often than it is missed; the same answer on every screen. */
export function kickOutcome(script: MatchScript, kicks: SimKick[], index: number): KickOutcome {
  if (kicks[index]?.scored) return 'goal';
  return noise(script.seed, index, 77) < 0.7 ? 'save' : 'miss';
}

const SPOT = { x: 89.5, y: 50 };

/** The shootout on the same pitch: everyone at the halfway line, one taker and one keeper at the right-hand goal. */
export function shootoutFrameAt(script: MatchScript, spots: { u: number; y: number }[][], kicks: SimKick[], elapsedMs: number, totalMs: number): Frame {
  const clock = shootoutClock(kicks.length, elapsedMs, totalMs);
  const base = frameAt(script, spots, script.playMs);
  const sideOf = (kick: SimKick): 0 | 1 => (kick.seatId === script.teams[0].seatId ? 0 : 1);
  const keeperOf = (side: 0 | 1) => Math.max(0, script.teams[side].players.findIndex((player) => player.position === 'GK'));
  const takerOf = (index: number) => {
    const kick = kicks[index];
    const side = sideOf(kick);
    const found = kick.playerId ? script.teams[side].players.findIndex((player) => player.id === kick.playerId) : -1;
    return { side, index: found >= 0 ? found : script.teams[side].players.length - 1 - (index % 5) };
  };

  /** Where a player stands for kick `n` before the run-up (n = -1: waiting for the first). `atSpot` keeps the last taker by the ball. */
  const stand = (side: 0 | 1, index: number, n: number, atSpot: boolean): { x: number; y: number } => {
    const kickIndex = Math.max(0, n);
    const shooting = kicks.length ? sideOf(kicks[kickIndex]) : 0;
    if (n >= 0) {
      const taker = takerOf(n);
      if (taker.side === side && taker.index === index) return atSpot ? { x: 88.3, y: 50 } : { x: 83.5, y: 50.8 };
    }
    if (index === keeperOf(side)) return side !== shooting ? { x: 97.6, y: 50 } : { x: 86, y: 13 };
    const outfield = script.teams[side].players.map((player, at) => ({ player, at })).filter((entry) => entry.player.position !== 'GK');
    const j = Math.max(0, outfield.findIndex((entry) => entry.at === index));
    return { x: 50 + (side === 0 ? -1 : 1) * (2.6 + (j % 2) * 2.6), y: 28 + (j * 44) / Math.max(1, outfield.length - 1) };
  };

  const n = clock.index;
  const outcome = n >= 0 ? kickOutcome(script, kicks, n) : 'goal';
  const sign = noise(script.seed, n, 78) < 0.5 ? -1 : 1;
  const targetY = 50 + sign * (outcome === 'miss' ? 6.6 + noise(script.seed, n, 79) * 2 : 1.6 + noise(script.seed, n, 79) * 2.9);
  const wrongWay = outcome === 'goal' && noise(script.seed, n, 80) < 0.6;
  const walk = smooth(clock.k / WALK);
  const run = smooth((clock.k - WALK) / (RUN - WALK));
  const flight = clamp((clock.k - RUN) / (STRUCK - RUN), 0, 1);
  const after = smooth((clock.k - STRUCK) / (1 - STRUCK));
  const taker = n >= 0 ? takerOf(n) : null;

  // It is over: the winners run to each other, the others stand where they are.
  const kickMs = (totalMs * 0.94 - SHOOTOUT_INTRO_MS) / Math.max(1, kicks.length);
  const done = clock.over ? smooth((elapsedMs - SHOOTOUT_INTRO_MS - kicks.length * kickMs) / 1100) : 0;
  const scoredBy = (side: 0 | 1) => kicks.filter((kick) => kick.scored && sideOf(kick) === side).length;
  const winners: 0 | 1 = scoredBy(0) >= scoredBy(1) ? 0 : 1;

  let focus: number | null = null;
  const dots: Dot[] = base.dots.map((dot, at) => {
    const keeper = dot.index === keeperOf(dot.side);
    if (n < 0) {
      const to = stand(dot.side, dot.index, -1, false);
      const k = smooth(clock.intro * 1.15);
      return { ...dot, keeper, x: lerp(dot.x, to.x, k), y: lerp(dot.y, to.y, k) };
    }
    const from = stand(dot.side, dot.index, n - 1, true);
    const to = stand(dot.side, dot.index, n, false);
    let x = lerp(from.x, to.x, walk);
    let y = lerp(from.y, to.y, walk);
    if (taker && taker.side === dot.side && taker.index === dot.index) {
      focus = at;
      x = lerp(x, 88.4, run);
      y = lerp(y, 50.3, run);
      if (outcome === 'goal') { x = lerp(x, 80, after); y = lerp(y, 50 + sign * 16, after); }
    } else if (keeper && dot.side !== taker?.side) {
      // On his line until the ball is struck, then he goes: the right way for a save, often the wrong way for a goal.
      const diveTo = outcome === 'save' ? targetY : wrongWay ? 50 - sign * 3.4 : 50 + sign * (outcome === 'miss' ? 3.2 : 1.1);
      y = lerp(50 + Math.sin(elapsedMs / 160) * 0.5 * (1 - flight), diveTo, smooth(flight * 1.25));
    } else if (!keeper) {
      y += Math.sin(elapsedMs / 520 + at) * 0.35;
    }
    if (done > 0 && dot.side === winners) { x = lerp(x, 72 + Math.cos(dot.index * 2.4) * 4.5, done); y = lerp(y, 50 + Math.sin(dot.index * 2.4) * 8, done); }
    return { ...dot, keeper, x, y };
  });

  let ball = { x: SPOT.x, y: SPOT.y, height: 0 };
  let goalSide: 0 | 1 | null = null;
  if (n < 0) {
    const k = smooth(clock.intro * 1.15);
    ball = { x: lerp(base.ball.x, SPOT.x, k), y: lerp(base.ball.y, SPOT.y, k), height: 0 };
  } else if (clock.k >= RUN) {
    const end = outcome === 'goal' ? { x: 101.7, y: targetY } : outcome === 'save' ? { x: 97.9, y: targetY } : { x: 103.5, y: targetY };
    ball = { x: lerp(SPOT.x, end.x, flight), y: lerp(SPOT.y, end.y, flight), height: Math.sin(flight * Math.PI) * (outcome === 'miss' ? 5 : 2.5) };
    if (outcome === 'save' && flight >= 1) {
      const out = { x: 93.5, y: targetY + sign * 13 };
      ball = { x: lerp(end.x, out.x, after), y: lerp(end.y, out.y, after), height: Math.sin(after * Math.PI) * 3 };
    }
    if (outcome === 'goal' && flight >= 1) goalSide = taker?.side ?? null;
  }
  return {
    dots, ball, focus: done > 0 ? null : focus, drama: smooth((clock.intro - 0.35) / 0.65), goalSide,
    ...(clock.over ? { joySide: winners, camera: { x: lerp(ball.x, 72, done), y: lerp(ball.y, 50, done) } } : {}),
  };
}
