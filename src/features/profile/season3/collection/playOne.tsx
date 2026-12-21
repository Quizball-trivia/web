"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

import { useOnScreen, usePrefersReducedMotion } from "@/features/card-animations/CardFigure";

/**
 * One collection item plays its animation at a time (hover on desktop, press-and-hold on phones); the rest stay still
 * pictures. Leaving the screen or the pointer stops it; reduced motion never plays.
 */
interface PlayOne {
  active: string | null;
  play: (key: string | null) => void;
}

const Ctx = createContext<PlayOne>({ active: null, play: () => undefined });

export function PlayOneProvider({ children }: { children: ReactNode }) {
  const [active, setActive] = useState<string | null>(null);
  const value = useMemo(() => ({ active, play: setActive }), [active]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

/** Whether this item plays now, and the handlers that start / stop it. `el` is the tile (off screen stops it). */
export function usePlayOne(key: string, el: HTMLElement | null) {
  const { active, play } = useContext(Ctx);
  const reduce = usePrefersReducedMotion();
  const onScreen = useOnScreen(active === key ? el : null);
  const mine = active === key;
  useEffect(() => {
    if (mine && el && !onScreen) {
      // Give the observer its first answer before stopping (it starts false).
      const t = setTimeout(() => play(null), 400);
      return () => clearTimeout(t);
    }
  }, [mine, el, onScreen, play]);
  // A tile that goes away while playing (a scope change) hands the turn back.
  useEffect(() => () => {
    if (mine) play(null);
  }, [mine, play]);
  const start = useCallback(() => {
    if (!reduce) play(key);
  }, [reduce, play, key]);
  const stop = useCallback(() => {
    if (mine) play(null);
  }, [mine, play]);
  return { playing: mine && !reduce, start, stop };
}
