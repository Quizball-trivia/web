"use client";

import { useEffect, useMemo, useRef } from "react";
import { useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";
import { PLAY_SHARE } from "./draft.clock";
import { MATCH_MINUTES, ballAt, ballPath, homeShape, rivalShape, shifted } from "./draft.match";
import type { MatchGoal, Slot } from "./draft.rules";

const ME = "#58CC02", RIVAL = "#FF4B4B", GOLD = "#FFE500";
interface Spark { x: number; y: number; vx: number; vy: number; born: number; color: string; size: number }

function drawPitch(g: CanvasRenderingContext2D, w: number, h: number, m: number) {
  const pw = w - m * 2, ph = h - m * 1.1;
  g.fillStyle = "#0a3d1c"; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 12; i++) { g.fillStyle = i % 2 ? "#1f7a34" : "#23863a"; g.fillRect(m + (pw * i) / 12, m * 0.55, pw / 12 + 1, ph); }
  const light = g.createRadialGradient(w / 2, h * 0.45, h * 0.1, w / 2, h / 2, w * 0.62);
  light.addColorStop(0, "rgba(255,255,255,0.14)"); light.addColorStop(1, "rgba(0,0,0,0.38)");
  g.fillStyle = light; g.fillRect(0, 0, w, h);
  g.strokeStyle = "rgba(255,255,255,0.62)"; g.lineWidth = Math.max(1, h / 130);
  const top = m * 0.55;
  g.strokeRect(m, top, pw, ph);
  g.beginPath(); g.moveTo(w / 2, top); g.lineTo(w / 2, top + ph); g.stroke();
  g.beginPath(); g.arc(w / 2, top + ph / 2, ph * 0.15, 0, Math.PI * 2); g.stroke();
  for (const left of [true, false]) {
    const box = (depth: number, span: number) => g.strokeRect(left ? m : w - m - pw * depth, top + (ph * (1 - span)) / 2, pw * depth, ph * span);
    box(0.15, 0.58); box(0.055, 0.28);
    const net = ph * 0.2, x = left ? m * 0.25 : w - m, d = m * 0.75;
    g.fillStyle = "rgba(255,255,255,0.16)"; g.fillRect(x, top + (ph - net) / 2, d, net);
    g.save(); g.lineWidth = 0.6; g.strokeStyle = "rgba(255,255,255,0.45)"; g.beginPath();
    for (let i = 1; i < 6; i++) { const y = top + (ph - net) / 2 + (net * i) / 6; g.moveTo(x, y); g.lineTo(x + d, y); }
    for (let i = 1; i < 3; i++) { g.moveTo(x + (d * i) / 3, top + (ph - net) / 2); g.lineTo(x + (d * i) / 3, top + (ph + net) / 2); }
    g.stroke(); g.restore();
    g.strokeStyle = "#fff"; g.strokeRect(x, top + (ph - net) / 2, d, net); g.strokeStyle = "rgba(255,255,255,0.62)";
  }
}

