"use client";

import { useId, useMemo } from "react";

import { cn } from "@/lib/utils";
import { SkyAndGround, pick, type Mode } from "./kit";
import { SCENES, type StadiumId } from "./scenes";
import styles from "./stadiumArt.module.css";

const SKY: Record<"day" | "night", [string, string]> = { day: ["#3A7DC4", "#A9D5F2"], night: ["#030814", "#15264C"] };
const GROUND = { day: "#5FA86A", night: "#0E2219" };

/**
 * A ground as a flat vector scene (400×240 view box). The sky and the land are drawn far past the view box and the
 * svg overflows, so the scene fills any container shape: the parent clips. `align` pins the building in that box.
 */
export function StadiumArt({ id, night = false, animate = true, align = "xMidYMax", className, title }: {
  id: StadiumId;
  night?: boolean;
  animate?: boolean;
  align?: "xMidYMax" | "xMidYMid" | "xMidYMin";
  className?: string;
  title?: string;
}) {
  const uid = useId().replace(/:/g, "");
  const m: Mode = useMemo(() => ({ night, id: (k: string) => `${uid}${k}` }), [night, uid]);
  return (
    <svg
      viewBox="0 0 400 240"
      preserveAspectRatio={`${align} meet`}
      className={cn("absolute inset-0 h-full w-full overflow-visible", className)}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      data-stadium={id}
    >
      <SkyAndGround m={m} sky={pick(m, SKY.day, SKY.night)} ground={pick(m, GROUND.day, GROUND.night)} />
      {SCENES[id](m, animate ? styles.shimmer : "")}
    </svg>
  );
}
