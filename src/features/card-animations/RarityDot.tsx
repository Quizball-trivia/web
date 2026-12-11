import { cn } from "@/lib/utils";
import type { CardAnimationRarity } from "./catalog";

export const RARITY_BG: Record<CardAnimationRarity, string> = {
  free: "bg-white/40",
  common: "bg-brand-slate-light",
  rare: "bg-brand-blue-light",
  epic: "bg-brand-purple",
  legendary: "bg-brand-yellow",
};

export const RARITY_TEXT: Record<CardAnimationRarity, string> = {
  free: "text-white/55",
  common: "text-brand-slate-light",
  rare: "text-brand-blue-light",
  epic: "text-brand-purple",
  legendary: "text-brand-yellow",
};

export function RarityDot({ rarity, className }: { rarity: CardAnimationRarity; className?: string }) {
  return <span aria-hidden className={cn("size-2 shrink-0 rounded-full", RARITY_BG[rarity], className)} />;
}
