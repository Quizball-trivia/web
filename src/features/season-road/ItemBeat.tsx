"use client";

import type { ReactNode } from "react";
import { motion, useReducedMotion, type TargetAndTransition, type Transition } from "motion/react";

import { cn } from "@/lib/utils";
import type { RoadReward } from "./road";

/**
 * How a reward arrives, by what it is (no shared bounce): a ball brakes out of a spin, a frame snaps shut, a card turns
 * face up, the stadium's light banks switch on in two clicks, a tifo is raised in three sections of the stand, a
 * celebration steps up. Keyed by `at`, so a replay plays it again; still under reduced motion.
 */
type Beat = { initial: TargetAndTransition; animate: TargetAndTransition; transition: Transition };

const OUT = [0.16, 1, 0.3, 1] as const;

function beatOf(reward: RoadReward): Beat {
  if (reward.kind !== "item") return { initial: { y: 10, opacity: 0 }, animate: { y: 0, opacity: 1 }, transition: { duration: 0.3, ease: OUT } };
  switch (reward.item.slot) {
    case "ball":
      return { initial: { rotate: -420, scale: 0.55, opacity: 0 }, animate: { rotate: 0, scale: 1, opacity: 1 }, transition: { duration: 0.75, ease: [0.1, 0.9, 0.2, 1] } };
    case "frame":
      return {
        initial: { scale: 1.32, opacity: 0 },
        animate: { scale: [1.32, 0.95, 1], opacity: [0, 1, 1] },
        transition: { duration: 0.34, times: [0, 0.72, 1], ease: ["easeIn", "easeOut"] },
      };
    case "card_animation":
      return { initial: { rotateY: -110, opacity: 0 }, animate: { rotateY: 0, opacity: 1 }, transition: { duration: 0.55, ease: OUT } };
    case "stadium":
      return {
        initial: { filter: "brightness(0.28)", opacity: 1 },
        animate: { filter: ["brightness(0.28)", "brightness(0.28)", "brightness(0.66)", "brightness(0.66)", "brightness(1)"] },
        transition: { duration: 0.7, times: [0, 0.3, 0.33, 0.66, 0.7], ease: "linear" },
      };
    case "tifo":
      return {
        initial: { clipPath: "inset(100% 0% 0% 0%)" },
        animate: { clipPath: ["inset(100% 0% 0% 0%)", "inset(67% 0% 0% 0%)", "inset(67% 0% 0% 0%)", "inset(34% 0% 0% 0%)", "inset(34% 0% 0% 0%)", "inset(0% 0% 0% 0%)"] },
        transition: { duration: 0.5, times: [0, 0.08, 0.38, 0.46, 0.76, 0.84], ease: "linear" },
      };
    case "celebration":
      // The player runs in from the side and plants.
      return { initial: { x: "-24%", opacity: 0 }, animate: { x: "0%", opacity: 1 }, transition: { duration: 0.65, ease: OUT } };
    default:
      return { initial: { y: 10, opacity: 0 }, animate: { y: 0, opacity: 1 }, transition: { duration: 0.3, ease: OUT } };
  }
}

export function ItemBeat({ reward, at, delay = 0, className, children }: { reward: RoadReward; at: number | null; delay?: number; className?: string; children: ReactNode }) {
  const reduce = useReducedMotion() ?? false;
  if (at === null || reduce) return <div className={className}>{children}</div>;
  const beat = beatOf(reward);
  return (
    <motion.div
      key={at}
      className={cn("[transform-style:preserve-3d]", className)}
      style={{ transformPerspective: 600 }}
      initial={beat.initial}
      animate={beat.animate}
      transition={{ ...beat.transition, delay }}
    >
      {children}
    </motion.div>
  );
}
