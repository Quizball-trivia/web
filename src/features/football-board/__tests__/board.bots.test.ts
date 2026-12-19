import { describe, expect, it } from "vitest";
import { inventedBoardPack } from "@/features/playground/fixtures/football-board";
import { BOT_SKILL_CAP, botDecide, botMove, botThinkMs, MEDIAN_ODDS, rightChance, tableSkill, traitsOf, type BotPersona, type CardOdds } from "../board.bots";
import { createGame, indexPack, lengthConfig, STANDARD_RULES, type BoardPack, type BoardState, type Challenge, type GameLength } from "../board.rules";
import { suite } from "../board.sim";

/** Seeded uniform stream (the online table's bots get theirs from the stored state). */
const lcg = (seed: number) => { let a = seed >>> 0; return () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; }; };

/**
 * An invented online deal: the fixture's leagues and footballers, and placeholder four-option cards in the online
 * table's mix (20 easy, 20 medium, 8 hard; 32 easy scouting), with people's hit rates spread around the bank's priors.
 */
const PRIOR = { easy: 0.702, medium: 0.537, hard: 0.42 } as const;
function onlinePack(): { pack: BoardPack; odds: CardOdds } {
  const base = inventedBoardPack();
  const odds: Record<string, number> = {};
  const r = lcg(99);
  const card = (id: string, level: keyof typeof PRIOR, n: number): Challenge => {
    odds[id] = Math.min(0.95, Math.max(0.15, PRIOR[level] + (r() - 0.5) * 0.2));
    return { id, kind: "choice", prompt: { en: `Invented card ${id}` }, options: ["A", "B", "C", "D"].map((o) => ({ en: `${o}${n}` })), answer: n % 4 };
  };
  const levels = [...Array(20).fill("easy"), ...Array(20).fill("medium"), ...Array(8).fill("hard")] as Array<keyof typeof PRIOR>;
  return {
    pack: { ...base, challenges: levels.map((l, i) => card(`c${i + 1}`, l, i)), scouting: Array.from({ length: 32 }, (_, i) => card(`s${i + 1}`, "easy", i)) },
    odds,
  };
}

const { pack, odds } = onlinePack();
const idx = indexPack(pack);
const NOW = 1_000_000;

function onCard(card: string, seats = 4): BoardState {
  const s = createGame(pack, Array.from({ length: seats }, (_, i) => `P${i}`), 3, NOW, { ...STANDARD_RULES, ...lengthConfig(seats, "normal") });
  return { ...s, turn: 0, first: 0, opensAt: NOW, deadline: NOW + s.config.answerMs, phase: { k: "challenge", card, reason: "square", rival: null, all: false, answers: Array(seats).fill(null) } };
}

describe("bot answers", () => {
  it("a bot is right more often on easier cards, and an average person's skill gives people's own rate", () => {
    expect(rightChance(MEDIAN_ODDS, 0.7)).toBeCloseTo(0.7, 5);
    expect(rightChance(0.65, 0.75)).toBeGreaterThan(rightChance(0.65, 0.55));
    expect(rightChance(0.65, 0.55)).toBeGreaterThan(rightChance(0.65, 0.35));
    expect(rightChance(1, 0.2)).toBe(1);
    const easy = Object.keys(odds).find((id) => odds[id] > 0.75)!;
    const hard = Object.keys(odds).find((id) => odds[id] < 0.4)!;
    const rate = (card: string) => {
      const random = lcg(5);
      let right = 0;
      for (let i = 0; i < 4000; i++) right += botDecide(onCard(card), idx, 0, { skill: 0.6, seed: 1 }, random, "smart", odds)!.right ? 1 : 0;
      return right / 4000;
    };
    const [onEasy, onHard] = [rate(easy), rate(hard)];
    expect(onEasy).toBeCloseTo(rightChance(0.6, odds[easy]), 1);
    expect(onHard).toBeCloseTo(rightChance(0.6, odds[hard]), 1);
    expect(onEasy - onHard).toBeGreaterThan(0.25);
  });

  it("the same bot, state and stream decide the same move and time (a replayed plan is the same plan)", () => {
    const persona = { skill: 0.55, seed: 4242 };
    const once = () => { const random = lcg(77); const d = botDecide(onCard("c3"), idx, 0, persona, random, "smart", odds)!; return { d, ms: botThinkMs(d, persona, random) }; };
    expect(once()).toEqual(once());
  });

  it("a wrong year is off by varied amounts either side, never one fixed tell; a right one is within a year", () => {
    const year = { id: "y", kind: "year", prompt: { en: "Invented year?" }, answer: 1950 } as const;
    const p = { ...pack, challenges: [...pack.challenges, year] };
    const i = indexPack(p);
    const s = { ...onCard("c1"), phase: { ...(onCard("c1").phase as Extract<BoardState["phase"], { k: "challenge" }>), card: "y" } };
    const random = lcg(11);
    const misses = new Set<number>();
    for (let n = 0; n < 2000; n++) {
      const d = botDecide(s, i, 0, { skill: 0.5, seed: n }, random, "smart")!;
      const given = d.move.k === "answer" && d.move.answer.kind === "year" ? d.move.answer.value - 1950 : NaN;
      if (d.right) expect(Math.abs(given)).toBeLessThanOrEqual(1);
      else { expect(Math.abs(given)).toBeGreaterThanOrEqual(2); misses.add(given); }
    }
    expect([...misses].some((x) => x < 0) && [...misses].some((x) => x > 0)).toBe(true);
    expect(misses.size).toBeGreaterThanOrEqual(10);
  });

  it("right answers come sooner than wrong ones, and hard cards take longer", () => {
    const random = lcg(3);
    const median = (right: boolean, o: number) => {
      const xs = Array.from({ length: 1500 }, () => botThinkMs({ move: { k: "answer", answer: { kind: "index", value: 0 } }, right, odds: o }, { skill: 0.6 }, random)).sort((a, b) => a - b);
      return xs[750];
    };
    expect(median(false, 0.55)).toBeGreaterThan(median(true, 0.55) * 1.4);
    expect(median(true, 0.4)).toBeGreaterThan(median(true, 0.75));
  });
});

