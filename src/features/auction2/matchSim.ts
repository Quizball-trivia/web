import type { Auction2Fixture, Auction2MatchEvent, PositionGroup } from './types';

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
  buildMs: number;
  shotMs: number;
  afterMs: number;
}

export interface MatchScript {
  fixtureId: string;
  /** Real time the ninety minutes take; the rest of the stage is the full-time board. */
  playMs: number;
  fillerMs: number;
  highlights: Highlight[];
  /** Every event with the real time it shows up in the ticker. */
  timeline: { atMs: number; event: Auction2MatchEvent }[];
  teams: [SimTeam, SimTeam];
  seed: number;
  homePossession: number;
  /** Players sent off, and the real time they leave the pitch. */
  reds: { side: 0 | 1; index: number; atMs: number }[];
}

const HIGHLIGHT_MS: Record<string, [build: number, shot: number, after: number]> = {
  goal: [3000, 520, 2300],
  disallowed: [3000, 520, 5600],
  save: [2300, 480, 900],
  woodwork: [1900, 480, 900],
  miss: [1600, 480, 600],
  block: [1500, 360, 500],
};
const PRIORITY = ['goal', 'disallowed', 'save', 'woodwork', 'miss', 'block'];
/** A goal the video referee looks at takes as long as one he rules out. */
const timing = (event: Auction2MatchEvent) => HIGHLIGHT_MS[event.type === 'goal' && event.var ? 'disallowed' : event.type];
/** The ball ends up in the net, whether or not it counts. */
const inNet = (event: Auction2MatchEvent) => event.type === 'goal' || event.type === 'disallowed';
/** Under review: the verdict comes this far into the time after the ball went in. */
export const VAR_VERDICT = 0.62;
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

export function buildMatchScript(fixture: Auction2Fixture, teams: [SimTeam, SimTeam], stageMs: number): MatchScript {
  const playMs = Math.round(stageMs * 0.88);
  const events = fixture.events ?? fixture.goals.map((goal): Auction2MatchEvent => ({
    minute: goal.minute, seatId: goal.seatId, type: 'goal', playerId: goal.footballerId, playerName: goal.scorerName,
  }));
  // Keep as many highlights as fit in about two thirds of the time, the most important first.
  let chosen = events.filter((event) => event.type in HIGHLIGHT_MS);
  const cost = (list: Auction2MatchEvent[]) => list.reduce((sum, event) => sum + timing(event).reduce((a, b) => a + b, 0), 0);
  const budget = playMs * 0.66;
  for (let drop = PRIORITY.length - 1; drop > 0 && cost(chosen) > budget; drop--) {
    while (cost(chosen) > budget) {
      const last = chosen.map((event) => event.type as string).lastIndexOf(PRIORITY[drop]);
      if (last < 0) break;
      chosen = chosen.filter((_, index) => index !== last);
    }
  }
  const fillerMs = Math.max(playMs * 0.3, playMs - cost(chosen));
  const scale = (playMs - fillerMs) / Math.max(1, cost(chosen));
  const highlights: Highlight[] = [];
  let used = 0;
  for (const event of chosen) {
    const [build, shot, after] = timing(event).map((ms) => ms * Math.min(1, scale));
    const startMs = (event.minute / 90) * fillerMs + used;
    const kind = event.how ?? 'open_play';
    const variant = highlights.filter((entry) => (entry.event.how ?? 'open_play') === kind).length;
    highlights.push({ event, side: event.seatId === fixture.homeSeatId ? 0 : 1, variant, startMs, buildMs: build, shotMs: shot, afterMs: after });
    used += build + shot + after;
  }
  // A reviewed goal reaches the scoreboard and the ticker with the verdict, not with the shot.
  const shown = new Map(highlights.map((entry) => [entry.event, entry.startMs + entry.buildMs + entry.shotMs + (underReview(entry.event) ? entry.afterMs * VAR_VERDICT : 0)]));
  const timeline = events.map((event, index) => ({
    event,
    // Placed by its full match position (minute, then added time), so it never jumps ahead of a highlight that came before it.
    atMs: shown.get(event) ?? (event.minute / 90) * fillerMs + highlights.filter((entry) => entry.event.minute < event.minute || (entry.event.minute === event.minute && ((entry.event.extra ?? 0) < (event.extra ?? 0) || ((entry.event.extra ?? 0) === (event.extra ?? 0) && events.indexOf(entry.event) < index)))).reduce((sum, entry) => sum + entry.buildMs + entry.shotMs + entry.afterMs, 0),
  })).sort((a, b) => a.atMs - b.atMs);
  const reds = timeline.filter((entry) => entry.event.type === 'red').map((entry) => {
    const side: 0 | 1 = entry.event.seatId === fixture.homeSeatId ? 0 : 1;
    return { side, index: teams[side].players.findIndex((player) => player.id === entry.event.playerId), atMs: entry.atMs };
  }).filter((red) => red.index >= 0);
  return {
    reds,
    fixtureId: fixture.fixtureId, playMs, fillerMs, highlights, timeline, teams,
    seed: hash(fixture.fixtureId + fixture.homeSeatId + fixture.awaySeatId),
    homePossession: fixture.stats?.home.possession ?? 50,
  };
}

