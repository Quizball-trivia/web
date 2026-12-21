import { matchDayGoals, rng, type DayGoal, type MatchDay, type MatchGoal, type Pick as DraftPick, type Slot } from "./draft.rules";

/** A two-leg tie as the second team sees it: its goals first, the legs in the order they were played (its home leg second). */
export function flipTie(t: MatchDay): MatchDay {
  const by = (key: MatchDay["battles"][number]["key"]) => t.battles.find((b) => b.key === key)!;
  const turn = (b: MatchDay["battles"][number], key: MatchDay["battles"][number]["key"]) => ({ key, mine: b.theirs, theirs: b.mine, winner: b.winner === null ? null : ((1 - b.winner) as 0 | 1) });
  return {
    ...t, goals: [t.goals[1], t.goals[0]], legs: [[t.legs[0][1], t.legs[0][0]], [t.legs[1][1], t.legs[1][0]]],
    penalties: t.penalties ? [t.penalties[1], t.penalties[0]] : null, winner: (1 - t.winner) as 0 | 1,
    battles: [turn(by("defence"), "attack"), turn(by("midfield"), "midfield"), turn(by("attack"), "defence")],
  };
}

/**
 * The goals of each leg with the viewer's side as 0. They are drawn from the first team's side whoever is watching, so
 * both players see the same scorers in the same minutes. `second`: the viewer is the second team.
 */
export function tieGoals(seed: string, legs: MatchDay["legs"], slots: Slot[], mine: (DraftPick | null)[], theirs: (DraftPick | null)[], second: boolean): DayGoal[][] {
  return legs.map(([own, other], i) => (second
    ? matchDayGoals(`${seed}|${i}`, [other, own], slots, theirs, mine).map((g) => ({ ...g, side: (1 - g.side) as 0 | 1 }))
    : matchDayGoals(`${seed}|${i}`, [own, other], slots, mine, theirs)));
}

/**
 * The picture of one match, worked out from its goals alone: where the ball is at any minute and where 22 players stand.
 * x runs from your goal line (0) to theirs (1), y from touchline to touchline. Nothing here decides anything: the
 * result is already in, this only plays it out.
 */
export interface BallStop { at: number; x: number; y: number; /** The ball crosses the line here. */ goal?: "mine" | "theirs" }
export const MATCH_MINUTES = 90;

/** The least time between two touches, and what the two passes before a goal need. */
const TOUCH = 0.35;
const BUILD_UP = TOUCH * 3;
const GOAL_X = { mine: 1.012, theirs: -0.012 } as const;

/** `beat`: minutes between touches, so a fast match gets fewer, readable passes instead of a blur. */
export function ballPath(seed: string, goals: Pick<MatchGoal, "minute" | "mine">[], beat: number): BallStop[] {
  const r = rng(`${seed}|ball`);
  const path: BallStop[] = [{ at: 0, x: 0.5, y: 0.5 }];
  let t = 0;
  const to = (at: number, x: number, y: number, goal?: BallStop["goal"]) => { t = Math.max(t + TOUCH, at); path.push({ at: t, x, y, ...(goal ? { goal } : {}) }); };
  let side = r() < 0.5 ? 1 : -1;
  const inOrder = [...goals].sort((a, b) => a.minute - b.minute);
  // Every goal has to be seen before the whistle: goals on top of each other (89', 90', 90') are shown a touch earlier.
  // Elsewhere a goal right after another one waits for the restart instead.
  const room = Math.max(TOUCH, beat * 0.3) + TOUCH + BUILD_UP;
  const shownAt = inOrder.map((g, i) => Math.min(g.minute, MATCH_MINUTES - room * (inOrder.length - 1 - i)));
  for (const [i, g] of inOrder.entries()) {
    const minute = shownAt[i];
    while (t + beat * 1.6 < minute && t + beat * 1.3 <= minute - BUILD_UP) { side = -side; to(t + beat * (0.8 + r() * 0.5), 0.5 + side * (0.06 + r() * 0.24), 0.16 + r() * 0.68); }
    const x = (v: number) => (g.mine ? v : 1 - v);
    const wing = r() < 0.5 ? 0.2 : 0.8;
    to(minute - Math.max(TOUCH * 2, beat * 0.75), x(0.7), wing);
    to(minute - Math.max(TOUCH, beat * 0.3), x(0.86), 0.5 + (0.5 - wing) * 0.35);
    to(minute, g.mine ? GOAL_X.mine : GOAL_X.theirs, 0.45 + r() * 0.1, g.mine ? "mine" : "theirs");
    // In the net for a moment, then back to the spot.
    to(t + beat * 0.3, path[path.length - 1].x, path[path.length - 1].y);
    to(t + TOUCH, 0.5, 0.5);
  }
  while (t < MATCH_MINUTES) { side = -side; to(t + beat * (0.8 + r() * 0.5), 0.5 + side * (0.08 + r() * 0.28), 0.16 + r() * 0.68); }
  return path;
}

export function ballAt(path: BallStop[], minute: number): { x: number; y: number } {
  const i = path.findIndex((p) => p.at > minute);
  if (i <= 0) { const p = i === 0 ? path[0] : path[path.length - 1]; return { x: p.x, y: p.y }; }
  const a = path[i - 1], b = path[i];
  const t = (minute - a.at) / (b.at - a.at);
  const k = b.goal ? t * t * (1.6 - 0.6 * t) : t * t * (3 - 2 * t);
  return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k };
}

/** Your shape, from the pitch you drafted on, laid on its side in your own half. */
export const homeShape = (slots: Slot[]) => slots.map((s) => ({ id: s.id, x: s.pos === "GK" ? 0.03 : 0.1 + ((88 - s.y) / 88) * 0.5, y: s.x / 100 }));
const RIVAL: [number, number][] = [[0.97, 0.5], [0.83, 0.14], [0.86, 0.37], [0.86, 0.63], [0.83, 0.86], [0.64, 0.12], [0.67, 0.38], [0.67, 0.62], [0.64, 0.88], [0.47, 0.38], [0.47, 0.62]];
export const rivalShape = () => RIVAL.map(([x, y]) => ({ x, y }));

/** Everyone slides with the ball; keepers stay home. */
export function shifted(p: { x: number; y: number }, ball: { x: number; y: number }, i: number, minute: number): { x: number; y: number } {
  if (i === 0) return { x: p.x, y: 0.5 + (ball.y - 0.5) * 0.18 };
  const near = Math.max(0, 1 - Math.hypot(p.x - ball.x, p.y - ball.y) / 0.35);
  return {
    x: Math.min(0.95, Math.max(0.05, p.x + (ball.x - 0.5) * 0.34 + (ball.x - p.x) * near * 0.3 + Math.sin(minute * 0.35 + i * 2.1) * 0.008)),
    y: Math.min(0.95, Math.max(0.05, p.y + (ball.y - p.y) * (0.12 + near * 0.3) + Math.cos(minute * 0.3 + i * 1.7) * 0.014)),
  };
}
