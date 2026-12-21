"use client";

import { memo, useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";

import { FIGURE_ASPECT } from "@/components/AvatarFigure";
import { laceColor, laceless } from "@/components/KitItemArt";
import { BALL_ART_FILL, BALL_SHADE } from "@/features/card-animations/CardFigure";
import { BALL_R, idleFrame, PIVOT, POSTER, type CardBall } from "@/features/card-animations/moves";
import { RIG_BOTTOM, RIG_LEFT, RIG_WIDTH } from "@/features/card-animations/rigBox";
import { applyFullBodyPose, AvatarFullBody, type FullBodyEls } from "@/features/zone-match/AvatarFullBody";
import type { CelebrationFrame } from "@/features/zone-match/zoneMatch.celebrations";
import { FULL_H, FULL_W, GROUND_Y, shade, type FullBodyColors, type FullBodyPose } from "@/features/zone-match/zoneMatch.fullBody";
import { resolveAvatarCustomization } from "@/lib/avatars";
import { kitColors } from "@/lib/avatars/kit";
import type { AvatarCustomization } from "@/types/game";
import { ballSrc } from "./items";

/** One pose of the rig: art units (lift up, shift right), degrees (tilt about the hips, spin about the vertical). */
export interface RigFrame {
  body: FullBodyPose;
  lift: number;
  shift: number;
  tilt: number;
  spin: number;
  ball: CardBall | null;
}

export interface LockerRigApi {
  apply: (frame: RigFrame) => void;
}

/** The Quiz Match full-time card scales a celebration's lift the same way (ZoneMatchFutCard CELEBRATION_LIFT). */
const CELEBRATION_LIFT = 0.35;

/** A goal celebration's frame on the rig (its lift and travel are shares of the figure). */
export function celebrationRigFrame(f: CelebrationFrame): RigFrame {
  return { body: f.body, lift: (f.lift * CELEBRATION_LIFT * FULL_H) / 100, shift: (f.shift * FULL_W) / 100, tilt: f.tilt, spin: f.spin, ball: null };
}

/** Standing still by the ball (a card animation's poster). */
export const STILL_FRAME: RigFrame = { ...POSTER, spin: 0 };
export const idleRigFrame = (clock: number, withBall: boolean): RigFrame => {
  const f = idleFrame(clock, 0);
  return { ...f, spin: 0, ball: withBall ? f.ball : null };
};

const STAGE: CSSProperties = {
  width: `${RIG_WIDTH * 100}%`,
  left: `${RIG_LEFT * 100}%`,
  bottom: `${RIG_BOTTOM * 100}%`,
  aspectRatio: `${FULL_W} / ${FULL_H}`,
};
const pctX = (x: number) => `${((x / FULL_W) * 100).toFixed(2)}%`;
const pctY = (y: number) => `${((y / FULL_H) * 100).toFixed(2)}%`;
const own = (v: number) => `${v.toFixed(1)}%`;
const BALL_BOX: CSSProperties = { width: pctX(2 * BALL_R), aspectRatio: "1", left: 0, top: 0, transform: "translate(-1000%, 0)" };
const HIS_SHADOW_W = 0.46 * FULL_W;
const HIS_SHADE: CSSProperties = { background: "radial-gradient(closest-side, rgba(0,0,0,0.32) 82%, rgba(0,0,0,0) 100%)" };

function kitOf(customization: AvatarCustomization): Partial<FullBodyColors> {
  const c = resolveAvatarCustomization(customization);
  const shorts = kitColors("shorts", c.shorts, c.jersey);
  const socks = kitColors("socks", c.socks, c.jersey);
  const boots = kitColors("boots", c.boots);
  return {
    shorts: shorts.main,
    shortsShade: shade(shorts.main, 0.08),
    socks: socks.main,
    sockShade: shade(socks.main, 0.16),
    sockBand: socks.trim,
    boots: boots.main,
    bootShade: shade(boots.main, 0.18),
    bootTrim: boots.trim,
    sole: boots.detail ?? shade(boots.main, 0.6),
    laces: laceless(boots) ? shade(boots.main, 0.1) : laceColor(boots),
  };
}

/**
 * The full-body Quiz Match rig (the profile card's figure, card-animations/CardFigure's CardRig) with two things the
 * games need: the owner's ball skin on its ball, and a celebration's spin. Posed only through `onRig().apply(frame)`;
 * a static `frame` draws a still.
 */
export const LockerRig = memo(function LockerRig({
  customization,
  ball,
  frame,
  onRig,
  className,
  style,
  shadow = true,
  rest,
}: {
  customization: AvatarCustomization;
  /** Ball skin id (store id). */
  ball: string;
  frame?: RigFrame;
  onRig?: (api: LockerRigApi | null) => void;
  className?: string;
  style?: CSSProperties;
  shadow?: boolean;
  /** The pose a driven figure holds until its scene poses it (and after a moment that ended before it mounted). */
  rest?: RigFrame;
}) {
  const [els, setEls] = useState<FullBodyEls | null>(null);
  const stage = useRef<HTMLDivElement>(null);
  const figure = useRef<HTMLDivElement>(null);
  const ballEl = useRef<HTMLDivElement>(null);
  const spinEl = useRef<HTMLDivElement>(null);
  const his = useRef<HTMLDivElement>(null);
  const kit = useMemo(() => kitOf(customization), [customization]);

  const apply = useCallback(
    (f: RigFrame) => {
      if (!els) return;
      applyFullBodyPose(els, f.body);
      if (stage.current && stage.current.style.visibility) stage.current.style.visibility = "";
      if (figure.current) {
        figure.current.style.transform = `translate(${pctX(f.shift)}, ${pctY(-f.lift)}) rotate(${f.tilt.toFixed(1)}deg) rotateY(${f.spin.toFixed(0)}deg)`;
      }
      const b = f.ball;
      if (ballEl.current) {
        if (!b) ballEl.current.style.opacity = "0";
        else {
          ballEl.current.style.transform = `translate(${own(((b.x - BALL_R) / (2 * BALL_R)) * 100)}, ${own(((b.y - BALL_R) / (2 * BALL_R)) * 100)})`;
          ballEl.current.style.zIndex = b.behind ? "0" : "2";
          ballEl.current.style.opacity = b.opacity < 0.999 ? b.opacity.toFixed(2) : "1";
          if (spinEl.current) spinEl.current.style.transform = `rotate(${b.rot.toFixed(0)}deg) scale(${BALL_ART_FILL})`;
        }
      }
      if (his.current) {
        const x = PIVOT[0] + f.body.bodyX + f.shift;
        const k = Math.max(0.4, 1 - Math.max(0, f.lift) / 400);
        his.current.style.transform = `translateX(${own((x / HIS_SHADOW_W) * 100 - 50)}) scale(${k.toFixed(2)})`;
      }
    },
    [els],
  );

  const onRigRef = useRef(onRig);
  const restRef = useRef(rest);
  useEffect(() => {
    onRigRef.current = onRig;
    restRef.current = rest;
  });
  useEffect(() => {
    if (!els) return;
    // A driven figure starts on its scene's resting pose (the move's peak), which the scene's clock then takes over.
    apply(frame ?? restRef.current ?? STILL_FRAME);
    const handle = onRigRef.current;
    handle?.(frame ? null : { apply });
    return () => handle?.(null);
  }, [els, apply, frame]);

  return (
    <div className={`relative ${className ?? ""}`} style={{ aspectRatio: FIGURE_ASPECT, ...style }}>
      <div ref={stage} className="pointer-events-none absolute isolate" style={{ ...STAGE, visibility: "hidden", perspective: "900px" }}>
        {shadow && (
          <div className="absolute inset-x-0" style={{ top: pctY(GROUND_Y - 14), height: pctY(28) }} aria-hidden>
            <div ref={his} className="absolute left-0 h-full w-[46%] rounded-[50%]" style={{ ...HIS_SHADE, transform: `translateX(${own((248 / HIS_SHADOW_W) * 100 - 50)})` }} />
          </div>
        )}
        <div ref={figure} className="relative z-[1]" style={{ transformOrigin: `${pctX(PIVOT[0])} ${pctY(PIVOT[1])}` }}>
          <AvatarFullBody customization={customization} kit={kit} onEls={setEls} movingArms style={{ width: "100%" }} />
        </div>
        <div ref={ballEl} className="absolute" style={{ ...BALL_BOX, opacity: 0 }} aria-hidden>
          <div className="absolute inset-0 rounded-full" style={BALL_SHADE} />
          <div ref={spinEl} className="relative size-full" style={{ transform: `scale(${BALL_ART_FILL})` }}>
            {/* eslint-disable-next-line @next/next/no-img-element -- a 48 px sprite, posed every frame */}
            <img src={ballSrc(ball)} alt="" width={48} height={48} className="size-full" draggable={false} />
          </div>
        </div>
      </div>
    </div>
  );
});