export interface ClockAt {
  minute: number;
  /** Minutes into added time while a 45+ or 90+ moment is on. */
  extra?: number;
  /** Open-play time elapsed (highlights excluded): drives the passing. */
  openMs: number;
  highlight: Highlight | null;
  /** Milliseconds into the highlight. */
  into: number;
  fullTime: boolean;
}

export function clockAt(script: MatchScript, elapsedMs: number): ClockAt {
  const ms = Math.max(0, elapsedMs);
  if (ms >= script.playMs) return { minute: 90, openMs: script.fillerMs, highlight: null, into: 0, fullTime: true };
  let before = 0;
  for (const entry of script.highlights) {
    const length = entry.buildMs + entry.shotMs + entry.afterMs;
    if (ms < entry.startMs) break;
    if (ms < entry.startMs + length) {
      return { minute: entry.event.minute, extra: entry.event.extra, openMs: entry.startMs - before, highlight: entry, into: ms - entry.startMs, fullTime: false };
    }
    before += length;
  }
  const openMs = ms - before;
  return { minute: Math.min(90, (openMs / script.fillerMs) * 90), openMs, highlight: null, into: 0, fullTime: false };
}

export function scoreAt(script: MatchScript, fixture: Auction2Fixture, elapsedMs: number): { home: number; away: number } {
  let home = 0, away = 0;
  for (const entry of script.timeline) {
    if (entry.event.type !== 'goal' || entry.atMs > elapsedMs) continue;
    if (entry.event.seatId === fixture.homeSeatId) home++; else away++;
  }
  if (elapsedMs >= script.playMs) return { home: fixture.homeGoals, away: fixture.awayGoals };
  return { home, away };
}

/* ── positions ─────────────────────────────────────────────────────────── */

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
  strike?: { kind: 'foot' | 'head' | 'bicycle'; k: number } | null;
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

interface OpenBall { x: number; y: number; holderSide: 0 | 1; holder: number }

/** The swing at the ball starts this long before it is struck. */
const STRIKE_LEAD_MS = 260;
const PASS_MS = 950;
const SPELL_PASSES = 5;

/** The ball in open play: spells of possession, a pass a second, working upfield. */
function openBall(script: MatchScript, spots: { u: number; y: number }[][], openMs: number): OpenBall {
  const slot = Math.floor(openMs / PASS_MS);
  const k = (openMs % PASS_MS) / PASS_MS;
  const holderAt = (n: number): { side: 0 | 1; index: number; u: number; y: number } => {
    const spell = Math.floor(n / SPELL_PASSES);
    const step = n % SPELL_PASSES;
    const side: 0 | 1 = noise(script.seed, spell, 1) * 100 < script.homePossession ? 0 : 1;
    const team = script.teams[side];
    // Each pass of a spell goes to a line further up: defence, midfield, attack.
    const want: PositionGroup = step < 2 ? 'DEF' : step < 4 ? 'MID' : 'FWD';
    const pool = team.players.map((player, index) => ({ player, index })).filter((entry) => entry.player.position === want);
    const choice = pool.length ? pool[Math.floor(noise(script.seed, n, 2) * pool.length)].index : 0;
    const spot = spots[side][choice];
    const push = 6 + step * 5 + noise(script.seed, n, 3) * 6;
    return { side, index: choice, u: clamp(spot.u + push, 6, 90), y: clamp(spot.y + (noise(script.seed, n, 4) - 0.5) * 14, 5, 95) };
  };
  const from = holderAt(slot);
  const to = holderAt(slot + 1);
  const travel = smooth(k / 0.6);
  return {
    x: lerp(toX(from.side, from.u), toX(to.side, to.u), travel),
    y: lerp(from.y, to.y, travel),
    holderSide: k < 0.6 ? from.side : to.side,
    holder: k < 0.6 ? from.index : to.index,
  };
}

