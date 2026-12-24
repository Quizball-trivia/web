import type { MessageKey } from '@/lib/i18n/messages';
import type {
  GameDef,
  RoundDef,
  StandingsRow,
} from './gauntlet.types';

/** Finalists — must equal the backend's WL_FINALISTS. */
// Must equal the backend's WL_FINALISTS (wl-rules.ts) — the ladder below is a
// mirror of wlBuildLadder, so a mismatch shows players the wrong cut numbers.
export const FINALISTS = 24;

/**
 * The qualifier ladder — a MIRROR of the backend `wlBuildLadder` (wl-rules.ts).
 * Every game must eliminate someone: big fields keep the product shape
 * ONE continuous rule, identical to the backend's wlBuildLadder: the gentler of
 * the product shape (n/3, n/6) and an equal-ratio spread, so large fields land
 * near 600 -> 205 -> 100 -> 24 and small ones spread (54 -> 41 -> 31 -> 24)
 * without a discontinuity when one extra player joins. Fields too small for
 * three cuts to 24 end just below it. Keep the two implementations in step.
 */
export function wlLadder(fieldSize: number): [number, number, number] {
  const n = Math.max(0, Math.floor(fieldSize));
  if (n <= 3) return [n, n, n];

  const finalTarget = Math.min(FINALISTS, n - 3);
  const ratio = Math.pow(finalTarget / n, 1 / 3);
  const a1 = Math.min(
    n - 1,
    Math.max(finalTarget + 2, Math.round(n / 3), Math.round(n * ratio)),
  );
  const a2 = Math.min(
    a1 - 1,
    Math.max(finalTarget + 1, Math.round(n / 6), Math.round(n * ratio * ratio)),
  );
  return [a1, a2, finalTarget];
}

/** Reference ladder at the design field size — derived, never hand-written,
 *  so it cannot drift from the rules. Declared after buildGames (TDZ). */
export function buildGames(fieldSize: number, singleGame = false): GameDef[] {
  // Sunday's final is one game that crowns a champion, not an elimination ladder.
  if (singleGame) {
    const players = Math.max(2, Math.round(fieldSize));
    return [{ index: 0, players, advance: 1 }];
  }

  const players = Math.max(4, Math.round(fieldSize));
  const [a1, a2, a3] = wlLadder(players);
  return [
    { index: 0, players, advance: a1 },
    { index: 1, players: a1, advance: a2 },
    { index: 2, players: a2, advance: a3 },
  ];
}

export const GAMES: GameDef[] = buildGames(600);

// Timings mirror ranked (backend `QUESTION_TIME_MS` = 10s per question, and
// clues run 10s per clue). Multi-question rounds carry 5 × 10s; the clue round
// is one puzzle over 5 × 10s.
const SECONDS_PER_QUESTION = 10;
const QUESTIONS_PER_ROUND = 5;
const ROUND_SECONDS = SECONDS_PER_QUESTION * QUESTIONS_PER_ROUND;

// maxPoints mirror the backend exactly: 5×30, 5×30, 5×40, 5×40, 300 puzzle.
export const ROUNDS: RoundDef[] = [
  { index: 0, type: 'trueFalse', maxPoints: 500, seconds: ROUND_SECONDS, label: 'True or False' },
  { index: 1, type: 'putInOrder', maxPoints: 500, seconds: ROUND_SECONDS * 2, label: 'Put In Order' },
  { index: 2, type: 'mcq', maxPoints: 500, seconds: ROUND_SECONDS, label: 'Multiple Choice' },
  { index: 3, type: 'careerPath', maxPoints: 500, seconds: ROUND_SECONDS, label: 'Career Path' },
  { index: 4, type: 'whoAmI', maxPoints: 100, seconds: ROUND_SECONDS, label: 'Who Am I?' },
];

export const ROUND_LABEL_KEYS: Record<string, MessageKey> = {
  trueFalse: 'weekendLeague.rTrueFalse',
  higherLower: 'weekendLeague.rHigherLower',
  mcq: 'weekendLeague.rMcq',
  careerPath: 'weekendLeague.rCareerPath',
  whoAmI: 'weekendLeague.rWhoAmI',
  moneyDrop: 'weekendLeague.rMoneyDrop',
  putInOrder: 'weekendLeague.rPutInOrder',
};

export const BREAK_SECONDS = 120;
export const GAME_MAX_POINTS = ROUNDS.reduce((s, r) => s + r.maxPoints, 0);

// ── Deterministic field simulation ──────────────────────────────────────────
// No Math.random: everything derives from (game, round, bot index) so renders
// are stable and the whole flow can be replayed.

