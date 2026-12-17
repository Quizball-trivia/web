"use client";

import { memo, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import Image from "next/image";

import { ballImage, portraitBall } from "@/features/zone-match/zoneMatch.ballSkin";
import { AvatarPreview } from "@/components/AvatarPreview";
import { FIGURE_ASPECT } from "@/components/AvatarFigure";
import { laceColor, laceless } from "@/components/KitItemArt";
import { applyFullBodyPose, AvatarFullBody, type FullBodyEls } from "@/features/zone-match/AvatarFullBody";
import { FULL_H, FULL_W, GROUND_Y, shade, type FullBodyColors } from "@/features/zone-match/zoneMatch.fullBody";
import { resolveAvatarCustomization } from "@/lib/avatars";
import { kitColors } from "@/lib/avatars/kit";
import { getAvatarPart } from "@/lib/avatars/parts";
import type { AvatarCustomization } from "@/types/game";
import { cardAnimation, playedCardAnimation, PROFILE_PLAY_GAP_S, type CardMoveId } from "./catalog";
import { BALL_R, HEAD_TOP, idleFrame, moveFor, PIVOT, playFrame, PORTRAIT_POSE, POSTER, type CardFrame } from "./moves";
import { useFigurePlayBudget, type PlayMember } from "./playBudget";
import { RIG_BOTTOM, RIG_LEFT, RIG_WIDTH } from "./rigBox";
import { onFigureFrame } from "./ticker";

export const BALL_SRC = "/assets/brand/ball.webp";
/** The ball fills 72 % of its image: scaled up so the drawn ball is BALL_R. */
export const BALL_ART_FILL = 1.39;
const REDUCE = "(prefers-reduced-motion: reduce)";

const onReduceChange = (onChange: () => void) => {
  const query = window.matchMedia?.(REDUCE);
  query?.addEventListener("change", onChange);
  return () => query?.removeEventListener("change", onChange);
};

/** Live (a change of the OS setting applies at once). */
export function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(onReduceChange, () => Boolean(window.matchMedia?.(REDUCE).matches), () => false);
}

/** The rig inside the still figure's box (rigBox). */
const STAGE: CSSProperties = {
  width: `${RIG_WIDTH * 100}%`,
  left: `${RIG_LEFT * 100}%`,
  bottom: `${RIG_BOTTOM * 100}%`,
  aspectRatio: `${FULL_W} / ${FULL_H}`,
};
const pctX = (x: number) => `${((x / FULL_W) * 100).toFixed(2)}%`;
const pctY = (y: number) => `${((y / FULL_H) * 100).toFixed(2)}%`;
const BALL_BOX: CSSProperties = { width: pctX(2 * BALL_R), aspectRatio: "1", left: 0, top: 0, transform: "translate(-1000%, 0)" };
/** Moving parts are placed by transform only, in shares of their own size (left / top would re-run layout every frame). */
const BALL_SHADOW_W = 2 * BALL_R * 0.9;
const HIS_SHADOW_W = 0.46 * FULL_W;
const ownPct = (v: number) => `${v.toFixed(1)}%`;
/** The ball's drop shadow drawn once under it, not a filter re-run as it spins. */
export const BALL_SHADE: CSSProperties = { background: "radial-gradient(closest-side, rgba(0,0,0,0.45) 78%, rgba(0,0,0,0) 100%)", transform: "translateY(7%)" };
/** His shadow's soft edge without a blur filter. */
const HIS_SHADE: CSSProperties = { background: "radial-gradient(closest-side, rgba(0,0,0,0.3) 82%, rgba(0,0,0,0) 100%)" };

