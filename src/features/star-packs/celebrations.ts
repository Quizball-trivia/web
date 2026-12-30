/**
 * The Star Packs' goal celebrations: each pack's own item (`star_<pack>`), doing the move its look is known for. Some are
 * the match's moves (zoneMatch.celebrations), the others are here, made of the same poses. Pure: no React.
 */
import type { Celebration, CelebrationFrame } from "@/features/zone-match/zoneMatch.celebrations";
import { ARMS_REST, FULL_GROUND, FULL_H, FULL_W, STAND, crouchPose, idlePose, kneeSlidePose, mixArms, mixPose, reachArm, runPose, type ArmPose, type FullBodyPose, type HandShape } from "@/features/zone-match/zoneMatch.fullBody";
import { STAR_PACKS } from "./packs.generated";

const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const smooth = (t: number) => { const u = clamp01(t); return u * u * (3 - 2 * u); };
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const hop = (t: number, a: number, b: number) => Math.sin(Math.PI * clamp01((t - a) / (b - a)));
const both = (upper: number, fore: number, hand: number, shape: HandShape): ArmPose => ({ L: { upper: -upper, fore: -fore, hand: -hand, shape }, R: { upper, fore, hand, shape } });
const swing = (phase: number): ArmPose => {
  const s = Math.sin(phase * Math.PI * 2);
  return { L: { upper: -8 + 28 * s, fore: 115 + 30 * s, hand: 120 + 30 * s, shape: "fist" }, R: { upper: 8 - 28 * s, fore: 115 - 30 * s, hand: 120 - 30 * s, shape: "fist" } };
};
/** Seconds of running in, before the move itself. */
const RUN = 0.7;

type Part = Partial<Omit<CelebrationFrame, "body">> & { body: FullBodyPose; arms: ArmPose };
type Move = Pick<Celebration, "length" | "frame">;
/** A move with its way in and out: from the standing figure, and back to it. `run`: it starts already running, in from the side. */
function move(id: string, length: number, at: (t: number, L: number) => Part, run = false): [string, Move] {
  return [id, {
    length,
    frame(t) {
      const { body, arms, ...rest } = at(t, length);
      const out = smooth((length - t) / 0.35);
      const k = run ? out : Math.min(smooth(t / 0.28), out);
      return { lift: 0, tilt: 0, spin: 0, shift: 0, caption: null, ...rest, body: { ...mixPose(idlePose(t), body, k), arms: mixArms(ARMS_REST, arms, k) } };
    },
  }];
}
/** `RUN` seconds of running in, then `then` from its own second 0. */
const afterRun = (from: number, then: (t: number, L: number) => Part) => (t: number, L: number): Part => {
  const u = t - RUN;
  if (u < 0) return { body: runPose(t * 2.5, 1), arms: swing(t * 2.5), shift: lerp(from, from * 0.45, t / RUN) };
  const part = then(u, L - RUN);
  const k = smooth(u / 0.18);
  return { ...part, body: mixPose(runPose(RUN * 2.5, 1), part.body, k), arms: mixArms(swing(RUN * 2.5), part.arms, k), shift: (part.shift ?? 0) + lerp(from * 0.45, 0, smooth(u / 0.7)) };
};
const stand = (change: Partial<FullBodyPose> = {}): FullBodyPose => ({ ...STAND, ...change });
const knees = (lean = 0): FullBodyPose => ({ ...kneeSlidePose(), lean });
const wide = (up: number, shape: HandShape = "open") => both(up, up + 10, up + 14, shape);
const OVERHEAD = both(158, 172, 178, "open");


/** A turn about the figure's middle, `up` % off the ground: a frame's own tilt turns it about its feet. */
const MIDDLE = (FULL_GROUND - 0.56) * FULL_H;
function turned(deg: number, up: number): Pick<CelebrationFrame, "tilt" | "lift" | "shift"> {
  const a = (deg * Math.PI) / 180;
  // A whole turn is none: a scene that fades the move out scales its tilt, and would turn him back.
  return { tilt: deg % 360, lift: up + ((MIDDLE - MIDDLE * Math.cos(a)) / FULL_H) * 100, shift: ((-MIDDLE * Math.sin(a)) / FULL_W) * 100 };
}

