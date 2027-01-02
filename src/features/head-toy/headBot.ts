import { BALL, facing, HEAD, headAt, STILL, type Input, type Match, type Side } from "./headRules";

/** How good a computer player is: a slower run, later eyes, a worse aim. */
export interface BotLevel { pace: number; /** It looks at the ball only this often. */ eyesMs: number; /** How far it stands off the right place. */ miss: number; /** How often it takes the chance to jump or kick. */ nerve: number; items: boolean; /** How far it runs past the right place, and leaves its goal open. */ push: number }
export const LEVELS: readonly BotLevel[] = [
  // Measured with a beginner who sees the ball 350 ms late: wins about 9, 8, 6 and 4 of 10 on the long pitch.
  { pace: 0.5, eyesMs: 420, miss: 1.1, nerve: 0.15, items: false, push: 0.5 },
  { pace: 0.5, eyesMs: 420, miss: 1.1, nerve: 0.35, items: false, push: 0.5 },
  { pace: 0.6, eyesMs: 300, miss: 1.1, nerve: 0.6, items: false, push: 0.5 },
  { pace: 0.62, eyesMs: 310, miss: 1, nerve: 0.58, items: true, push: 0 },
];
/** On a short pitch everything is nearer: the rival slows down. */
export const paceOn = (level: BotLevel, width: number) => level.pace * (width < 14 ? 0.78 : 1);
export interface Bot { level: BotLevel; side: Side; /** What it decided at its last look. */ plan: Input; next: number; random: () => number }
export const newBot = (side: Side, level: BotLevel, random: () => number = Math.random): Bot => ({ level, side, plan: STILL, next: 0, random });

/** Where the ball will be after `t` seconds if nobody touches it; the grass and the walls count. */
function ballIn(match: Match, t: number): { x: number; y: number } {
  const { ball } = match;
  let x = ball.x + ball.vx * t;
  const y = Math.max(BALL, ball.y + ball.vy * t - 7.75 * t * t), far = match.width - BALL;
  if (x < BALL) x = 2 * BALL - x;
  if (x > far) x = 2 * far - x;
  return { x, y };
}

/** What the computer's player does now. Its thoughts are made in a view where its own goal is at 0. */
export function think(bot: Bot, match: Match, passedMs: number): Input {
  bot.next -= passedMs;
  if (bot.next > 0) return { ...bot.plan, jump: false, kick: bot.plan.kick };
  const { level, side, random } = bot;
  bot.next = level.eyesMs * (0.7 + random() * 0.6);
  const way = facing(side), own = (x: number) => (way === 1 ? x : match.width - x);
  const me = match.players[side], head = headAt(me), mine = own(me.x);
  const now = { x: own(match.ball.x), y: match.ball.y }, soon = ballIn(match, 0.32), then = { x: own(soon.x), y: soon.y };
  const dare = () => random() < level.nerve;

  let target = then.x - HEAD - 0.1 + level.push + (match.width < 14 ? 0.25 : 0) + (random() - 0.5) * 2 * level.miss;
  let jump = false;
  const behind = now.x < mine - 0.2;
  if (behind) {
    // Between the ball and the own goal first, over it if it is in the way.
    target = Math.max(0.9, now.x - 1.6);
    // Even the weakest: who runs through the ball here pushes it into the own goal.
    jump = now.y < 1.9 && mine - now.x < 2.4 && random() < 0.9;
  } else {
    const reach = then.x - mine;
    if (reach < 1.7 && then.y > 2.1 && then.y < 4.4) jump = dare();
    // Nothing to win far up the pitch while the ball is high and the other is under it.
    if (now.x > match.width * 0.72 && now.y > 2.4) target = Math.min(target, match.width * 0.47);
  }
  const item = match.item;
  if (level.items && item && !behind && Math.abs(own(item.x) - mine) < 2.6 && now.x > match.width * 0.31) { target = own(item.x); jump = jump || (Math.abs(item.x - head.x) < 1.2 && dare()); }
  target = Math.min(match.width - 1.6, Math.max(0.9, target));
  const gap = target - mine, go = Math.abs(gap) < 0.18 ? 0 : Math.sign(gap) * way;
  const inFront = now.x - mine, kick = inFront > 0 && inFront < 2.1 && now.y < me.y + 2 && dare();
  bot.plan = { left: go < 0, right: go > 0, jump, kick };
  return bot.plan;
}
