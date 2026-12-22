/** The store card's teaser: the player takes the ball off the pack, throws it up and juggles. Pure; art units as in card-animations/moves. */
import { BALL_R, HEAD_TOP, LOW, REST_KEY, WINGS, bodyOf, channels, flightAt, keys, lacesR, moveFor, onGrass, partPoint, sampler, toWorld, upperPoint, type BodyFrame, type CardFrame, type Key, type KeyPatch, type P } from "@/features/card-animations/moves";
import type { CardAnimationId } from "@/features/card-animations/catalog";
import { ARMS_REST, HIP_Y, mixArms, mixPose, reachArm } from "@/features/zone-match/zoneMatch.fullBody";

const smooth = (t: number) => { const u = Math.min(1, Math.max(0, t)); return u * u * (3 - 2 * u); };
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

/** The juggled ball against the engine's: a little bigger, to read on a card. */
export const BALL_SCALE = 1.3;
/** A ball that much bigger still sits on what it touches. */
const RAISE = (BALL_SCALE - 1) * BALL_R;

/** The ball lies on the pack until TAKE, is carried until THROW, and comes down on the head. */
export const TAKE = 0.42;
const THROW = 0.84;
const HEADED = THROW + 0.55;
const HOP = 0.43;
/** The first hop falls all the way from the head to the boot. */
const DROP = 0.6;

/** Touch, once around the ball, touch, twice around it, catch. */
const WORLD = { touch: 0.5, once: 1.14, twice: 2.02, end: 2.62 };
/** How high the double's ball goes: low and hanging, so the boot circles it clear of the shirt. */
const DOUBLE_RISE = 215;
/**
 * Around the World, once and then twice before the ball comes down: the boot leaves it, goes up behind it, over the
 * top, down the far side and is under it again. The card's own version, drawn big (the engine's "groove" turns flat).
 */
const aroundTheWorld = (() => {
  const touch = lacesR(26);
  const ends: [number, KeyPatch][] = [
    [0, {}], [0.26, { R: [334, 768, 0], by: 16, arms: LOW }], [WORLD.touch, { ...touch, lean: -4, arms: WINGS }], [WORLD.once, { ...touch, lean: -4 }],
    [WORLD.twice, { ...touch, lean: -4 }], [2.22, { R: [336, 768, 0], by: 16, lean: 0, arms: LOW }], [WORLD.end, { ...REST_KEY }],
  ];
  const bare = sampler(keys(ends));
  const lies = (t: number) => partPoint(onGrass(bodyOf(bare.values(t), bare.shapes(t))), "lacesR", HEAD_TOP);
  const flights = [[WORLD.touch, WORLD.once, 1], [WORLD.once, WORLD.twice, 2]] as const;
  const ballAt = (t: number): P => {
    const [a, b] = flights[t < WORLD.once ? 0 : 1];
    if (t < WORLD.touch || t > WORLD.twice) return lies(Math.min(WORLD.twice, Math.max(WORLD.touch, t)));
    if (t < WORLD.once) return flightAt(lies(a), lies(b), a, b, t);
    const u = (t - a) / (b - a);
    return [lerp(lies(a)[0], lies(b)[0], u), lerp(lies(a)[1], lies(b)[1], u) - DOUBLE_RISE * 4 * u * (1 - u)];
  };
  const orbits = flights.flatMap(([a, b, turns]) => Array.from({ length: turns * 8 - 1 }, (_, i): [number, KeyPatch] => {
    const share = (i + 1) / (turns * 8);
    const t = a + 0.05 + (b - a - 0.1) * share;
    const [x, y] = ballAt(t);
    const turn = share * turns * 2 * Math.PI;
    return [t, {
      R: [x - 30 - 128 * Math.sin(turn), y - RAISE - 24 + 100 * Math.cos(turn), 4 + 14 * Math.cos(turn) - 18 * Math.sin(turn)],
      bx: 30, by: 6, lean: (turns === 2 ? -15 : -9) - 4 * Math.sin(turn), arms: turns === 2 ? { L: { upper: -95, fore: -120, hand: -125, shape: "open" }, R: { upper: 112, fore: 134, hand: 140, shape: "open" } } : WINGS,
    }];
  }));
  const s = sampler(keys([...ends, ...orbits].sort((m, n) => m[0] - n[0])));
  const body = (t: number) => onGrass(bodyOf(s.values(t), s.shapes(t)));
  const frame = (t: number): CardFrame => {
    const [x, y] = ballAt(t);
    return { ...body(t), ball: { x, y, rot: t * 160, behind: false, opacity: 1 } };
  };
  return { body, frame };
})();

