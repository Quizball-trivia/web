/**
 * Head football: two big heads with one boot each, a ball and two goals, seen from the side. Pure rules with a clock of
 * their own (fixed steps), no drawing, no input devices. Lengths are in units: y grows upwards from the grass.
 */
export type Side = "left" | "right";
export const SIDES: readonly Side[] = ["left", "right"];
export const other = (side: Side): Side => (side === "left" ? "right" : "left");

/** How wide the pitch may be: the shorter one, with bigger heads, for a narrow or high view. */
export const WIDTH = { wide: 16, tall: 12.4 } as const;
export const PITCH = { ceiling: 8.5, goalDepth: 1.45, goalHeight: 3.3, roofRise: 0.35, post: 0.1 } as const;
export const HEAD = 0.95;
export const BALL = 0.42;
/** The head's middle above the grass. */
export const NECK = 1.46;
export const STEP_MS = 1000 / 120;
const GRAVITY = 27, BALL_GRAVITY = 15.5, RUN = 6.6, JUMP = 11.2, BALL_TOP = 15.5;
export const KICK_MS = 280;
const KICK_LIVE_MS = 150, KICK_AGAIN_MS = 360;
const HEADER_AGAIN_MS = 190;
const WIND_FROM_MS = 30_000, WIND_MS = 5000, GUST_MS = 2600, LIFT_MS = 1200, WIND_HEIGHT = 4.7;
const LEG = 1.0, HIP = 0.62, BOOT = 0.46;

export type ItemKind = "tea" | "simit" | "slipper" | "melon";
export const ITEMS: readonly ItemKind[] = ["tea", "simit", "slipper", "melon"];
/** How long each works. The slipper flies first, then whoever it hits sees stars. */
export const ITEM_MS: Record<ItemKind, number> = { tea: 6000, simit: 7000, slipper: 1300, melon: 7000 };
export const SLIPPER_FLIGHT_MS = 380;
const ITEM_LIVES_MS = 7000;
const ITEM_REACH = 0.55;

export interface Input { left: boolean; right: boolean; jump: boolean; kick: boolean }
export const STILL: Input = { left: false, right: false, jump: false, kick: false };

