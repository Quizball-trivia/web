import { describe, expect, it } from "vitest";
import { createStageCue } from "@/features/stage/stageCue";
import { d501Cues } from "@/features/darts501/d501.cues";
import type { D501View, Dart } from "@/features/darts501/d501.view";
import { tenableCues } from "@/features/tenable/tenable.cues";
import type { TenableView } from "@/features/tenable/tenable.view";
import { nameChainCues } from "@/features/name-chain/nameChain.cues";
import type { NameChainView } from "@/features/name-chain/nameChain.view";
import { raceCues } from "@/features/football-race/race.cues";
import type { FootballRaceServerView } from "@/features/football-race/race.server";
import { sharedPlayerCues } from "@/features/shared-player/sharedPlayer.cues";
import type { SharedPlayerView } from "@/features/shared-player/sharedPlayer.view";
import { duelRankedStage } from "@/features/online-kit/duelRanked.cues";
import type { DuelRankedView } from "@/features/online-kit/duelRanked";
import { draftCues } from "@/features/draft/draft.cues";
import type { DraftRoomView } from "@/features/draft/draft.room";
import { ROOM_STAGE_MAX_SEATS, roomCue, scoreLine, soleWinner, stageOrder } from "../RoomStage";

/** A stage cue and what it was told, as "kind:seat" in the stage's own seat numbers. */
function recorder(order: number[]) {
  const cue = createStageCue(() => 0);
  const said: string[] = [];
  cue.subscribe((e) => { if (e.kind !== "board") said.push(`${e.kind}:${e.seat ?? "-"}`); });
  return { cue, said, room: roomCue(cue, order, order[0] ?? null), take: () => said.splice(0) };
}

describe("a room's seats on the stage", () => {
  it("puts the viewer first and the others in seat order", () => {
    expect(stageOrder([2, 0, 1], 1)).toEqual([1, 0, 2]);
    expect(stageOrder([1, 0], 0)).toEqual([0, 1]);
    expect(stageOrder([1, 0], null)).toEqual([0, 1]);
    expect(stageOrder([1, 0], 5)).toEqual([0, 1]);
  });

  it("speaks to the stage in its own seat numbers and ignores a seat it does not know", () => {
    const { room, take, cue } = recorder([1, 0, 2]);
    room.onCorrect(1);
    room.onMiss(0);
    room.onScore(2);
    room.onCorrect(7);
    room.onTurn(0);
    expect(take()).toEqual(["correct:0", "miss:1", "score:2", "turn:1"]);
    room.onTurn(7);
    expect(cue.active).toBeNull();
    room.onWin(null);
    room.onWin(2);
    expect(take()).toEqual(["turn:-", "draw:-", "win:2"]);
  });

  it("writes the scoreboard with the viewer's number first", () => {
    expect(scoreLine([{ seat: 0, value: 361 }, { seat: 1, value: 501 }], 1)).toBe("501 – 361");
    expect(scoreLine([{ seat: 0, value: 3 }, { seat: 1, value: 5 }, { seat: 2, value: 1 }], 2)).toBe("1 – 3 – 5");
  });

  it("names a winner only when first place is not shared", () => {
    expect(soleWinner([{ seat: 0, place: 2 }, { seat: 1, place: 1 }])).toBe(1);
    expect(soleWinner([{ seat: 0, place: 1 }, { seat: 1, place: 1 }])).toBeNull();
    expect(soleWinner(null)).toBeNull();
  });
});

const dart = (id: number, by: number, verdict: Dart["verdict"], stat: number | null): Dart => ({ id, by, text: "x", name: "x", stat, verdict, before: 501, after: 501 });
const d501 = (over: Partial<D501View>): D501View => ({
  phase: "turn", leg: 0, legs: 3, format: "duel", turnMs: 20_000, maxDarts: 10, current: { title: "t", unit: "goals", asOf: null },
  seats: [0, 1].map((seat) => ({ seat, status: "in" as const, remaining: 501, dartsUsed: 0, legsWon: 0, leftTotal: 0 })),
  turn: 0, epoch: 1, attempt: 0, mySeat: 0, darts: [], last: null, finishing: [], legEnd: null, final: false, standings: null, deadline: null, ...over,
});

