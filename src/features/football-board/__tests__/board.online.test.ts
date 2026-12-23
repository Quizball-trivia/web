import { describe, expect, it } from "vitest";
import { inventedBoardPack } from "@/features/playground/fixtures/football-board";
import { botMove } from "../board.bots";
import { act, BoardError, canAct as canActOf, createGame, EARLY_GRACE_MS, indexPack, leave, LIST_SPARE_GUESSES, PARTY_RULES, rankSeats, rebase, STANDARD_RULES, tick, type BoardState, type Challenge } from "../board.rules";

const pack = inventedBoardPack();
const idx = indexPack(pack);
const NOW = 1_000_000;
const listCard = [...idx.cards.values()].find((c): c is Extract<Challenge, { kind: "list" }> => c.kind === "list")!;

function game(seats = 3): BoardState {
  const s = createGame(pack, Array.from({ length: seats }, (_, i) => `P${i}`), 7, NOW, STANDARD_RULES);
  return { ...s, turn: 0, first: 0 };
}
/** Seat 0 must answer a list card on its own (a card only it answers). */
function onList(): BoardState {
  const s = game();
  return {
    ...s, opensAt: NOW, deadline: NOW + s.config.listMs,
    phase: { k: "challenge", card: listCard.id, reason: "square", rival: null, all: false, answers: [null, null, null], lists: s.seats.map(() => ({ hits: [], tried: [], right: [] })) },
  };
}
const err = (fn: () => unknown) => { try { fn(); } catch (e) { return e instanceof BoardError ? e.message : String(e); } return null; };

describe("online rules: action windows", () => {
  it("every new wait opens a new window; a move from an older one is refused", () => {
    const s = game();
    const rolled = act(s, idx, 0, { k: "roll", window: s.window }, NOW);
    expect(rolled.window).toBeGreaterThan(s.window);
    expect(err(() => act(rolled, idx, rolled.turn, { k: "roll", window: s.window }, NOW))).toBe("stale_action");
  });

  it("a move without a window (the local game, the clock) is still accepted", () => {
    expect(act(game(), idx, 0, { k: "roll" }, NOW).dice).not.toBeNull();
  });
});

describe("online rules: the answer clock starts after the cards on screen", () => {
  it("opensAt moves with the presentation time, deadline − opensAt is the answer window", () => {
    // Roll until a question opens: its clock starts after the die and the walk.
    for (let rng = 0; rng < 500; rng++) {
      const s = act({ ...game(), rng }, idx, 0, { k: "roll" }, NOW);
      if (s.phase.k !== "challenge" && s.phase.k !== "scout") continue;
      expect(s.opensAt).toBeGreaterThan(NOW);
      const card = idx.cards.get(s.phase.card)!;
      expect(s.deadline - s.opensAt).toBe(card.kind === "list" ? s.config.listMs : s.config.answerMs);
      // Answering during the animation is refused; from the clock start (minus a small grace) it counts.
      expect(err(() => act(s, idx, 0, { k: "answer", answer: { kind: "timeout" } }, s.opensAt - EARLY_GRACE_MS - 1))).toBe("too_early");
      return;
    }
    throw new Error("no roll opened a question");
  });

  it("an outage gives the open phase the same window again, without the screen time", () => {
    const s = onList();
    const later = NOW + 600_000;
    const r = rebase(s, later);
    expect(r.opensAt).toBe(later);
    expect(r.deadline - r.opensAt).toBe(s.deadline - s.opensAt);
  });
});

