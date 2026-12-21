import { useId } from "react";

import { cn } from "@/lib/utils";
import type { PlayerTitleValue } from "./catalog";

const SEAL = Array.from({ length: 24 }, (_, i) => {
  const a = -Math.PI / 2 + (i * Math.PI) / 12;
  const r = i % 2 ? 6.7 : 7.9;
  return `${(8 + r * Math.cos(a)).toFixed(2)},${(8 + r * Math.sin(a)).toFixed(2)}`;
}).join(" ");

const STAR = Array.from({ length: 10 }, (_, i) => {
  const a = -Math.PI / 2 + (i * Math.PI) / 5;
  const r = i % 2 ? 1.6 : 3.7;
  return `${(8 + r * Math.cos(a)).toFixed(2)},${(8.3 + r * Math.sin(a)).toFixed(2)}`;
}).join(" ");

export type SealMetal = "bronze" | "silver" | "gold" | "animated";

const SEAL_STOPS: Record<SealMetal, [string, string, string, string]> = {
  gold: ["#FFF4C2", "#F1CB70", "#A8740F", "#3A2A00"],
  animated: ["#FFF4C2", "#F1CB70", "#A8740F", "#3A2A00"],
  silver: ["#FFFFFF", "#D9DEE6", "#7F8DA0", "#1F2A38"],
  bronze: ["#F8D9B6", "#D99B64", "#6E3A14", "#2A1406"],
};

/** The earned-title seal: a small metal seal with a star, its metal by rarity (animated = gold with a slow glint). */
export function GoldMark({ size = 14, metal = "gold", className }: { size?: number; metal?: SealMetal; className?: string }) {
  const id = `gm${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const [a, b, c, ink] = SEAL_STOPS[metal];
  return (
    <svg viewBox="0 0 16 16" width={size} height={size} className={cn("shrink-0", metal === "animated" && "motion-safe:animate-pulse", className)} aria-hidden data-gold-mark data-seal={metal}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={a} />
          <stop offset="0.5" stopColor={b} />
          <stop offset="1" stopColor={c} />
        </linearGradient>
      </defs>
      <polygon points={SEAL} fill={`url(#${id})`} />
      <polygon points={STAR} fill={ink} />
    </svg>
  );
}

const SEAL_TEXT: Record<SealMetal, string> = {
  gold: "text-brand-yellow-soft",
  animated: "text-brand-yellow-soft",
  silver: "text-[#E3E8EF]",
  bronze: "text-[#E9B98C]",
};

const SIZE = {
  lg: { text: "text-[14px]", mark: 16, gap: "gap-1.5" },
  md: { text: "text-[12px]", mark: 13, gap: "gap-1" },
  sm: { text: "text-[10px]", mark: 11, gap: "gap-1" },
} as const;

/**
 * A player's equipped title, one line with an ellipsis. Titles are earned only: a seal in the title's metal (bronze,
 * silver, gold, animated gold) and caps in that metal's tint. (`kind: "fun"` is the dropped store-title look, kept
 * only so old prototype fixtures still render.)
 */
export function PlayerTitle({ title, size = "md", className, fontSize }: {
  title: PlayerTitleValue | { text: string; seal: SealMetal };
  size?: keyof typeof SIZE;
  className?: string;
  /** Explicit px size (inside scaled cards); the mark follows it. */
  fontSize?: number;
}) {
  const s = SIZE[size];
  const seal: SealMetal | null = "seal" in title ? title.seal : title.kind === "prestige" ? "gold" : null;
  return (
    <span
      className={cn(
        "inline-flex min-w-0 max-w-full items-center font-poppins leading-none",
        s.gap,
        !fontSize && s.text,
        seal ? cn("font-extrabold uppercase tracking-[0.06em]", SEAL_TEXT[seal]) : "font-semibold text-white/70",
        className,
      )}
      style={fontSize ? { fontSize } : undefined}
      data-title-kind={seal ? "earned" : "fun"}
      data-title-seal={seal ?? undefined}
    >
      {seal && <GoldMark size={fontSize ? Math.round(fontSize * 1.25) : s.mark} metal={seal} />}
      {seal && <span className="sr-only">Earned title: </span>}
      <span className="min-w-0 truncate">{title.text}</span>
    </span>
  );
}
