"use client";

import { useState } from "react";
import { Lock } from "lucide-react";
import { cn } from "@/lib/utils";
import { PackEmblem, packLook } from "./emblems";
import styles from "./packWrapper.module.css";

export type PackFace = { name: string; imageUrl: string };

export interface PackWrapperProps {
  slug: string;
  /** sm: emblem only (fans, thumbnails); md: the shelf; lg: the buy sheet. */
  size?: "sm" | "md" | "lg";
  title?: string;
  countLabel?: string;
  faces?: readonly PackFace[];
  /** In play: lit edge and holo foil. */
  lit?: boolean;
  locked?: boolean;
  /** Follow the pointer with a slight 3D tilt. */
  tilt?: boolean;
  /** When the arrival shine runs, in ms. */
  delay?: number;
  /** Winter: snow settled on the top seal. */
  snow?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

function Face({ face }: { face: PackFace }) {
  const [failed, setFailed] = useState(false);
  if (failed) return null;
  // eslint-disable-next-line @next/next/no-img-element -- remote player photos of unknown size
  return <img src={face.imageUrl} alt="" loading="lazy" draggable={false} onError={() => setFailed(true)} className={styles.face} />;
}

/** Fixed pseudo-random flakes, the same on every render. */
const rand = (i: number, n: number) => (((Math.sin(i * 12.9898 + n * 78.233) * 43758.5453) % 1) + 1) % 1;
const FLAKES = Array.from({ length: 70 }, (_, i) => ({
  left: rand(i, 1) * 100,
  size: 1.5 + rand(i, 2) * 3.5,
  dur: 5 + rand(i, 3) * 7,
  delay: -rand(i, 4) * 12,
  sway: (rand(i, 5) - 0.5) * 36,
  opacity: 0.35 + rand(i, 6) * 0.6,
}));

/** Gentle snow falling across the parent (which must be positioned). */
export function Snowfall({ count = 24, className }: { count?: number; className?: string }) {
  return (
    <span className={cn(styles.snowfall, className)} aria-hidden="true">
      {FLAKES.slice(0, count).map((flake, i) => (
        <span
          key={i}
          className={styles.flake}
          style={{ left: `${flake.left}%`, width: flake.size, height: flake.size, opacity: flake.opacity, "--dur": `${flake.dur}s`, "--d": `${flake.delay}s`, "--sway": `${flake.sway}px` } as React.CSSProperties}
        />
      ))}
    </span>
  );
}

/** A drift of snow on the top seal, with a few drips over the edge. */
export function SnowCap({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 20" preserveAspectRatio="none" className={cn(styles.snowCap, className)} aria-hidden="true">
      <path d="M0 9C5 3 11 6 16 4s9-3 15 0 8 3 13 0 10-4 16-1 8 4 13 1 9-3 14 0 7 3 13 1v6.5c-3 .2-5 .3-8 0q-1.5 4.5-3 0c-6 .3-11 0-16 .2q-1.4 3.8-2.8 0c-10-.3-18 .2-26 0q-1.2 3.5-2.4 0c-9 .2-16-.2-24 .1q-1.5 4.2-3 0c-3 0-5 .1-6-.1z" fill="#fff" />
      <path d="M0 9C5 3 11 6 16 4s9-3 15 0 8 3 13 0 10-4 16-1 8 4 13 1 9-3 14 0 7 3 13 1" fill="none" stroke="#dbe6ff" strokeWidth=".8" opacity=".9" />
    </svg>
  );
}

export function PackWrapper({ slug, size = "md", title, countLabel, faces, lit, locked, tilt, delay = 0, snow = size !== "sm", className, style }: PackWrapperProps) {
  const move = (event: React.PointerEvent<HTMLSpanElement>) => {
    if (!tilt || event.pointerType !== "mouse" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const el = event.currentTarget;
    const box = el.getBoundingClientRect();
    const x = (event.clientX - box.left) / box.width;
    const y = (event.clientY - box.top) / box.height;
    el.style.setProperty("--ry", `${(x - 0.5) * 18}deg`);
    el.style.setProperty("--rx", `${(0.5 - y) * 14}deg`);
    el.style.setProperty("--mx", `${x * 100}%`);
    el.style.setProperty("--my", `${y * 100}%`);
    el.dataset.tilting = "";
  };
  const leave = (event: React.PointerEvent<HTMLSpanElement>) => {
    const el = event.currentTarget;
    el.style.removeProperty("--rx");
    el.style.removeProperty("--ry");
    delete el.dataset.tilting;
  };
  const showText = size !== "sm";
  return (
    <span
      className={cn(styles.wrap, className)}
      data-size={size}
      data-lit={lit || undefined}
      onPointerMove={tilt ? move : undefined}
      onPointerLeave={tilt ? leave : undefined}
      style={{ "--pack": packLook(slug).color, "--delay": `${delay}ms`, ...style } as React.CSSProperties}
      aria-hidden="true"
    >
      <span className={styles.body}>
        <span className={styles.crimp} />
        {showText && <span className={styles.brand}>QUIZBALL</span>}
        <PackEmblem slug={slug} className={styles.emblem} />
        {showText && faces && faces.length > 0 && (
          <span className={styles.faces}>
            {faces.slice(0, 3).map((face) => <Face key={face.imageUrl} face={face} />)}
          </span>
        )}
        {showText && title && <span className={styles.name}>{title}</span>}
        {showText && (countLabel ? <span className={styles.count}>{countLabel}</span> : <span className="h-[5cqw]" />)}
        {!showText && <span className="h-[9%]" />}
        <span className={cn(styles.crimp, "mt-auto")} />
        {lit && <span className={styles.foil} />}
        <span className={styles.glare} />
        <span className={styles.sheen} />
        {locked && showText && <span className={styles.lock}><Lock className="size-[55%]" strokeWidth={2.75} /></span>}
      </span>
      {snow && <SnowCap />}
    </span>
  );
}