/** Cut at ball contacts, so one trick's last touch passes the ball to the next one's first. */
const CUT = {
  "header-juggle": [0.72, 3.18],
  worlds: [WORLD.touch, WORLD.twice],
  "knee-juggle": [1.6, 2.86],
  "shoulder-roll": [0.66, 3.3],
  "laces-stall": [0.72, 2.86],
} as const satisfies Partial<Record<CardAnimationId | "worlds", readonly [number, number]>>;
type Trick = keyof typeof CUT;
const trickOf = (id: Trick, headTop: number) => (id === "worlds" ? aroundTheWorld : moveFor(id, headTop));
const FIRST_HEADER = 1.52;

/** After the first header: the bundles don't do the same show. */
export const SHOWS: readonly (readonly Trick[])[] = [
  ["worlds", "header-juggle", "knee-juggle", "shoulder-roll"],
  ["knee-juggle", "worlds", "shoulder-roll", "laces-stall"],
];

export interface ShowBall { x: number; y: number; scale: number; rot: number; behind: boolean }
/** `leg`: which stretch this is; `ball.rot` counts from that stretch's start. */
export interface ShowFrame { body: BodyFrame; ball: ShowBall; leg: string }

export function mixBody(a: BodyFrame, b: BodyFrame, k: number): BodyFrame {
  return {
    body: { ...mixPose(a.body, b.body, k), arms: mixArms(a.body.arms ?? ARMS_REST, b.body.arms ?? ARMS_REST, k) },
    lift: lerp(a.lift, b.lift, k), shift: lerp(a.shift, b.shift, k), tilt: lerp(a.tilt, b.tilt, k),
  };
}

const pose = (patch: Partial<Omit<Key, "t">>) => bodyOf(channels({ ...REST_KEY, ...patch }), ["open", "open"]);
/** How the store's still player stands: the show starts and ends there. */
export const AT_EASE: BodyFrame = (() => {
  const f = pose({ arms: ARMS_REST });
  return { ...f, body: { ...f.body, arms: ARMS_REST } };
})();
const LEANING = pose({ bx: -24, by: 16, lean: -15, arms: LOW });
const LOADED = pose({ bx: -6, by: 26, lean: -8, arms: LOW });
const THROWN = pose({ bx: 0, by: 6, lean: -7, arms: WINGS, lift: 4 });
/** Where the ball is thrown from. */
const PALM: P = [-20, 250];

/** The left hand holds a ball of radius r at `at` (world) from the side `away` points to (degrees, 0 down). */
function holding(f: BodyFrame, at: P, r: number, away: number): BodyFrame {
  const lean = (-f.body.lean * Math.PI) / 180;
  const a = (away * Math.PI) / 180;
  const [x, y] = [at[0] + (r + 18) * Math.sin(a) - f.shift - f.body.bodyX - 248, at[1] + (r + 18) * Math.cos(a) + f.lift - f.body.bodyY - HIP_Y];
  const arm = reachArm("L", 248 + x * Math.cos(lean) - y * Math.sin(lean), HIP_Y + x * Math.sin(lean) + y * Math.cos(lean), away + 180 + f.body.lean, "open");
  return { ...f, body: { ...f.body, arms: { L: arm, R: f.body.arms!.R } } };
}
/** From the ball towards the left shoulder. */
function shoulderSide(f: BodyFrame, at: P): number {
  const [x, y] = toWorld(f, upperPoint(f.body, [148, 298]));
  return (Math.atan2(x - at[0], y - at[1]) * 180) / Math.PI;
}

