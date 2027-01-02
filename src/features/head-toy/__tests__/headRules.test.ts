import { describe, expect, it } from "vitest";
import { LEVELS, newBot, paceOn, think, type Bot } from "../headBot";
import { BALL, goalHeight, headAt, headSize, newMatch, PITCH, STEP_MS, stepMatch, STILL, WIDTH, winnerOf, type Input, type Match, type MatchEvent } from "../headRules";

const dice = (seed: number) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
function play(match: Match, left: Bot | null, right: Bot | null, check?: (match: Match, events: MatchEvent[]) => void, limitMs = 200_000): Match {
  for (let t = 0; t < limitMs && match.phase !== "over"; t += STEP_MS) {
    const events = stepMatch(match, { left: left ? think(left, match, STEP_MS) : STILL, right: right ? think(right, match, STEP_MS) : STILL });
    check?.(match, events);
  }
  return match;
}
const duel = (a: number, b: number, seed: number, check?: (match: Match, events: MatchEvent[]) => void) =>
  play(newMatch({ lengthMs: 40_000, seed, width: seed % 3 ? WIDTH.wide : WIDTH.tall, pace: { left: LEVELS[a]!.pace, right: LEVELS[b]!.pace } }), newBot("left", LEVELS[a]!, dice(seed)), newBot("right", LEVELS[b]!, dice(seed + 7)), check);
const until = (match: Match, inputs: { left?: Partial<Input>; right?: Partial<Input> }, done: (events: MatchEvent[]) => boolean, limit = 4000) => {
  for (let i = 0; i < limit; i += 1) if (done(stepMatch(match, { left: { ...STILL, ...inputs.left }, right: { ...STILL, ...inputs.right } }))) return true;
  return false;
};
const playing = (seed = 3) => { const match = newMatch({ lengthMs: 60_000, seed }); until(match, {}, (e) => e.some(({ type }) => type === "start")); return match; };