describe("bot personalities", () => {
  const seeds = Array.from({ length: 400 }, (_, i) => i * 7919 + 13);
  it("traits differ from bot to bot and stay fixed per bot", () => {
    const traits = seeds.map((seed) => traitsOf({ skill: 0.5, seed }));
    for (const k of ["aggression", "caution", "nerve"] as const) {
      const xs = traits.map((t) => t[k]);
      expect(Math.min(...xs)).toBeLessThan(0.1);
      expect(Math.max(...xs)).toBeGreaterThan(0.9);
    }
    expect(traitsOf({ skill: 0.5, seed: 77 })).toEqual(traitsOf({ skill: 0.2, seed: 77 }));
    const paces = traits.map((t) => t.pace);
    expect(Math.min(...paces)).toBeGreaterThanOrEqual(0.75);
    expect(Math.max(...paces)).toBeLessThanOrEqual(1.35);
  });

  it("rival choice: a plain bot always picks the leader; persona bots mostly do, but not all of them always", () => {
    const base = onCard("c1");
    const s: BoardState = { ...base, phase: { k: "pick", why: "duel" }, seats: base.seats.map((x, i) => ({ ...x, points: [5, 30, 10, 20][i] })) };
    const random = lcg(8);
    for (let n = 0; n < 50; n++) expect(botMove(s, idx, 0, 0.6, random, "smart")).toEqual({ k: "pick", seat: 1 });
    const picks = seeds.map((seed) => (botMove(s, idx, 0, { skill: 0.6, seed }, random, "smart") as { seat: number }).seat);
    const leader = picks.filter((x) => x === 1).length / picks.length;
    expect(leader).toBeGreaterThan(0.5);
    expect(leader).toBeLessThan(0.9);
    expect(new Set(picks)).toEqual(new Set([1, 2, 3]));
  });

  it("doubling: only a bot sure of the card's kind doubles; bolder ones more often", () => {
    const s: BoardState = { ...onCard("c1"), phase: { k: "stake", card: "c1" } };
    const random = lcg(21);
    const share = (skill: number, pick: (seed: number) => boolean) => {
      const chosen = seeds.filter(pick);
      return chosen.filter((seed) => (botMove(s, idx, 0, { skill, seed }, random, "smart") as { double: boolean }).double).length / chosen.length;
    };
    const bold = (seed: number) => traitsOf({ skill: 0, seed }).nerve > 0.7;
    const timid = (seed: number) => traitsOf({ skill: 0, seed }).nerve < 0.3;
    expect(share(0.4, () => true)).toBe(0);
    expect(share(0.7, () => true)).toBeGreaterThan(0.8);
    expect(share(0.55, bold)).toBeGreaterThan(share(0.55, timid) + 0.4);
  });

  it("signing: a bot's read of a footballer is off by less the sharper it is, and stays the same all game", () => {
    const base = onCard("c1");
    const league = pack.players[0].league;
    const offers = pack.players.filter((p) => p.league === league).slice(0, 3).map((p) => ({ playerId: p.id, price: 10 }));
    const s: BoardState = { ...base, phase: { k: "buy", square: 1, offers, note: "list" } };
    const best = offers.reduce((a, b) => (idx.players.get(a.playerId)!.points >= idx.players.get(b.playerId)!.points ? a : b)).playerId;
    const hit = (skill: number) => seeds.filter((seed) => (botMove(s, idx, 0, { skill, seed }, Math.random, "smart") as { playerId: string }).playerId === best).length / seeds.length;
    expect(botMove(s, idx, 0, 0.6, Math.random, "smart")).toEqual({ k: "buy", playerId: best });
    expect(hit(0.8)).toBeGreaterThan(hit(0.3));
    expect(hit(0.3)).toBeLessThan(1);
    expect(botMove(s, idx, 0, { skill: 0.4, seed: 5 }, lcg(1), "smart")).toEqual(botMove(s, idx, 0, { skill: 0.4, seed: 5 }, lcg(2), "smart"));
  });

  it("jail: careful bots pay more often than bold ones", () => {
    const base = onCard("c1");
    const s: BoardState = { ...base, phase: { k: "jail" }, seats: base.seats.map((x) => ({ ...x, money: 400, jail: 1 })) };
    const random = lcg(4);
    const pays = (pick: (c: number) => boolean) => {
      const chosen = seeds.filter((seed) => pick(traitsOf({ skill: 0, seed }).caution));
      return chosen.filter((seed) => (botMove(s, idx, 0, { skill: 0.55, seed }, random, "smart") as { choice: string }).choice === "pay").length / chosen.length;
    };
    expect(pays((c) => c > 0.7)).toBeGreaterThan(pays((c) => c < 0.3) + 0.15);
  });
});