/** The player's equipped shorts, socks and boots in the rig's colours (the still figure wears the same). */
export function kitOf(customization: AvatarCustomization): Partial<FullBodyColors> {
  // Resolved first, as the still figure does (an old look saved as a single `base` value).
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
 * The top of this look's hair (upper-body art y), for where a header meets it: each hairstyle's placement top, against
 * the default hair's (a tall afro takes the ball higher, a buzz cut lower). Rounded so looks share their planned moves.
 */
export function headTopOf(customization: AvatarCustomization): number {
  const hair = getAvatarPart(resolveAvatarCustomization(customization).hair);
  if (!hair) return -4;
  const top = HEAD_TOP + (hair.position.top + 8) * 5.43;
  return Math.round(Math.min(-4, Math.max(-110, top)) / 4) * 4;
}

export interface CardRigApi {
  apply: (frame: CardFrame) => void;
}

/**
 * The full-body rig with its ball, posed only through refs (`onRig().apply(frame)`, or a static `frame`): no React
 * render per frame.
 */
export const CardRig = memo(function CardRig({
  customization,
  frame,
  onRig,
  className,
  style,
  ballId,
  withBall = true,
}: {
  customization: AvatarCustomization;
  frame?: CardFrame;
  onRig?: (api: CardRigApi | null) => void;
  className?: string;
  style?: CSSProperties;
  /** False: the figure alone (a ball shared between several figures is drawn by their scene). */
  withBall?: boolean;
  ballId?: string | null;
}) {
  const ballScale = ballId === undefined ? BALL_ART_FILL : 1;
  const [els, setEls] = useState<FullBodyEls | null>(null);
  const figure = useRef<HTMLDivElement>(null);
  const ball = useRef<HTMLDivElement>(null);
  const spin = useRef<HTMLDivElement>(null);
  const ballShadow = useRef<HTMLDivElement>(null);
  const shadow = useRef<HTMLDivElement>(null);
  const kit = useMemo(() => kitOf(customization), [customization]);
  const stage = useRef<HTMLDivElement>(null);

  const apply = useCallback(
    (f: CardFrame) => {
      if (!els) return;
      applyFullBodyPose(els, f.body);
      // Hidden until first posed: the server's markup is the unposed rig.
      if (stage.current && stage.current.style.visibility) stage.current.style.visibility = "";
      if (figure.current) {
        figure.current.style.transform = `translate(${pctX(f.shift)}, ${pctY(-f.lift)}) rotate(${f.tilt.toFixed(1)}deg)`;
      }
      const b = f.ball;
      if (ball.current) {
        ball.current.style.transform = `translate(${ownPct(((b.x - BALL_R) / (2 * BALL_R)) * 100)}, ${ownPct(((b.y - BALL_R) / (2 * BALL_R)) * 100)})`;
        const z = b.behind ? "0" : "2";
        if (ball.current.style.zIndex !== z) ball.current.style.zIndex = z;
        ball.current.style.opacity = b.opacity < 0.999 ? b.opacity.toFixed(2) : "";
      }
      if (spin.current) spin.current.style.transform = `rotate(${b.rot.toFixed(0)}deg) scale(${ballScale})`;
      // Shadows on the grass: the ball's shrinks and fades as it rises; his follows his hips.
      const up = Math.max(0, GROUND_Y - BALL_R - b.y);
      if (ballShadow.current) {
        const k = Math.max(0.3, 1 - up / 520);
        ballShadow.current.style.transform = `translateX(${ownPct((b.x / BALL_SHADOW_W) * 100 - 50)}) scale(${k.toFixed(2)})`;
        ballShadow.current.style.opacity = (0.45 * k * Math.min(1, b.opacity)).toFixed(2);
      }
      if (shadow.current) {
        const x = 248 + f.body.bodyX + f.shift;
        const k = Math.max(0.4, 1 - Math.max(0, f.lift) / 400);
        shadow.current.style.transform = `translateX(${ownPct((x / HIS_SHADOW_W) * 100 - 50)}) scale(${k.toFixed(2)})`;
      }
    },
    [els, ballScale],
  );

  useEffect(() => {
    if (!els) return;
    apply(frame ?? (ballId === undefined ? POSTER : PORTRAIT_POSE));
    onRig?.(frame ? null : { apply });
    return () => onRig?.(null);
  }, [els, apply, frame, onRig, ballId]);

  return (
    <div className={`relative ${className ?? ""}`} style={{ aspectRatio: FIGURE_ASPECT, ...style }}>
      <div ref={stage} className="pointer-events-none absolute isolate" style={{ ...STAGE, visibility: "hidden" }}>
        <div className="absolute inset-x-0" style={{ top: pctY(GROUND_Y - 14), height: pctY(28) }} aria-hidden>
          <div ref={shadow} className="absolute left-0 h-full w-[46%] rounded-[50%]" style={{ ...HIS_SHADE, transform: `translateX(${ownPct((248 / HIS_SHADOW_W) * 100 - 50)})` }} />
          {withBall && <div ref={ballShadow} className="absolute left-0 h-[70%] rounded-[50%] bg-black" style={{ width: pctX(BALL_SHADOW_W), top: "15%", opacity: 0 }} />}
        </div>
        <div ref={figure} className="relative z-[1]" style={{ transformOrigin: `${pctX(PIVOT[0])} ${pctY(PIVOT[1])}` }}>
          <AvatarFullBody customization={customization} kit={kit} onEls={setEls} movingArms={frame !== PORTRAIT_POSE && frame !== POSTER} style={{ width: "100%" }} />
        </div>
        {withBall && (
          <div ref={ball} className="absolute" style={BALL_BOX} aria-hidden>
            <div className="absolute inset-0 rounded-full" style={BALL_SHADE} />
            <div ref={spin} className="relative size-full" style={{ transform: `scale(${ballScale})` }}>
              <Image src={ballId === undefined ? BALL_SRC : ballImage(portraitBall(ballId))} alt="" width={48} height={48} className="size-full" />
            </div>
          </div>
        )}
      </div>
    </div>
  );
});

const between = ([min, max]: [number, number]) => min + Math.random() * (max - min);

/** Plays while on screen and the tab is visible. */
export function useOnScreen(el: HTMLElement | null): boolean {
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (!el || typeof IntersectionObserver === "undefined") return;
    let visible = false;
    const update = () => setOn(visible && document.visibilityState === "visible");
    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        update();
      },
      { threshold: 0.2 },
    );
    observer.observe(el);
    document.addEventListener("visibilitychange", update);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, [el]);
  return on;
}

