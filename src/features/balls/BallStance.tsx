"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";

import { FIGURE_ASPECT, FIGURE_RATIO } from "@/components/AvatarFigure";
import { CardRig, usePrefersReducedMotion, type CardRigApi } from "@/features/card-animations/CardFigure";
import { BALL_R, HIPS, REST_BALL, REST_KEY, bodyOf, channels, onGrass, type CardFrame } from "@/features/card-animations/moves";
import { RIG_WIDTH, rigToBox } from "@/features/card-animations/rigBox";
import { FULL_W, GROUND_Y } from "@/features/zone-match/zoneMatch.fullBody";
import type { BallStyle } from "@/features/zone-match/zoneMatch.ballSkin";
import { useAuthStore } from "@/stores/auth.store";
import type { AvatarCustomization } from "@/types/game";
import { BallCanvas, type BallLook } from "./BallCanvas";
import { TOON_EXTENT, TOON_OUTLINE } from "./toonBall";

/** The ball's outer (outline) radius: it is what's for sale, so bigger here than the card animations' ball (BALL_R). */
const R = 74;
/** Where it rests: just in front of the right boot, like the card animations' ball. */
const X0 = REST_BALL[0] + R - BALL_R;
/** The canvas box's half-width in art units: the canvas frames the ball to TOON_EXTENT of its body's radius. */
const BOX_HALF = (R / (1 + TOON_OUTLINE)) * TOON_EXTENT;
const BOX_W = ((2 * BOX_HALF) / FULL_W) * RIG_WIDTH;
/** The figure box's empty top (room for the card animations' tricks), cut off here. */
const CROP_TOP = 0.2;
/** How far the sole rolls the ball out and back (art units). */
const ROLL = 12;

/** Standing with the right sole on the ball, rolling it a little forward and back, hands on hips. */
function stanceFrame(t: number): { frame: CardFrame; x: number } {
  const x = X0 + ROLL * Math.sin(t * 1.7);
  const breath = Math.sin(t * 2.1);
  // The sole flat on top of the ball (as moves' ON_BALL, for this ball's size).
  const sole: [number, number, number] = [x - 22, GROUND_Y - 2 * R - 33, 0];
  const body = onGrass(
    bodyOf(channels({ ...REST_KEY, R: sole, bx: 30 + 0.35 * (x - X0), by: 12 + 1.2 * breath, lean: 2 - 0.5 * breath, arms: HIPS }), ["flat", "flat"]),
  );
  return { frame: { ...body, ball: { x, y: GROUND_Y - R, rot: 0, behind: false, opacity: 1 } }, x };
}

function ballBox(x: number): string {
  const [left, top] = rigToBox(x - BOX_HALF, GROUND_Y - R - BOX_HALF);
  return `translate(${((left / BOX_W) * 100).toFixed(2)}%, ${((top / FIGURE_RATIO / BOX_W) * 100).toFixed(2)}%)`;
}

/** The tap preview: your avatar (the default look signed out) with a foot on the ball. */
export function BallStance({ id, look = "toon", className, style }: { id: BallStyle; look?: BallLook; className?: string; style?: CSSProperties }) {
  const saved = useAuthStore((s) => s.user?.avatar_customization ?? null) as AvatarCustomization | null;
  const customization = useMemo(() => saved ?? ({} as AvatarCustomization), [saved]);
  const [rig, setRig] = useState<CardRigApi | null>(null);
  const ball = useRef<HTMLDivElement>(null);
  const roll = useRef(0);
  const reduce = usePrefersReducedMotion();

  useEffect(() => {
    if (!rig) return;
    const show = (t: number) => {
      const { frame, x } = stanceFrame(t);
      rig.apply(frame);
      roll.current = -(x - X0) / R;
      if (ball.current) ball.current.style.transform = ballBox(x);
    };
    if (reduce) {
      show(0);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const tick = () => {
      raf = requestAnimationFrame(tick);
      show((performance.now() - start) / 1000);
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, [rig, reduce]);

  return (
    <div className={`relative ${className ?? ""}`} style={{ aspectRatio: FIGURE_RATIO / (1 - CROP_TOP), ...style }} data-ball-stance={id}>
      <div className="absolute inset-x-0 bottom-0" style={{ aspectRatio: FIGURE_ASPECT }}>
        <CardRig customization={customization} onRig={setRig} withBall={false} style={{ width: "100%" }} />
        <div ref={ball} className="pointer-events-none absolute left-0 top-0 z-[3]" style={{ width: `${BOX_W * 100}%`, aspectRatio: "1", transform: ballBox(X0) }}>
          {/* Its shadow on the grass (the ground line is at the outline's bottom, near the box's bottom edge). */}
          <div className="absolute left-[8%] top-[91%] h-[12%] w-[84%] rounded-[50%] bg-black/35" />
          <BallCanvas id={id} look={look} spin={false} roll={roll} className="relative size-full" />
        </div>
      </div>
    </div>
  );
}