function rand(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

const FIRST = ['Kvaro', 'Gio', 'Nika', 'Beso', 'Dato', 'Luka', 'Saba', 'Zura', 'Lasha', 'Vano', 'Goga', 'Tazo', 'Rezo', 'Shota', 'Guram', 'Irakli', 'Otar', 'Levan', 'Beka', 'Tornike'];
const LAST = ['7', '10', 'GOAT', 'Pro', 'X', 'Geo', 'King', 'Boss', 'Star', '99', 'FC', 'Ball', 'Goal', 'Ace', '11'];

export function botName(i: number): string {
  return `${FIRST[i % FIRST.length]}${LAST[Math.floor(i / FIRST.length) % LAST.length]}${i > 299 ? Math.floor(i / 300) : ''}`;
}

/** Bot quality 0..1 — fixed per bot, reshuffled per game so each field feels new. */
function botQuality(game: number, bot: number): number {
  return rand(game * 1000 + bot * 7 + 1);
}

/** A bot's cumulative score after `roundsDone` rounds of a game. */
export function botScore(game: number, bot: number, roundsDone: number): number {
  const q = botQuality(game, bot);
  let score = 0;
  for (let r = 0; r < roundsDone; r++) {
    const max = ROUNDS[r].maxPoints;
    const luck = rand(game * 5000 + r * 613 + bot * 13 + 2);
    // Correct-rate rises with quality; earned points scale with both.
    const answeredCorrectly = luck < 0.35 + q * 0.55;
    if (answeredCorrectly) score += Math.round(max * (0.45 + 0.5 * (0.3 * luck + 0.7 * q)));
  }
  return score;
}

/** Number of bots in this game's field (you occupy one slot). */
export function fieldBots(game: number, games: GameDef[] = GAMES): number {
  return games[game].players - 1;
}

/** Your rank in the field given your cumulative score after `roundsDone` rounds. */
export function rankForScore(
  game: number,
  roundsDone: number,
  yourScore: number,
  games: GameDef[] = GAMES,
): number {
  const bots = fieldBots(game, games);
  let ahead = 0;
  for (let i = 0; i < bots; i++) {
    if (botScore(game, i, roundsDone) > yourScore) ahead++;
  }
  return ahead + 1;
}

/** Sorted field rows (bots + you) around the standings we need to show. */
export function buildStandings(
  game: number,
  roundsDone: number,
  yourScore: number,
  games: GameDef[] = GAMES,
): StandingsRow[] {
  const bots = fieldBots(game, games);
  const rows: StandingsRow[] = [];
  for (let i = 0; i < bots; i++) {
    rows.push({ rank: 0, name: botName(i), score: botScore(game, i, roundsDone) });
  }
  rows.push({ rank: 0, name: 'You', score: yourScore, isYou: true });
  rows.sort((a, b) => b.score - a.score);
  rows.forEach((r, i) => {
    r.rank = i + 1;
  });
  return rows;
}

/** Answer-split percentages for the reveal — deterministic per (game, round). */
export function answerDistribution(game: number, round: number, optionCount: number, correctIndex: number) {
  const correctPct = 38 + Math.round(rand(game * 97 + round * 31 + 5) * 40); // 38..78
  const noAnswerPct = 3 + Math.round(rand(game * 53 + round * 17 + 9) * 7); // 3..10
  let remaining = 100 - correctPct - noAnswerPct;
  const wrong: number[] = [];
  let wrongCount = optionCount - 1;
  for (let i = 0; i < optionCount; i++) {
    if (i === correctIndex) continue;
    if (wrongCount === 1) {
      wrong.push(remaining);
    } else {
      const share = Math.round(remaining * (0.3 + rand(game * 11 + round * 7 + i) * 0.5));
      wrong.push(Math.min(share, remaining));
      remaining -= Math.min(share, remaining);
    }
    wrongCount--;
  }
  const perOption: number[] = [];
  let w = 0;
  for (let i = 0; i < optionCount; i++) {
    perOption.push(i === correctIndex ? correctPct : wrong[w++] ?? 0);
  }
  return { correctPct, noAnswerPct, wrongPct: 100 - correctPct - noAnswerPct, perOption };
}

/**
 * Live drift for the spectator board: on each tick a rotating slice of the field
 * posts points and the board re-sorts, so watchers see positions change during a
 * round instead of only between rounds. Deterministic in `tick`.
 */
export function applyLiveDrift(
  rows: StandingsRow[],
  game: number,
  round: number,
  tick: number,
): StandingsRow[] {
  const moved = rows.map((r, i) => {
    const answers = (i + tick * 3) % 4 === 0;
    if (!answers) return r;
    const gain = Math.round(ROUNDS[round].maxPoints / 5) * (rand(game * 31 + round * 17 + i + tick) < 0.62 ? 1 : 0);
    return gain > 0 ? { ...r, score: r.score + gain } : r;
  });
  moved.sort((a, b) => b.score - a.score);
  return moved.map((r, i) => ({ ...r, rank: i + 1 }));
}

/** The stepped count used by the elimination animation, e.g. 600 → … → 200. */
export function eliminationSteps(from: number, to: number): number[] {
  const steps = [from];
  const n = 5;
  for (let i = 1; i < n; i++) {
    const f = i / n;
    const eased = 1 - Math.pow(1 - f, 2);
    steps.push(Math.round(from - (from - to) * eased));
  }
  steps.push(to);
  return steps;
}