interface CardFigureProps {
  ballId?: string | null;
  customization: AvatarCustomization;
  /** The move to play; null draws the still figure exactly as before. */
  /** A catalogue animation or an earned Road move (which plays its borrowed trick). */
  animation: CardMoveId | null;
  /** Seconds from one play's start to the next (never less than the move plus a beat of idle). */
  gap?: [number, number];
  className?: string;
  style?: CSSProperties;
  /** Playback rate (dev: slow motion). */
  speed?: number;
  /** Changing it plays the move from the start at once (dev: replay). */
  replay?: number;
  /** Hold the move's own key pose (its middle) and don't play: a still that still tells the moves apart (collection grids). */
  still?: boolean;
  /** Idle by the ball without starting a move; letting go starts the move at once (the pass sheet's hover). */
  hold?: boolean;
}

/** Idle between two plays at least this long (s). */
const MIN_IDLE = 1;

/** Where playback is (kept across pauses: off screen, hidden tab, a speed change). */
interface Playback {
  clock: number;
  /** When the current play started (playback clock), or null while idling. */
  start: number | null;
  nextAt: number;
  /** The ball's turn at rest, and at the start of the current play (a play's spin adds to it). */
  rot: number;
  rotBase: number;
  /** A replay asked for before the loop could run. */
  replay: boolean;
}

/**
 * The full-body figure of a profile card with its card animation: the Quiz Match rig doing a ball trick every few
 * seconds and idling by the ball between them (weight shifting, breathing) — only on screen and in a visible tab;
 * still with reduced motion. Hovering it plays the move. Without an animation it is the plain AvatarPreview.
 * Inside a FigurePlayBudgetProvider (the store's grid) it plays only on its turn and holds a still pose otherwise.
 */