function openFrame(script: MatchScript, spots: { u: number; y: number }[][], openMs: number): Frame {
  const ball = openBall(script, spots, openMs);
  const lag = openBall(script, spots, Math.max(0, openMs - 700));
  const fx = (ball.x + lag.x) / 2, fy = (ball.y + lag.y) / 2;
  const dots: Dot[] = [];
  script.teams.forEach((team, sideIndex) => {
    const side = sideIndex as 0 | 1;
    const focusU = side === 0 ? fx : 100 - fx;
    team.players.forEach((player, index) => {
      const spot = spots[side][index];
      const keeper = player.position === 'GK';
      const wobble = (axis: number) => Math.sin(openMs / (620 + noise(script.seed, index, 10 + axis + side * 5) * 500) + noise(script.seed, index, 20 + axis + side * 5) * 6.28);
      let u = spot.u + (focusU - 50) * (keeper ? 0.06 : 0.42) + wobble(0) * 1.3;
      let y = spot.y + (fy - 50) * (keeper ? 0.1 : 0.16) + wobble(1) * 1.5;
      if (ball.holderSide === side && ball.holder === index && !keeper) {
        // The man on the ball is where the ball is.
        u = lerp(u, side === 0 ? ball.x : 100 - ball.x, 0.85);
        y = lerp(y, ball.y, 0.85);
      }
      dots.push({ x: toX(side, clamp(u, 2, 97)), y: clamp(y, 3, 97), side, index, keeper });
    });
  });
  return { dots, ball: { x: ball.x, y: ball.y, height: 0 }, focus: null, drama: 0, goalSide: null };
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
}

const OPEN_MOVES = ['cross', 'through', 'one_two', 'solo', 'cutback', 'counter', 'rebound'] as const;
const LONG_MOVES = ['layoff', 'cut_inside', 'carry'] as const;
const CORNER_MOVES = ['near_post', 'far_post', 'edge_volley'] as const;

