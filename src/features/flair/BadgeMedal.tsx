/**
 * Badges: the flat icon set in art/BadgeIcons (inline SVG, crisp at every size). Classics are round stickers in
 * their own colour; graded families wear the grade as a flat metal rim plus 1–3 stars, and each family keeps its own
 * silhouette so it still reads at 18 px. Locked: the bronze badge in greys, with a lock.
 */

import { Lock } from "lucide-react";

import { cn } from "@/lib/utils";
import { ClassicIcon, GlyphIcon, type ClassicId, type GlyphId } from "./art/BadgeIcons";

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
 * badge ("×2", "30").
 */
export function BadgeMedal({ art, grade, size = 56, locked = false, tiny = false, pip, label, className }: {
  art: BadgeArt;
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
  return (
    <span
      className={cn("relative inline-flex shrink-0 items-center justify-center", className)}
      style={{ width: size, height: size }}
      role={label ? "img" : undefined}
      aria-label={spoken}
      aria-hidden={label ? undefined : true}
      data-badge-grade={grade}
      data-badge-art={"classic" in art ? art.classic : art.glyph}
      data-locked={locked || undefined}
    >
      <svg viewBox="0 0 64 64" className={cn("size-full overflow-visible", locked && "opacity-50 grayscale")} aria-hidden>
        {"classic" in art ? <ClassicIcon id={art.classic} detail={detail} /> : <GlyphIcon id={art.glyph} grade={shown} detail={detail} />}
      </svg>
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