export function CardFigure({ customization, ballId, animation, gap = PROFILE_PLAY_GAP_S, className, style, speed = 1, replay, still = false, hold = false }: CardFigureProps) {
  const def = cardAnimation(playedCardAnimation(animation));
  const [box, setBox] = useState<HTMLDivElement | null>(null);
  const [rig, setRig] = useState<CardRigApi | null>(null);
  const reduce = usePrefersReducedMotion();
  const onScreen = useOnScreen(box);
  const headTop = useMemo(() => headTopOf(customization), [customization]);
  const playback = useRef<Playback>({ clock: 0, start: null, nextAt: 0.7 + Math.random() * 0.9, rot: 0, rotBase: 0, replay: false });
  const gapKey = gap.join("-");
  const budget = useFigurePlayBudget();
  const [turn, setTurn] = useState(false);
  const member = useRef<PlayMember | null>(null);
  const wasStill = useRef(false);
  const holding = useRef(hold);

  // A different move starts over (after a short idle).
  useEffect(() => {
    playback.current = { ...playback.current, start: null, nextAt: playback.current.clock + 0.7 + Math.random() * 0.9 };
  }, [def]);

  useEffect(() => {
    if (!budget || !box || !def) return;
    const m: PlayMember = {
      el: box,
      setLive: (live, delayS) => {
        if (live) {
          const pb = playback.current;
          pb.start = null;
          pb.nextAt = pb.clock + delayS;
        }
        setTurn(live);
      },
      hurry: () => {
        const pb = playback.current;
        if (pb.start === null) pb.nextAt = pb.clock;
      },
    };
    member.current = m;
    const leave = budget.join(m);
    return () => {
      leave();
      member.current = null;
      setTurn(false);
    };
  }, [budget, box, def]);

  // After the join above (a re-joined member starts out unseen).
  useEffect(() => {
    if (member.current) budget?.setVisible(member.current, onScreen && !reduce);
  }, [budget, box, def, onScreen, reduce]);

  // Hover or keyboard focus anywhere on the store item (`data-figure-hover`) plays it out of turn.
  useEffect(() => {
    if (!budget || !box) return;
    const target = box.closest<HTMLElement>("[data-figure-hover]") ?? box;
    const wake = () => {
      if (member.current) budget.wake(member.current);
    };
    target.addEventListener("pointerenter", wake);
    target.addEventListener("focusin", wake);
    return () => {
      target.removeEventListener("pointerenter", wake);
      target.removeEventListener("focusin", wake);
    };
  }, [budget, box]);

  const running = onScreen && (!budget || turn);
  useEffect(() => {
    if (!rig || !def) return;
    if (still) {
      const move = moveFor(def.id, headTop);
      rig.apply(move.frame(move.duration * 0.5));
      wasStill.current = true;
      return;
    }
    if (wasStill.current) {
      // Asked to play (hover, hold, focus): it starts now, not after the idle's random wait.
      wasStill.current = false;
      const pb = playback.current;
      if (pb.start === null) pb.nextAt = pb.clock;
    }
    if (reduce) {
      rig.apply(ballId === undefined ? POSTER : PORTRAIT_POSE);
      return;
    }
    if (!running) return;
    const move = moveFor(def.id, headTop);
    const pb = playback.current;
    const begin = () => {
      pb.start = pb.clock;
      pb.rotBase = pb.rot;
      pb.replay = false;
    };
    if (pb.replay) begin();
    let last = -1;
    // Only the wall clock's baseline restarts on resume; where playback was is kept.
    let lastMs = -1;
    const stop = onFigureFrame((ms) => {
      if (lastMs < 0) lastMs = ms;
      pb.clock += (Math.max(0, ms - lastMs) / 1000) * speed;
      lastMs = ms;
      if (pb.start === null && pb.clock >= pb.nextAt && !holding.current) begin();
      if (pb.start !== null) {
        const t = pb.clock - pb.start;
        if (t < move.duration) {
          const f = playFrame(def.id, t, pb.clock, headTop, ballId !== undefined);
          pb.rot = pb.rotBase + f.ball.rot;
          rig.apply({ ...f, ball: { ...f.ball, rot: pb.rot } });
          last = ms;
          return;
        }
        pb.start = null;
        if (budget && member.current) {
          // Its turn is over: it holds the idle pose the move blended back into (also when a long frame skipped
          // the move's last frames) until its next turn.
          pb.nextAt = Infinity;
          rig.apply(ballId === undefined ? idleFrame(pb.clock, pb.rot) : PORTRAIT_POSE);
          budget.done(member.current);
          return;
        }
        pb.nextAt = pb.clock - t + Math.max(move.duration + MIN_IDLE, between(gap));
      }
      // The idle is slow: ~20 fps is plenty.
      if (ms - last < 48) return;
      last = ms;
      rig.apply(ballId === undefined ? idleFrame(pb.clock, pb.rot) : PORTRAIT_POSE);
    });
    return () => {
      stop();
      // A turn taken away mid-trick (scrolled away): it waits for the next one standing, not frozen in mid-air.
      if (budget && pb.start !== null) {
        pb.start = null;
        pb.rot = pb.rotBase;
        rig.apply(ballId === undefined ? idleFrame(pb.clock, pb.rot) : PORTRAIT_POSE);
      }
    };
    // `gap` is read through gapKey.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rig, def, reduce, running, gapKey, speed, headTop, budget, still, ballId]);

  useEffect(() => {
    const was = holding.current;
    holding.current = hold;
    if (was && !hold) playback.current.nextAt = playback.current.clock;
  }, [hold]);

  useEffect(() => {
    if (replay === undefined) return;
    // Restart now (or as soon as the loop runs); a replay during a play starts it over.
    const pb = playback.current;
    pb.replay = true;
    pb.nextAt = pb.clock;
    pb.start = null;
  }, [replay]);

  if (!def) {
    if (ballId !== undefined) return <CardRig customization={customization} frame={PORTRAIT_POSE} ballId={ballId} className={className} style={style} />;
    return (
      <div className={className} style={style}>
        <AvatarPreview customization={customization} width="100%" fullBody />
      </div>
    );
  }

  return (
    <div
      ref={setBox}
      className={className}
      style={style}
      data-card-animation={def.id}
      onPointerEnter={() => {
        const pb = playback.current;
        if (pb.start === null) pb.nextAt = pb.clock;
      }}
    >
      <CardRig customization={customization} ballId={ballId} onRig={setRig} />
    </div>
  );
}