describe("online rules: list cards are guessed one name at a time", () => {
  it("judges each guess on the server and keeps the seat's own progress", () => {
    let s = onList();
    s = act(s, idx, 0, { k: "guess", text: listCard.accepted[0][0] }, NOW);
    s = act(s, idx, 0, { k: "guess", text: "nobody at all" }, NOW);
    const mine = s.phase.k === "challenge" ? s.phase.lists![0] : null;
    expect(mine?.right).toEqual([true, false]);
    expect(mine?.hits).toEqual([0]);
    expect(err(() => act(s, idx, 0, { k: "guess", text: listCard.accepted[0][0].toUpperCase() }, NOW))).toBe("already_tried");
    expect(err(() => act(s, idx, 0, { k: "guess", text: "  " }, NOW))).toBe("empty_guess");
  });

  it("another name of an entry already found is refused, not charged", () => {
    const s = act(onList(), idx, 0, { k: "guess", text: listCard.accepted[0][0] }, NOW);
    expect(err(() => act(s, idx, 0, { k: "guess", text: listCard.accepted[0][1] }, NOW))).toBe("already_tried");
  });

  it("reads names with the reader it was given: a forgiven name settles like an exact one, an unclear one costs nothing", () => {
    const reading = indexPack(pack, (_card, text) => (text === "unclear" ? "several" : text.startsWith("near ") ? Number(text.slice(5)) : null));
    let s = onList();
    expect(err(() => act(s, reading, 0, { k: "guess", text: "unclear" }, NOW))).toBe("ambiguous_guess");
    s = act(s, reading, 0, { k: "guess", text: "nobody" }, NOW);
    for (let i = 0; i < listCard.need; i++) s = act(s, reading, 0, { k: "guess", text: `near ${i}` }, NOW);
    const e = s.events.findLast((x) => x.k === "challenge");
    expect(e?.k === "challenge" && e.right).toBe(true);
  });

  it("enough right names settle the card as right", () => {
    let s = onList();
    for (let i = 0; i < listCard.need; i++) s = act(s, idx, 0, { k: "guess", text: listCard.accepted[i][0] }, NOW);
    const e = s.events.findLast((x) => x.k === "challenge");
    expect(e?.k === "challenge" && e.right).toBe(true);
  });

  it("too many wrong guesses end the seat's answer as wrong", () => {
    let s = onList();
    for (let i = 0; i < listCard.need + LIST_SPARE_GUESSES; i++) s = act(s, idx, 0, { k: "guess", text: `wrong ${i}` }, NOW);
    const e = s.events.findLast((x) => x.k === "challenge");
    expect(e?.k === "challenge" && e.right).toBe(false);
  });

  it("a whole list sent at once is refused (the accepted names never reach a screen)", () => {
    expect(err(() => act(onList(), idx, 0, { k: "answer", answer: { kind: "list", values: listCard.accepted.map((a) => a[0]) } }, NOW))).toBe("use_guess");
  });

  it("the clock still settles a half-found list as wrong", () => {
    let s = act(onList(), idx, 0, { k: "guess", text: listCard.accepted[0][0] }, NOW);
    s = tick(s, idx, s.deadline);
    const e = s.events.findLast((x) => x.k === "challenge");
    expect(e?.k === "challenge" && e.right).toBe(false);
  });

  it("bots guess one name at a time, and a skilled bot finds the list", () => {
    let s = onList();
    let r = 1;
    const random = () => { r = (r * 16807) % 2147483647; return r / 2147483647; };
    for (let i = 0; i < 20 && s.phase.k === "challenge"; i++) {
      const move = botMove(s, idx, 0, 1, random);
      expect(move?.k).toBe("guess");
      s = act(s, idx, 0, move!, NOW);
    }
    const e = s.events.findLast((x) => x.k === "challenge");
    expect(e?.k === "challenge" && e.right).toBe(true);
  });
});

describe("the player view (what the server sends, what the local game draws)", () => {
  it("never carries secrets, and the screen rebuilt from it agrees on who may act", async () => {
    const { buildView, fromView } = await import("../board.view");
    const { simulateStates } = await import("./sim-states");
    for (const s of simulateStates(pack, 4, 11)) {
      for (let seat = 0; seat < 4; seat++) {
        const view = buildView(s, pack, idx, seat, "en");
        const json = JSON.stringify(view);
        for (const key of ['"accepted"', '"rng"', '"deck"', '"scoutDeck"', '"answers"', '"lists"', '"answer":']) expect(json, key).not.toContain(key);
        const open = view.phase.k === "challenge" || view.phase.k === "scout" ? view.phase.card : null;
        if (open) expect(view.cards[open].solution).toBeUndefined();
        // A solution travels only with its own reveal: at most one card, and only in the pause that shows it.
        const solved = Object.values(view.cards).filter((c) => c.solution !== undefined);
        if (view.phase.k !== "show") expect(solved).toHaveLength(0);
        else expect(solved.length).toBeLessThanOrEqual(1);
        const seen = fromView(view, s.seats.map((x) => x.name), seat, "en");
        expect(canActOf(seen.state, seat)).toBe(canActOf(s, seat));
      }
    }
  });
});

describe("a duel whose rival leaves", () => {
  it("settles at its deadline when the roller had already answered (never stuck)", async () => {
    const { leave } = await import("../board.rules");
    const card = [...idx.cards.values()].find((c) => c.kind === "choice")!;
    let s: BoardState = { ...game(3), opensAt: NOW, deadline: NOW + 20_000, phase: { k: "challenge", card: card.id, reason: "square", rival: 1, all: false, answers: [null, null, null] } };
    s = act(s, idx, 0, { k: "answer", answer: { kind: "index", value: 0 } }, NOW);
    s = leave(s, 1, NOW + 1);
    const settled = tick(s, idx, s.deadline);
    expect(settled.phase.k).not.toBe("challenge");
    expect(settled.events.some((e) => e.k === "challenge")).toBe(true);
  });
});

