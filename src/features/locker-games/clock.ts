"use client";

import { useEffect, useLayoutEffect, useRef } from "react";

import { useOnScreen, usePrefersReducedMotion } from "@/features/card-animations/CardFigure";
import { onFigureFrame } from "@/features/card-animations/ticker";

/** The viewer's setting for other players' moments (EMOTES §3.4): the whole moment, a 1 s version, or a still. */
export type PlayMode = "full" | "short" | "off";

export interface SceneTiming {
  /** Seconds the moment lasts in Full and in Short. */
  full: number;
  short: number;
}

/** Frame times while any scene plays (dev: read by the perf script). */
declare global {
  interface Window {
    __lockerFrames?: number[];
  }
}

/**
 * Drives one scene's moment on the shared figure ticker: plays once when it first comes on screen (and on every
 * replay), pauses off screen and in a hidden tab, and holds its last frame. Off and reduced motion draw the still
 * (`render(still, mode)`, with `still` the moment's best frame) and never start the loop. `render` poses the scene
 * through refs: no React render per frame.
 */
export function useSceneClock(
  box: HTMLElement | null,
  timing: SceneTiming,
  mode: PlayMode,
  replay: number,
  render: (t: number, mode: PlayMode) => void,
  still: number,
) {
  const reduce = usePrefersReducedMotion();
  const onScreen = useOnScreen(box);
  const state = useRef({ t: 0, done: false, key: -1, mode: mode as PlayMode, drawn: null as null | [number, PlayMode] });
  const draw = useRef(render);
  const paint = useRef((t: number, m: PlayMode) => {
    state.current.drawn = [t, m];
    draw.current(t, m);
  });
  useLayoutEffect(() => {
    draw.current = render;
  });
  // Elements a phase switch mounts (a list-end card, a results screen) get the held frame after each commit.
  useLayoutEffect(() => {
    const held = state.current.drawn;
    if (held) draw.current(held[0], held[1]);
  });

  const effective: PlayMode = reduce ? "off" : mode;
  const length = effective === "short" ? timing.short : timing.full;

  useEffect(() => {
    const s = state.current;
    if (s.key !== replay || s.mode !== effective) {
      s.key = replay;
      s.mode = effective;
      s.t = 0;
      s.done = false;
    }
    if (effective === "off") {
      paint.current(still, "off");
      s.done = true;
      return;
    }
    if (s.done) {
      paint.current(length, effective);
      return;
    }
    paint.current(s.t, effective);
    if (!onScreen) return;
    let last = -1;
    const stop = onFigureFrame((ms) => {
      if (last >= 0) {
        const dt = Math.min(0.1, (ms - last) / 1000);
        s.t += dt;
        if (process.env.NODE_ENV === "development") {
          const log = (window.__lockerFrames ??= []);
          if (log.length < 5000) log.push(ms - last);
        }
      }
      last = ms;
      if (s.t >= length) {
        s.t = length;
        s.done = true;
        paint.current(length, effective);
        stop();
        return;
      }
      paint.current(s.t, effective);
    });
    return stop;
  }, [onScreen, effective, replay, length, still]);
}

/* ── timeline helpers (seconds) ─────────────────────────────────────────────────────────────────────────────── */

export const clamp01 = (u: number) => Math.min(1, Math.max(0, u));
export const smooth = (u: number) => {
  const k = clamp01(u);
  return k * k * (3 - 2 * k);
};
/** 0 → 1 over [a, b]. */
export const span = (t: number, a: number, b: number) => clamp01((t - a) / (b - a));
/** 0 → 1 → 0 over [a, b] with `edge` seconds of fade at each end. */
export const window_ = (t: number, a: number, b: number, edge = 0.18) => Math.min(span(t, a, a + edge), 1 - span(t, b - edge, b));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
/** A springy 0 → 1 (overshoots a little, settles). */
export const pop = (u: number) => {
  const k = clamp01(u);
  return 1 - Math.cos(k * Math.PI * 2.2) * Math.exp(-k * 5.5);
};

export function setStyle(el: HTMLElement | SVGElement | null | undefined, transform: string | null, opacity?: number) {
  if (!el) return;
  if (transform !== null && el.style.transform !== transform) el.style.transform = transform;
  if (opacity !== undefined) {
    const o = opacity >= 0.999 ? "1" : opacity <= 0.001 ? "0" : opacity.toFixed(3);
    if (el.style.opacity !== o) el.style.opacity = o;
  }
}
