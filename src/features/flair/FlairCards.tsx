"use client";

/**
 * The frame on its three surfaces: the profile card (RankFrameCard layout), the Quiz Match VS / full-time card
 * (FutCard layout: RP top left, name plate, title + one tiny badge) and the 44 px lobby / friends avatar.
 * Each frame leaves the same space for the figure.
 */

import { useLocale } from "@/contexts/LocaleContext";
import { CardRig } from "@/features/card-animations/CardFigure";
import { PORTRAIT_POSE } from "@/features/card-animations/moves";
import { cn } from "@/lib/utils";
import type { AvatarCustomization } from "@/types/game";
import { getTierAccent } from "@/utils/tierVisuals";
import { BadgeMedal, type BadgeArt, type Grade } from "./BadgeMedal";
import { CARD_ASPECT } from "./cardShape";
import { tierLabel, type PlayerTitleValue, type Tier } from "./catalog";
import { PlayerRank } from "./PlayerRank";
import { PROFILE_FIGURE, MATCH_FIGURE, MATCH_FOOTER } from "./playerLayout";
import { FlairFrame, type FrameRef } from "./FlairFrame";
import { FrameWindowFigure } from "./FrameWindowFigure";
import { PlayerTitle } from "./PlayerTitle";

const TEXT_SHADOW = "0 1px 2px rgba(0,0,0,0.6), 0 0 6px rgba(0,0,0,0.3)";

/** The profile portrait owns its full shield. The rank stays legible below it. */
export function ProfileFlairCard({ frame, tier, rpLabel, ballId, customization, caption, animate = true, className }: {
  frame: FrameRef;
  tier: Tier;
  rpLabel?: string;
  customization: AvatarCustomization;
  ballId?: string | null;
  caption?: string;
  animate?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("w-[200px] shrink-0 select-none", className)}>
      <div className="@container relative aspect-[200/320] w-full" data-flair-card="profile">
        <FlairFrame portrait frame={frame} animate={animate} words labelled />
        <div className={PROFILE_FIGURE}>
          <CardRig frame={PORTRAIT_POSE} ballId={ballId ?? null} customization={customization} style={{ width: "100%" }} />
        </div>
      </div>
      <div className="mt-2">
        <PlayerRank tier={tier} label={tierLabel(tier)} rp={rpLabel} caption={caption} />
      </div>
    </div>
  );
}

export interface MatchBadge {
  art: BadgeArt;
  grade: Grade;
  name: string;
}

/** Quiz Match VS / ready gate / full-time card. `width` in px. */
export function MatchFlairCard({ frame, tier, rp, name, title, badge, ballId, customization, mirror = false, animate = true, width }: {
  frame: FrameRef;
  tier: Tier;
  rp: number;
  name: string;
  title?: PlayerTitleValue | null;
  badge?: MatchBadge | null;
  customization: AvatarCustomization;
  ballId?: string | null;
  mirror?: boolean;
  animate?: boolean;
  width: number;
}) {
  const { t } = useLocale();
  const custom = frame.kind !== "tier";
  const height = Math.round(width * CARD_ASPECT);
  const s = (f: number) => Math.round(width * f);
  const accent = getTierAccent(tier);
  const figureW = MATCH_FIGURE.width;
  return (
    <div className="relative shrink-0 select-none" style={{ width, height }} data-flair-card="match" role="group" aria-label={`${name}, ${tierLabel(tier)}, ${rp} ${t("leaderboard.colRP")}`}>
      <FlairFrame playerCard frame={frame} animate={animate} words labelled />
      <div className="absolute" style={{ left: s(MATCH_FIGURE.left), top: Math.round(height * MATCH_FIGURE.top), width: s(figureW) }}>
        <CardRig frame={PORTRAIT_POSE} ballId={ballId ?? null} customization={customization} style={{ width: s(figureW) }} className={cn(mirror && "-scale-x-100")} />
      </div>
      <div className="absolute flex flex-col items-center font-poppins leading-none text-white" style={{ left: s(custom ? 0.15 : 0.11), top: s(0.24), textShadow: TEXT_SHADOW }}>
        <span className="font-black tracking-tight tabular-nums" style={{ fontSize: s(rp >= 1000 ? 0.095 : 0.12) }}>{rp}</span>
        <span className="font-extrabold opacity-90" style={{ fontSize: s(0.055) }}>{t("leaderboard.colRP")}</span>
        <span className="mt-1 h-0.5 w-full rounded-full" style={{ background: accent }} />
        <span className="mt-1 max-w-[5.5em] rounded-md bg-black/35 px-1 py-px text-center font-extrabold uppercase" style={{ fontSize: s(0.042) }}>{tierLabel(tier)}</span>
        {badge && (
          <span className="mt-1.5 rounded-full bg-black/40 p-[2px]" data-match-badge>
            <BadgeMedal art={badge.art} grade={badge.grade} size={Math.max(16, Math.min(22, s(0.12)))} tiny label={badge.name} />
          </span>
        )}
      </div>
      <div className="absolute inset-x-0 flex flex-col items-center font-poppins text-white" style={{ top: Math.round(height * MATCH_FOOTER), textShadow: TEXT_SHADOW }}>
        <span className="max-w-[80%] truncate text-center font-black uppercase leading-[1.05]" style={{ fontSize: s(Math.max(0.06, Math.min(0.085, 0.85 / Math.max(10, name.length)))) }}>
          {name}
        </span>
        <span className="my-px h-px w-[56%] rounded-full" style={{ background: accent }} />
        {title && (
          <span className={cn("flex items-center justify-center rounded-full bg-black/55 px-2 py-px", custom ? "max-w-[78%]" : "max-w-[94%]")} style={{ textShadow: "none" }}>
            <PlayerTitle title={title} fontSize={Math.max(9, s(0.054))} className="tracking-[0.02em]" />
          </span>
        )}
      </div>
    </div>
  );
}

/**
 * The small framed avatar for lobby seats, friends and editor previews: a box 1.4× as tall as wide, the card drawn
 * inside it, the player from hair to boots in the frame's opening (FrameWindowFigure). No motion and no stamp words here.
 */
export function RowFlairAvatar({ frame, customization, ballId, width = 44, labelled = false, className }: {
  frame: FrameRef;
  customization: AvatarCustomization;
  ballId?: string | null;
  width?: number;
  labelled?: boolean;
  className?: string;
}) {
  const boxH = Math.round(width * 1.4);
  const cardW = Math.min(width, boxH / CARD_ASPECT);
  return (
    <div className={cn("relative shrink-0", className)} style={{ width, height: boxH }} data-flair-card="row">
      <div className="absolute top-0 h-full" style={{ left: (width - cardW) / 2, width: cardW }}>
        <FlairFrame frame={frame} size="row" labelled={labelled} />
        <FrameWindowFigure ballId={ballId} frame={frame.kind === "tier" ? null : frame} customization={customization} cardWidth={cardW} />
      </div>
    </div>
  );
}
