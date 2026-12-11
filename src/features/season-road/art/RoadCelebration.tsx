"use client";

import { useCallback, useLayoutEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/auth.store";
import type { AvatarCustomization } from "@/types/game";
import { AvatarFullBody, applyFullBodyPose, type FullBodyEls } from "@/features/zone-match/AvatarFullBody";
import { FULL_GROUND, FULL_H, FULL_W } from "@/features/zone-match/zoneMatch.fullBody";
import { INTO_SLIDE, LIFT_WINDOW, RAISE, ROAD_CELEBRATION, ROAD_CELEBRATION_ICONIC, ROAD_CELEBRATION_LIVE, RUN, SCISSOR } from "./roadCelebrations";

export { LIFT_WINDOW };

/** The Finisher's cup, held overhead in both fists. */
function Cup({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`} stroke="#0A1620" strokeWidth={6} strokeLinejoin="round">
      <path d="M-58 -78 H58 C58 -20 30 6 10 12 V40 H34 V62 H-34 V40 H-10 V12 C-30 6 -58 -20 -58 -78Z" fill="#FFD23F" />
      <path d="M-58 -64 C-96 -64 -94 -10 -46 -10 M58 -64 C96 -64 94 -10 46 -10" fill="none" />
      <path d="M-36 -64 C-36 -36 -22 -16 -6 -10" fill="none" stroke="#FFF4C2" strokeWidth={8} strokeLinecap="round" />
      <path d="M40 -100 l6 14 14 6 -14 6 -6 14 -6 -14 -14 -6 14 -6Z" fill="#FFFFFF" strokeWidth={3} />
    </g>
  );
}

/** The player's own figure doing a Road celebration: a telling still frame, or the whole move looping while `playing`. */
export type RoadCelebrationId = "slide" | "scissor" | "iconic";

/** A move's reach over its whole length, as fractions of the figure's box (may run past 0–1: lifts, raised arms, cup). */
interface Envelope {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

const FULL_BOX: Envelope = { x0: 0, y0: 0, x1: 1, y1: 1 };
const SAMPLES = 36;
const PAD = 0.02;
/** Per move and look: measured once, every tile and hero of that move reuses it. */
const envelopes = new Map<string, Envelope>();

const GRAPHICS = "path, circle, ellipse, rect, polygon, polyline, line, image, use";

/**
 * Plays the move through once, off-paint (inside a layout effect), and unions every drawn part's box at each step, so the
 * figure is scaled and centred to everything the animation ever covers, not to its first frame.
 */
function measureEnvelope(stage: HTMLElement, figure: HTMLElement, upper: HTMLElement | null, show: (t: number) => void, length: number, cupAt: (t: number) => boolean): Envelope | null {
  const box = stage.getBoundingClientRect();
  if (box.width < 2 || box.height < 2) return null;
  // The head and jersey are pictures (the avatar's layers): their box stands for them, once they have loaded.
  if (!upper || upper.getBoundingClientRect().height < box.height * 0.2) return null;
  const parts: Element[] = [...figure.querySelectorAll<SVGGraphicsElement>(GRAPHICS), upper];
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (let i = 0; i <= SAMPLES; i += 1) {
    const t = (i / SAMPLES) * length;
    show(t);
    const cup = cupAt(t);
    for (const el of parts) {
      if (!cup && el.closest("[data-road-cup]")) continue;
      const r = el.getBoundingClientRect();
      if (r.width === 0 && r.height === 0) continue;
      x0 = Math.min(x0, r.left);
      y0 = Math.min(y0, r.top);
      x1 = Math.max(x1, r.right);
      y1 = Math.max(y1, r.bottom);
    }
  }
  if (!Number.isFinite(x0)) return null;
  return {
    x0: (x0 - box.left) / box.width - PAD,
    y0: (y0 - box.top) / box.height - PAD,
    x1: (x1 - box.left) / box.width + PAD,
    y1: (y1 - box.top) / box.height + PAD,
  };
}

/**
 * Fills its box (give it a width and a height): the figure is scaled and centred so the whole move, every frame of it,
 * stays inside. Measured on the player's own look, since hair and kit change the reach.
 */
export function RoadCelebrationFigure({ id, playing = false, className }: { id: RoadCelebrationId; playing?: boolean; className?: string }) {
  const customization = useAuthStore((st) => st.user?.avatar_customization ?? null) as AvatarCustomization | null;
  const celebration = id === "iconic" ? ROAD_CELEBRATION_ICONIC : id === "scissor" ? ROAD_CELEBRATION_LIVE : ROAD_CELEBRATION;
  const trophy = useRef<SVGGElement>(null);
  const [els, setEls] = useState<FullBodyEls | null>(null);
  const stage = useRef<HTMLDivElement>(null);
  const fig = useRef<HTMLDivElement>(null);
  const onEls = useCallback((next: FullBodyEls) => setEls(next), []);
  const key = `${id}|${JSON.stringify(customization ?? {})}`;
  const [env, setEnv] = useState<Envelope | null>(() => envelopes.get(key) ?? null);
  /** Bumped to measure again when the avatar's pictures weren't in yet. */
  const [retry, setRetry] = useState(0);

  useLayoutEffect(() => {
    if (!els) return;
    const show = (t: number) => {
      const f = celebration.frame(Math.min(t, celebration.length));
      applyFullBodyPose(els, f.body);
      if (fig.current) fig.current.style.transform = `translate(${f.shift.toFixed(1)}%, ${(-f.lift).toFixed(1)}%) rotate(${f.tilt.toFixed(1)}deg) rotateY(${f.spin.toFixed(0)}deg)`;
      if (trophy.current) trophy.current.style.opacity = t >= LIFT_WINDOW[0] && t <= LIFT_WINDOW[1] ? "1" : "0";
    };
    if (!envelopes.has(key) && stage.current && fig.current) {
      const measured = measureEnvelope(stage.current, fig.current, els.upper, show, celebration.length, (t) => id === "iconic" && t >= LIFT_WINDOW[0] && t <= LIFT_WINDOW[1]);
      if (measured) {
        envelopes.set(key, measured);
        setEnv(measured);
      } else if (retry < 20) {
        const again = window.setTimeout(() => setRetry((n) => n + 1), 250);
        return () => window.clearTimeout(again);
      }
    } else if (envelopes.get(key) !== env) setEnv(envelopes.get(key) ?? null);
    const reduce = typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const still = id === "iconic" ? RAISE + 0.85 * 0.5 : id === "scissor" ? SCISSOR.run + SCISSOR.crouch + SCISSOR.air * 0.45 : RUN + INTO_SLIDE + 0.5;
    if (!playing || reduce) {
      show(still);
      return;
    }
    let raf = 0;
    // Pick the move up at the still frame, so starting to play doesn't snap the figure back to its first pose.
    const start = performance.now() - still * 1000;
    const loop = celebration.length + 0.6;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      show(((performance.now() - start) / 1000) % loop);
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, [els, celebration, playing, id, key, env, retry]);

  const e = env ?? FULL_BOX;
  const w = e.x1 - e.x0;
  const h = e.y1 - e.y0;
  const aspect = (w * FULL_W) / (h * FULL_H);
  return (
    <div className={cn("relative", className)} style={{ containerType: "size" }} data-road-celebration={id} data-fitted={env ? "" : undefined}>
      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2" style={{ width: `min(100cqw, ${(100 * aspect).toFixed(3)}cqh)`, aspectRatio: aspect }}>
        <div
          ref={stage}
          className="absolute"
          style={{ left: `${(-e.x0 / w) * 100}%`, top: `${(-e.y0 / h) * 100}%`, width: `${100 / w}%`, height: `${100 / h}%` }}
        >
          <div ref={fig} className="relative size-full" style={{ transformOrigin: `50% ${(FULL_GROUND * 100).toFixed(1)}%` }}>
            <AvatarFullBody customization={customization} seed={0} onEls={onEls} style={{ height: "100%" }} movingArms="auto" />
            {id === "iconic" && (
              <svg viewBox={`0 0 ${FULL_W} ${FULL_H}`} className="pointer-events-none absolute inset-0 size-full overflow-visible" aria-hidden>
                <g ref={trophy} data-road-cup style={{ opacity: 0, transition: "opacity 120ms" }}>
                  <Cup x={FULL_W / 2} y={-40} scale={1.7} />
                </g>
              </svg>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
