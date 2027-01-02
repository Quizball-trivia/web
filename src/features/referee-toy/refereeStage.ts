import { other, type Scene, type Team } from "./refereeRules";

/**
 * Who stands where at which moment of a scene. Lengths are in player heights: x from the middle of the view to the
 * right, y up from the grass, z away from the viewer. The moment that decides is drawn from the scene's own numbers.
 */
export type Figure = "run-a" | "run-b" | "kick" | "fall" | "down" | "slide" | "arms-back" | "arm-out" | "shirt-off" | "dance" | "keeper" | "granny-ball" | "granny-walk" | "cat-run" | "cat-ball";
/** Width and height of each drawing. */
export const SIZE: Record<Figure, readonly [number, number]> = {
  "run-a": [0.918, 0.914], "run-b": [0.481, 0.944], kick: [0.859, 0.986], fall: [1.004, 0.563], down: [0.92, 0.675], slide: [0.989, 0.675], "arms-back": [0.521, 1], "arm-out": [0.689, 1],
  "shirt-off": [0.95, 0.94], dance: [0.66, 1.055], keeper: [1.15, 0.6], "granny-ball": [0.62, 0.86], "granny-walk": [0.62, 0.86], "cat-run": [0.6, 0.36], "cat-ball": [0.42, 0.42],
};
export const BALL = 0.11;
/** The goal line of a "was it in" scene: the edge towards the goal. */
export const LINE_X = 0.3;
export const LINE_WIDTH = 0.07;

export interface Body { figure: Figure; team?: Team; x: number; y: number; z: number; left?: boolean; turn?: number }
export interface Stage { bodies: Body[]; ball: { x: number; y: number; z: number; turn: number } | null }
export interface Play { length: number; /** The moment that decides. */ key: number; /** Where the video looks. */ focus: { x: number; y: number }; /** What must fit into a narrow screen: the middle and the width of it. */ middle: number; span: number }

const clamp = (k: number) => Math.min(1, Math.max(0, k));
const mix = (a: number, b: number, k: number) => a + (b - a) * clamp(k);
const arc = (k: number, high: number) => Math.sin(clamp(k) * Math.PI) * high;
/** A bounce that dies away. */
const bounce = (k: number, high: number) => Math.abs(Math.sin(Math.min(k, 2.5) * Math.PI)) * high * Math.max(0, 1 - k * 0.4);

const KEY: Record<Scene["kind"], number> = { offside: 1250, tackle: 1150, line: 1050, hand: 900, guest: 1200, party: 900 };
export function playOf(scene: Scene): Play {
  const key = KEY[scene.kind];
  const focus = {
    offside: { x: DEFENDER + 0.3, y: 0.5 }, tackle: { x: SHIN + 0.15, y: 0.3 }, line: { x: LINE_X, y: 0.3 },
    hand: { x: GUARD - 0.25, y: 0.62 }, guest: { x: 0.1, y: 0.4 }, party: { x: 0, y: 0.6 },
  }[scene.kind];
  const [middle, span] = { offside: [-0.1, 2.85], tackle: [0.2, 2.45], line: [-0.15, 2.5], hand: [-0.2, 2.5], guest: [-0.1, 2.5], party: [0, 2.5] }[scene.kind] as [number, number];
  return { length: key + (scene.kind === "party" ? 1100 : scene.kind === "offside" ? 850 : 950), key, focus, middle, span };
}

/** Running: two drawings in turn; with both feet out at the moment that decides. */
function runner(team: Team, x: number, t: number, key: number, more: Partial<Body> = {}): Body {
  const beat = Math.floor((t - key) / 120 + 0.5);
  const wide = beat % 2 === 0;
  return { figure: wide ? "run-a" : "run-b", team, x, y: wide ? 0.02 : 0, z: 0, ...more };
}

const DEFENDER = 0.25;
/** The foremost point of a runner lies this far before its middle. */
export const FRONT = SIZE["run-a"][0] / 2;
/** The ball at a runner's foremost boot: he kicks it from there, the raised leg comes after. */
const AT_BOOT = FRONT + BALL - 0.015;
const offside = (scene: Extract<Scene, { kind: "offside" }>, t: number, key: number): Stage => {
  const s = (t - key) / 1000, away = other(scene.side), passer = -1.12;
  const attacker = DEFENDER + scene.ahead + s * (s > 0 ? 1.05 : 1.0), defender = DEFENDER + s * (s > 0 ? 0.75 : 0.55);
  const before = passer - 0.55 + mix(0, 0.55, t / key);
  const k = (t - key) / 800;
  return {
    bodies: [
      runner(away, defender, t, key, { z: 1.7 }),
      t > key && t < key + 420 ? { figure: "kick", team: scene.side, x: passer + 0.05, y: 0, z: 0.9 } : t >= key + 420 ? { figure: "run-b", team: scene.side, x: passer + 0.05, y: 0, z: 0.9 } : runner(scene.side, before, t, key, { z: 0.9 }),
      runner(scene.side, attacker, t, key),
    ],
    ball: t < key ? { x: before + AT_BOOT, y: BALL, z: 0.9, turn: t / 90 } : { x: mix(passer + AT_BOOT, attacker + 0.5, k), y: BALL + arc(k, 1.05), z: mix(0.9, 0, k), turn: t / 70 },
  };
};