describe("Darts 501 on the stage", () => {
  it("walks on at the count-in, and not when a match is rejoined mid-leg", () => {
    const a = recorder([0, 1]);
    d501Cues(null, d501({ phase: "intro", turn: null }), a.room);
    expect(a.take()).toEqual(["intro:-"]);
    const b = recorder([0, 1]);
    d501Cues(null, d501({ last: dart(4, 1, "score", 150) }), b.room);
    expect(b.take()).toEqual(["turn:0"]);
  });

  it("plays each new dart once: a hop, a strike for a big one or a checkout, a groan for a bust or a miss", () => {
    const { room, take } = recorder([0, 1]);
    let view = d501({});
    const log: Dart[] = [];
    /** The next view: `thrown` joins the leg's log, a free answer only shows as `last`. */
    const step = (over: Partial<D501View>, thrown?: Dart, free?: Dart) => {
      if (thrown) log.push(thrown);
      const next = d501({ darts: [...log], last: free ?? thrown ?? view.last, ...over });
      d501Cues(view, next, room);
      view = next;
      return take();
    };
    d501Cues(null, view, room);
    take();
    expect(step({ turn: 1 }, dart(1, 0, "score", 60))).toEqual(["correct:0", "turn:1"]);
    expect(step({ turn: 0 }, dart(2, 1, "score", 140))).toEqual(["score:1", "turn:0"]);
    expect(step({ turn: 0 })).toEqual([]);
    // A free answer throws nothing, and the dart after it carries the same id: it still plays.
    expect(step({ turn: 0 }, undefined, dart(3, 0, "repeat", null))).toEqual([]);
    expect(step({ turn: 1 }, dart(3, 0, "bust", 190))).toEqual(["miss:0", "turn:1"]);
    expect(step({ phase: "legEnd", turn: null, legEnd: { winner: 1, reason: "checkout" } }, dart(4, 1, "checkout", 40))).toEqual(["score:1", "celebrate:1", "turn:-"]);
    log.length = 0;
    expect(step({ leg: 1, last: null, turn: 1 })).toEqual(["reset:-", "turn:1"]);
  });

  it("gives the match to the one seat in first place, and nobody on a shared first", () => {
    const won = recorder([1, 0]);
    d501Cues(d501({ phase: "legEnd" }), d501({ phase: "over", turn: null, standings: [{ seat: 1, points: 2, roundWins: 2, place: 1 }, { seat: 0, points: 0, roundWins: 0, place: 2 }] }), won.room);
    expect(won.take()).toEqual(["win:0"]);
    const tied = recorder([0, 1]);
    d501Cues(d501({ phase: "legEnd" }), d501({ phase: "over", turn: null, standings: [{ seat: 1, points: 1, roundWins: 1, place: 1 }, { seat: 0, points: 1, roundWins: 1, place: 1 }] }), tied.room);
    expect(tied.take()).toEqual(["draw:-"]);
  });
});

