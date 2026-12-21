import { botMove, type BotPersona, type BotStyle, type CardOdds } from "./board.bots";
import { act, BOARD, createGame, indexPack, tick, type BoardConfig, type BoardEvent, type BoardPack, type BoardState } from "./board.rules";

/** One simulated game's numbers, for balance work (bots only, no clock of its own). */
export interface GameStats {
  winner: number | null;
  reason: string;
  rounds: number;
  firstSeat: number;
  answers: number[];
  /** Roll turns where the roller had no choice to make (nothing to buy, nothing to answer). */
  deadTurns: number;
  turns: number;
  brokeLandings: number;
  leagueLandings: number;
  leaderAt: Record<number, number>;
  finalMoney: number[];
  finalPoints: number[];
  counts: Record<string, number>;
}

export function playGame(pack: BoardPack, seats: number, seed: number, skills: Array<number | BotPersona>, styles: BotStyle[], config: Partial<BoardConfig>, odds?: CardOdds): GameStats {
  const idx = indexPack(pack);
  let now = 0;
  let s: BoardState = createGame(pack, Array.from({ length: seats }, (_, i) => `Bot ${i + 1}`), seed, now, config);
  let a = seed * 9973 + 17;
  const random = () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; };
  const st: GameStats = { winner: null, reason: "", rounds: 0, firstSeat: s.turn, answers: Array(seats).fill(0), deadTurns: 0, turns: 0, brokeLandings: 0, leagueLandings: 0, leaderAt: {}, finalMoney: [], finalPoints: [], counts: {} };
  const bump = (k: string, n = 1) => { st.counts[k] = (st.counts[k] ?? 0) + n; };
  let seen = s.nextEventId;
  let decided = false;
  let lastRound = 1;
  const absorb = (next: BoardState) => {
    const fresh: BoardEvent[] = next.events.filter((e) => e.id >= seen);
    seen = next.nextEventId;
    for (const e of fresh) {
      if (e.k === "roll") {
        st.turns++;
        const sq = BOARD[e.to].kind;
        if (sq === "league" || sq === "legend") st.leagueLandings++;
      }
      if (e.k === "pass" && e.why === "broke") { st.brokeLandings++; bump("broke"); }
      if (e.k === "buy") bump(e.from !== undefined ? "clause" : "buy");
      if (e.k === "rent") { bump("rent"); bump("rentMoney", e.money); }
      if (e.k === "set") bump(e.complete ? "setMade" : "setBroken");
      if (e.k === "finale") bump("finale");
      if (e.k === "pick") bump(e.why === "redCard" ? "redCard" : "duel");
      if (e.k === "challenge" && e.double) bump("double");
      if (e.k === "jail" && e.how === "sent") bump("jailed");
      if (e.k === "jail" && e.how === "paid") bump("bail");
      if (e.k === "lap" && e.gained > 0) bump("trophy");
      if (e.k === "scout" && e.trial) bump(e.right ? "trialWon" : "trialLost");
    }
    if (next.round !== lastRound) {
      lastRound = next.round;
      const pts = next.seats.map((x) => x.points);
      st.leaderAt[next.round] = pts.indexOf(Math.max(...pts));
    }
    return next;
  };
  for (let step = 0; step < 20000 && s.phase.k !== "over"; step++) {
    now += 1000;
    if (s.phase.k === "show") {
      if (s.phase.then === "next" && !decided) st.deadTurns++;
      decided = false;
      now = s.deadline;
      s = absorb(tick(s, idx, now));
      continue;
    }
    for (let i = 0; i < seats; i++) {
      const move = botMove(s, idx, i, skills[i], random, styles[i], odds);
      if (!move) continue;
      if (move.k === "answer" || move.k === "guess") st.answers[i]++;
      if (i === s.turn && move.k !== "roll") decided = true;
      // Like a player, a bot acts once the clock has started (after the cards on screen).
      now = Math.max(now, s.opensAt);
      s = absorb(act(s, idx, i, move, now));
    }
  }
  const p = s.phase as Extract<BoardState["phase"], { k: "over" }>;
  st.winner = p.winner ?? null;
  st.reason = p.reason ?? "stuck";
  st.rounds = s.round;
  st.finalMoney = s.seats.map((x) => x.money);
  st.finalPoints = s.seats.map((x) => x.points);
  return st;
}

const q = (xs: number[], f: number) => { const v = [...xs].sort((x, y) => x - y); return v[Math.min(v.length - 1, Math.floor(f * v.length))]; };
const mean = (xs: number[]) => xs.reduce((x, y) => x + y, 0) / Math.max(1, xs.length);

/** Many games of one setup, summed into the numbers that show weak spots. */
export function suite(pack: BoardPack, opts: { seats: number; games: number; config: Partial<BoardConfig>; skills?: Array<number | BotPersona> | ((game: number) => Array<number | BotPersona>); styles?: BotStyle[]; odds?: CardOdds; firstSeed?: number }) {
  const { seats, games, config } = opts;
  const skills = typeof opts.skills === "function" ? opts.skills : () => (opts.skills as Array<number | BotPersona> | undefined) ?? Array(seats).fill(0.6);
  const styles = opts.styles ?? Array(seats).fill("greedy");
  const first = opts.firstSeed ?? 1;
  const runs = Array.from({ length: games }, (_, g) => playGame(pack, seats, g + first, skills(g + first), styles, config, opts.odds));
  const wins = Array(seats).fill(0);
  const byOrder = Array(seats).fill(0);
  let leaderHeld = 0;
  let leaderSamples = 0;
  for (const r of runs) {
    if (r.winner === null) continue;
    wins[r.winner]++;
    byOrder[(r.winner - r.firstSeat + seats) % seats]++;
    const mid = Math.max(2, Math.floor(r.rounds / 2));
    if (r.leaderAt[mid] !== undefined) { leaderSamples++; if (r.leaderAt[mid] === r.winner) leaderHeld++; }
  }
  const sum = (k: string) => runs.reduce((x, r) => x + (r.counts[k] ?? 0), 0) / games;
  const winnerMoney = runs.filter((r) => r.winner !== null).map((r) => r.finalMoney[r.winner!]);
  const allMoney = runs.flatMap((r) => r.finalMoney);
  return {
    rounds: { p50: q(runs.map((r) => r.rounds), 0.5), p90: q(runs.map((r) => r.rounds), 0.9), max: Math.max(...runs.map((r) => r.rounds)) },
    capHit: runs.filter((r) => r.reason === "rounds").length / games,
    draws: runs.filter((r) => r.winner === null).length / games,
    answersPerSeat: mean(runs.flatMap((r) => r.answers)),
    deadTurnShare: mean(runs.map((r) => r.deadTurns / Math.max(1, r.turns))),
    brokeShare: mean(runs.map((r) => r.brokeLandings / Math.max(1, r.leagueLandings))),
    winShare: wins.map((w) => w / games),
    winByTurnOrder: byOrder.map((w) => w / games),
    midLeaderWins: leaderHeld / Math.max(1, leaderSamples),
    money: { winnerP50: q(winnerMoney, 0.5), allP50: q(allMoney, 0.5), negativeShare: allMoney.filter((m) => m < 0).length / allMoney.length },
    perGame: Object.fromEntries(["buy", "clause", "setMade", "setBroken", "rent", "rentMoney", "finale", "duel", "redCard", "double", "jailed", "bail", "broke", "trialWon", "trialLost", "trophy"].map((k) => [k, +sum(k).toFixed(2)])),
  };
}
