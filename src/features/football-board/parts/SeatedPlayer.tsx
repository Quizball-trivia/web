"use client";

import { useCallback, useLayoutEffect, useMemo } from "react";
import { getAvatarPart } from "@/lib/avatars/parts";
import { resolveAvatarCustomization } from "@/lib/avatars";
import type { AvatarCustomization } from "@/types/game";
import { AvatarFullBody, MovingArmsBack, MovingArmsFront, applyFullBodyPose, type FullBodyEls } from "@/features/zone-match/AvatarFullBody";
import { ARM, ARMS_REST, STAND, fullBodyColors, mixArms, reachArm, type ArmPose, type ArmSegments, type FullBodyPose } from "@/features/zone-match/zoneMatch.fullBody";
import { SEATS, UNIT } from "./tableScene.geometry";

/** A flick, in seconds: the finger comes to the die, winds up, lets go at FLICK_S, then the arm goes home. */
export const FLICK_S = 0.85;
const FLICK_END_S = 1.5;
/** From the wrist to the tip of the pointing finger. */
const FINGER = 92;

/** One seated figure's parts and what it is doing, moved every frame outside React. */
export interface Sitter {
  seat: number;
  joined: boolean;
  /** The table is found: thumbs up. */
  cheer: boolean;
  cheerK: number;
  body: FullBodyEls | null;
  arms: FullBodyEls;
  /** The two layers of the figure, and whether its pictures are here (see showWhenLoaded). */
  layers: { body: HTMLDivElement | null; arms: HTMLDivElement | null };
  shown: boolean;
  waitingSince: number;
  /** When this seat last started a flick (seconds, performance clock). */
  flickAt: number;
}

export function createSitter(seat: number): Sitter {
  return {
    seat, joined: false, cheer: false, cheerK: 0, body: null, flickAt: -10, layers: { body: null, arms: null }, shown: false, waitingSince: -1,
    arms: { upper: null, legs: null, joints: {}, shorts: null, folds: null, arms: {} },
  };
}

export const startFlick = (s: Sitter, now: number) => { s.flickAt = now; };

/** Everyone faces +x in their own art, and the table is on that side (behind it: in front and to that side). */
const ARMS_BEHIND: ArmPose = {
  L: { upper: -24, fore: 68, hand: 78, shape: "flat" },
  R: { upper: 24, fore: -68, hand: -78, shape: "flat" },
};
const ARMS_BESIDE: ArmPose = { L: { upper: 6, fore: 84, hand: 88, shape: "flat" }, R: { upper: 14, fore: 80, hand: 86, shape: "flat" } };
/** Thumbs up; beside the table the outer elbow stays in, or the hand would leave a phone's screen. */
const CHEER_BESIDE: ArmPose = { ...ARMS_REST, L: { ...ARMS_REST.L, upper: -14 } };

const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const smooth = (t: number) => { const u = clamp01(t); return u * u * (3 - 2 * u); };

/** The arm whose pointing finger ends `back` units short of the die, on the line from the shoulder to it. */
function pointAt(die: { x: number; y: number }, back: number, shape: ArmSegments["shape"]): ArmSegments {
  const [sx, sy] = ARM.shoulder.R;
  const angle = (Math.atan2(die.x - sx, die.y - sy) * 180) / Math.PI;
  const d = Math.max(60, Math.hypot(die.x - sx, die.y - sy) - FINGER - back);
  const r = (angle * Math.PI) / 180;
  return reachArm("R", sx + Math.sin(r) * d, sy + Math.cos(r) * d, angle, shape);
}

/** The finger's share of the flick at `t`: come to the die, curl back, snap through it. */
function flickArm(t: number, die: { x: number; y: number }): ArmSegments {
  const snap = t > FLICK_S - 0.05;
  const back = snap ? -26 : 20 + 46 * smooth((t - 0.4) / 0.3);
  return pointAt(die, back, t > 0.5 && !snap ? "fist" : "point");
}

/** A picture that never arrives does not keep a chair empty longer than this (seconds). */
const GIVE_UP_S = 4;

/**
 * The figure's arms, legs and hands are drawn in code and its head and shirt are pictures: on a slow connection it would
 * sit there without a head. Both layers start hidden and appear once every picture is here, and again after its look changes.
 */
function showWhenLoaded(s: Sitter, now: number) {
  const { body, arms } = s.layers;
  if (!body || !arms || s.shown) return;
  if (s.waitingSince < 0) s.waitingSince = now;
  const pictures = [...body.querySelectorAll("img")];
  if (now - s.waitingSince < GIVE_UP_S && (pictures.length === 0 || pictures.some((img) => !img.complete))) return;
  s.shown = true;
  for (const el of [body, arms]) { el.style.transition = "opacity 250ms"; el.style.opacity = "1"; }
}

function hideUntilLoaded(s: Sitter) {
  s.shown = false;
  s.waitingSince = -1;
  for (const el of [s.layers.body, s.layers.arms]) if (el) { el.style.transition = "none"; el.style.opacity = "0"; }
}