/**
 * Who wins an online table: an "average person" at seat 0 against three computer seats. The average person is the same
 * bot logic (smart style, a random personality) at an average person's skill (MEDIAN_ODDS: as often right as people
 * are on each card). The roster's base_skill is drawn like the roster generator draws it (bands 0.05–0.90).
 */
const BANDS: Array<[number, number, number]> = [[20, 0.05, 0.25], [30, 0.25, 0.45], [30, 0.45, 0.6], [15, 0.6, 0.75], [5, 0.75, 0.9]];
function rosterBaseSkill(r: () => number): number {
  let roll = r() * 100;
  for (const [w, lo, hi] of BANDS) { if (roll < w) return lo + r() * (hi - lo); roll -= w; }
  return 0.5;
}
function personWinRate(games: number, bots: (r: () => number) => number): number {
  let wins = 0;
  let played = 0;
  for (const length of ["quick", "normal"] as GameLength[]) {
    const r = lcg(length === "quick" ? 1 : 2);
    const result = suite(pack, {
      seats: 4, games: games / 2, odds, styles: Array(4).fill("smart"), firstSeed: 1000,
      config: { ...STANDARD_RULES, ...lengthConfig(4, length) },
      skills: (): BotPersona[] => [{ skill: MEDIAN_ODDS, seed: Math.floor(r() * 2 ** 31) }, ...[1, 2, 3].map(() => ({ skill: bots(r), seed: Math.floor(r() * 2 ** 31) }))],
    });
    wins += result.winShare[0] * (games / 2);
    played += games / 2;
  }
  return wins / played;
}

describe("an average person's share of wins at a table of three bots", () => {
  it("bots drawn from the roster at the chosen cap leave the average person about a fair share", () => {
    const rate = personWinRate(Number(process.env.BOT_SIM_GAMES ?? 400), (r) => tableSkill({ baseSkill: rosterBaseSkill(r), consistency: 0.35 + r() * 0.5 }, r));
    expect(rate).toBeGreaterThan(0.18);
    expect(rate).toBeLessThan(0.32);
  }, 300_000);

  it.skipIf(!process.env.BOT_SIM)("prints the win-rate table (BOT_SIM=1)", () => {
    const games = Number(process.env.BOT_SIM_GAMES ?? 2000);
    const rows: string[] = [];
    const list = (name: string, fallback: number[]) => (process.env[name] ? process.env[name]!.split(",").map(Number) : fallback);
    for (const strength of list("BOT_SIM_FIXED", [0.4, 0.45, 0.5, MEDIAN_ODDS, 0.58, 0.62, 0.66, 0.7])) rows.push(`fixed ${strength}: ${personWinRate(games, () => strength).toFixed(3)}`);
    for (const cap of list("BOT_SIM_CAPS", [0.5, 0.54, 0.58, 0.6, 0.62, 0.66, 0.7, 0.8])) {
      rows.push(`roster cap ${cap}: ${personWinRate(games, (r) => tableSkill({ baseSkill: rosterBaseSkill(r), consistency: 0.35 + r() * 0.5 }, r, cap)).toFixed(3)}`);
    }
    // Whom an average person meets first: the bots within 0.08 of the roster's middle.
    rows.push(`as seated: ${personWinRate(games, (r) => tableSkill({ baseSkill: 0.35 + r() * 0.16, consistency: 0.35 + r() * 0.5 }, r)).toFixed(3)}`);
    process.stdout.write(`BOT_SIM games=${games} chosen cap=${BOT_SKILL_CAP}\n${rows.join("\n")}\n`);
    expect(rows.length).toBeGreaterThan(0);
  }, 3_600_000);
});