function trickAt(id: Trick, at: number, headTop: number, leg: string, since: number): ShowFrame {
  const move = trickOf(id, headTop);
  const f = move.frame(at);
  return { body: f, ball: { x: f.ball.x, y: f.ball.y - RAISE, scale: BALL_SCALE, rot: f.ball.rot - move.frame(since).ball.rot, behind: f.ball.behind }, leg };
}

/** `pack`: the pack's ball now (its centre, its size against the engine's ball). Before TAKE the ball is still the pack's. */
export function showAt(t: number, show: readonly Trick[], pack: { at: P; scale: number }, headTop: number): ShowFrame {
  const header = moveFor("header-juggle", headTop);
  if (t < THROW) {
    const k = smooth((t - TAKE) / (THROW - 0.08 - TAKE));
    const at: P = [lerp(pack.at[0], PALM[0], k) - 60 * Math.sin(Math.PI * k), lerp(pack.at[1], PALM[1], k)];
    const scale = lerp(pack.scale, BALL_SCALE, k);
    const base = mixBody(LEANING, LOADED, smooth((t - TAKE) / 0.2));
    const side = shoulderSide(base, at);
    const held = holding(base, at, scale * BALL_R, lerp(side, side > 90 ? 180 - 180 * k : 0, k));
    return { body: mixBody(AT_EASE, held, smooth(t / (TAKE - 0.08))), ball: { x: at[0], y: at[1], scale, rot: 0, behind: false }, leg: "take" };
  }
  if (t < HEADED) {
    const u = t - THROW;
    const total = HEADED - THROW;
    const to = partPoint(header.body(FIRST_HEADER), "head", headTop);
    const [x, y] = flightAt(PALM, [to[0], to[1] - RAISE], 0, total, u);
    const release = mixBody(holding(LOADED, PALM, BALL_SCALE * BALL_R, 0), THROWN, smooth(u / 0.2));
    return { body: mixBody(release, header.body(FIRST_HEADER - total + u), smooth(u / 0.36)), ball: { x, y, scale: BALL_SCALE, rot: u * 420, behind: false }, leg: "throw" };
  }
  let at = t - HEADED;
  const lap = show.reduce((sum, id) => sum + HOP + CUT[id][1] - CUT[id][0], 0);
  const round = Math.floor(Math.max(0, at - (DROP - HOP)) / lap);
  if (round > 0) at -= DROP - HOP + round * lap;
  let from: Trick = show.at(-1)!;
  for (const [n, id] of show.entries()) {
    const [start, end] = CUT[id];
    const first = round === 0 && n === 0;
    const hop = first ? DROP : HOP;
    if (at < hop) {
      const [last, out] = first ? (["header-juggle", FIRST_HEADER] as const) : ([from, CUT[from][1]] as const);
      const a = trickAt(last, out, headTop, "", out).ball;
      const b = trickAt(id, start, headTop, "", start).ball;
      const [x, y] = flightAt([a.x, a.y], [b.x, b.y], 0, hop, at);
      return {
        body: mixBody(trickOf(last, headTop).body(out + at * 0.6), trickOf(id, headTop).body(start - hop + at), smooth(at / hop)),
        ball: { x, y, scale: BALL_SCALE, rot: at * 300, behind: false }, leg: `hop${round}-${n}`,
      };
    }
    at -= hop;
    if (at < end - start) return trickAt(id, start + at, headTop, `trick${round}-${n}`, start);
    at -= end - start;
    from = id;
  }
  return trickAt(from, CUT[from][1], headTop, "end", CUT[from][1]);
}
