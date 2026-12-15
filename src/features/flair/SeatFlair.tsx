"use client";

/**
 * A seat's flair on the game screens (queue VS, room ready gates, party standings and results, lobby cards): the
 * framed figure where the player wears a store or earned frame, else the same pose without a shield, and the earned title.
 * Season 3 only; with the flag off both draw what the surface drew before.
 */

import type { ReactNode } from "react";

import { CardRig } from "../card-animations/CardFigure";
import { POSTER } from "../card-animations/moves";
import { SEASON_3_ENABLED } from "@/lib/config";
import { cn } from "@/lib/utils";
import type { AvatarCustomization } from "@/types/game";
import type { Flair } from "./api";
import { useFlairCopy } from "./copy";
import { titleView } from "./display";
import { RowFlairAvatar } from "./FlairCards";
import { PlayerTitle } from "./PlayerTitle";
import { useFrameResolver } from "./useCardFrame";

interface SeatFlairAvatarProps {
  customization: AvatarCustomization | null | undefined;
  /** The server's flair; without it (undefined or null) the avatar's own Weekend League frame, or a store frame while items are on, shows. */
  flair?: Flair | null;
  ballId?: string | null;
  /** px; the framed box is 1.4× as tall. */
  width: number;
  /** What the surface draws without a frame. */
  fallback: ReactNode;
  className?: string;
}

function SeatFlairAvatarS3({ customization, flair, ballId = flair?.ball, width, fallback, className }: SeatFlairAvatarProps) {
  const frameOf = useFrameResolver();
  if (!customization && !ballId && !flair?.frame) return <>{fallback}</>;
  // No tier card on these surfaces (no RP in play here): a frame the player chose, or the surface's own avatar.
  const frame = frameOf(customization, flair, null);
  if (frame.kind === "tier") {
    return (
      <div className={cn("flex shrink-0 justify-center", className)} style={{ width, height: Math.round(width * 1.4) }}>
        <CardRig customization={customization ?? {}} ballId={ballId ?? null} frame={POSTER} style={{ height: "100%" }} />
      </div>
    );
  }
  // Not labelled: the player's name sits beside it, and frame names are English-only (features/flair FlairFrame frameLabel).
  return <RowFlairAvatar ballId={ballId} frame={frame} customization={customization ?? {}} width={width} className={className} />;
}

interface SeatFlairTitleProps {
  flair?: Flair | null;
  size?: "sm" | "md";
  className?: string;
}

function SeatFlairTitleS3({ flair, size = "sm", className }: SeatFlairTitleProps) {
  const { copy, locale } = useFlairCopy();
  if (!flair?.title) return null;
  return <PlayerTitle title={titleView(flair.title, copy, locale)} size={size} className={cn("max-w-full", className)} />;
}

export const SeatFlairAvatar: (props: SeatFlairAvatarProps) => ReactNode = SEASON_3_ENABLED ? SeatFlairAvatarS3 : ({ fallback }) => fallback;
export const SeatFlairTitle: (props: SeatFlairTitleProps) => ReactNode = SEASON_3_ENABLED ? SeatFlairTitleS3 : () => null;
