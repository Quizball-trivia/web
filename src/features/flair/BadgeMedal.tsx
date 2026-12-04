/**
 * Badges: the approved crest art (art/badgeImages, one image per design and metal); art without an image falls back to
 * the flat SVG icon set in art/BadgeIcons, and a badge with no art at all to a plain generic medal. Locked: the bronze
 * badge in greys, with a lock.
 */

import { Award, Lock } from "lucide-react";

import { cn } from "@/lib/utils";
import { ClassicIcon, GlyphIcon, type ClassicId, type GlyphId } from "./art/BadgeIcons";
import { badgeArtImage } from "./art/badgeImages";

export type Grade = "bronze" | "silver" | "gold" | "single";
export type Glyph = GlyphId;

export type BadgeArt = { classic: ClassicId } | { glyph: Glyph };

/** The previous round's generated medal art (kept for the concepts strip). */
export function badgeSrc(art: BadgeArt, grade: Grade, small: boolean) {
  const name = "classic" in art ? `classic-${art.classic}` : `${art.glyph}-${grade === "single" ? "gold" : grade}`;
  return `/assets/flair/badges/${name}${small ? "-sm" : ""}.webp`;
}

/**
 * One badge. `size` in px; `tiny` (≤ 22 px, match cards) drops the lock and pip. `pip` is a short label under the
 * badge ("×2", "30"). `art` null: a badge the client has no art for (the generic medal).
 */
export function BadgeMedal({ art, grade, size = 56, locked = false, tiny = false, pip, label, className }: {
  art: BadgeArt | null;
  grade: Grade;
  size?: number;
  locked?: boolean;
  tiny?: boolean;
  pip?: string;
  /** Accessible name (the badge is an image). */
  label?: string;
  className?: string;
}) {
  const spoken = label ? [label, grade === "single" ? null : grade, locked ? "locked" : null].filter(Boolean).join(", ") : undefined;
  const shown = locked || grade === "single" ? "bronze" : grade;
  const detail = size > 30;
  const image = art ? badgeArtImage(art, shown) : null;
  return (
    <span
      className={cn("relative inline-flex shrink-0 items-center justify-center", className)}
      style={{ width: size, height: size }}
      role={label ? "img" : undefined}
      aria-label={spoken}
      aria-hidden={label ? undefined : true}
      data-badge-grade={grade}
      data-badge-art={art ? ("classic" in art ? art.classic : art.glyph) : "generic"}
      data-locked={locked || undefined}
    >
      {image ? (
        // eslint-disable-next-line @next/next/no-img-element -- static art in two pre-cut sizes (srcSet); the span names it inside role="img".
        <img
          src={image.src}
          srcSet={image.srcSet}
          sizes={`${size}px`}
          width={size}
          height={size}
          alt={spoken ?? ""}
          loading="lazy"
          decoding="async"
          draggable={false}
          className={cn("size-full object-contain", locked && "opacity-50 grayscale")}
        />
      ) : art ? (
        <svg viewBox="0 0 64 64" className={cn("size-full overflow-visible", locked && "opacity-50 grayscale")} aria-hidden>
          {"classic" in art ? <ClassicIcon id={art.classic} detail={detail} /> : <GlyphIcon id={art.glyph} grade={shown} detail={detail} />}
        </svg>
      ) : (
        <span className={cn("flex size-full items-center justify-center rounded-full bg-white/10 ring-1 ring-white/15", locked && "opacity-50")} aria-hidden>
          <Award className="text-white/60" style={{ width: size * 0.55, height: size * 0.55 }} strokeWidth={2} />
        </span>
      )}
      {locked && !tiny && (
        <span className="absolute -bottom-0.5 -right-0.5 flex items-center justify-center rounded-full bg-surface-page ring-2 ring-surface-play-card" style={{ width: size * 0.36, height: size * 0.36 }}>
          <Lock className="text-white/70" style={{ width: size * 0.2, height: size * 0.2 }} strokeWidth={2.6} />
        </span>
      )}
      {pip && !locked && !tiny && (
        <span
          className="absolute -bottom-1 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-surface-page px-1.5 font-poppins font-black leading-[1.35] text-white ring-1 ring-white/25"
          style={{ fontSize: Math.max(9, Math.round(size * 0.19)) }}
        >
          {pip}
        </span>
      )}
    </span>
  );
}