const MOVES = new Map<string, Move>([
  move("kneeslide", 3.4, afterRun(-62, (u) => ({ body: knees(-8 - 3 * Math.sin(u * 3)), arms: wide(112 + 8 * Math.sin(u * 5)) })), true),
  move("kneelsky", 3.6, afterRun(-40, (u) => ({ body: knees(-13), arms: both(150 + 5 * Math.sin(u * 3), 164, 172, "open") })), true),
  move("backflip", 3.3, afterRun(-46, (u) => {
    const air = hop(u, 0.12, 0.98);
    const tuck = hop(u, 0.2, 0.9);
    const landed = smooth((u - 0.95) / 0.2);
    return { body: mixPose(stand(), { ...STAND, hipL: 82, kneeL: 104, ankleL: -10, hipR: 88, kneeR: 108, ankleR: -10 }, tuck), arms: mixArms(mixArms(OVERHEAD, both(38, 60, 60, "fist"), tuck), wide(126), landed), ...turned(-360 * smooth((u - 0.14) / 0.8), 44 * air) };
  }), true),
  move("openarms", 3.2, (t) => ({ body: stand({ lean: -6 + Math.sin(t * 2) }), arms: both(100 + 3 * Math.sin(t * 2.2), 106, 112, "open") })),
  move("fistpump", 3, (t) => {
    const p = Math.abs(Math.sin(t * 5.4));
    return { body: mixPose(stand({ lean: -5 }), { ...crouchPose(0.32), lean: 9 }, p), arms: { L: { upper: -34 - 8 * p, fore: 96 + 10 * p, hand: 100, shape: "fist" }, R: { upper: lerp(148, 40, p), fore: lerp(176, 150, p), hand: lerp(178, 158, p), shape: "fist" } } };
  }),
  move("onearm", 3.2, (t) => ({ body: runPose(t * 2.4, 0.85), arms: { L: swing(t * 2.4).L, R: { upper: 164 + 5 * Math.sin(t * 6), fore: 174, hand: 178, shape: "open" } }, shift: lerp(-30, 6, smooth(t / 2.4)) }), true),
  move("tongue", 3.2, (t) => {
    const s = Math.sin(t * 7);
    return { body: { ...runPose(t * 2.2, 0.55), bodyX: 9 * s }, arms: { L: { upper: -66 + 12 * s, fore: -86 + 12 * s, hand: -92, shape: "open" }, R: { upper: 66 + 12 * s, fore: 86 + 12 * s, hand: 92, shape: "open" } }, tilt: 5 * s, shift: lerp(-26, 4, smooth(t / 2.6)) };
  }, true),
  move("collar", 3.6, (t) => ({ body: stand({ lean: 4 * Math.sin(t * 1.7) }), arms: { L: reachArm("L", 164, 474, 62, "fist"), R: reachArm("R", 331, 474, -62, "fist") } })),
  move("hips", 3.4, (t) => {
    const s = Math.sin(t * 6.4);
    return { body: stand({ bodyX: 26 * s, lean: -7 * s, bodyY: STAND.bodyY + 10, kneeL: STAND.kneeL + 12 + 12 * s, kneeR: STAND.kneeR + 12 - 12 * s, hipL: STAND.hipL + 7 * s, hipR: STAND.hipR - 7 * s }), arms: { L: reachArm("L", 160, 470, 62, "fist"), R: { upper: 142 + 10 * s, fore: 176 + 14 * s, hand: 178 + 20 * s, shape: "open" } } };
  }),
  move("shrug", 3, (t) => {
    const p = Math.abs(Math.sin(t * 2.9));
    return { body: stand({ bodyY: STAND.bodyY + 9 - 12 * p, lean: -2 }), arms: both(22 + 12 * p, 78 + 16 * p, 102 + 10 * p, "open") };
  }),
  move("badge", 3.1, (t) => {
    const b = Math.abs(Math.sin(t * 7));
    return { body: stand({ lean: -4 + 4 * b }), arms: { L: reachArm("L", 262 - 46 * b, 352, 84, "fist"), R: { upper: 122, fore: 150 + 6 * Math.sin(t * 4), hand: 156, shape: "point" } } };
  }),
  move("wave", 3.4, (t) => {
    const up = 0.5 - 0.5 * Math.cos(t * 5.6);
    return { body: stand({ lean: 5 - 11 * up, bodyY: STAND.bodyY + 14 * (1 - up) }), arms: both(lerp(34, 142, up), lerp(62, 160, up), lerp(80, 168, up), "open"), lift: 2 * up };
  }),
  move("keeper", 3.2, (t) => {
    const beat = 0.92;
    const u = (t % beat) / beat;
    const air = t < beat * 3 ? hop(u, 0.24, 0.84) : 0;
    return { body: mixPose({ ...crouchPose(0.34), lean: 4 }, { ...STAND, kneeL: 46, kneeR: 40, hipL: 12, hipR: 18, ankleL: -20, ankleR: -20, lean: -5 }, smooth(air * 1.5)), arms: both(lerp(118, 158, air), lerp(168, 176, air), 178, "fist"), lift: 24 * air };
  }),
  move("conductor", 3.6, (t) => {
    const a = Math.sin(t * 5);
    const b = Math.cos(t * 5);
    return { body: stand({ lean: 3 * a, bodyX: 7 * a }), arms: { L: { upper: -54 - 12 * a, fore: -142 + 30 * b, hand: -150 + 36 * b, shape: "point" }, R: { upper: 58 - 12 * a, fore: 142 + 30 * b, hand: 150 + 36 * b, shape: "point" } } };
  }),
]);

/** One per pack; `shared`: the match's own moves, by their ids. */
export function starCelebrations(shared: readonly Celebration[]): Celebration[] {
  return STAR_PACKS.map((pack) => {
    const move = MOVES.get(pack.move) ?? shared.find((c) => c.id === pack.move);
    if (!move) throw new Error(`No celebration "${pack.move}" for ${pack.id}`);
    const { length } = move;
    return { id: `star_${pack.id}`, label: pack.name, about: `${pack.name} (Star Pack)`, length, frame: (t) => move.frame(t) };
  });
}
