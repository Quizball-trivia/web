"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { motion } from "motion/react";

import { RARITY_COLOR, type Rarity } from "@/features/play-redesign/cosmetics/locker";
import { playSfx, type SoundName } from "@/lib/sounds/gameSounds";
import { H, TIER_COLOR } from "../ChestContents";
import type { ChestLine, ChestTier, ItemLine } from "../realMoney";
import type { RevealEntry } from "../Reveal";

/** One way to open a bundle: shown waiting until `started`, then plays by itself and calls `onDone`. */
export interface SceneProps {
  tier: ChestTier;
  name: string;
  entries: RevealEntry[];
  started: boolean;
  /** Reduced motion: the pack waits without moving. */
  still?: boolean;
  onDone: () => void;
}

export const ROOM = "#0A1226";
export const GOLD = "#FFE500";
export const SETTLE = [0.2, 0.8, 0.2, 1] as const;
const GOLDS = new Set([GOLD, RARITY_COLOR.legendary, TIER_COLOR.season_set.main].map((c) => c.toUpperCase()));

export const slugOf = (line: ChestLine) => ("slug" in line ? line.slug : "coins");
export const rarityOf = (line: ChestLine): Rarity | null => (line.kind === "coins" ? null : line.rarity);
export const colorOf = (line: ChestLine) => (line.kind === "coins" ? GOLD : RARITY_COLOR[line.rarity]);
export const ballOf = (lines: readonly ChestLine[]) => lines.find((l): l is Extract<ItemLine, { kind: "cosmetic" }> => l.kind === "cosmetic" && l.slot === "ball");
export const shirtOf = (lines: readonly ChestLine[]) => lines.find((l) => l.kind === "jersey");

/** Gold things vanish on gold: gold edges blue instead. */
export function backdropOf(color: string): { fill: string; edge: string | null } {
  return GOLDS.has(color.toUpperCase()) ? { fill: "#1645FF", edge: color } : { fill: color, edge: null };
}

const RANK: Record<Rarity, number> = { free: 0, starter: 1, common: 2, rare: 3, epic: 4, legendary: 5 };
/** Coins first, then up to the best; the shirts close their rarity, the first one (worn in the finale) last. */
export function bestLast(entries: readonly RevealEntry[]): RevealEntry[] {
  const worn = shirtOf(entries.map((entry) => entry.line));
  const rank = ({ line }: RevealEntry) => (line.kind === "coins" ? -1 : RANK[line.rarity] + (line === worn ? 0.6 : line.kind === "jersey" ? 0.5 : 0));
  return [...entries].sort((a, b) => rank(a) - rank(b));
}

/** A big bundle's show: at most this many cards, or it goes on for a minute. */
const MOST_CARDS = 8;
const BEST_TOXIC = ["toxic_emotes_auction", "toxic_moment_moneyrain", "toxic_moment_pramexit", "zm_cel_clown"];
/** The cards a bundle's opening turns over: all of a small one's, the best few of a big one's. */
export function highlights(entries: readonly RevealEntry[]): RevealEntry[] {
  if (entries.length <= MOST_CARDS) return [...entries];
  const named = entries.filter(({ line }) => BEST_TOXIC.includes(slugOf(line)));
  const rest = bestLast(entries).reverse().filter((entry) => !named.includes(entry));
  return [...named, ...rest].slice(0, BEST_TOXIC.length);
}

export interface Cue {
  at: number;
  sound?: SoundName;
  /** The scene redraws here. */
  mark?: boolean;
  run?: () => void;
}

/** Plays `cues` once from `started`, stopping while the tab is hidden; returns the time of the last mark reached (-1 before the first). */
export function useTimeline(cues: readonly Cue[], started: boolean): number {
  const [now, setNow] = useState(-1);
  const latest = useRef(cues);
  useEffect(() => {
    latest.current = cues;
  });
  useEffect(() => {
    if (!started) return;
    let left = latest.current.map((cue, i) => ({ at: cue.at, i }));
    let shown = 0;
    let since = performance.now();
    let timers: number[] = [];
    const play = () => {
      since = performance.now();
      timers = left.map(({ at, i }) => window.setTimeout(() => {
        left = left.filter((cue) => cue.i !== i);
        const cue = latest.current[i];
        if (cue?.sound) playSfx(cue.sound);
        if (cue?.mark) setNow(cue.at);
        cue?.run?.();
      }, at - shown));
    };
    const onVisibility = () => {
      timers.forEach(window.clearTimeout);
      if (document.hidden) shown += performance.now() - since;
      else play();
    };
    if (!document.hidden) play();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      timers.forEach(window.clearTimeout);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [started]);
  return now;
}

const onResize = (change: () => void) => {
  window.addEventListener("resize", change);
  return () => window.removeEventListener("resize", change);
};
export function useScreen(): { w: number; h: number } {
  const w = useSyncExternalStore(onResize, () => window.innerWidth, () => 390);
  const h = useSyncExternalStore(onResize, () => window.innerHeight, () => 844);
  return { w, h };
}

/** The slanted colour an item stands on. */
export function Band({ color, edge: given, reduce = false, className }: { color: string; /** Given: `color` is used as it is, between two lines of this. */ edge?: string; reduce?: boolean; className: string }) {
  const { fill, edge } = given ? { fill: color, edge: given } : backdropOf(color);
  return (
    <motion.div className={`absolute inset-x-[-10%] ${className}`} initial={reduce ? false : { scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 0.3, ease: SETTLE }}
      style={{ backgroundColor: fill, borderBlock: edge ? `10px solid ${edge}` : undefined, skewY: -5, originX: 0 }} />
  );
}

export const OwnedChip = ({ text }: { text: string }) => <span className="rounded-full bg-brand-yellow px-2.5 py-1 text-[12px] text-black" style={H}>{text}</span>;
