/** Goalkeeper toy: 45 seconds, whatever you save pays. Pure rules, no clock and no drawing of their own. */
export type ThingKind = "ball" | "gold" | "slipper" | "simit" | "watermelon" | "teapot" | "cat";

interface Thing {
  /** What saving it pays; the cat costs, it wants to go home. */
  pays: number;
  /** Flight time against a ball's. */
  slow: number;
  /** How often it comes, and from which second of the game on. */
  weight: number;
  from: number;
}
export const THINGS: Record<ThingKind, Thing> = {
  ball: { pays: 100, slow: 1, weight: 10, from: 0 },
  slipper: { pays: 200, slow: 0.94, weight: 4, from: 5 },
  simit: { pays: 150, slow: 1.05, weight: 3, from: 9 },
  watermelon: { pays: 250, slow: 1.2, weight: 2.5, from: 14 },
  cat: { pays: -200, slow: 1.15, weight: 2.6, from: 18 },
  teapot: { pays: 300, slow: 0.97, weight: 2, from: 22 },
  gold: { pays: 500, slow: 0.82, weight: 1.3, from: 12 },
};
export const ROUND_MS = 45_000;
/** Everyone's first shot: slow, and close to where the gloves wait. */
const WARM_UP = 2;

export interface Shot {
  id: number;
  kind: ThingKind;
  /** Where it crosses the line, as shares of the view: 0 left, 1 right; 0 top, 1 bottom. */
  x: number;
  y: number;
  /** Which of the three shooters, left to right. */
  shooter: number;
  /** When it leaves the foot and how long it flies. */
  at: number;
  flight: number;
  /** How far it bends on its way, as a share of the view's width. */
  bend: number;
}

const between = (random: () => number, low: number, high: number) => low + random() * (high - low);
/** 0 at the start, 1 from two thirds of the round on. */
const heat = (at: number) => Math.min(1, at / (ROUND_MS * 0.66));

function kindAt(at: number, last: ThingKind | null, random: () => number): ThingKind {
  const open = (Object.keys(THINGS) as ThingKind[]).filter((kind) => THINGS[kind].from * 1000 <= at && (kind === "ball" || kind !== last));
  let left = random() * open.reduce((sum, kind) => sum + THINGS[kind].weight, 0);
  for (const kind of open) {
    left -= THINGS[kind].weight;
    if (left < 0) return kind;
  }
  return "ball";
}

/** All shots of one round. Each one can be reached from the one before it. */
export function dealShots(random: () => number = Math.random): Shot[] {
  const shots: Shot[] = [];
  let at = 500;
  let before: Shot | null = null;
  for (let id = 0; ; id += 1) {
    const hot = heat(at);
    const kind: ThingKind = id < WARM_UP ? "ball" : kindAt(at, before?.kind ?? null, random);
    const flight = Math.round((id < WARM_UP ? 1500 : between(random, 1230, 1330) - 560 * hot) * THINGS[kind].slow);
    if (at + flight > ROUND_MS) return shots;
    let x = id < WARM_UP ? between(random, 0.36, 0.64) : between(random, 0.12, 0.88);
    let y = id < WARM_UP ? between(random, 0.55, 0.68) : between(random, 0.42, 0.86);
    if (before) {
      // From one corner to the other only when there is time for it.
      const gap = at + flight - (before.at + before.flight);
      const reach = Math.max(0.2, gap / 900);
      x = Math.min(before.x + reach, Math.max(before.x - reach, x));
      y = Math.min(before.y + reach * 0.6, Math.max(before.y - reach * 0.6, y));
    }
    const shot: Shot = {
      id, kind, x, y, at: Math.round(at), flight,
      shooter: Math.min(2, Math.floor(random() * 3)),
      bend: id < 4 ? 0 : between(random, -0.16, 0.16) * (0.4 + hot),
    };
    shots.push(shot);
    before = shot;
    at += between(random, 1180, 1420) - 640 * hot;
  }
}

/** Saves in a row: double pay from the fifth on, triple from the tenth. */
export const timesAt = (streak: number): number => (streak >= 10 ? 3 : streak >= 5 ? 2 : 1);

export interface Score { money: number; saved: number; conceded: number; streak: number; best: number; /** What got past, by kind. */ past: Partial<Record<ThingKind, number>> }
export const NOTHING: Score = { money: 0, saved: 0, conceded: 0, streak: 0, best: 0, past: {} };

export type Outcome = "save" | "goal" | "scratch" | "home";
/** `caught`: the gloves were there. A caught cat scratches, one that is let through is home. */
export function settle(score: Score, kind: ThingKind, caught: boolean): { score: Score; outcome: Outcome; won: number } {
  if (kind === "cat") {
    if (!caught) return { score, outcome: "home", won: 0 };
    const money = Math.max(0, score.money + THINGS.cat.pays);
    return { score: { ...score, money, streak: 0 }, outcome: "scratch", won: money - score.money };
  }
  if (!caught) return { score: { ...score, conceded: score.conceded + 1, streak: 0, past: { ...score.past, [kind]: (score.past[kind] ?? 0) + 1 } }, outcome: "goal", won: 0 };
  const streak = score.streak + 1;
  const won = THINGS[kind].pays * timesAt(streak);
  return { score: { ...score, money: score.money + won, saved: score.saved + 1, streak, best: Math.max(score.best, streak) }, outcome: "save", won };
}

/** The silliest thing that got past; null when it was only footballs, or nothing. */
export function sillyGoal(past: Score["past"]): ThingKind | null {
  return (["teapot", "watermelon", "slipper", "simit"] as const).find((kind) => past[kind]) ?? null;
}

/** From the highest: the name a round gets from this much money up. */
export const RANKS = [18_000, 12_000, 8_000, 5_000, 2_500, 0] as const;
export const rankIndex = (money: number): number => RANKS.findIndex((from) => money >= from);

/** How near the gloves must be when it crosses the line, as a share of the view's width. */
export const REACH = 0.17;
export const caughtAt = (gloves: { x: number; y: number }, shot: Pick<Shot, "x" | "y">, aspect: number): boolean =>
  Math.hypot(gloves.x - shot.x, (gloves.y - shot.y) * aspect) <= REACH;

/** Size on screen on the way: a far thing is small, and grows fastest at the very end. */
export const sizeAt = (progress: number): number => 1 / (1 + 7 * (1 - progress));
/** How much of the way across the screen it has come, 0 to 1. */
export const wayAt = (progress: number): number => (sizeAt(progress) - sizeAt(0)) / (1 - sizeAt(0));