describe("missed turns", () => {
  it("a turn whose roll and question both time out counts as one missed turn", () => {
    let s = game(3);
    const seat = s.turn;
    // Let every clock run out (nobody acts) and stop when the seat has been dropped.
    let missedTurns = 0;
    let lastTurnSeen = -1;
    for (let i = 0; i < 400 && !s.seats[seat].left; i++) {
      if (s.turn === seat && s.phase.k === "roll" && lastTurnSeen !== s.round) { missedTurns += 1; lastTurnSeen = s.round; }
      s = tick(s, idx, s.deadline);
    }
    expect(s.seats[seat].left).toBe(true);
    expect(missedTurns).toBe(3);
  });
});

describe("a duel keeps its stakes when the rival leaves", () => {
  it("a right answer already sent earns the duel's money, never solo trophy points", async () => {
    const { leave } = await import("../board.rules");
    const card = [...idx.cards.values()].find((c): c is Extract<Challenge, { kind: "choice" }> => c.kind === "choice")!;
    let s: BoardState = { ...game(3), opensAt: NOW, deadline: NOW + 20_000, phase: { k: "challenge", card: card.id, reason: "square", rival: 1, all: false, answers: [null, null, null] } };
    const pointsBefore = s.seats[0].points;
    s = act(s, idx, 0, { k: "answer", answer: { kind: "index", value: card.answer } }, NOW);
    s = leave(s, 1, NOW + 1);
    s = tick(s, idx, s.deadline);
    const e = s.events.findLast((x) => x.k === "challenge");
    expect(e?.k === "challenge" && e.rival?.seat).toBe(1);
    expect(s.seats[0].points).toBe(pointsBefore);
  });
});

describe("a bonus roll is not a new turn", () => {
  it("timing out an extra roll (Lucky break: roll again) does not add a missed turn", () => {
    const s0 = game(3);
    const seat = s0.turn;
    const s: BoardState = { ...s0, seats: s0.seats.map((x, i) => (i === seat ? { ...x, idle: 1 } : x)), phase: { k: "roll", extra: true }, opensAt: NOW, deadline: NOW + 1 };
    const after = tick(s, idx, NOW + 2);
    expect(after.seats[seat].idle).toBe(1);
  });
});

describe("online rules: review fixes", () => {
  const choiceCard = [...idx.cards.values()].find((c): c is Extract<Challenge, { kind: "choice" }> => c.kind === "choice")!;
  /** A card every seat answers, opened on seat 0's turn. */
  function onAllSeats(): BoardState {
    const s = game();
    return { ...s, opensAt: NOW, deadline: NOW + s.config.answerMs, phase: { k: "challenge", card: choiceCard.id, reason: "square", rival: null, all: true, answers: [null, null, null] } };
  }

  it("an answer that does not fit the open card is refused; a wrong option still counts", () => {
    const s = onAllSeats();
    expect(err(() => act(s, idx, 1, { k: "answer", answer: { kind: "index", value: 9 } }, NOW))).toBe("bad_answer");
    expect(err(() => act(s, idx, 1, { k: "answer", answer: { kind: "year", value: 1999 } }, NOW))).toBe("bad_answer");
    expect(err(() => act(s, idx, 1, { k: "answer", answer: { kind: "list", values: [] } }, NOW))).toBe("bad_answer");
    const wrong = (choiceCard.answer + 1) % choiceCard.options.length;
    const r = act(s, idx, 1, { k: "answer", answer: { kind: "index", value: wrong } }, NOW);
    expect(r.phase.k === "challenge" && r.phase.answers[1]).toEqual({ kind: "index", value: wrong });
  });

  it("answering someone else's card resets the missed-turn count", () => {
    const s = onAllSeats();
    s.seats[1].idle = 2;
    expect(act(s, idx, 1, { k: "answer", answer: { kind: "index", value: 0 } }, NOW).seats[1].idle).toBe(0);
  });

  it("a seat that left never shares first place with one still playing", () => {
    const s = game(2);
    const gone = leave(s, 1, NOW);
    expect(gone.phase).toMatchObject({ k: "over", winner: 0, reason: "alone" });
    expect(rankSeats(gone)[0]).toBe(0);
  });

  it("a release clause on a leaver's footballer is taken off the offers", () => {
    const s = createGame(pack, ["P0", "P1", "P2"], 7, NOW, PARTY_RULES);
    const player = pack.players[0];
    const offers = [{ playerId: player.id, price: 100, from: 2 }, { playerId: pack.players[1].id, price: 50 }];
    const buying: BoardState = { ...s, turn: 0, first: 0, opensAt: NOW, deadline: NOW + 10_000, phase: { k: "buy", square: 1, offers, note: "market" } };
    buying.seats[2].owned = [player.id];
    const r = leave(buying, 2, NOW);
    expect(r.phase.k === "buy" && r.phase.offers).toEqual([offers[1]]);
    expect(err(() => act(r, idx, 0, { k: "buy", playerId: player.id }, NOW))).toBe("not_on_offer");
  });
});
