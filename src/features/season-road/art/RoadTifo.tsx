"use client";

import { useEffect, useMemo, useRef } from "react";

import { CrowdDriver } from "@/features/stadium/crowdDriver";
import { mosaic, type Mechanic } from "@/features/stadium/crowd/mechanics";
import { textToGrid } from "@/features/stadium/crowd/pixel-font";
import type { CrowdScene } from "@/features/stadium/crowd/scenes";
import type { MosaicSprite } from "@/features/stadium/crowd/sprites";
import { SHAPE_CARD } from "@/features/stadium/crowd/mechanics";
import { cn } from "@/lib/utils";

/*
 * The Road's two tifos: card mosaics on the far stand, played by the same crowd engine as the store's tifos (the
 * card-by-card reveal, then the picture's own story). Drawn the way TifoPreview draws a store tifo.
 */

const clamp01 = (n: number) => Math.max(0, Math.min(1, n));
const progress = (t: number, start: number, length: number) => clamp01((t - start) / length);
const wall = (cell: MosaicSprite["cell"]): MosaicSprite => ({ cols: 0, rows: 0, full: true, animated: true, cell });
const story: Mechanic = { ...mosaic, stillAt: 5, duration: 6.5, loops: false };

/** Distance to a five-point star (negative inside), centred, point up. */
function star5(x: number, y: number, r: number): number {
  const k1x = 0.809016994375;
  const k1y = -0.587785252292;
  let px = Math.abs(x);
  let py = -y;
  let d = 2 * Math.max(k1x * px + k1y * py, 0);
  px -= d * k1x;
  py -= d * k1y;
  d = 2 * Math.max(-k1x * px + k1y * py, 0);
  px -= d * -k1x;
  py -= d * k1y;
  px = Math.abs(px);
  py -= r;
  const rf = 0.45;
  const bax = rf * -k1y - 0;
  const bay = rf * k1x - 1;
  const h = Math.max(0, Math.min(r, (px * bax + py * bay) / (bax * bax + bay * bay)));
  const dx = px - bax * h;
  const dy = py - bay * h;
  return Math.hypot(dx, dy) * Math.sign(py * bax - px * bay);
}


/** Rising Star (L4): a gold star climbs the stand trailing gold, bursts in a ring of light, then shines with rays. */
const risingStar = wall((c, r, t, cols, rows) => {
  const x = (c - (cols - 1) / 2) * 0.82;
  const cy = (rows - 1) / 2;
  const rise = (1 - progress(t, 0.5, 1.8)) * rows * 1.2;
  const y = r - cy - rise;
  const d = star5(x, y, 5.4);
  if (d < -0.55) return 2;
  if (d < 0.35) return 3;
  if (t < 2.3 && Math.abs(x) < 1.2 && y > 5 && y < 5 + rise * 0.8) return 2;
  const burst = progress(t, 2.3, 0.9);
  if (burst > 0 && burst < 1) {
    const ring = burst * 26;
    if (Math.abs(Math.hypot(x, (r - cy) * 1.6) - ring) < 1.6) return 3;
  }
  if (t > 3.2) {
    const a = Math.atan2(r - cy, x);
    const rr = Math.hypot(x, (r - cy) * 1.4);
    const spin = t * 0.6;
    if (rr > 8 && rr < 30 && Math.abs(Math.sin((a + spin) * 4)) < 0.16) return 1;
  }
  return 0;
});

/** Floodlights On (L35): a dark stand; four lamps switch on one by one with their light cones, SEASON 3 lights up, the
 * whole stand flashes. */
const SEASON = textToGrid("SEASON 3");
const floodlightsOn = wall((c, r, t, cols, rows) => {
  const x = c - Math.floor(cols / 2);
  const textTop = Math.max(3, Math.floor((rows - 7) / 2) + 1);
  const on = SEASON.on(x + Math.floor(SEASON.cols / 2), r - textTop);
  if (on && t > 2.4) return t > 4.2 && t < 4.5 ? 3 : 2;
  for (let i = 0; i < 2; i++) {
    const side = i === 0 ? -1 : 1;
    const lampX = side * 29;
    const lit = t > 0.8 + i * 0.5;
    if (r <= 1 && Math.abs(x - lampX) <= 2) return lit ? 3 : 1;
    if (r > 1 && x === lampX) return 1;
    if (lit && r > 1 && r < textTop + 9) {
      const fade = progress(t, 0.8 + i * 0.5, 0.4) * (1 - progress(t, 3.2, 0.6));
      const edge = lampX - side * (r - 1) * 2.6;
      if (fade > 0.2 && (side < 0 ? x > lampX && x < edge : x < lampX && x > edge) && (r + c) % 2 === 0) return 4;
    }
  }
  if (t > 4.2 && t < 4.5 && Math.abs(x) < 26) return 4;
  return 0;
});

export type RoadTifoId = "rising-star" | "floodlights-on";

const SCENES: Record<RoadTifoId, CrowdScene> = {
  "rising-star": { id: "road-rising-star", label: "Rising Star", team: "Season Road", blurb: "", mechanic: story, palette: ["#0B1633", "#1D3A7A", "#FFC83A", "#FFFFFF"], sprite: risingStar },
  "floodlights-on": { id: "road-floodlights-on", label: "Floodlights On", team: "Season Road", blurb: "", mechanic: story, palette: ["#060D1F", "#3A4560", "#FFD23F", "#FFFFFF", "#FFE9A6"], sprite: floodlightsOn },
};

const COLS = 64;
/** The canvas's width ÷ height (64 columns of 4 px over the stand's rows of 6 px, plus the roof and pitch strips). */
export const TIFO_ASPECT = 256 / 100;
const STAND = "#0e1a33";
const PITCH = "#1f6b3a";

/** A Road tifo's live preview on the far stand's card wall; one still frame with reduced motion or `playing` off. */
export function RoadTifo({ id, playing = true, className }: { id: RoadTifoId; playing?: boolean; className?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useMemo(() => SCENES[id], [id]);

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
