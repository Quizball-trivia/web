import { describe, expect, it } from "vitest";
import { inventedBoardPack } from "@/features/playground/fixtures/football-board";
import { boardCopy } from "../board.copy";
import { describeEvent } from "../board.text";
import { act, BOARD, BoardError, canAct, clauseOffer, createGame, indexPack, JAIL, PARTY_RULES, STANDARD_RULES, tick, type BoardState } from "../board.rules";

const pack = inventedBoardPack();
const idx = indexPack(pack);
const NOW = 1_000_000;
const C = { ...createGame(pack, ["a", "b"], 1, NOW, PARTY_RULES).config };

/** A party game where seat 0 opens and everyone has the same money (the late-seat bonus is tested on its own). */
function game(seats = 3): BoardState {
  const s = createGame(pack, Array.from({ length: seats }, (_, i) => `P${i}`), 7, NOW, PARTY_RULES);
  return { ...s, turn: 0, first: 0, seats: s.seats.map((x) => ({ ...x, money: C.startMoney })) };
}
const right = (card: string) => ({ k: "answer" as const, answer: { kind: "index" as const, value: (idx.cards.get(card) as { answer: number }).answer } });
const wrong = (card: string) => ({ k: "answer" as const, answer: { kind: "index" as const, value: ((idx.cards.get(card) as { answer: number }).answer + 1) % 4 } });
const own = (s: BoardState, seat: number, ids: string[], extra: Partial<BoardState["seats"][number]> = {}) => {
  s.seats[seat] = { ...s.seats[seat], owned: ids, points: ids.reduce((sum, id) => sum + idx.players.get(id)!.points, 0), ...extra };
  for (const id of ids) s.stock[idx.players.get(id)!.league] = s.stock[idx.players.get(id)!.league].filter((x) => x !== id);
};
/** Rolls for the seat on turn until the die takes it to `square` (the RNG lives in the state, so try seeds). */
function rollTo(s: BoardState, square: number): BoardState {
  for (let rng = 0; rng < 5000; rng++) {
    const next = act({ ...s, rng, phase: { k: "roll", extra: false } }, idx, s.turn, { k: "roll" }, NOW);
    if (next.seats[s.turn].pos === square || (next.events.some((e) => e.k === "roll" && e.to === square))) return next;
  }
  throw new Error("no roll reaches the square");
}