export function poseSitter(s: Sitter, now: number, dt: number, still: boolean) {
  if (!s.joined || !s.body) return;
  showWhenLoaded(s, now);
  const spot = SEATS[s.seat];
  const t = now - s.flickAt;
  const flicking = t < FLICK_END_S;

  s.cheerK += ((s.cheer ? 1 : 0) - s.cheerK) * Math.min(1, dt * 9);
  const breath = still ? 0 : Math.sin(now * 1.5 + s.seat * 1.7);
  const home = spot.side ? ARMS_BESIDE : ARMS_BEHIND;
  const reach = flicking ? smooth(t / 0.35) * (1 - smooth((t - FLICK_S - 0.2) / (FLICK_END_S - FLICK_S - 0.2))) : 0;
  let arms = home;
  if (reach > 0) arms = mixArms(home, { ...home, R: flickArm(t, spot.dieAt) }, reach);
  if (s.cheerK > 0.01) arms = mixArms(arms, spot.side ? CHEER_BESIDE : ARMS_REST, s.cheerK);
  // Sitting: thighs level towards the table, shins down, soles flat.
  const pose: FullBodyPose = {
    hipL: 84, kneeL: 84, ankleL: 0, hipR: 78, kneeR: 78, ankleR: 0,
    lean: 3 + breath * 0.6, bodyX: 0, bodyY: breath * 2 - s.cheerK * 5, arms,
  };
  applyFullBodyPose(s.body, { ...STAND, ...pose });
  applyFullBodyPose(s.arms, { ...STAND, ...pose });
}

/** Who sits here is not said yet: one flat dark shape. */
const SILHOUETTE = "brightness(0) invert(0.27) sepia(1) hue-rotate(175deg) saturate(1.6)";

const keepBody = (sitter: Sitter, els: FullBodyEls) => { sitter.body = els; };
const keepLayer = (sitter: Sitter, layer: "body" | "arms", el: HTMLDivElement | null) => { sitter.layers[layer] = el; };
const keepUpper = (sitter: Sitter, el: HTMLDivElement | null) => { sitter.arms.upper = el; };

interface SeatedProps { customization: AvatarCustomization | null; hidden: boolean; seed: number; sitter: Sitter }

/** The sitter; whatever is under the table, the table hides. */
export function SeatedBody({ customization, hidden, seed, sitter }: SeatedProps) {
  useLayoutEffect(() => () => { sitter.body = null; }, [sitter]);
  const key = JSON.stringify([customization, hidden]);
  useLayoutEffect(() => hideUntilLoaded(sitter), [sitter, key]);
  const layer = useCallback((el: HTMLDivElement | null) => keepLayer(sitter, "body", el), [sitter]);
  return (
    <div ref={layer} data-sitter="body" className="absolute inset-0" style={{ filter: hidden ? SILHOUETTE : "none", opacity: 0 }}>
      <AvatarFullBody customization={customization} seed={seed} movingArms onEls={(els) => keepBody(sitter, els)} style={{ width: "100%" }} />
    </div>
  );
}

/** The same sitter's arms again, for drawing over the table. */
export function SeatedArms({ customization, hidden, seed, sitter }: SeatedProps) {
  // Kept between renders: hideUntilLoaded runs while an inline ref would be detached.
  const layer = useCallback((el: HTMLDivElement | null) => keepLayer(sitter, "arms", el), [sitter]);
  const resolved = useMemo(() => resolveAvatarCustomization(customization ?? { skin: "skin_male_white", jersey: "jersey_green", hair: "hair_boy_basic" }), [customization]);
  const colors = useMemo(() => fullBodyColors(resolved, seed), [resolved, seed]);
  const jerseyUrl = getAvatarPart(resolved.jersey)?.asset ?? null;
  return (
    <div ref={layer} data-sitter="arms" className="absolute inset-0" style={{ filter: hidden ? SILHOUETTE : "none", opacity: 0 }}>
      <div ref={(el) => keepUpper(sitter, el)} className="absolute inset-x-0 top-0" style={{ aspectRatio: "496 / 543", transformOrigin: "50% 94.8%" }}>
        <MovingArmsBack colors={colors} els={sitter.arms} jerseyUrl={jerseyUrl} />
        <MovingArmsFront colors={colors} els={sitter.arms} jerseyUrl={jerseyUrl} />
      </div>
    </div>
  );
}

/** A dugout seat in the seat's colour, seen from the front behind the table and turned towards it beside the table. */
export function Chair({ seat, taken }: { seat: number; taken: boolean }) {
  const { tone, side } = SEATS[seat];
  const fill = `hsl(var(${tone}))`;
  return (
    <svg viewBox={`0 0 ${UNIT.w} ${UNIT.h}`} className="absolute inset-0 size-full overflow-visible transition-opacity duration-300" style={{ opacity: taken ? 1 : 0.55 }}>
      {side ? (
        <>
          <path d="M214 560 H250 V716 H318 Q332 716 332 736 H132 Q132 716 146 716 H214 Z" className="fill-brand-slate-deep" />
          <path d="M104 150 Q112 96 176 92 L262 100 Q312 108 316 160 L330 500 Q330 540 292 542 L150 548 Q112 548 110 508 Z" style={{ fill }} />
          <path d="M162 146 Q168 124 196 124 L256 130 Q284 134 286 164 L298 486 Q298 510 276 510 L192 514 Q170 514 168 490 Z" className="fill-black/25" />
          <rect x="112" y="520" width="300" height="56" rx="28" style={{ fill }} />
          <rect x="112" y="550" width="300" height="26" rx="13" className="fill-black/25" />
        </>
      ) : (
        <>
          <path d="M150 96 Q248 60 346 96 Q398 116 408 190 L430 480 Q432 530 384 530 H112 Q64 530 66 480 L88 190 Q98 116 150 96 Z" style={{ fill }} />
          <path d="M166 134 Q248 106 330 134 Q362 146 368 196 L386 470 Q386 492 362 492 H134 Q110 492 110 470 L128 196 Q134 146 166 134 Z" className="fill-black/25" />
          <rect x="178" y="150" width="140" height="26" rx="13" className="fill-white/20" />
        </>
      )}
    </svg>
  );
}
