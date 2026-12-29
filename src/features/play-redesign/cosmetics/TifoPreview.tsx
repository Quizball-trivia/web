"use client";

import { useEffect, useMemo, useRef } from "react";

import { CrowdDriver } from "@/features/stadium/crowdDriver";
import { PROP_FLAG, PROP_LINK, PROP_SCARF, PROP_TORCH, PROP_TWIRL, SHAPE_CARD } from "@/features/stadium/crowd/mechanics";
import { findScene, type CrowdScene } from "@/features/stadium/crowd/scenes";
import { useClub } from "@/hooks/useClub";
import { seatColors } from "@/features/zone-match/zoneMatch.crowd";
import { MATCHDAY_MIX, tifoScene } from "@/features/zone-match/zoneMatch.tifos";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/auth.store";
import type { AvatarCustomization } from "@/types/game";

/* A tifo's live mini preview: the far stand's card wall (the middle of it) drawn from the same crowd scene the match
   plays, card by card, while it is on screen. Matchday Mix cycles a few famous tifos. */

const MIX = ["milan-devil", "copenhagen-lion", "celtic-lisbon"];
/** Columns of the wall shown (its middle, where the pictures are). */
const COLS = 64;
const STAND = "#0e1a33";
const PITCH = "#1f6b3a";

/** Your two colours (jersey or favourite club), for the tifos played in your colours. */
export function useMyColors(): [string, string] {
  const user = useAuthStore((s) => s.user);
  const avatar = (user?.avatar_customization ?? null) as AvatarCustomization | null;
  const club = (user as { favorite_club?: string | null } | null)?.favorite_club ?? null;
  const clubColor = useClub(club)?.primaryColor;
  return useMemo(() => seatColors({ avatarCustomization: avatar, clubColor }), [avatar, clubColor]);
}

export function TifoPreview({ id, className, playing = true, colors: given }: { id: string; className?: string; playing?: boolean; colors?: [string, string] }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const mine = useMyColors();
  // Someone else's profile: their colours, not the viewer's.
  const colors = given ?? mine;
  const scenes = useMemo<CrowdScene[]>(() => (id === MATCHDAY_MIX ? MIX.map(findScene) : [tifoScene(id, colors) ?? findScene("idle")]), [id, colors]);

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const ctx = el.getContext("2d");
    if (!ctx) return;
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

    let which = 0;
    let started = 0;
    const start = (now: number) => {
      driver.setScene(scenes[which % scenes.length]);
      started = now;
    };
    const length = (s: CrowdScene) => (s.mechanic.loops ? 7 : (s.mechanic.duration ?? s.mechanic.stillAt) + 2.5);

    const draw = () => {
      const st = driver.state;
      ctx.fillStyle = STAND;
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = PITCH;
      ctx.fillRect(0, top + rows * ch + 4, W, 8);
      const pal = driver.palette;
      for (let r = 0; r < rows; r += 1) {
        for (let c = 0; c < cols; c += 1) {
          const i = south.index[r * south.cols + c0 + c];
          if (i < 0 || st.scale[i] <= 0.01) continue;
          const x = c * cw;
          const y = top + r * ch + Math.max(-2, Math.min(2, st.oy[i] * 3));
          if (st.shape[i] === SHAPE_CARD || st.color[i] !== 0) {
            ctx.fillStyle = driver.colorTable[driver.colorIndex(i)];
            ctx.fillRect(x, y, cw - 0.5, ch - 0.5);
            continue;
          }
          ctx.fillStyle = driver.colorTable[driver.colorIndex(i)];
          ctx.globalAlpha = 0.55;
          ctx.fillRect(x + 1, y + 2, 2, 3);
          ctx.globalAlpha = 1;
          const prop = st.prop[i];
          const pc = pal.length ? pal[st.propColor[i] % pal.length] : "#fff";
          if (prop === PROP_SCARF || prop === PROP_LINK || prop === PROP_TWIRL) {
            ctx.fillStyle = pc;
            ctx.fillRect(x - 0.5, y, cw, 1.6);
          } else if (prop === PROP_FLAG) {
            ctx.fillStyle = pc;
            ctx.fillRect(x + 1, y - 2, 4, 3);
          } else if (prop === PROP_TORCH) {
            ctx.fillStyle = pc;
            ctx.globalAlpha = 0.9 * Math.max(0.2, st.propA[i]);
            ctx.beginPath();
            ctx.arc(x + 2, y + 1, 1.6, 0, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = 1;
          }
        }
      }
    };

    let raf = 0;
    let last = 0;
    let visible = false;
    const loop = (ms: number) => {
      raf = requestAnimationFrame(loop);
      if (!visible || ms - last < 33) return;
      const now = ms / 1000;
      const dt = last ? Math.min(0.05, now - last / 1000) : 0;
      last = ms;
      if (!started) start(now);
      else if (now - started > length(scenes[which % scenes.length])) {
        which += 1;
        start(now);
      }
      driver.advance(dt);
      draw();
    };
    // A still frame first (reduced motion and off-screen cards keep it).
    driver.setScene(scenes[0]);
    driver.advance(0.05);
    for (let k = 0; k < Math.ceil(scenes[0].mechanic.stillAt / 0.05); k += 1) driver.advance(0.05);
    draw();
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    if (!playing || reduced) return;
    const observer = typeof IntersectionObserver !== "undefined" ? new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; }) : null;
    if (observer) observer.observe(el);
    else visible = true;
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      observer?.disconnect();
    };
  }, [scenes, playing]);

  return <canvas ref={canvas} className={cn("block w-full rounded-[8px] [image-rendering:pixelated]", className)} aria-hidden data-tifo-preview={id} />;
}
