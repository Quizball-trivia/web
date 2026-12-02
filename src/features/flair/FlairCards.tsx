"use client";

/**
 * The frame on its three surfaces: the profile card (RankFrameCard layout), the Quiz Match VS / full-time card
 * (FutCard layout: RP top left, name plate, title + one tiny badge) and the 44 px leaderboard / lobby avatar.
 * Earned frames lift the figure and the text above their stamp plate.
 */

import { AvatarPreview } from "@/components/AvatarPreview";
import { FIGURE_RATIO } from "@/components/AvatarFigure";
import { cn } from "@/lib/utils";
import type { AvatarCustomization } from "@/types/game";
import { getTierAccent } from "@/utils/tierVisuals";
import { BadgeMedal, type BadgeArt, type Grade } from "./BadgeMedal";
import { CARD_ASPECT } from "./cardShape";
import { tierLabel, type PlayerTitleValue, type Tier } from "./catalog";
import { FlairFrame, isEarned, type FrameRef } from "./FlairFrame";
import { PlayerTitle } from "./PlayerTitle";

const TEXT_SHADOW = "0 1px 2px rgba(0,0,0,0.6), 0 0 6px rgba(0,0,0,0.3)";

/** Profile card: figure, divider, tier name and RP, like RankFrameCard; width via `className` (container units). */
export function ProfileFlairCard({ frame, tier, rpLabel, customization, caption, animate = true, className }: {
  frame: FrameRef;
  tier: Tier;
  rpLabel?: string;
  customization: AvatarCustomization;
  caption?: string;
  animate?: boolean;
  className?: string;
}) {
  const earned = isEarned(frame);
  const art = frame.kind === "store";
  const label = tierLabel(tier);
  const nameSize = earned || art
    ? label.length <= 7 ? "text-[12cqw]" : label.length <= 12 ? "text-[9.5cqw]" : "text-[8cqw]"
    : label.length <= 8 ? "text-[15.4cqw]" : label.length <= 12 ? "text-[10.5cqw]" : "text-[9cqw]";
  return (
    <div className={cn("@container relative aspect-[200/320] w-[200px] shrink-0 select-none", className)} data-flair-card="profile">
      <FlairFrame frame={frame} animate={animate} words labelled />
      <div className={cn("absolute left-1/2 -translate-x-1/2", earned ? "top-[4%] w-[34%]" : art ? "top-[3%] w-[44%]" : "top-[1.25%] w-[49%]")}>
        <AvatarPreview customization={customization} width="100%" fullBody />
      </div>
      <div className={cn("absolute inset-x-0 flex flex-col items-center text-center", earned ? "top-[46.5%]" : art ? "top-[58.5%]" : "top-[64.4%]")}>
        <div className="h-[1.5cqw] min-h-px w-[70%] bg-brand-yellow" />
        <div className={cn("mt-[3.5cqw] max-w-[92%] whitespace-nowrap font-poppins font-semibold uppercase leading-none text-white", nameSize)} style={{ textShadow: TEXT_SHADOW }}>
          {label}
        </div>
        {rpLabel && (
          <div className="mt-[1.5cqw] font-poppins text-[9.5cqw] font-semibold uppercase tabular-nums leading-none text-brand-yellow" style={{ textShadow: TEXT_SHADOW }}>
            {rpLabel}
          </div>
        )}
      </div>
      {caption && (
        <div className="absolute inset-x-0 top-[3.5%] flex justify-center">
          <span className="rounded-full bg-black/55 px-[5cqw] py-[1.5cqw] font-poppins text-[6.5cqw] font-semibold uppercase leading-none tracking-wide text-white/90">{caption}</span>
        </div>
      )}
    </div>
  );
}

export interface MatchBadge {
  art: BadgeArt;
  grade: Grade;
  name: string;
}