/** How this chance comes about. `w` is the side of the pitch it develops on (+1 / -1), `r` a seeded 0–1 draw. */
function moveFor(entry: Highlight, seed: number, w: number, r: (n: number) => number): Move {
  const { event, variant } = entry;
  const how = event.how ?? 'open_play';
  // Walk the list from a seeded start, so a match runs through every move before one comes round again.
  const pick = <T,>(list: readonly T[], step: number): T => list[(Math.floor(noise(seed, how.length, 90) * list.length) + variant * step) % list.length];
  if (how === 'penalty') {
    return { ball: [[0, 89.5, 50]], shooter: [[0, 82, 51], [0.5, 83.5, 50.6], [1, 88.3, 50.2]], helper: [[0, 76, 50 + w * 16]], shotU: 88.3, shotY: 50, cleared: true };
  }
  if (how === 'free_kick') {
    const su = 71 + r(3) * 9;
    const sy = 50 + (r(2) - 0.5) * 34;
    return { ball: [[0, su + 1.2, sy]], shooter: [[0, su - 6, sy + w * 3], [0.55, su - 5.5, sy + w * 2.8], [1, su, sy]], helper: [[0, su - 2, sy - w * 5]], shotU: su, shotY: sy, wall: true };
  }
  // The goals people remember, and the ones the keeper would rather forget.
  const style = event.style;
  if (style === 'solo') {
    // From the halfway line, past three of them.
    const fy = 50 + (r(2) - 0.5) * 10;
    const run: Key[] = [[0, 47, 50 + w * 20], [0.22, 58, 50 + w * 6], [0.42, 67, 50 + w * 15], [0.62, 76, 50 - w * 3], [0.82, 83, fy + w * 5], [1, 88, fy]];
    return { ball: run.map(([k, u, y]): Key => [k, u + 1.2, y]), shooter: run, helper: [[0, 60, 50 - w * 24], [1, 82, 50 - w * 20]], shotU: 88, shotY: fy, counter: true };
  }
  if (style === 'chip') {
    // Through on goal, the keeper rushes out, the ball floats over him.
    const fy = 50 + (r(2) - 0.5) * 8;
    return {
      ball: [[0, 54, 50 + w * 12], [0.5, 66, 50 + w * 6], [1, 80.2, fy]],
      helper: [[0, 53, 50 + w * 12], [0.5, 65, 50 + w * 6], [1, 70, 50 + w * 6]],
      shooter: [[0, 68, fy - w * 8], [0.5, 72, fy - w * 5], [1, 79, fy]], shotU: 79, shotY: fy, lift: 11, keeperOut: true,
    };
  }
  if (style === 'bicycle') {
    // A cross hung up behind him; he meets it in the air with his back to goal.
    const fy = 50 + (r(2) - 0.5) * 8;
    return {
      ball: [[0, 60, 50 - w * 10], [0.45, 82, 50 + w * 34], [0.52, 82, 50 + w * 34], [1, 90.2, fy, 13]],
      helper: [[0, 72, 50 + w * 31], [0.45, 81, 50 + w * 34], [1, 83, 50 + w * 34]],
      shooter: [[0, 84, fy - w * 7], [0.6, 87, fy - w * 3], [1, 89.5, fy]], shotU: 89.5, shotY: fy, lift: 6,
    };
  }
  if (style === 'screamer') {
    // Thirty metres out, nobody closes him down.
    const fy = 50 + (r(2) - 0.5) * 26;
    const run: Key[] = [[0, 50, fy - w * 8], [0.6, 62, fy + w * 3], [1, 67, fy]];
    return { ball: run.map(([k, u, y]): Key => [k, u + 1.2, y]), shooter: run, helper: [[0, 62, fy + w * 20], [1, 76, fy + w * 22]], shotU: 67, shotY: fy, lift: 9 };
  }
  if (style === 'keeper_error') {
    // A tame shot, straight at him, and it squirms through.
    const fy = 50 + (r(2) - 0.5) * 12;
    const run: Key[] = [[0, 58, fy + w * 10], [0.6, 70, fy + w * 3], [1, 76, fy]];
    return { ball: run.map(([k, u, y]): Key => [k, u + 1.2, y]), shooter: run, helper: [[0, 66, fy - w * 18], [1, 80, fy - w * 16]], shotU: 76, shotY: fy, lift: 0.6, fumble: true };
  }
  if (how === 'corner') {
    const cy = w > 0 ? 99 : 1;
    // A header comes from the delivery into the six-yard box, never from the edge.
    const kind = pick(style === 'header' ? CORNER_MOVES.slice(0, 2) : CORNER_MOVES, 1);
    const su = kind === 'edge_volley' ? 82.5 : kind === 'near_post' ? 94 : 92.5;
    const sy = kind === 'edge_volley' ? 50 + (r(2) - 0.5) * 10 : kind === 'near_post' ? 50 + w * 5 : 50 - w * 6;
    return {
      ball: [[0, 99.5, cy], [0.5, 99.5, cy], [1, su + 0.8, sy, kind === 'edge_volley' ? 12 : 9]],
      shooter: [[0, su - (kind === 'edge_volley' ? 3 : 8), sy - w * (kind === 'near_post' ? -6 : 5)], [0.55, su - 6, sy - w * 3], [1, su, sy]],
      helper: [[0, 98.6, cy - w * 1.2]], shotU: su, shotY: sy,
    };
  }
  if (how === 'long_shot') {
    const kind = pick(LONG_MOVES, 1);
    const su = 70 + r(3) * 6;
    const sy = 50 + (r(2) - 0.5) * 24;
    if (kind === 'layoff') {
      return {
        ball: [[0, 62, sy + w * 20], [0.35, 80, sy + w * 10], [0.6, 80, sy + w * 10], [1, su + 1.2, sy]],
        shooter: [[0, su - 10, sy - w * 3], [0.6, su - 4, sy - w], [1, su, sy]],
        helper: [[0, 76, sy + w * 12], [0.35, 79, sy + w * 10], [1, 81, sy + w * 9]], shotU: su, shotY: sy,
      };
    }
    if (kind === 'cut_inside') {
      const run: Key[] = [[0, 64, 50 + w * 34], [0.45, 74, 50 + w * 28], [0.8, 75, 50 + w * 14], [1, su + 2, 50 + w * 8]];
      return { ball: run.map(([k, u, y]): Key => [k, u + 1.2, y]), shooter: run, helper: [[0, 70, 50 - w * 10], [1, 84, 50 - w * 12]], shotU: su + 2, shotY: 50 + w * 8 };
    }
    const run: Key[] = [[0, 50, sy - w * 6], [0.5, 62, sy + w * 3], [1, su, sy]];
    return { ball: run.map(([k, u, y]): Key => [k, u + 1.2, y]), shooter: run, helper: [[0, 60, sy + w * 22], [1, 78, sy + w * 24]], shotU: su, shotY: sy };
  }

  // A header needs a cross; a scramble is a first shot parried and bundled in.
  const kind = style === 'header' ? 'cross' : style === 'scramble' ? 'rebound' : pick(OPEN_MOVES, 3);
  const sy = 50 + (r(2) - 0.5) * 14;
  if (kind === 'through') {
    const su = 87;
    return {
      ball: [[0, 55, 50 + w * 10], [0.45, 65, 50 + w * 5], [1, su + 1.2, sy]],
      helper: [[0, 54, 50 + w * 10], [0.45, 64, 50 + w * 5], [1, 70, 50 + w * 5]],
      shooter: [[0, 73, sy - w * 9], [0.45, 76, sy - w * 7], [1, su, sy]], shotU: su, shotY: sy,
    };
  }
  if (kind === 'one_two') {
    const su = 85;
    return {
      ball: [[0, 63.2, sy + w * 8], [0.3, 71.2, sy + w * 5], [0.6, 80, sy - w * 8], [0.68, 80, sy - w * 8], [1, su + 1.2, sy]],
      shooter: [[0, 62, sy + w * 8], [0.3, 70, sy + w * 5], [1, su, sy]],
      helper: [[0, 79, sy - w * 11], [0.6, 79, sy - w * 8], [1, 81, sy - w * 9]], shotU: su, shotY: sy,
    };
  }
  if (kind === 'solo') {
    const su = 87;
    const run: Key[] = [[0, 56, 50 + w * 22], [0.28, 67, 50 + w * 9], [0.52, 75, 50 + w * 16], [0.78, 82, sy + w * 4], [1, su, sy]];
    return { ball: run.map(([k, u, y]): Key => [k, u + 1.2, y]), shooter: run, helper: [[0, 66, 50 - w * 20], [1, 84, 50 - w * 16]], shotU: su, shotY: sy };
  }
  if (kind === 'cutback') {
    const su = 88;
    const spot = 50 + (r(2) - 0.5) * 6;
    return {
      ball: [[0, 70, 50 + w * 31], [0.55, 96.5, 50 + w * 23], [0.62, 96.5, 50 + w * 23], [1, su + 1.2, spot]],
      helper: [[0, 69, 50 + w * 31], [0.55, 95.5, 50 + w * 23], [1, 95, 50 + w * 24]],
      shooter: [[0, 72, 50 - w * 8], [0.6, 81, 50 - w * 3], [1, su, spot]], shotU: su, shotY: spot,
    };
  }
  if (kind === 'counter') {
    const su = 86;
    return {
      ball: [[0, 28, 50 - w * 12], [0.18, 33, 50 - w * 11], [0.62, 72, 50 + w * 11, 10], [1, su + 1.2, sy]],
      helper: [[0, 27, 50 - w * 12], [0.18, 32, 50 - w * 11], [1, 50, 50 - w * 10]],
      shooter: [[0, 50, 50 + w * 16], [0.62, 71, 50 + w * 11], [1, su, sy]], shotU: su, shotY: sy, counter: true,
    };
  }
  if (kind === 'rebound') {
    const su = 93.5;
    const tap = 50 + w * 3.5;
    return {
      ball: [[0, 66, 50 - w * 16], [0.38, 80.5, 50 - w * 7], [0.45, 80.5, 50 - w * 7], [0.68, 97, 50 - w * 3.2, 3], [1, su + 1, tap, 2]],
      helper: [[0, 71, 50 - w * 12], [0.38, 79.5, 50 - w * 7], [1, 82, 50 - w * 7]],
      shooter: [[0, 79, 50 + w * 13], [0.68, 88, 50 + w * 6], [1, su, tap]], shotU: su, shotY: tap,
      keeperY: (build) => lerp(50, 50 - w * 3.2, smooth((build - 0.45) / 0.23)),
    };
  }
  // The ball goes wide and is crossed.
  const su = 88 + r(3) * 4;
  return {
    ball: [[0, 58, 50 - w * 12], [0.5, 80, 50 + w * 33], [0.56, 80, 50 + w * 33], [1, su + 1.2, sy, 6]],
    helper: [[0, 70, 50 + w * 31], [0.5, 79, 50 + w * 33], [1, 81, 50 + w * 33]],
    shooter: [[0, su - 9, sy - w * 5], [0.55, su - 6, sy - w * 3], [1, su, sy]], shotU: su, shotY: sy,
  };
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
  const wing = r(1) < 0.5 ? 1 : -1;
  const move = own ? ownGoalMove(event, ownKeeper, wing, r) : moveFor(entry, script.seed, wing, r);
  const { shotU, shotY } = move;

  const build = clamp(into / entry.buildMs, 0, 1);
  const shot = clamp((into - entry.buildMs) / entry.shotMs, 0, 1);
  const after = clamp((into - entry.buildMs - entry.shotMs) / entry.afterMs, 0, 1);
  const phase = into < entry.buildMs ? 0 : into < entry.buildMs + entry.shotMs ? 1 : 2;
  // Who leads the celebration: the scorer, or whoever put the ball in for an own goal.
  const hero = own ? helper : shooter;
  // The scorer runs off somewhere different each time: a corner flag, the touchline, or back towards his own half.
  const party = [{ u: 95, y: wing > 0 ? 8 : 92 }, { u: 95, y: wing > 0 ? 92 : 8 }, { u: 74, y: wing > 0 ? 4 : 96 }, { u: 66, y: 50 }][Math.floor(r(6) * 4)];
  const firstDefender = defend.players.findIndex((player) => player.position === 'DEF');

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
    if (inNet(event) && phase === 2) {
      const mine = index === hero ? 1 : 0.75;
      // Ruled out: the celebration starts, then everybody trudges back.
      const joy = event.type === 'goal'
        ? smooth(underReview(event) ? after / 0.3 : after)
        : smooth(after / 0.25) * (1 - smooth((after - VAR_VERDICT) / 0.3));
      u = lerp(u, party.u - (index === hero ? 0 : 3 + (index % 3) * 2), joy * mine);
      y = lerp(y, party.y + (index === hero ? 0 : (index % 2 ? 4 : -4)), joy * mine);
    }
    place(side, index, u, y, keeperUp);
  });
  const keeperBase = move.keeperY ? move.keeperY(build) : 50;
  defend.players.forEach((player, index) => {
    const spot = spots[other][index];
    if (index === culprit) {
      // He is left standing where he turned it in.
      const on = along(move.shooter, build);
      return place(other, index, 100 - on.u, on.y, ownKeeper);
    }
    if (player.position === 'GK') {
      let y = keeperBase;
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
    if (event.type === 'block' && index === firstDefender) { u = 100 - shotU - 4; y = shotY; }
    place(other, index, u, y, false);
  });

  // The ball.
  const at = (u: number, y: number) => ({ x: toX(side, u), y });
  const feet = at(move.ball[move.ball.length - 1][1], move.ball[move.ball.length - 1][2]);
  const goalY = event.type === 'miss' ? 50 + (r(4) < 0.5 ? -1 : 1) * (8 + r(5) * 6) : event.type === 'woodwork' ? 50 + (r(4) < 0.5 ? -1 : 1) * 5.6 : 50 + (r(4) - 0.5) * 9;
  const end = inNet(event) ? at(101.6, move.keeperY ? shotY + (shotY - keeperBase) * 0.2 : goalY)
    : event.type === 'save' ? at(97.2, shotY)
    : event.type === 'block' ? at(shotU + 4.5, shotY)
    : event.type === 'woodwork' ? at(100, goalY)
    : at(104, goalY);
  const far = shotU < 80;
  const curl = (r(7) - 0.5) * (far ? 9 : 3);
  const lift = move.lift ?? (far ? 5 + r(8) * 5 : r(8) < 0.3 ? 5 : 1.5 + r(8) * 2);
  let ball: { x: number; y: number; height: number };
  if (phase === 0) {
    const on = along(move.ball, build);
    ball = { ...at(on.u, on.y), height: on.height };
  } else if (phase === 1) {
    ball = { x: lerp(feet.x, end.x, shot), y: lerp(feet.y, end.y, shot) + Math.sin(shot * Math.PI) * curl, height: Math.sin(shot * Math.PI) * lift };
  } else if (event.type === 'save' || event.type === 'woodwork' || event.type === 'block') {
    // Parried, off the post or off a defender: the ball comes back out.
    const out = at(event.type === 'block' ? shotU - 6 : 90, shotY + wing * (event.type === 'block' ? 6 : 22));
    const k = smooth(after);
    ball = { x: lerp(end.x, out.x, k), y: lerp(end.y, out.y, k), height: Math.sin(k * Math.PI) * 4 };
  } else {
    ball = { ...end, height: 0 };
  }

  const striking = into > entry.buildMs - STRIKE_LEAD_MS;
  // The name of the man an own goal goes down to comes up as he touches it: before that he is just another defender.
  const dotIndex = own
    ? (striking ? dots.findIndex((dot) => dot.side === other && dot.index === culprit) : -1)
    : dots.findIndex((dot) => dot.side === side && dot.index === shooter);
  const edge = Math.min(smooth(into / 450), smooth((entry.buildMs + entry.shotMs + entry.afterMs - into) / 450));
  return {
    dots, ball, focus: dotIndex >= 0 ? dotIndex : null, drama: edge,
    // A goal under review looks the same as one about to be ruled out until the verdict: no lit net, no celebration.
    goalSide: event.type === 'goal' && phase === 2 && (!underReview(event) || after >= VAR_VERDICT) ? side : null,
    strike: striking && !ownKeeper && into < entry.buildMs + entry.shotMs * 0.7
      ? {
        kind: event.style === 'bicycle' ? 'bicycle' : event.style === 'header' || (own && event.how === 'corner') ? 'head' : 'foot',
        k: clamp((into - (entry.buildMs - STRIKE_LEAD_MS)) / (STRIKE_LEAD_MS + entry.shotMs * 0.7), 0, 1),
      }
      : null,
  };
}