describe("party rules", () => {
  it("lets every seat answer a challenge card; the roller also scores trophy points", () => {
    let s: BoardState = { ...game(), phase: { k: "challenge", card: "c1", reason: "square", rival: null, all: true, answers: [null, null, null] } };
    expect([0, 1, 2].map((i) => canAct(s, i))).toEqual([true, true, true]);
    s = act(s, idx, 1, right("c1"), NOW);
    expect(canAct(s, 1)).toBe(false);
    s = act(s, idx, 2, wrong("c1"), NOW);
    s = act(s, idx, 0, right("c1"), NOW);
    expect(s.seats.map((x) => x.money)).toEqual([C.startMoney + C.challengeWin, C.startMoney + C.othersWin, C.startMoney]);
    expect(s.seats[0]).toMatchObject({ extra: C.challengePoints, points: C.challengePoints });
    const e = s.events.findLast((x) => x.k === "challenge")!;
    expect(e.k === "challenge" && e.others).toEqual([{ seat: 1, right: true, money: C.othersWin }, { seat: 2, right: false, money: 0 }]);
  });

  it("settles a card everyone answers on the clock, counting silence as wrong", () => {
    let s: BoardState = { ...game(), phase: { k: "challenge", card: "c1", reason: "square", rival: null, all: true, answers: [null, null, null] }, deadline: NOW + 10 };
    s = act(s, idx, 2, right("c1"), NOW);
    s = tick(s, idx, NOW + 11);
    expect(s.seats.map((x) => x.money)).toEqual([C.startMoney - C.challengeLoss, C.startMoney, C.startMoney + C.othersWin]);
  });

  it("plays a doubled card for twice the money and points", () => {
    let s: BoardState = { ...game(2), phase: { k: "stake", card: "c2" } };
    s = act(s, idx, 0, { k: "stake", double: true }, NOW);
    expect(s.phase.k === "challenge" && s.phase.double).toBe(true);
    s = act(s, idx, 1, wrong("c2"), NOW);
    s = act(s, idx, 0, right("c2"), NOW);
    expect(s.seats[0]).toMatchObject({ money: C.startMoney + 2 * C.challengeWin, points: 2 * C.challengePoints });
  });

  it("doubles the trophy points of a right answer in the final", () => {
    let s: BoardState = { ...game(2), finale: true, phase: { k: "challenge", card: "c2", reason: "square", rival: null, all: true, answers: [null, null] } };
    s = act(s, idx, 1, wrong("c2"), NOW);
    s = act(s, idx, 0, right("c2"), NOW);
    expect(s.seats[0].points).toBe(C.challengePoints * C.finaleMult);
    expect(s.seats[0].money).toBe(C.startMoney + C.challengeWin);
  });

  it("sends the picked rival to Suspended with a red card", () => {
    let s: BoardState = { ...game(), phase: { k: "pick", why: "redCard" } };
    expect(() => act(s, idx, 0, { k: "pick", seat: 0 }, NOW)).toThrow();
    s = act(s, idx, 0, { k: "pick", seat: 2 }, NOW);
    expect(s.seats[2]).toMatchObject({ pos: JAIL, jail: s.config.jailTurns });
    expect(s.events.at(-1)).toMatchObject({ k: "pick", why: "redCard", seat: 0, target: 2 });
  });

  it("starts a head-to-head with the picked rival on a multiple-choice card", () => {
    let s: BoardState = { ...game(), phase: { k: "pick", why: "duel" } };
    s = act(s, idx, 0, { k: "pick", seat: 2 }, NOW);
    expect(s.phase.k === "challenge" && s.phase.rival).toBe(2);
    expect(s.phase.k === "challenge" && idx.cards.get(s.phase.card)!.kind).toBe("choice");
    expect(canAct(s, 1)).toBe(false);
  });

  it("offers a release clause only on a rival who is ahead, and moves the points", () => {
    const base = game();
    own(base, 1, ["ENG-0"]);
    own(base, 2, ["ENG-1"]);
    const price = 10 * C.pricePerPoint * (1 + C.clausePremium);
    expect(clauseOffer(base, idx, "ENG", 0)).toEqual([{ playerId: "ENG-0", price, from: 1 }]);
    expect(clauseOffer(base, idx, "ENG", 1)).toEqual([]);
    let s: BoardState = { ...base, phase: { k: "buy", square: 1, offers: clauseOffer(base, idx, "ENG", 0), note: "list" } };
    s = act(s, idx, 0, { k: "buy", playerId: "ENG-0" }, NOW);
    expect(s.seats[0]).toMatchObject({ owned: ["ENG-0"], points: 10, money: C.startMoney - price });
    expect(s.seats[1]).toMatchObject({ owned: [], points: 0, money: C.startMoney + 10 * C.pricePerPoint });
  });

  it("keeps a trophy already won when its points are bought away", () => {
    const base = game();
    own(base, 1, ["LEG-0"], { trophies: 1 });
    base.seats[0].money = 1000;
    let s: BoardState = { ...base, phase: { k: "buy", square: 17, offers: clauseOffer(base, idx, "LEG", 0), note: "list" } };
    s = act(s, idx, 0, { k: "buy", playerId: "LEG-0" }, NOW);
    expect(s.seats[1]).toMatchObject({ points: 0, trophies: 1 });
  });

  it("completes a league set with the second footballer: bonus points and a set event", () => {
    const base = game();
    own(base, 0, ["ENG-0"]);
    let s: BoardState = { ...base, phase: { k: "buy", square: 1, offers: [{ playerId: "ENG-3", price: 7 * C.pricePerPoint }], note: "list" } };
    s = act(s, idx, 0, { k: "buy", playerId: "ENG-3" }, NOW);
    expect(s.seats[0].points).toBe(10 + 7 + C.setBonus);
    expect(s.events.at(-1)).toMatchObject({ k: "set", seat: 0, league: "ENG", complete: true });
  });

  it("breaks a rival's set with the release clause, taking the set bonus away", () => {
    const base = game();
    own(base, 1, ["ENG-0", "ENG-1"]);
    base.seats[1].points += C.setBonus;
    let s: BoardState = { ...base, phase: { k: "buy", square: 1, offers: clauseOffer(base, idx, "ENG", 0), note: "list" } };
    s = act(s, idx, 0, { k: "buy", playerId: "ENG-0" }, NOW);
    expect(s.seats[1].points).toBe(9);
    expect(s.events.some((e) => e.k === "set" && e.seat === 1 && !e.complete)).toBe(true);
  });

  it("charges image rights per footballer a rival owns in the league, doubled for a full set", () => {
    const base = game();
    own(base, 1, ["ENG-0", "ENG-1"]);
    own(base, 2, []);
    const s = rollTo(base, 1);
    const rent = C.imageRights * 2 * 2;
    expect(s.events.find((e) => e.k === "rent")).toMatchObject({ seat: 0, to: 1, league: "ENG", money: rent });
    expect(s.seats[0].money).toBe(C.startMoney - rent);
    expect(s.seats[1].money).toBe(C.startMoney + rent);
  });

  it("gives a broke seat a youth-trial question; right signs the cheapest footballer for free", () => {
    const base = game();
    base.seats[0].money = 0;
    let s = rollTo(base, 1);
    expect(s.phase).toMatchObject({ k: "scout", trial: true });
    const card = (s.phase as { card: string }).card;
    s = act(s, idx, 0, right(card), s.opensAt);
    const signed = s.seats[0].owned;
    expect(signed).toHaveLength(1);
    expect(idx.players.get(signed[0])!.points).toBe(Math.min(...base.stock.ENG.map((id) => idx.players.get(id)!.points)));
    expect(s.seats[0].money).toBe(0);
  });

  it("finishes the round after a treble so everyone gets the same turns", () => {
    const base = game();
    own(base, 0, ["LEG-0", "LEG-1", "LEG-2"], { trophies: 2, pos: 19 });
    let s = rollTo(base, (19 + 1) % 20);
    expect(s.lastRound).toBe(true);
    expect(s.phase.k).not.toBe("over");
    for (let t = 1; t < 200 && s.phase.k !== "over"; t++) s = tick(s, idx, NOW + t * 60_000);
    expect(s.phase).toMatchObject({ k: "over", winner: 0, reason: "treble" });
    expect(s.events.some((e) => e.k === "roll" && e.seat === 2)).toBe(true);
  });

  it("opens the season window after a turn that passes New season", () => {
    const base = game();
    base.seats[0].pos = 19;
    let s = rollTo(base, 2);
    expect(s.seats[0].window).toBe(true);
    for (let t = 1; t < 20 && !(s.phase.k === "buy" && s.phase.note === "season"); t++) {
      if (s.phase.k === "challenge" || s.phase.k === "stake") s = act(s, idx, 0, s.phase.k === "stake" ? { k: "stake", double: false } : wrong(s.phase.card), NOW);
      for (const seat of [1, 2]) if (s.phase.k === "challenge" && canAct(s, seat)) s = act(s, idx, seat, wrong((s.phase as { card: string }).card), NOW);
      if (s.phase.k === "show") s = tick(s, idx, s.deadline);
    }
    expect(s.phase).toMatchObject({ k: "buy", note: "season" });
    expect(s.turn).toBe(0);
    const offer = (s.phase as { offers: Array<{ playerId: string; price: number }> }).offers[0];
    expect(offer.price).toBe(idx.players.get(offer.playerId)!.points * C.pricePerPoint);
    s = act(s, idx, 0, { k: "buy", playerId: null }, NOW);
    expect(s.turn).toBe(1);
  });

  it("gives later seats a little more start money", () => {
    const s = createGame(pack, ["a", "b", "c"], 3, NOW, PARTY_RULES);
    const order = (i: number) => (i - s.first + 3) % 3;
    for (let i = 0; i < 3; i++) expect(s.seats[i].money).toBe(C.startMoney + order(i) * C.lateSeatBonus);
  });
});