describe("head football", () => {
  it("keeps the ball and the players on the pitch, whatever they do", () => {
    for (let seed = 1; seed <= 40; seed += 1) {
      const random = dice(seed), match = newMatch({ lengthMs: 30_000, seed, width: seed % 2 ? WIDTH.wide : WIDTH.tall });
      let keys: Input[] = [STILL, STILL];
      for (let i = 0; i < 60_000 / STEP_MS && match.phase !== "over"; i += 1) {
        if (i % 9 === 0) keys = [0, 1].map(() => ({ left: random() < 0.4, right: random() < 0.5, jump: random() < 0.4, kick: random() < 0.4 }));
        stepMatch(match, { left: keys[0]!, right: keys[1]! });
        const { ball, players } = match;
        const fine = ball.x >= BALL - 0.5 && ball.x <= match.width - BALL + 0.5 && ball.y >= BALL - 0.01 && ball.y <= PITCH.ceiling && [players.left, players.right].every(({ x, y }) => y >= 0 && x > 0 && x < match.width);
        if (!fine) throw new Error(`seed ${seed}, step ${i}: ${JSON.stringify(match)}`);
      }
    }
  });
  it("always ends, with a winner", () => {
    for (let seed = 1; seed <= 60; seed += 1) {
      // The two weakest against each other most often: they are the ones who could go on for ever.
      const match = seed <= 30 ? duel(0, 0, seed) : duel(seed % 4, (seed * 3) % 4, seed);
      expect(match.phase).toBe("over");
      expect(winnerOf(match)).not.toBeNull();
      expect(match.score.left + match.score.right).toBe(match.goals.length);
    }
  });
  it("lets a beginner win the first round, and makes the final hard but not hopeless", () => {
    // Runs after the ball where it was 350 ms ago, kicks when it is near, jumps now and then.
    const beginner = (random: () => number) => {
      const seen: Array<{ x: number; y: number }> = [];
      let keys = STILL;
      return (match: Match): Input => {
        seen.push({ x: match.ball.x, y: match.ball.y });
        if (match.steps % 12) return keys;
        const ball = seen[Math.max(0, seen.length - 43)]!, me = match.players.left.x, near = Math.abs(ball.x - me) < 2.2;
        keys = { left: ball.x - 1 < me - 0.3, right: ball.x - 1 > me + 0.3, jump: random() < (near && (ball.y > 2 || ball.x < me) ? 0.5 : 0.05), kick: near && ball.x > me && random() < 0.6 };
        return keys;
      };
    };
    const wins = (round: number, width: number, still = false) => {
      let won = 0;
      for (let seed = 1; seed <= 100; seed += 1) {
        const level = LEVELS[round]!, match = newMatch({ lengthMs: 40_000, seed: seed * 31, width, pace: { right: paceOn(level, width) } }), rival = newBot("right", level, dice(seed + 9)), me = beginner(dice(seed));
        while (match.phase !== "over") stepMatch(match, { left: still ? STILL : me(match), right: think(rival, match, STEP_MS) });
        if (winnerOf(match) === "left") won += 1;
      }
      return won;
    };
    for (const width of [WIDTH.wide, WIDTH.tall]) {
      const [first, , , last] = [0, 1, 2, 3].map((round) => wins(round, width));
      expect(first).toBeGreaterThan(68);
      expect(last).toBeGreaterThan(18); expect(last).toBeLessThan(60);
      expect(first! - last!).toBeGreaterThan(25);
      // Doing nothing is no way to the cup.
      expect(wins(3, width, true)).toBeLessThan(25);
    }
  }, 20_000);
  it("plays the same match twice from the same seed", () => {
    const a = duel(2, 3, 99), b = duel(2, 3, 99);
    expect(a).toEqual(b);
  });
  it("counts a goal only for a ball wholly over the line and under the bar", () => {
    const match = playing();
    Object.assign(match.ball, { x: PITCH.goalDepth, y: 1, vx: 0, vy: 0 });
    stepMatch(match, { left: STILL, right: STILL });
    expect(match.phase).toBe("play");
    Object.assign(match.ball, { x: PITCH.goalDepth - BALL - 0.05, y: 1, vx: -1, vy: 0 });
    expect(stepMatch(match, { left: STILL, right: STILL })).toContainEqual({ type: "goal", side: "right" });
    expect(match.score).toEqual({ left: 0, right: 1 });
    const high = playing();
    // Out of the way: off a head it could still go in.
    high.players.left.x = 11;
    Object.assign(high.ball, { x: 0.6, y: PITCH.goalHeight + 1.4, vx: 0, vy: 0 });
    for (let i = 0; i < 240; i += 1) { stepMatch(high, { left: STILL, right: STILL }); if (high.ball.x < PITCH.goalDepth) expect(high.phase).toBe("play"); }
  });
  it("kicks forward, and only what is in front of the boot", () => {
    for (const side of ["left", "right"] as const) {
      const match = playing(), way = side === "left" ? 1 : -1, me = match.players[side];
      me.x = 8; match.players[side === "left" ? "right" : "left"].x = side === "left" ? 14 : 2;
      Object.assign(match.ball, { x: 8 + way * 1.5, y: BALL, vx: 0, vy: 0 });
      expect(until(match, { [side]: { kick: true } }, (e) => e.some(({ type }) => type === "kick"), 40)).toBe(true);
      expect(match.ball.vx * way).toBeGreaterThan(9);
      expect(match.ball.vy).toBeGreaterThan(3);
      const back = playing();
      back.players[side].x = 8; back.players[side === "left" ? "right" : "left"].x = side === "left" ? 14 : 2;
      Object.assign(back.ball, { x: 8 - way * 1.6, y: BALL, vx: 0, vy: 0 });
      expect(until(back, { [side]: { kick: true } }, (e) => e.some(({ type }) => type === "kick"), 40)).toBe(false);
    }
  });
  it("heads a ball up that falls on the head", () => {
    const match = playing(), head = headAt(match.players.left);
    Object.assign(match.ball, { x: head.x + 0.2, y: head.y + 2.4, vx: 0, vy: -4 });
    expect(until(match, {}, (e) => e.some((one) => one.type === "header" && one.side === "left"), 120)).toBe(true);
    expect(match.ball.vy).toBeGreaterThan(2);
    expect(match.players.left.headers).toBe(1);
  });
  it("gives each thing its effect", () => {
    const take = (kind: "tea" | "simit" | "slipper" | "melon") => {
      const match = playing(), head = headAt(match.players.left);
      Object.assign(match.ball, { x: 8, y: 7, vx: 0, vy: 0 });
      match.item = { id: 1, kind, x: head.x, y: head.y + 0.5, left: 5000 };
      expect(stepMatch(match, { left: STILL, right: STILL })).toContainEqual({ type: "item", side: "left", kind });
      expect(match.item).toBeNull();
      return match;
    };
    expect(take("tea").players.left.tea).toBeGreaterThan(0);
    expect(headSize(take("simit").players.left)).toBeGreaterThan(1.3);
    expect(take("melon").ball.melon).toBeGreaterThan(0);
    const hit = take("slipper");
    expect(until(hit, {}, (e) => e.some((one) => one.type === "slipper" && one.side === "right"), 80)).toBe(true);
    const before = hit.players.right.x;
    for (let i = 0; i < 60; i += 1) stepMatch(hit, { left: STILL, right: { ...STILL, left: true } });
    expect(Math.abs(hit.players.right.x - before)).toBeLessThan(0.3);
  });
  it("goes on to a golden goal at a draw, with goals that grow", () => {
    const match = playing();
    match.clock = 5;
    const events: MatchEvent[] = [];
    for (let i = 0; i < 3; i += 1) events.push(...stepMatch(match, { left: STILL, right: STILL }));
    expect(events).toContainEqual({ type: "golden" });
    expect(match.phase).toBe("play");
    const small = goalHeight(match);
    match.clock = -20_000;
    expect(goalHeight(match)).toBeGreaterThan(small * 1.4);
    Object.assign(match.ball, { x: match.width - 0.5, y: 1, vx: 0, vy: 0 });
    stepMatch(match, { left: STILL, right: STILL });
    expect(until(match, {}, (e) => e.some(({ type }) => type === "over"))).toBe(true);
    expect(winnerOf(match)).toBe("left");
  });
  it("ends even when nobody moves, or both only defend", () => {
    for (const width of [WIDTH.wide, WIDTH.tall]) for (let seed = 1; seed <= 12; seed += 1) for (const hold of [{}, { home: true }]) {
      const match = newMatch({ lengthMs: 5000, seed, width }), home = "home" in hold;
      for (let t = 0; t < 120_000 && match.phase !== "over"; t += STEP_MS) stepMatch(match, { left: { ...STILL, left: home }, right: { ...STILL, right: home } });
      expect(match.phase).toBe("over");
      expect(winnerOf(match)).not.toBeNull();
    }
  });
  it("plays on after an equalizer with the last kick", () => {
    const match = playing();
    match.score.left = 1; match.clock = STEP_MS / 2;
    Object.assign(match.ball, { x: 0.6, y: 1, vx: 0, vy: 0 });
    stepMatch(match, { left: STILL, right: STILL });
    expect(match.score).toEqual({ left: 1, right: 1 });
    expect(until(match, {}, (e) => e.some(({ type }) => type === "golden"), 400)).toBe(true);
    expect(match.phase).toBe("ready");
    expect(match.golden).toBe(true);
  });
  it("favours no side when both do the same", () => {
    for (const width of [WIDTH.wide, WIDTH.tall]) for (const kick of [false, true]) {
      let left = 0;
      for (let seed = 1; seed <= 200; seed += 1) {
        const match = newMatch({ lengthMs: 60_000, seed: seed * 7919, width });
        for (let i = 0; i < 12_000 && match.goals.length === 0; i += 1) stepMatch(match, { left: { ...STILL, right: true, kick }, right: { ...STILL, left: true, kick } });
        if (match.goals[0]?.side === "left") left += 1;
      }
      expect(left).toBeGreaterThan(70); expect(left).toBeLessThan(130);
    }
  });
  it("lets no head press the ball through the roof of a goal", () => {
    for (const side of ["left", "right"] as const) for (let fall = 4; fall <= 14; fall += 1) for (let at = 0.5; at < 1.4; at += 0.1) {
      const match = playing(), me = match.players[side], mirrored = (x: number) => (side === "left" ? x : match.width - x);
      Object.assign(me, { x: mirrored(1), y: PITCH.goalHeight + 1.6, vy: -fall, simit: 5000 });
      match.players[side === "left" ? "right" : "left"].x = match.width / 2;
      Object.assign(match.ball, { x: mirrored(at), y: PITCH.goalHeight + 0.9, vx: 0, vy: 0 });
      for (let i = 0; i < 60; i += 1) { stepMatch(match, { left: STILL, right: STILL }); expect(match.phase).toBe("play"); }
    }
  });
  it("shows the wind before it carries the ball away", () => {
    for (let seed = 1; seed <= 20; seed += 1) {
      const match = playing(seed);
      Object.assign(match, { golden: true, clock: -29_990 });
      match.players.left.x = 2; match.players.right.x = match.width - 2;
      let wind = -1, goal = -1;
      for (let i = 0; i < 9000 && goal < 0; i += 1) for (const { type } of stepMatch(match, { left: STILL, right: STILL })) { if (type === "wind" && wind < 0) wind = match.played; if (type === "goal") goal = match.played; }
      expect(goal).toBeGreaterThan(0);
      if (wind > 0) expect(goal - wind).toBeGreaterThan(1000);
    }
  });
  it("frees a ball trapped between two who both push and kick", () => {
    for (const width of [WIDTH.wide, WIDTH.tall]) for (const swapped of [false, true]) for (const seed of [2728, 190, 2577, ...Array.from({ length: 25 }, (_, i) => i * 101 + 1)]) {
      const match = newMatch({ lengthMs: 60_000, seed, width });
      if (swapped) { const { left, right } = match.players; [left.x, right.x] = [width / 2 + 1, width / 2 - 1]; Object.assign(match.ball, { x: width / 2, y: 1, vx: 0 }); }
      let at = { x: 0, y: 0 }, since = 0, longest = 0;
      for (let i = 0; i < 9000 && match.phase !== "over"; i += 1) {
        stepMatch(match, { left: { ...STILL, right: match.players.left.x < match.players.right.x, left: match.players.left.x >= match.players.right.x, kick: true }, right: { ...STILL, left: match.players.left.x < match.players.right.x, right: match.players.left.x >= match.players.right.x, kick: true } });
        if (match.phase !== "play" || Math.hypot(match.ball.x - at.x, match.ball.y - at.y) > 1.5) { at = { x: match.ball.x, y: match.ball.y }; since = i; }
        longest = Math.max(longest, i - since);
      }
      // A few bounces on top of both heads may come first; it once stayed there for 82 seconds.
      expect(longest * STEP_MS).toBeLessThan(8000);
    }
  }, 20_000);
  it("leaves a player alone who juggles the ball by themselves", () => {
    const match = playing(), me = match.players.left;
    match.players.right.x = match.width - 1;
    Object.assign(match.ball, { x: me.x, y: 5, vx: 0, vy: 0 });
    for (let i = 0; i < 900 && match.phase === "play"; i += 1) { match.ball.x = me.x; match.ball.vx = 0; stepMatch(match, { left: STILL, right: STILL }); expect(Math.abs(me.vx)).toBeLessThan(1); }
    expect(me.headers).toBeGreaterThan(2);
  });
  it("frees a ball that lies still", () => {
    const match = playing();
    match.players.left.x = 3; match.players.right.x = 13;
    Object.assign(match.ball, { x: 8, y: BALL, vx: 0, vy: 0 });
    expect(until(match, {}, () => match.ball.y > 1.5, 600)).toBe(true);
  });
});
