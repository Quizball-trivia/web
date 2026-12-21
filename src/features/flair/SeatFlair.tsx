"use client";

/** Match seats keep the equipped ball and title. Frames are reserved for rankings. */
import type { ReactNode } from "react";

import { CardRig } from "../card-animations/CardFigure";
import { POSTER } from "../card-animations/moves";
import { SEASON_3_ENABLED } from "@/lib/config";
import { cn } from "@/lib/utils";
import type { AvatarCustomization } from "@/types/game";
import type { Flair } from "./api";
import { useFlairCopy } from "./copy";
import { titleView } from "./display";
import { PlayerTitle } from "./PlayerTitle";

interface SeatFlairAvatarProps {
  customization: AvatarCustomization | null | undefined;
  /** The seat's equipped ball comes from its public flair unless overridden. */
  flair?: Flair | null;
  ballId?: string | null;
  /** px; the avatar slot is 1.4× as tall. */
  width: number;
  /** What the surface draws without a frame. */
  fallback: ReactNode;
  className?: string;
}

function SeatFlairAvatarS3({ customization, flair, ballId = flair?.ball, width, fallback, className }: SeatFlairAvatarProps) {
  if (!customization) return <>{fallback}</>;
  return (
    <div className={cn("flex shrink-0 justify-center", className)} style={{ width, height: Math.round(width * 1.4) }}>
      <CardRig customization={customization} ballId={ballId ?? null} frame={POSTER} style={{ height: "100%" }} />
    </div>
  );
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