const MAN = -0.25;
/** His front shin when it happens. */
const SHIN = MAN + 0.34;
const tackle = (scene: Extract<Scene, { kind: "tackle" }>, t: number, key: number): Stage => {
  const s = (t - key) / 1000, away = other(scene.side), half = SIZE.slide[0] / 2;
  // The tip of the sliding boot at the decisive moment.
  const tip = scene.meets === "leg" ? SHIN - 0.02 : scene.meets === "ball" ? MAN + FRONT + 0.035 + 2 * BALL : MAN + FRONT + scene.gap;
  const slideAt = tip + half + (s < 0 ? -s * 1.5 : scene.meets === "leg" ? -clamp(s / 0.3) * 0.12 : 0);
  const sliding = t > key - 480;
  const fallAt = scene.meets === "ball" ? 170 : 60, down = fallAt + 430;
  const since = t - key;
  const x = MAN + Math.min(s, scene.falls ? fallAt / 1000 : 9) * 1.15;
  const man: Body = !scene.falls || since < fallAt ? runner(scene.side, x, t, key, { y: !scene.falls && since > 0 ? 0.02 + arc(since / 420, 0.4) : 0.02 })
    : since < down ? { figure: "fall", team: scene.side, x: x + mix(0.1, 0.75, (since - fallAt) / 430), y: arc((since - fallAt) / 430, 0.34) + 0.04, z: -0.1, turn: mix(-0.25, 0.28, (since - fallAt) / 430) }
      : { figure: "down", team: scene.side, x: x + 0.78 + Math.sin((since - down) / 110) * 0.02, y: 0, z: -0.1 };
  const k = since / 900;
  const atFoot = (at: number) => MAN + at * 1.15 + FRONT + 0.05 + BALL;
  // Lifted over the sliding leg in good time, or there for the boot to take.
  const lift = -0.42, flown = (s - lift) / 1.24;
  const ball = scene.meets === "ball"
    ? s < 0 ? { x: atFoot(s), y: BALL, z: 0, turn: t / 80 } : { x: atFoot(0) + k * 1.35, y: BALL + arc(k / 1.12, 1.15), z: 0, turn: t / 60 }
    : s < lift ? { x: atFoot(s), y: BALL, z: 0, turn: t / 80 } : { x: atFoot(lift) + (s - lift) * 1.7, y: BALL + (flown < 1 ? arc(flown, 1.08) : bounce((flown - 1) * 1.8, 0.2)), z: 0, turn: t / 60 };
  const slider: Body = sliding ? { figure: "slide", team: away, x: slideAt, y: 0, z: 0, left: true } : runner(away, tip + half + 0.72 + (key - 480 - t) / 1000 * 1.35, t, key, { left: true });
  return { bodies: [slider, man], ball };
};

const line = (scene: Extract<Scene, { kind: "line" }>, t: number, key: number): Stage => {
  const bar = 640, kick = 200, spot = -0.85, deep = LINE_X + BALL + scene.over, since = t - key;
  const ball = t < kick ? { x: spot, y: BALL, turn: 0 }
    : t < bar ? { x: mix(spot, LINE_X - 0.1, (t - kick) / (bar - kick)), y: mix(BALL, 1.24, ((t - kick) / (bar - kick)) ** 0.8), turn: t / 50 }
      : since < 0 ? { x: mix(LINE_X - 0.1, deep, (t - bar) / (key - bar)), y: mix(1.24, BALL, ((t - bar) / (key - bar)) ** 1.7), turn: t / 40 }
        : { x: deep - since / 1000 * 1.2, y: BALL + bounce(since / 520, 0.42), turn: -t / 50 };
  const dive = clamp((t - 420) / 420);
  return {
    bodies: [
      t > kick && t < kick + 260 ? { figure: "kick", team: scene.side, x: spot - AT_BOOT, y: 0, z: 0 } : runner(scene.side, spot - AT_BOOT + (t <= kick ? t - kick : t - kick - 260) / 1000 * (t <= kick ? 1 : 0.5), t, kick),
      { figure: "keeper", x: -0.55 + dive * 0.32, y: 0.05 + arc(dive * 0.9, 0.62), z: 1.2, turn: mix(-0.35, 0.05, dive) },
    ],
    ball: { ...ball, z: 0 },
  };
};