describe("Tenable and Name Chain on the stage", () => {
  const tenable = (over: Partial<TenableView>): TenableView => ({
    phase: "turn", list: 0, lists: 3, format: "duel", turnMs: 20_000, current: { title: "t", asOf: null }, slots: [], turn: 0, epoch: 1, attempt: 0, maxLives: 3,
    seats: [0, 1].map((seat) => ({ seat, status: "in" as const, lives: 3, score: 0, found: 0 })), mySeat: 0, last: null, listEnd: null, listPoints: null, final: false, standings: null, deadline: null, ...over,
  });
  it("hops for a right answer, strikes for the top of the list, groans for a wrong one, and says nothing for a free one", () => {
    const { room, take } = recorder([0, 1]);
    const base = tenable({});
    const say = (kind: NonNullable<TenableView["last"]>["kind"], rank: number | null, attempt: number) => { tenableCues(base, tenable({ last: { epoch: 1, attempt, seat: 1, kind, text: "x", rank }, turn: 1 }), room); return take(); };
    expect(say("right", 4, 1)).toEqual(["correct:1", "turn:1"]);
    expect(say("right", 1, 2)).toEqual(["score:1"]);
    expect(say("wrong", null, 3)).toEqual(["miss:1"]);
    expect(say("repeat", null, 4)).toEqual([]);
  });

  const chain = (over: Partial<NameChainView>): NameChainView => ({
    phase: "turn", round: 0, maxRounds: 5, pointsToWin: 3, format: "duel", turnMs: 15_000, letter: "A", turn: 0, epoch: 1, attempt: 0, chain: [],
    seats: [0, 1].map((seat) => ({ seat, status: "in" as const, alive: true, score: 0, answers: 0 })), mySeat: 0, last: null, ended: null, roundWinner: null, could: [], final: false, standings: null, deadline: null, ...over,
  });
  it("hops for a name that keeps the chain, groans for the seat that breaks it, and celebrates the round", () => {
    const { room, take } = recorder([0, 1]);
    const base = chain({});
    nameChainCues(base, chain({ last: { epoch: 1, attempt: 0, seat: 0, kind: "ok", text: "x", name: "x", starts: [] }, turn: 1 }), room);
    expect(take()).toEqual(["correct:0", "turn:1"]);
    // A party: one seat drops out, then the next, with no gap between them.
    const firstOut = chain({ ended: { seat: 1, reason: "time" }, turn: 1 });
    nameChainCues(base, firstOut, room);
    expect(take()).toEqual(["miss:1"]);
    nameChainCues(firstOut, firstOut, room);
    expect(take()).toEqual([]);
    nameChainCues(firstOut, chain({ phase: "roundEnd", turn: null, ended: { seat: 0, reason: "pass" }, roundWinner: 1 }), room);
    expect(take()).toEqual(["miss:0", "celebrate:1", "turn:-"]);
  });
});

describe("Horserace and Played for Both on the stage", () => {
  it("follows the draft's shuffled order: the seat choosing steps forward", () => {
    const { room, cue } = recorder([0, 1]);
    const view = { phase: "draft", cancelled: false, target: 10, tournament: { id: "t", label: "T" }, draft: { order: [1, 0], turn: 0, picks: [], auto: [] }, seats: [0, 1].map((seat) => ({ seat, status: "in", nation: null, position: 0, picked: false, quit: false })), winners: null } as unknown as FootballRaceServerView;
    raceCues(null, view, room);
    expect(cue.active).toBe(1);
  });

  const shared = (over: Partial<SharedPlayerView>): SharedPlayerView => ({
    phase: "race", round: 1, totalRounds: 5, format: "duel", pointsToWin: 3, clubs: null, crests: [], seats: [0, 1].map((seat) => ({ seat, status: "in" as const, answered: false, score: 0 })),
    mySeat: 0, myAttempt: 0, myLockedUntil: null, myHit: null, myLast: null, reveal: null, results: [], standings: null, deadline: null, ...over,
  });
  const result = (winners: number[]) => ({ round: 1, clubs: null as never, winners, answers: [], gains: [], examples: [], total: 0 });
  it("hops for each solver once, even when the second answer goes straight to the reveal", () => {
    const { room, take } = recorder([0, 1]);
    const racing = shared({});
    const oneIn = shared({ phase: "settle", seats: [{ seat: 0, status: "in", answered: true, score: 0 }, { seat: 1, status: "in", answered: false, score: 0 }] });
    sharedPlayerCues(racing, oneIn, room);
    expect(take()).toEqual(["correct:0"]);
    sharedPlayerCues(oneIn, shared({ phase: "reveal", reveal: result([0, 1]) }), room);
    expect(take()).toEqual(["correct:1"]);
  });

  it("strikes for a lone winner and groans all round when nobody had it", () => {
    const { room, take } = recorder([0, 1]);
    sharedPlayerCues(shared({}), shared({ phase: "reveal", reveal: result([1]) }), room);
    expect(take()).toEqual(["score:1"]);
    sharedPlayerCues(shared({}), shared({ phase: "reveal", reveal: result([]) }), room);
    expect(take()).toEqual(["miss:0", "miss:1"]);
  });
});

