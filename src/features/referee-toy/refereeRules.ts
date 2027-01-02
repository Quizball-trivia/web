/**
 * Referee toy: ten short scenes, one call each. A scene is made from a few numbers, and the right call follows from the
 * same numbers that are drawn, so what is seen and what is judged cannot differ. Lengths are in player heights.
 */
export type Team = "red" | "blue";
export type Call = "offside" | "play" | "penalty" | "dive" | "goal" | "noGoal" | "stop" | "card" | "noCard";

type What =
  /** `ahead`: how far the attacker is beyond the last defender when the pass is played; below 0 he is not. */
  | { kind: "offside"; ahead: number }
  /** In the penalty area. What the sliding boot meets first; `none`: nothing at all, `gap` away from him. `falls`: the one with the ball goes down. */
  | { kind: "tackle"; meets: "ball" | "leg" | "none"; gap: number; falls: boolean }
  /** `over`: how far the whole ball is behind the line at its deepest; below 0 a part of it is still on or before the line. */
  | { kind: "line"; over: number }
  /** In the penalty area. Arms wide or behind the back, and where the shot hits. */
  | { kind: "hand"; armOut: boolean; hits: "arm" | "chest" | "head" }
  /** Somebody who does not belong on the pitch: takes the ball, or only passes by. */
  | { kind: "guest"; who: "cat" | "granny"; takes: boolean }
  /** After a goal. */
  | { kind: "party"; shirtOff: boolean };
/** `side`: the team that attacks, or celebrates. */
export type Scene = What & { id: number; side: Team };
export type SceneKind = Scene["kind"];

export const CALLS: Record<SceneKind, readonly Call[]> = {
  offside: ["offside", "play"], tackle: ["penalty", "play", "dive"], line: ["goal", "noGoal"], hand: ["penalty", "play"], guest: ["stop", "play"], party: ["card", "noCard"],
};

/** The Laws of the Game, as far as a scene shows them (the goalkeeper stands in his goal, out of view): 11 (offside), 12 (fouls, simulation, handball, the shirt), 10 (the whole ball over the line), 5 (outside interference). */
export function rightCall(scene: What): Call {
  switch (scene.kind) {
    case "offside": return scene.ahead > 0 ? "offside" : "play";
    case "tackle": return scene.meets === "leg" ? "penalty" : scene.meets === "ball" ? "play" : "dive";
    case "line": return scene.over > 0 ? "goal" : "noGoal";
    case "hand": return scene.hits === "arm" ? "penalty" : "play";
    case "guest": return scene.takes ? "stop" : "play";
    case "party": return scene.shirtOff ? "card" : "noCard";
  }
}

export const other = (team: Team): Team => (team === "red" ? "blue" : "red");
/** The team a wrong call helps; null where it helps nobody. */
export function helped(scene: Scene, call: Call | null): Team | null {
  const right = rightCall(scene);
  if (call === right || scene.kind === "guest") return null;
  // Silence where nothing was to be given helps nobody.
  if (call === null && (right === "play" || right === "noGoal" || right === "noCard")) return null;
  // No whistle where one was due helps whoever did it.
  const forAttack = scene.kind === "party" ? right === "card" : right === "offside" || right === "noGoal" || right === "dive" || (right === "play" && call !== "offside" && call !== "dive");
  return forAttack ? scene.side : other(scene.side);
}

export const SCENES = 10;
export const REPLAYS = 3;
/** Time for a call once the scene has been seen: shorter towards the end. */
export const decideMs = (index: number): number => 6500 - 200 * index;

const ORDER: ReadonlyArray<readonly SceneKind[]> = [["offside"], ["tackle"], ["line", "hand"], ["guest"], ["offside"], ["hand", "line"], ["party"], ["tackle"], ["guest", "line"], ["offside", "tackle"]];

/** Ten scenes: every kind comes, the easy ones first. Of two tackles in a match one is never like the other. */
export function dealScenes(random: () => number = Math.random): Scene[] {
  const between = (low: number, high: number) => low + random() * (high - low);
  const pick = <T,>(list: readonly T[]): T => list[Math.min(list.length - 1, Math.floor(random() * list.length))]!;
  const first = random() < 0.5;
  /** Yes and no alternate in a random start, so nobody does well by always pressing the same button. */
  const turn: Partial<Record<SceneKind, boolean>> = {};
  const flip = (kind: SceneKind) => (turn[kind] = turn[kind] === undefined ? random() < 0.5 : !turn[kind]);
  const meets: Array<"ball" | "leg" | "none"> = (["ball", "leg", "none"] as const).map((one) => ({ one, at: random() })).sort((a, b) => a.at - b.at).map(({ one }) => one);
  const dealt = new Set<SceneKind>();
  let guest: "cat" | "granny" = random() < 0.5 ? "cat" : "granny";
  return ORDER.map((kinds, id): Scene => {
    const hot = id / (ORDER.length - 1);
    const side: Team = (id % 2 === 0) === first ? "red" : "blue";
    const unseen = kinds.filter((one) => !dealt.has(one));
    const kind = pick(unseen.length > 0 ? unseen : kinds);
    dealt.add(kind);
    const near = (easy: number, hard: number) => (easy + (hard - easy) * hot) * between(0.88, 1.15);
    switch (kind) {
      case "offside": return { id, side, kind, ahead: near(0.36, 0.17) * (flip(kind) ? 1 : -1) };
      case "tackle": { const what = meets.pop() ?? "leg"; return { id, side, kind, meets: what, gap: what === "none" ? near(0.34, 0.2) : 0, falls: what !== "ball" || random() < 0.6 }; }
      case "line": return { id, side, kind, over: near(0.13, 0.06) * (flip(kind) ? 1 : -1) };
      case "hand": { const arm = flip(kind); const armOut = arm || random() < 0.6; return { id, side, kind, armOut, hits: arm ? "arm" : armOut ? pick(["chest", "head"] as const) : "chest" }; }
      case "guest": { const who = guest; guest = who === "cat" ? "granny" : "cat"; return { id, side, kind, who, takes: flip(kind) }; }
      case "party": return { id, side, kind, shirtOff: random() < 0.6 };
    }
  });
}

export interface Decision { scene: Scene; call: Call | null; replay: boolean }
/** Tenths of a mark: a right call is worth one, with the video a little less. */
const worth = ({ scene, call, replay }: Decision): number => (call !== rightCall(scene) ? 0 : replay ? 7 : 10);
/** What the match observer gives, 0 to 100 tenths. */
export const markOf = (decisions: readonly Decision[]): number => decisions.reduce((sum, one) => sum + worth(one), 0);
/** The bonus question wipes out one mistake: from then on it was the right call. */
export function forgive(decisions: readonly Decision[]): Decision[] {
  const at = decisions.findIndex((one) => worth(one) === 0);
  return decisions.map((one, i) => (i === at ? { scene: one.scene, call: rightCall(one.scene), replay: one.replay } : one));
}
export const mistakes = (decisions: readonly Decision[]): number => decisions.filter((one) => worth(one) === 0).length;
/** The team that got more out of the wrong calls; null when it was even. */
export function favourite(decisions: readonly Decision[]): Team | null {
  const sum = decisions.reduce((n, { scene, call }) => { const team = helped(scene, call); return n + (team === "red" ? 1 : team === "blue" ? -1 : 0); }, 0);
  return sum > 0 ? "red" : sum < 0 ? "blue" : null;
}
/** From the highest: the name a match gets from this mark up. */
export const RANKS = [95, 85, 70, 50, 30, 0] as const;
export const rankOf = (mark: number): number => RANKS.findIndex((from) => mark >= from);
