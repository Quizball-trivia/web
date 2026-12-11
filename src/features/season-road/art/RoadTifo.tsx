"use client";

import { useEffect, useMemo, useRef } from "react";

import { CrowdDriver } from "@/features/stadium/crowdDriver";
import { SHAPE_CARD } from "@/features/stadium/crowd/mechanics";
import { cn } from "@/lib/utils";
import { ROAD_TIFO_SCENES, type RoadTifoId } from "./roadTifoScenes";

export type { RoadTifoId };

const COLS = 64;
/** The canvas's width ÷ height (64 columns of 4 px over the stand's rows of 6 px, plus the roof and pitch strips). */
export const TIFO_ASPECT = 256 / 100;
const STAND = "#0e1a33";
const PITCH = "#1f6b3a";

/** A Road tifo's live preview on the far stand's card wall; one still frame with reduced motion or `playing` off. */
export function RoadTifo({ id, playing = true, className }: { id: RoadTifoId; playing?: boolean; className?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useMemo(() => ROAD_TIFO_SCENES[id], [id]);

  useEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext("2d");
    if (!el || !ctx) return;
    const driver = new CrowdDriver();
    const { south } = driver.crowd;
    const c0 = Math.max(0, Math.floor((south.cols - COLS) / 2));
    const cols = Math.min(COLS, south.cols);
    const rows = south.rows;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const cw = 4;
    const ch = 6;
    const top = 10;
    const W = cols * cw;
    const H = top + rows * ch + 12;
    el.width = W * dpr;
    el.height = H * dpr;
    ctx.scale(dpr, dpr);
    const draw = () => {
      const st = driver.state;
      ctx.fillStyle = STAND;
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = PITCH;
      ctx.fillRect(0, top + rows * ch + 4, W, 8);
      for (let r = 0; r < rows; r += 1) {
        for (let c = 0; c < cols; c += 1) {
          const i = south.index[r * south.cols + c0 + c];
          if (i < 0 || st.scale[i] <= 0.01) continue;
          const x = c * cw;
          const y = top + r * ch + Math.max(-2, Math.min(2, st.oy[i] * 3));
          ctx.fillStyle = driver.colorTable[driver.colorIndex(i)];
          if (st.shape[i] === SHAPE_CARD || st.color[i] !== 0) ctx.fillRect(x, y, cw - 0.5, ch - 0.5);
          else {
            ctx.globalAlpha = 0.55;
            ctx.fillRect(x + 1, y + 2, 2, 3);
            ctx.globalAlpha = 1;
          }
        }
      }
    };
    driver.setScene(scene);
    for (let k = 0; k <= Math.ceil(scene.mechanic.stillAt / 0.05); k += 1) driver.advance(0.05);
    draw();
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    if (!playing || reduced) return;
    let raf = 0;
    let last = 0;
    let started = 0;
    let visible = false;
    // Straight into the next showing: the stand drops its cards only briefly between plays.
    const length = (scene.mechanic.duration ?? scene.mechanic.stillAt) + 0.4;
    const loop = (ms: number) => {
      raf = requestAnimationFrame(loop);
      if (!visible || ms - last < 33) return;
      const now = ms / 1000;
      const dt = last ? Math.min(0.05, now - last / 1000) : 0;
      last = ms;
      // The first play carries on from the still frame already drawn; later ones start the show over.
      if (!started) started = now - scene.mechanic.stillAt;
      else if (now - started > length) {
        driver.setScene(scene);
        started = now;
      }
      driver.advance(dt);
      draw();
    };
    const observer = typeof IntersectionObserver !== "undefined" ? new IntersectionObserver(([e]) => { visible = e.isIntersecting; }) : null;
    if (observer) observer.observe(el);
    else visible = true;
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      observer?.disconnect();
    };
  }, [scene, playing]);

  return <canvas ref={canvas} className={cn("block w-full rounded-[8px] object-contain [image-rendering:pixelated]", className)} aria-hidden data-road-tifo={id} />;
}