/** The match on a pitch seen from above: your shape in green, theirs in red, and every goal of the result going in at its minute. */
export function DraftMatchCanvas({ seed, round, goals, slots, ms, final, big, className }: {
  seed: string; round: number; goals: MatchGoal[]; slots: Slot[]; /** How long the match is on screen. */ ms: number; final: boolean; big: boolean; className?: string;
}) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLCanvasElement>(null);
  const still = final || !!reduce;
  // One touch of the ball never takes less than about a quarter of a second, however fast the match is played.
  const path = useMemo(() => ballPath(`${seed}|${round}`, goals, Math.min(22, Math.max(6, (270 / (ms * PLAY_SHARE)) * MATCH_MINUTES))), [seed, round, goals, ms]);
  const mine = useMemo(() => homeShape(slots), [slots]);
  const theirs = useMemo(rivalShape, []);

  useEffect(() => {
    const canvas = ref.current;
    const g = canvas?.getContext?.("2d");
    if (!canvas || !g) return;
    let w = 0, h = 0, turf: HTMLCanvasElement | null = null, frame = 0;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const start = performance.now();
    const trail: { x: number; y: number }[] = [];
    const sparks: Spark[] = [];
    let scored = 0, hitAt = -1e9, hitMine = true;
    const ins = path.filter((p) => p.goal);

    const paint = (now: number) => {
      if (!w || !h) return;
      const m = Math.max(12, h * 0.1), pw = w - m * 2, ph = h - m * 1.1, top = m * 0.55;
      const px = (x: number) => m + x * pw, py = (y: number) => top + y * ph;
      const minute = still ? MATCH_MINUTES : Math.min(MATCH_MINUTES, ((now - start) / (ms * PLAY_SHARE)) * MATCH_MINUTES);
      const ball = still ? { x: 0.5, y: 0.5 } : ballAt(path, minute);
      const r = Math.max(3.4, h * 0.034);
      while (!still && scored < ins.length && ins[scored].at <= minute) {
        const goal = ins[scored++];
        hitAt = now; hitMine = goal.goal === "mine";
        for (let i = 0; i < (hitMine ? 34 : 14); i++) {
          const a = (hitMine ? Math.PI : 0) + (i / 34 - 0.5) * 2.6, v = (0.35 + ((i * 37) % 10) / 12) * h * 1.5;
          sparks.push({ x: px(goal.x), y: py(goal.y), vx: Math.cos(a) * v, vy: Math.sin(a) * v - h * 0.35, born: now, color: hitMine ? [GOLD, ME, "#fff"][i % 3] : RIVAL, size: r * (0.35 + (i % 3) * 0.14) });
        }
      }
      const since = (now - hitAt) / 1000;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (since < 0.28 && big) g.translate(Math.sin(now * 0.09) * (0.28 - since) * 14, Math.cos(now * 0.11) * (0.28 - since) * 8);
      if (turf) g.drawImage(turf, 0, 0, w, h);
      if (since < 0.5) {
        const glow = g.createRadialGradient(hitMine ? w : 0, h / 2, 0, hitMine ? w : 0, h / 2, w * 0.5);
        glow.addColorStop(0, hitMine ? `rgba(255,229,0,${0.6 * (1 - since * 2)})` : `rgba(255,75,75,${0.5 * (1 - since * 2)})`); glow.addColorStop(1, "rgba(0,0,0,0)");
        g.fillStyle = glow; g.fillRect(0, 0, w, h);
      }
      const dot = (p: { x: number; y: number }, i: number, color: string) => {
        const s = shifted(p, ball, i, minute), x = px(s.x), y = py(s.y);
        g.fillStyle = "rgba(0,0,0,0.35)"; g.beginPath(); g.ellipse(x + r * 0.25, y + r * 0.55, r, r * 0.6, 0, 0, Math.PI * 2); g.fill();
        g.fillStyle = color; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
        g.strokeStyle = "rgba(255,255,255,0.9)"; g.lineWidth = Math.max(1, r * 0.24); g.stroke();
      };
      theirs.forEach((p, i) => dot(p, i, RIVAL));
      mine.forEach((p, i) => dot(p, i, ME));
      const bx = px(ball.x), by = py(ball.y);
      if (!still) { trail.push({ x: bx, y: by }); if (trail.length > 9) trail.shift(); }
      trail.forEach((p, i) => { g.fillStyle = `rgba(255,255,255,${(i / trail.length) * 0.35})`; g.beginPath(); g.arc(p.x, p.y, r * 0.62 * (i / trail.length), 0, Math.PI * 2); g.fill(); });
      g.fillStyle = "rgba(0,0,0,0.4)"; g.beginPath(); g.ellipse(bx + r * 0.3, by + r * 0.6, r * 0.66, r * 0.36, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#fff"; g.beginPath(); g.arc(bx, by, r * 0.72, 0, Math.PI * 2); g.fill();
      g.strokeStyle = "#07111d"; g.lineWidth = Math.max(0.8, r * 0.16); g.stroke();
      for (const s of sparks) {
        const age = (now - s.born) / 1000;
        if (age > 0.8) continue;
        g.globalAlpha = 1 - age / 0.8; g.fillStyle = s.color;
        g.fillRect(s.x + s.vx * age, s.y + s.vy * age + h * 1.3 * age * age, s.size * 1.7, s.size); g.globalAlpha = 1;
      }
    };
    const size = () => {
      const box = canvas.getBoundingClientRect();
      if (!box.width || !box.height) return;
      w = box.width; h = box.height;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      turf = document.createElement("canvas"); turf.width = canvas.width; turf.height = canvas.height;
      const t = turf.getContext("2d");
      if (t) { t.setTransform(dpr, 0, 0, dpr, 0, 0); drawPitch(t, w, h, Math.max(12, h * 0.1)); }
      if (still) paint(performance.now());
    };
    size();
    const watch = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(size);
    watch?.observe(canvas);
    if (!still) { const loop = (now: number) => { paint(now); frame = requestAnimationFrame(loop); }; frame = requestAnimationFrame(loop); }
    return () => { cancelAnimationFrame(frame); watch?.disconnect(); };
  }, [path, mine, theirs, ms, still, big]);

  return <canvas ref={ref} aria-hidden data-draft-match className={cn("block w-full", className)} />;
}
