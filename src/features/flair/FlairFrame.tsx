"use client";

import { useCallback } from "react";

import { cn } from "@/lib/utils";
import { getTierFrameSrc } from "@/utils/tierVisuals";
import { SeasonEarnedArt, WlEarnedArt, type StampText } from "./art/EarnedFrames";
import { StoreFrameArt } from "./art/StoreFrames";
import { RoadFrameArt } from "@/features/season-road/art/RoadArt";
import { Season2Frame } from "@/features/awards/season2/art";
import { STORE_FRAME_BY_ID, type StoreFrameId, type Tier } from "./catalog";
import m from "./flairMotion.module.css";

export type { StampText };

/** What a card is drawn on: the tier's own card, a store frame, or an earned (stamped) frame. */
export type FrameRef =
  | { kind: "tier"; tier: Tier }
  | { kind: "store"; id: StoreFrameId }
  | { kind: "wl"; place: 1 | 2 | 3; stamp: StampText }
  | { kind: "season"; tier: Tier; season: number; stamp: StampText }
  /** The Season Road's frames (frame_road, frame_road_finisher): earned on the Road or with the Season Pass. */
  | { kind: "road"; look: "road" | "finisher"; stamp: string }
  /** A season award's frame (frame_s<n>_member | regular | champion | tots), granted at the season's close. */
  | { kind: "award"; season: number; look: "member" | "regular" | "champion" | "tots" };

export const isEarned = (frame: FrameRef) => frame.kind === "wl" || frame.kind === "season" || frame.kind === "road" || frame.kind === "award";

const AWARD_TAB: Record<"member" | "regular" | "champion" | "tots", (season: number) => string> = {
  member: (n) => `SEASON ${n}`,
  regular: (n) => `SEASON ${n}`,
  champion: (n) => `S${n} CHAMPION`,
  tots: (n) => `TEAM OF THE SEASON S${n}`,
};

/** What a frame is, for screen readers ("Season 3 Quiz Match frame, Starting 11"). */
export function frameLabel(frame: FrameRef): string {
  switch (frame.kind) {
    case "tier":
      return `${frame.tier} rank card`;
    case "store":
      return `${STORE_FRAME_BY_ID[frame.id].name} frame`;
    case "wl":
      return `Earned frame, ${frame.stamp.top}, ${frame.stamp.bottom}`;
    case "season":
      return `Earned frame, ${frame.stamp.top}, ${frame.stamp.bottom}`;
    case "road":
      return `Earned frame, ${frame.stamp}`;
    case "award":
      return `Earned frame, ${AWARD_TAB[frame.look](frame.season)}`;
  }
}

export function frameKey(frame: FrameRef): string {
  switch (frame.kind) {
    case "tier":
      return `tier:${frame.tier}`;
    case "store":
      return frame.id;
    case "wl":
      return `wl:${frame.place}`;
    case "season":
      return `season:${frame.tier}`;
    case "road":
      return frame.look === "finisher" ? "frame_road_finisher" : "frame_road";
    case "award":
      return `frame_s${frame.season}_${frame.look}`;
  }
}

/**
 * Pauses the frame's CSS motion while it is off screen. Sets an attribute directly (no re-render); the callback
 * ref returns its own cleanup (React 19).
 */
function usePauseOffscreen(enabled: boolean) {
  return useCallback(
    (el: HTMLDivElement | null) => {
      if (!el || !enabled || typeof IntersectionObserver === "undefined") return;
      el.dataset.paused = "true";
      const io = new IntersectionObserver(([entry]) => {
        el.dataset.paused = entry?.isIntersecting ? "false" : "true";
      });
      io.observe(el);
      return () => io.disconnect();
    },
    [enabled],
  );
}

/**
 * The frame art, filling its (200:320) box. `animate`: light motion for animated store frames (card sizes only).
 * `words`: the engraved stamp text on earned frames (card sizes only; rows show the blank plate). `size`: which
 * image to load (the 128 px row image for rows and seats).
 */
export function FlairFrame({ playerCard = false, portrait = false, frame, animate = false, words = false, size = "card", labelled = false, className }: {
  frame: FrameRef;
  playerCard?: boolean;
  /** A standalone portrait has no text to sit on the award plate. */
  portrait?: boolean;
  animate?: boolean;
  words?: boolean;
  size?: "card" | "row";
  /** Give the art an accessible name (off for repeated previews). */
  labelled?: boolean;
  className?: string;
}) {
  const moving = animate && size === "card" && ((frame.kind === "store" && STORE_FRAME_BY_ID[frame.id].animated) || (frame.kind === "road" && frame.look === "finisher"));
  const ref = usePauseOffscreen(moving);
  return (
    <div
      ref={ref}
      className={cn(m.root, "@container absolute inset-0 overflow-visible", className)}
      data-flair-frame={frameKey(frame)}
      data-earned={isEarned(frame) || undefined}
      data-animated={moving || undefined}
      role={labelled ? "img" : undefined}
      aria-label={labelled ? frameLabel(frame) : undefined}
      aria-hidden={labelled ? undefined : true}
    >
      {frame.kind === "tier" && (
        // eslint-disable-next-line @next/next/no-img-element -- fixed-size local art, drawn at many sizes
        <img src={getTierFrameSrc(frame.tier)} alt="" className="absolute inset-0 size-full object-fill" />
      )}
      {frame.kind === "store" && <StoreFrameArt id={frame.id} animate={moving} size={size} />}
      {frame.kind === "wl" && <WlEarnedArt place={frame.place} size={size} stamp={words ? frame.stamp : undefined} />}
      {frame.kind === "season" && <SeasonEarnedArt tier={frame.tier} season={frame.season} size={size} stamp={words ? frame.stamp : undefined} />}
      {frame.kind === "road" && <RoadFrameArt look={frame.look} animate={moving} stamp={words ? frame.stamp : undefined} />}
      {frame.kind === "award" && <Season2Frame layout={portrait || size === "row" ? "row" : playerCard ? "player" : "classic"} look={frame.look} season={frame.season} medallion={`S${frame.season}`} still={!(animate && size === "card")} />}
    </div>
  );
}