const GUARD = 0.7;
const hand = (scene: Extract<Scene, { kind: "hand" }>, t: number, key: number): Stage => {
  const from = -0.78, shot = 380, k = (t - shot) / (key - shot), since = t - key;
  const at = scene.hits === "arm" ? { x: GUARD - 0.335 - BALL * 0.8, y: 0.74 } : scene.hits === "head" ? { x: GUARD - 0.085 - BALL, y: 0.97 } : scene.armOut ? { x: GUARD + 0.01 - BALL, y: 0.5 } : { x: GUARD - 0.11 - BALL, y: 0.58 };
  // To the head it comes from above, well clear of the hand.
  const loft = scene.hits === "head" ? 0.36 : 0;
  const fly = since / 700;
  return {
    bodies: [
      t > shot && t < key + 250 ? { figure: "kick", team: scene.side, x: from - AT_BOOT, y: 0, z: 0 } : runner(scene.side, from - AT_BOOT - Math.max(0, shot - t) / 1000 * 1.1, t, shot, t <= shot ? {} : { figure: "run-b", y: 0 }),
      { figure: scene.armOut ? "arm-out" : "arms-back", team: other(scene.side), x: GUARD + clamp(since / 90) * 0.04 - clamp((since - 90) / 200) * 0.04, y: 0, z: 0, left: true },
    ],
    ball: t < shot ? { x: from, y: BALL, z: 0, turn: 0 } : since < 0 ? { x: mix(from, at.x, k), y: mix(BALL, at.y, k ** 0.9) + arc(k, loft), z: 0, turn: t / 45 }
      : { x: at.x - fly * 0.95, y: fly < 0.55 ? mix(at.y + arc(fly / 0.55, 0.16), BALL, (fly / 0.55) ** 2) : BALL + bounce((fly - 0.55) * 1.8, 0.2), z: -0.1, turn: -t / 60 },
  };
};

const guest = (scene: Extract<Scene, { kind: "guest" }>, t: number, key: number): Stage => {
  const s = (t - key) / 1000, cat = scene.who === "cat", takes = scene.takes, spot = 0.1;
  const speed = cat ? 1.5 : 0.85, man = spot - 0.62 + Math.min(s, takes ? 0 : 9) * 0.95;
  const gone = takes && s >= 0;
  const visitor: Body = gone
    ? { figure: cat ? "cat-ball" : "granny-ball", x: cat ? spot : spot - 0.05 + s * 0.95, y: cat ? Math.abs(Math.sin(s * 9)) * 0.05 * Math.max(0, 1 - s) : Math.abs(Math.sin(s * 13)) * 0.03, z: -0.15, turn: cat ? Math.sin(s * 6) * 0.25 : 0 }
    : { figure: cat ? "cat-run" : "granny-walk", x: spot - s * speed, y: Math.abs(Math.sin(t / (cat ? 75 : 150))) * (cat ? 0.07 : 0.02), z: takes ? -0.15 : 2.6, left: true };
  return {
    bodies: [
      ...(takes ? [] : [visitor]),
      runner(other(scene.side), man - 0.85, t, key, { z: 1, ...(gone ? { figure: "run-b" as const, y: 0 } : {}) }),
      gone ? { figure: "arm-out", team: scene.side, x: man, y: 0, z: 0 } : runner(scene.side, man, t, key),
      ...(takes ? [visitor] : []),
    ],
    ball: gone ? null : { x: takes ? Math.min(spot, man + 0.62) : man + 0.62, y: BALL, z: 0, turn: t / 80 },
  };
};

const party = (scene: Extract<Scene, { kind: "party" }>, t: number, key: number): Stage => {
  const since = t - key, on = since > -180, s = since / 1000;
  const star: Body = !on ? runner(scene.side, mix(-1.9, 0, t / (key - 180)), t, key)
    : scene.shirtOff ? { figure: "shirt-off", x: Math.sin(s * 2.2) * 0.45, y: Math.abs(Math.sin(t / 130)) * 0.1, z: 0, left: Math.cos(s * 2.2) < 0, team: scene.side }
      : { figure: "dance", team: scene.side, x: Math.sin(s * 3) * 0.12, y: Math.abs(Math.sin(t / 140)) * 0.16, z: 0, left: Math.floor(t / 280) % 2 === 0, turn: Math.sin(t / 140) * 0.06 };
  const friend = (x: number, z: number, late: number): Body => (t < key + late ? runner(scene.side, mix(x - 1.3, x, t / (key + late)), t, key, { z }) : { figure: "dance", team: scene.side, x, y: Math.abs(Math.sin((t + late) / 150)) * 0.12, z });
  return { bodies: [friend(-0.8, 2, 100), friend(0.8, 2.4, 300), star], ball: null };
};

export function stageAt(scene: Scene, t: number): Stage {
  const key = KEY[scene.kind];
  switch (scene.kind) {
    case "offside": return offside(scene, t, key);
    case "tackle": return tackle(scene, t, key);
    case "line": return line(scene, t, key);
    case "hand": return hand(scene, t, key);
    case "guest": return guest(scene, t, key);
    case "party": return party(scene, t, key);
  }
}