describe("a ranked duel on the stage", () => {
  const duel = (over: Partial<DuelRankedView & { turn: number }>): DuelRankedView => ({ phase: "turn", scores: [0, 0], seatStatus: ["in", "in"], over: false, standings: null, deadline: null, ...over });
  const stage = duelRankedStage<DuelRankedView>((prev, next, cue) => { if (next.phase === "boom" && prev.phase !== "boom") cue.onMiss(1); });

  it("walks on at 0–0, and not into a match already under way", () => {
    const fresh = recorder([1, 0]);
    stage.cues(null, duel({ turn: 0 } as never), fresh.room);
    expect(fresh.take()).toEqual(["intro:-", "turn:1"]);
    expect(fresh.cue.board).toBe("0 – 0");
    const late = recorder([1, 0]);
    stage.cues(null, duel({ scores: [2, 1] }), late.room);
    expect(late.take()).toEqual([]);
    // The viewer's score first: they sit in seat 1.
    expect(late.cue.board).toBe("1 – 2");
  });

  it("strikes for the seat that takes the points, hops when both do, and plays the game's own moments first", () => {
    const { room, take } = recorder([0, 1]);
    stage.cues(duel({}), duel({ scores: [3, 0] }), room);
    expect(take()).toEqual(["score:0"]);
    stage.cues(duel({}), duel({ scores: [1, 1] }), room);
    expect(take()).toEqual(["correct:0", "correct:1"]);
    stage.cues(duel({}), duel({ phase: "boom", scores: [2, 0] }), room);
    expect(take()).toEqual(["miss:1", "score:0"]);
  });

  it("gives the match to the one seat in first place", () => {
    const { room, take, cue } = recorder([0, 1]);
    stage.cues(duel({ scores: [5, 2] }), duel({ scores: [5, 2], over: true, phase: "over", standings: [{ seat: 0, points: 5, place: 1 }, { seat: 1, points: 2, place: 2 }] }), room);
    expect(take()).toEqual(["win:0"]);
    expect(cue.board).toBeNull();
  });
});

describe("Football Draft rooms on the stage", () => {
  const player = {} as never;
  const draft = (over: Partial<DraftRoomView>) => ({ phase: "picking", activeSeat: 0, taken: [], picks: [[null, null], [null, null]], winner: null, ...over }) as unknown as DraftRoomView;
  it("hops for every signing, read from the squads, and follows who is picking", () => {
    const { room, take } = recorder([0, 1]);
    draftCues(null, draft({}), room);
    expect(take()).toEqual(["intro:-", "turn:0"]);
    const first = draft({ picks: [[player, null], [null, null]], activeSeat: 1 });
    draftCues(draft({}), first, room);
    expect(take()).toEqual(["correct:0", "turn:1"]);
    // The round's last signing: the round has moved on and its own list is empty again.
    draftCues(first, draft({ picks: [[player, null], [player, null]], taken: [], activeSeat: 0 }), room);
    expect(take()).toEqual(["correct:1", "turn:0"]);
  });

  it("leaves the winner to the result's own reveal", () => {
    const { room, take } = recorder([0, 1]);
    draftCues(draft({ activeSeat: 1 }), draft({ phase: "over", activeSeat: null, winner: 1 }), room);
    expect(take()).toEqual([]);
  });
});

it("keeps a full Codenames room on stage with the eighth player as viewer", () => {
  expect(ROOM_STAGE_MAX_SEATS).toBeGreaterThanOrEqual(8);
  const seats = stageOrder([0, 1, 2, 3, 4, 5, 6, 7], 7);
  expect(seats).toEqual([7, 0, 1, 2, 3, 4, 5, 6]);
  const { room, said } = recorder(seats);
  room.onCorrect(6);
  expect(said).toEqual(["correct:7"]);
});