/** Quiz Match VS / ready gate / full-time card. `width` in px. */
export function MatchFlairCard({ frame, tier, rp, name, title, badge, customization, mirror = false, animate = true, width }: {
  frame: FrameRef;
  tier: Tier;
  rp: number;
  name: string;
  title?: PlayerTitleValue | null;
  badge?: MatchBadge | null;
  customization: AvatarCustomization;
  mirror?: boolean;
  animate?: boolean;
  width: number;
}) {
  const earned = isEarned(frame);
  const art = frame.kind === "store";
  const height = Math.round(width * CARD_ASPECT);
  const s = (f: number) => Math.round(width * f);
  const accent = getTierAccent(tier);
  const figureW = earned ? 0.4 : art ? 0.46 : 0.5;
  return (
    <div className="relative shrink-0 select-none" style={{ width, height }} data-flair-card="match" role="group" aria-label={`${name}, ${tierLabel(tier)}, ${rp} RP`}>
      <FlairFrame frame={frame} animate={animate} words labelled />
      <div className="absolute" style={{ left: s(earned ? 0.36 : art ? 0.34 : 0.31), top: Math.round(height * (earned ? 0.07 : 0.06)), width: s(figureW) }}>
        <AvatarPreview customization={customization} width={s(figureW)} fullBody className={cn(mirror && "-scale-x-100")} />
      </div>
      <div className="absolute flex flex-col items-center font-poppins leading-none text-white" style={{ left: s(earned || art ? 0.15 : 0.11), top: s(0.24), textShadow: TEXT_SHADOW }}>
        <span className="font-black tracking-tight tabular-nums" style={{ fontSize: s(rp >= 1000 ? 0.095 : 0.12) }}>{rp}</span>
        <span className="font-extrabold opacity-90" style={{ fontSize: s(0.055) }}>RP</span>
        <span className="mt-1 h-0.5 w-full rounded-full" style={{ background: accent }} />
        <span className="mt-1 max-w-[5.5em] rounded-md bg-black/35 px-1 py-px text-center font-extrabold uppercase" style={{ fontSize: s(0.042) }}>{tierLabel(tier)}</span>
        {badge && (
          <span className="mt-1.5 rounded-full bg-black/40 p-[2px]" data-match-badge>
            <BadgeMedal art={badge.art} grade={badge.grade} size={Math.max(16, Math.min(22, s(0.12)))} tiny label={badge.name} />
          </span>
        )}
      </div>
      <div className="absolute inset-x-0 flex flex-col items-center font-poppins text-white" style={{ top: Math.round(height * (earned ? 0.525 : art ? 0.64 : 0.71)), textShadow: TEXT_SHADOW }}>
        <span className="max-w-[80%] truncate text-center font-black uppercase leading-[1.05]" style={{ fontSize: s(Math.max(0.06, Math.min(0.085, 0.85 / Math.max(10, name.length)))) }}>
          {name}
        </span>
        <span className="my-1 h-0.5 w-[56%] rounded-full" style={{ background: accent }} />
        {title && (
          <span className={cn("flex items-center justify-center rounded-full bg-black/55 px-2 py-[3px]", earned ? "max-w-[78%]" : "max-w-[94%]")} style={{ textShadow: "none" }}>
            <PlayerTitle title={title} fontSize={Math.max(9, s(0.054))} className="tracking-[0.02em]" />
          </span>
        )}
      </div>
    </div>
  );
}

/**
 * The small framed avatar for leaderboard rows, lobby seats and friends: a 44×62 box (the row size), the card drawn
 * inside it, the whole figure standing in it. No motion and no stamp words here; an earned frame keeps its plate.
 */
export function RowFlairAvatar({ frame, customization, width = 44, labelled = false, className }: {
  frame: FrameRef;
  customization: AvatarCustomization;
  width?: number;
  labelled?: boolean;
  className?: string;
}) {
  const boxH = Math.round(width * 1.4);
  const cardW = Math.min(width, boxH / CARD_ASPECT);
  const earned = isEarned(frame);
  const figureH = boxH * (earned ? 0.78 : 1);
  return (
    <div className={cn("relative shrink-0", className)} style={{ width, height: boxH }} data-flair-card="row">
      <div className="absolute top-0 h-full" style={{ left: (width - cardW) / 2, width: cardW }}>
        <FlairFrame frame={frame} size="row" labelled={labelled} />
      </div>
      <div className="absolute left-1/2 z-10 -translate-x-1/2" style={{ top: Math.round(boxH * (earned ? -0.04 : -0.06)) }}>
        <AvatarPreview customization={customization} width={Math.round(figureH * FIGURE_RATIO)} fullBody />
      </div>
    </div>
  );
}