export interface Player {
  x: number; /** Under the boot; 0 on the grass. */ y: number; vx: number; vy: number;
  /** Since the last kick began; large when there was none. */
  kickMs: number; kickHit: boolean;
  /** Running faster, a bigger head, seeing stars: what is left of each. */
  tea: number; simit: number; dizzy: number;
  /** A slipper on its way to this player. */
  incoming: number;
  /** 1 for people; computer players of the early rounds are slower. */
  pace: number;
  headers: number; kicks: number;
  /** When the last header was counted: a ball squeezed against a head is one header, not ten. */
  headed: number;
}
export interface Ball { x: number; y: number; vx: number; vy: number; turn: number; /** A watermelon: heavy, hardly bounces. */ melon: number }
export interface Item { id: number; kind: ItemKind; x: number; y: number; left: number }
export type Phase = "ready" | "play" | "goal" | "over";
export interface Match {
  width: number;
  phase: Phase;
  /** What is left of "ready" and "goal". */
  wait: number;
  /** What is left of the match; below zero it runs on as golden goal. */
  clock: number; golden: boolean;
  /** Played time, and when each goal fell in it. */
  played: number; goals: Array<{ side: Side; at: number }>;
  score: Record<Side, number>;
  players: Record<Side, Player>;
  ball: Ball;
  item: Item | null; nextItem: number; lastItem: ItemKind | null;
  /** How long the ball has been lying still, or squeezed between the two; once freed, nobody touches it for a moment. */
  stuck: number; loose: number;
  /** The wind carries the ball: for so long nobody can touch it. */
  gust: number; /** Which way it blows. */ wind: 1 | -1;
  seed: number; steps: number;
}
export type MatchEvent =
  | { type: "start" } | { type: "golden" } | { type: "wind" } | { type: "over" } | { type: "goal"; side: Side } | { type: "post" }
  | { type: "bounce"; speed: number } | { type: "header"; side: Side; speed: number } | { type: "kick"; side: Side } | { type: "swing"; side: Side } | { type: "jump"; side: Side }
  | { type: "item"; side: Side; kind: ItemKind } | { type: "slipper"; side: Side };

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
/** The next number in 0..1; the match carries its own luck, so a test can play the same one twice. */
function luck(match: Match): number {
  match.seed = (match.seed + 0x6d2b79f5) | 0;
  let t = Math.imul(match.seed ^ (match.seed >>> 15), 1 | match.seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export const facing = (side: Side) => (side === "left" ? 1 : -1);
export const headSize = (player: Player) => HEAD * (player.simit > 0 ? 1.42 : 1);
export const headAt = (player: Player) => ({ x: player.x, y: player.y + NECK + (headSize(player) - HEAD) });
/** The leg's swing: 0 hangs down, 1 fully out. */
export const swingOf = (player: Player) => (player.kickMs >= KICK_MS ? 0 : player.kickMs < 90 ? player.kickMs / 90 : 1 - (player.kickMs - 90) / (KICK_MS - 90));
/** Middle of the boot. */
export function bootAt(player: Player, side: Side): { x: number; y: number; angle: number } {
  const angle = -Math.PI / 2 + swingOf(player) * 1.9;
  return { x: player.x + facing(side) * (0.12 + Math.cos(angle) * LEG * 0.95), y: Math.max(player.y + 0.26, player.y + HIP + Math.sin(angle) * LEG * 0.42), angle };
}
/** In golden time the goals grow: no match lasts for ever. */
export const goalHeight = (match: Match) => PITCH.goalHeight * (match.golden ? 1 + Math.min(1.1, Math.max(0, -match.clock) / 30_000) : 1);

const newPlayer = (side: Side, pace: number, width: number): Player => ({ x: side === "left" ? width * 0.26 : width * 0.74, y: 0, vx: 0, vy: 0, kickMs: 9999, kickHit: true, tea: 0, simit: 0, dizzy: 0, incoming: 0, pace, headers: 0, kicks: 0, headed: -9999 });
/** `push`: a little to one side, left as often as right. */
const newBall = (width: number, push: number): Ball => ({ x: width / 2, y: 3.4, vx: push, vy: 0, turn: 0, melon: 0 });

/** Two players who do the same thing do not play the same rally for ever, and none of them is nearer to the ball. */
const serve = (match: Match) => (luck(match) - 0.5) * 2.8;

export function newMatch({ lengthMs, width = WIDTH.wide, seed = Math.floor(Math.random() * 2 ** 31), pace }: { lengthMs: number; width?: number; seed?: number; pace?: Partial<Record<Side, number>> }): Match {
  const match: Match = {
    width, phase: "ready", wait: 1500, clock: lengthMs, golden: false, played: 0, goals: [], score: { left: 0, right: 0 },
    players: { left: newPlayer("left", pace?.left ?? 1, width), right: newPlayer("right", pace?.right ?? 1, width) }, ball: newBall(width, 0),
    item: null, nextItem: 7000, lastItem: null, stuck: 0, loose: 0, gust: 0, wind: 1, seed, steps: 0,
  };
  match.ball.vx = serve(match);
  return match;
}
export const winnerOf = (match: Match): Side | null => (match.score.left === match.score.right ? null : match.score.left > match.score.right ? "left" : "right");

function movePlayer(match: Match, side: Side, input: Input, dt: number, events: MatchEvent[]): void {
  const player = match.players[side];
  const passed = dt * 1000;
  player.kickMs += passed;
  for (const key of ["tea", "simit", "dizzy"] as const) player[key] = Math.max(0, player[key] - passed);
  if (player.incoming > 0) {
    player.incoming -= passed;
    if (player.incoming <= 0) { player.incoming = 0; player.dizzy = ITEM_MS.slipper; player.vy = Math.max(player.vy, 4); events.push({ type: "slipper", side }); }
  }
  const act = player.dizzy > 0 ? STILL : input;
  const speed = RUN * player.pace * (player.tea > 0 ? 1.45 : 1);
  const want = ((act.right ? 1 : 0) - (act.left ? 1 : 0)) * speed;
  player.vx += clamp(want - player.vx, -speed * 11 * dt, speed * 11 * dt);
  if (act.jump && player.y <= 0) { player.vy = JUMP * (player.tea > 0 ? 1.08 : 1); events.push({ type: "jump", side }); }
  if (act.kick && player.kickMs >= KICK_AGAIN_MS) { player.kickMs = 0; player.kickHit = false; events.push({ type: "swing", side }); }
  player.vy -= GRAVITY * dt;
  player.x += player.vx * dt;
  player.y += player.vy * dt;
  if (player.y <= 0) { player.y = 0; player.vy = Math.max(0, player.vy); }
  const room = HEAD * 0.9;
  if (player.x < room) { player.x = room; player.vx = Math.max(0, player.vx); }
  if (player.x > match.width - room) { player.x = match.width - room; player.vx = Math.min(0, player.vx); }
}

/** Two heads push each other away; who lands on the other's head bounces off it. */
function keepApart(match: Match): void {
  const { left, right } = match.players;
  const a = headAt(left), b = headAt(right), reach = (headSize(left) + headSize(right)) * 0.99;
  const dx = b.x - a.x, dy = b.y - a.y;
  if (dx * dx + dy * dy >= reach * reach) return;
  if (Math.abs(dy) > reach * 0.62) {
    const top = dy > 0 ? right : left, under = dy > 0 ? left : right;
    if (top.vy < under.vy) top.vy = 7.5;
    const away = Math.sign(top.x - under.x) || (top === left ? -1 : 1);
    top.vx = away * 5;
    return;
  }
  const push = (Math.sqrt(reach * reach - dy * dy) - Math.abs(dx)) / 2, way = Math.sign(dx) || 1;
  left.x -= way * push;
  right.x += way * push;
  const middle = (left.vx + right.vx) / 2;
  if ((left.vx - right.vx) * way > 0) { left.vx = middle; right.vx = middle; }
  for (const one of [left, right]) one.x = clamp(one.x, HEAD * 0.9, match.width - HEAD * 0.9);
}

/** The ball off something round that may itself be moving. Returns the speed of the meeting, 0 when they do not meet. */
function bounceOff(ball: Ball, x: number, y: number, radius: number, vx: number, vy: number, spring: number): number {
  const dx = ball.x - x, dy = ball.y - y, far = Math.hypot(dx, dy), reach = radius + BALL;
  if (far >= reach) return 0;
  const nx = far > 1e-6 ? dx / far : 0, ny = far > 1e-6 ? dy / far : 1;
  ball.x = x + nx * reach;
  ball.y = y + ny * reach;
  const into = (ball.vx - vx) * nx + (ball.vy - vy) * ny;
  if (into >= 0) return 0.01;
  ball.vx -= (1 + spring) * into * nx;
  ball.vy -= (1 + spring) * into * ny;
  return -into;
}

function moveBall(match: Match, dt: number, events: MatchEvent[]): void {
  const { ball } = match, heavy = ball.melon > 0, was = { x: ball.x, y: ball.y };
  ball.melon = Math.max(0, ball.melon - dt * 1000);
  // In the wind it sails over the heads, without weight.
  if (match.gust > 0) { ball.vy = (WIND_HEIGHT - ball.y) * 6; ball.vx = match.gust > GUST_MS - LIFT_MS ? ball.vx * 0.94 : match.wind * 14; } else ball.vy -= BALL_GRAVITY * (heavy ? 1.55 : 1) * dt;
  const drag = Math.exp(-0.16 * dt);
  ball.vx *= drag;
  ball.vy *= drag;
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > BALL_TOP) { ball.vx *= BALL_TOP / speed; ball.vy *= BALL_TOP / speed; }
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.turn += ball.vx * dt / BALL * 0.7;

  // Nobody is asked first every time: on a centred ball that would decide the match.
  const order = match.steps % 2 ? SIDES : [SIDES[1]!, SIDES[0]!], kicked: Array<{ vx: number; vy: number }> = [];
  for (const side of match.gust > 0 || match.loose > 0 ? [] : order) {
    const player = match.players[side], head = headAt(player);
    const met = bounceOff(ball, head.x, head.y, headSize(player) * 0.97, player.vx * 0.85, player.vy * 0.8, heavy ? 0.25 : 0.58);
    if (met > 1.2 && match.played - player.headed > HEADER_AGAIN_MS) { player.headed = match.played; player.headers += 1; events.push({ type: "header", side, speed: met }); }
    if (!player.kickHit && player.kickMs < KICK_LIVE_MS) {
      const boot = bootAt(player, side), dx = ball.x - boot.x, dy = ball.y - boot.y, way = facing(side);
      // Only what is in front of the player can be kicked.
      if (Math.hypot(dx, dy) < BOOT + BALL + 0.14 && (ball.x - player.x) * way > -0.15) {
        player.kickHit = true;
        player.kicks += 1;
        const low = clamp(1 - (ball.y - player.y - BALL) / 1.4, 0, 1), force = heavy ? 0.74 : 1;
        kicked.push({ vx: (way * (10.4 + (1 - low) * 2) + player.vx * 0.45) * force, vy: (4.6 + low * 3.1 + Math.max(0, player.vy) * 0.25) * force });
        events.push({ type: "kick", side });
      }
    }
  }
  // Both boots at once: straight up.
  if (kicked.length === 1) { ball.vx = kicked[0]!.vx; ball.vy = kicked[0]!.vy; }
  else if (kicked.length === 2) { ball.vx = (kicked[0]!.vx + kicked[1]!.vx) / 2; ball.vy = 9.5; }
  // Squeezed between the two heads, or a head and the grass: out at the top.
  const squeezed = match.gust > 0 || match.loose > 0 ? [] : SIDES.filter((side) => { const head = headAt(match.players[side]); return Math.hypot(ball.x - head.x, ball.y - head.y) < headSize(match.players[side]) * 0.97 + BALL - 0.06; });
  if (squeezed.length > 0 && ball.vy < 6) { ball.y += 0.09; ball.vy = 6; }

  const spring = heavy ? 0.28 : 0.74;
  if (ball.y < BALL) {
    ball.y = BALL;
    if (ball.vy < 0) { if (ball.vy < -1.6) events.push({ type: "bounce", speed: -ball.vy }); ball.vy = ball.vy < -0.9 ? -ball.vy * spring : 0; }
    ball.vx *= Math.exp(-0.9 * dt);
  }
  if (ball.y > PITCH.ceiling - BALL) { ball.y = PITCH.ceiling - BALL; ball.vy = -Math.abs(ball.vy) * 0.6; }
  if (ball.x < BALL) { ball.x = BALL; ball.vx = Math.abs(ball.vx) * 0.7; }
  if (ball.x > match.width - BALL) { ball.x = match.width - BALL; ball.vx = -Math.abs(ball.vx) * 0.7; }

  // The goals' roofs: a bar from the back wall to the post, falling towards the pitch so that no ball comes to rest on it.
  const height = goalHeight(match);
  for (const side of SIDES) {
    const at = (x: number) => (side === "left" ? x : match.width - x);
    const ax = at(0), ay = height + PITCH.roofRise, bx = at(PITCH.goalDepth), by = height;
    const along = clamp(((ball.x - ax) * (bx - ax) + (ball.y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2), 0, 1);
    // A big head that comes down on the ball must not press it through the roof: back to where it was, and off the goal.
    const over = (x: number, y: number) => (bx - ax) * (y - ay) - (by - ay) * (x - ax), from = over(was.x, was.y), to = over(ball.x, ball.y);
    const cut = from * to < 0 ? was.x + (ball.x - was.x) * (from / (from - to)) : NaN;
    if (cut >= Math.min(ax, bx) && cut <= Math.max(ax, bx)) { ball.x = was.x; ball.y = was.y; ball.vx = side === "left" ? 4 : -4; ball.vy = Math.max(ball.vy, 2); }
    const met = bounceOff(ball, ax + (bx - ax) * along, ay + (by - ay) * along, PITCH.post, 0, 0, 0.62);
    if (met > 1.5) events.push({ type: "post" });
    if (met > 0 && ball.y > by && Math.abs(ball.vx) < 1) ball.vx = side === "left" ? 1.6 : -1.6;
  }
}

/** Whose net the ball is in: wholly over the line and under the bar. */
function scored(match: Match): Side | null {
  const { ball } = match;
  if (ball.y > goalHeight(match)) return null;
  if (ball.x < PITCH.goalDepth - BALL) return "right";
  if (ball.x > match.width - PITCH.goalDepth + BALL) return "left";
  return null;
}

function items(match: Match, dt: number, events: MatchEvent[]): void {
  const passed = dt * 1000;
  if (!match.item) {
    match.nextItem -= passed;
    if (match.nextItem > 0) return;
    const open = ITEMS.filter((kind) => kind !== match.lastItem), kind = open[Math.floor(luck(match) * open.length)]!;
    match.item = { id: match.steps, kind, x: match.width / 2 + (luck(match) - 0.5) * match.width * 0.32, y: 2.5 + luck(match) * 1.3, left: ITEM_LIVES_MS };
    match.lastItem = kind;
    return;
  }
  const item = match.item;
  item.left -= passed;
  const near = SIDES.map((side) => { const head = headAt(match.players[side]); return { side, far: Math.hypot(item.x - head.x, item.y - head.y) - headSize(match.players[side]) }; }).filter(({ far }) => far < ITEM_REACH).sort((a, b) => a.far - b.far)[0];
  if (near) {
    const taker = match.players[near.side];
    if (item.kind === "tea") taker.tea = ITEM_MS.tea;
    else if (item.kind === "simit") taker.simit = ITEM_MS.simit;
    else if (item.kind === "melon") match.ball.melon = ITEM_MS.melon;
    else match.players[other(near.side)].incoming = SLIPPER_FLIGHT_MS;
    events.push({ type: "item", side: near.side, kind: item.kind });
  }
  if (near || item.left <= 0) { match.item = null; match.nextItem = 7000 + luck(match) * 4000; }
}

function kickOff(match: Match, wait: number): void {
  for (const side of SIDES) {
    const before = match.players[side], fresh = newPlayer(side, before.pace, match.width);
    match.players[side] = { ...fresh, headers: before.headers, kicks: before.kicks, tea: before.tea, simit: before.simit };
  }
  match.ball = { ...newBall(match.width, serve(match)), melon: match.ball.melon };
  match.phase = "ready";
  match.wait = wait;
  match.stuck = 0;
  match.gust = 0;
  match.loose = 0;
}

/** One fixed step. Changes `match` and says what happened in it. */
export function stepMatch(match: Match, inputs: Record<Side, Input>): MatchEvent[] {
  const events: MatchEvent[] = [], dt = STEP_MS / 1000;
  match.steps += 1;
  if (match.phase === "over") return events;
  if (match.phase === "ready") {
    match.wait -= STEP_MS;
    // Thrown up, as in basketball: both get there before it comes down.
    if (match.wait <= 0) { match.phase = "play"; match.ball.vy = 10; events.push({ type: "start" }); }
    return events;
  }
  if (match.phase === "goal") {
    match.wait -= STEP_MS;
    for (const side of SIDES) movePlayer(match, side, STILL, dt, []);
    const { ball } = match, inLeft = ball.x < match.width / 2;
    // It lies in the net.
    ball.vy -= BALL_GRAVITY * dt; ball.vx *= Math.exp(-5 * dt);
    ball.x = clamp(ball.x + ball.vx * dt, inLeft ? BALL : match.width - PITCH.goalDepth + BALL, inLeft ? PITCH.goalDepth - BALL : match.width - BALL);
    ball.y = clamp(ball.y + ball.vy * dt, BALL, goalHeight(match) - BALL);
    if (ball.y === BALL) ball.vy = Math.abs(ball.vy) * 0.4;
    if (match.wait <= 0) {
      // A goal with the last kick may have made it a draw.
      if (match.golden || (match.clock <= 0 && winnerOf(match))) { match.phase = "over"; events.push({ type: "over" }); return events; }
      if (match.clock <= 0) { match.golden = true; events.push({ type: "golden" }); }
      kickOff(match, 850);
    }
    return events;
  }

  match.clock -= STEP_MS;
  match.played += STEP_MS;
  for (const side of SIDES) movePlayer(match, side, inputs[side], dt, events);
  keepApart(match);
  moveBall(match, dt, events);
  items(match, dt, events);

  const side = scored(match);
  if (side) {
    match.score[side] += 1;
    match.goals.push({ side, at: match.played });
    match.phase = "goal";
    match.wait = 1700;
    match.item = null;
    match.players.left.incoming = 0;
    match.players.right.incoming = 0;
    events.push({ type: "goal", side });
    return events;
  }
  const { ball } = match;
  match.loose = Math.max(0, match.loose - STEP_MS);
  // (They may have jumped over each other: who stands where is asked, not who started there.)
  const [a, b] = SIDES.map((one) => match.players[one]).sort((one, two) => one.x - two.x) as [Player, Player];
  const between = a.x <= ball.x && ball.x <= b.x && b.x - a.x < 3.4 && ball.y < Math.max(a.y, b.y) + NECK + HEAD + BALL + 0.3;
  // Counts down slowly: a ball that trembles out of the squeeze and back is still the same squeeze.
  match.stuck = between || Math.hypot(ball.vx, ball.vy) < 0.6 ? match.stuck + STEP_MS : Math.max(0, match.stuck - STEP_MS * 2);
  // Half a minute of golden goal and still nothing: from now on the wind lifts the ball, for all to
  // see, and then carries it over everybody into a goal.
  match.gust = Math.max(0, match.gust - STEP_MS);
  if (match.golden && match.clock < -WIND_FROM_MS && Math.floor((match.clock + STEP_MS) / WIND_MS) !== Math.floor(match.clock / WIND_MS)) {
    match.gust = GUST_MS; match.stuck = 0; match.wind = luck(match) < 0.5 ? -1 : 1; events.push({ type: "wind" });
  }
  // Never while it is shooting away: that is a clean kick out of the squeeze.
  if (match.stuck > 2200 && match.gust === 0 && Math.abs(ball.vx) < 4.5) {
    match.stuck = 0; match.loose = 420; ball.vy = 12; ball.vx = (luck(match) - 0.5) * 7;
    if (between) { a.vx = -11; b.vx = 11; }
  }
  if (!match.golden && match.clock <= 0) {
    if (winnerOf(match)) { match.phase = "over"; events.push({ type: "over" }); } else { match.golden = true; events.push({ type: "golden" }); }
  }
  return events;
}