describe("round 1 review fixes", () => {
  it("hands out every trophy the points allow in one lap, and the treble finishes the round", () => {
    const base = game();
    own(base, 0, ["LEG-0", "LEG-1", "LEG-2", "ENG-0", "ESP-0"], { pos: 19 });
    expect(base.seats[0].points).toBeGreaterThanOrEqual(C.targets[2]);
    const s = rollTo(base, 2);
    expect(s.events.find((e) => e.k === "lap")).toMatchObject({ gained: 3, trophies: 3 });
    expect(s.lastRound).toBe(true);
  });

  it("never takes rent below zero: the owner gets what the payer has", () => {
    const base = game();
    own(base, 1, ["ENG-0", "ENG-1"]);
    base.seats[0].money = 30;
    const s = rollTo(base, 1);
    expect(s.seats[0].money).toBe(0);
    expect(s.seats[1].money).toBe(C.startMoney + 30);
    expect(s.events.find((e) => e.k === "rent")).toMatchObject({ money: 30 });
  });

  it("records the points of a right answer on the event and never drops below zero on a wrong one", () => {
    let s: BoardState = { ...game(2), phase: { k: "challenge", card: "c1", reason: "square", rival: null, all: true, answers: [null, null] } };
    s = act(s, idx, 1, wrong("c1"), NOW);
    s = act(s, idx, 0, right("c1"), NOW);
    expect(s.events.findLast((e) => e.k === "challenge")).toMatchObject({ right: true, points: C.challengePoints });
    let t: BoardState = { ...game(2), phase: { k: "challenge", card: "c1", reason: "square", rival: null, all: true, answers: [null, null] } };
    t.seats[0].money = 10;
    t = act(t, idx, 1, wrong("c1"), NOW);
    t = act(t, idx, 0, wrong("c1"), NOW);
    expect(t.seats[0].money).toBe(0);
    expect(t.events.findLast((e) => e.k === "challenge")).toMatchObject({ right: false, money: -10 });
  });

  it("names the seats still to play when a treble finishes the round", () => {
    const base = game(4);
    own(base, 1, ["LEG-0", "LEG-1", "LEG-2"], { trophies: 2, pos: 19 });
    base.turn = 1;
    const s = rollTo(base, 2);
    expect(s.events.find((e) => e.k === "lastRound")).toMatchObject({ seat: 1, rest: [2, 3] });
  });

  it("offers an affordable footballer in the season window when the best ones cost too much", () => {
    const pack2 = { ...pack };
    let s = createGame(pack2, ["a", "b"], 1, NOW, PARTY_RULES);
    s = { ...s, turn: 0, first: 0, seats: s.seats.map((x, i) => ({ ...x, money: i === 0 ? 80 : 400, pos: i === 0 ? 19 : 0 })) };
    s = rollTo(s, 1);
    for (let t = 1; t < 30 && !(s.phase.k === "buy" && s.phase.note === "season") && s.turn === 0; t++) {
      if (s.phase.k === "buy") s = act(s, idx, 0, { k: "buy", playerId: null }, NOW);
      else if (s.phase.k === "show") s = tick(s, idx, s.deadline);
      else if (s.phase.k === "challenge" || s.phase.k === "scout") s = act(s, idx, 0, wrong(s.phase.card), NOW), s.phase.k === "challenge" && canAct(s, 1) && (s = act(s, idx, 1, wrong((s.phase as { card: string }).card), NOW));
      else if (s.phase.k === "stake") s = act(s, idx, 0, { k: "stake", double: false }, NOW);
      else break;
    }
    expect(s.phase).toMatchObject({ k: "buy", note: "season" });
    const money = s.seats[0].money;
    expect((s.phase as { offers: Array<{ price: number }> }).offers.some((o) => o.price <= money)).toBe(true);
  });

  it("keeps the four extras out of the standard rules", () => {
    expect(STANDARD_RULES).toMatchObject({ doubleOrNothing: false, rivalCards: false, releaseClause: false, seasonWindow: false, everyoneAnswers: true, leagueSets: true });
    const s0 = createGame(pack, ["a", "b"], 3, NOW, STANDARD_RULES);
    const base = { ...s0, turn: 0, first: 0, drawn: 0 };
    const square = BOARD.findIndex((q) => q.kind === "challenge");
    const s = rollTo(base, square);
    expect(s.phase.k).toBe("challenge");
  });

  it("pays a head-to-head winner exactly what the loser had", () => {
    let s: BoardState = { ...game(), phase: { k: "challenge", card: "c2", reason: "square", rival: 1, all: false, answers: [null, null, null] } };
    s.seats[1].money = 20;
    s = act(s, idx, 1, wrong("c2"), NOW);
    s = act(s, idx, 0, right("c2"), NOW);
    expect(s.seats[0].money).toBe(C.startMoney + 20);
    expect(s.seats[1].money).toBe(0);
  });

  it("ties the answer reveal to the settled question, and a comeback reveals before the roll", () => {
    let s: BoardState = { ...game(2), phase: { k: "challenge", card: "c1", reason: "square", rival: null, all: true, answers: [null, null] } };
    s = act(s, idx, 1, wrong("c1"), NOW);
    s = act(s, idx, 0, right("c1"), NOW);
    const settled = s.events.findLast((e) => e.k === "challenge")!;
    expect(s.phase).toMatchObject({ k: "show", reveal: settled.id });

    let j: BoardState = { ...game(2), phase: { k: "challenge", card: "c1", reason: "jail", rival: null, all: false, answers: [null, null] } };
    j.seats[0].jail = 2;
    j = act(j, idx, 0, right("c1"), NOW);
    expect(j.phase).toMatchObject({ k: "show", then: "roll" });
    j = tick(j, idx, j.deadline);
    expect(j.phase.k).toBe("roll");
    expect(j.turn).toBe(0);
  });

  it("waits for a signing's cards before the next turn", () => {
    const base = game();
    own(base, 0, ["ENG-0"]);
    const s = act({ ...base, phase: { k: "buy", square: 1, offers: [{ playerId: "ENG-3", price: 7 * C.pricePerPoint }], note: "list" } }, idx, 0, { k: "buy", playerId: "ENG-3" }, NOW);
    // Signed! and Full set! play one after another.
    expect(s.deadline).toBeGreaterThanOrEqual(NOW + 2 * C.momentMs);
  });

  it("refuses to double without the money to cover the doubled loss", () => {
    const s: BoardState = { ...game(2), phase: { k: "stake", card: "c2" } };
    s.seats[0].money = 2 * C.challengeLoss - 1;
    expect(() => act(s, idx, 0, { k: "stake", double: true }, NOW)).toThrow(BoardError);
    expect(act(s, idx, 0, { k: "stake", double: false }, NOW).phase.k).toBe("challenge");
  });

  it("keeps the others' rewards in the history line when a broke roller misses", () => {
    let s: BoardState = { ...game(3), phase: { k: "challenge", card: "c1", reason: "square", rival: null, all: true, answers: [null, null, null] } };
    s.seats[0].money = 0;
    s = act(s, idx, 1, right("c1"), NOW);
    s = act(s, idx, 2, right("c1"), NOW);
    s = act(s, idx, 0, wrong("c1"), NOW);
    const e = s.events.findLast((x) => x.k === "challenge")!;
    const text = describeEvent(e, s, idx, 0, boardCopy("en"), "en").text;
    expect(text).toContain("P1");
    expect(text).toContain("P2");
  });
});