/** The whole picture at one instant of the replay. */
/** Ten men: a player who has been sent off is no longer drawn. */
function withoutSentOff(frame: Frame, script: MatchScript, elapsedMs: number): Frame {
  const gone = script.reds.filter((red) => elapsedMs >= red.atMs);
  if (gone.length === 0) return frame;
  const focused = frame.focus === null ? null : frame.dots[frame.focus];
  const dots = frame.dots.filter((dot) => !gone.some((red) => red.side === dot.side && red.index === dot.index));
  const focus = focused ? dots.indexOf(focused) : -1;
  return { ...frame, dots, focus: focus >= 0 ? focus : null };
}

export function frameAt(script: MatchScript, spots: { u: number; y: number }[][], elapsedMs: number): Frame {
  return withoutSentOff(frameWithEveryone(script, spots, elapsedMs), script, elapsedMs);
}

function frameWithEveryone(script: MatchScript, spots: { u: number; y: number }[][], elapsedMs: number): Frame {
  const clock = clockAt(script, elapsedMs);
  const open = openFrame(script, spots, clock.openMs);
  if (!clock.highlight) return open;
  const staged = highlightFrame(script, spots, clock.highlight, clock.into);
  // Blend in and out of the set piece so nobody teleports.
  const k = staged.drama;
  const byKey = new Map(open.dots.map((dot) => [`${dot.side}-${dot.index}`, dot]));
  return {
    ...staged,
    dots: staged.dots.map((dot) => {
      const from = byKey.get(`${dot.side}-${dot.index}`) ?? dot;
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
  return { dots, ball, focus, drama: smooth((clock.intro - 0.35) / 0.65), goalSide };
}
