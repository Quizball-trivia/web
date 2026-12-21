"use client";

import Image from "next/image";

import { AvatarPreview } from "@/components/AvatarPreview";
import { useLocale } from "@/contexts/LocaleContext";
import { wlFramePlace } from "@/lib/avatars/frames";
import { TITLE_KEY, WL_FRAME_INK, WlFrameArt } from "@/features/weekend-league/rewards/WlFrame";
import { cn } from "@/lib/utils";
import { SEASON_3_ENABLED } from "@/lib/config";
import { getTierAccent, getTierFrameSrc } from "@/utils/tierVisuals";
import type { AvatarCustomization } from "@/types/game";
import { CardFigure } from "@/features/card-animations/CardFigure";
import { PROFILE_FIGURE, PROFILE_FOOTER } from "@/features/flair/playerLayout";
import { FlairFrame, type FrameRef } from "@/features/flair/FlairFrame";
import type { CardMoveId } from "@/features/card-animations/catalog";

interface RankFrameCardProps {
  /** Only for previews of the leaderboard cosmetic itself. */
  previewFrame?: boolean;
  /** Tier whose shield frame art is used as the backdrop. */
  tier: string;
  /** Translated tier name shown under the yellow divider. */
  tierLabel: string;
  /** RP line under the tier name, e.g. "769RP". Omit to hide. */
  rpLabel?: string;
  /** Player avatar layered inside the frame. */
  customization: AvatarCustomization;
  /** Draw the player's equipped Weekend League frame instead of the tier art
   *  (the player's own "current" card only — never a next-tier preview). */
  rewardFrame?: boolean;
  /** Optional small chip at the top of the card ("Current" / "Next" / "Achieved"). */
  caption?: string;
  /** Flip the avatar horizontally (opponent side on match screens). */
  mirrored?: boolean;
  /** Soft-blur the frame + avatar (used for the "next tier" preview). */
  blurred?: boolean;
  /** Tier glow halo (used for the GOAT max-rank card). */
  glow?: boolean;
  /** Season 3: the card animation the figure plays (null/omitted: still). */
  animation?: CardMoveId | null;
  /** Seconds between plays of the animation. */
  animationGap?: [number, number];
  /** Hold the animation's key pose instead of playing it (collection grids: one plays at a time, on hover). */
  animationStill?: boolean;
  /** Idle by the ball until let go (the move then starts at once). */
  animationHold?: boolean;
  /**
   * Season 3: the frame to draw (store, Weekend League or season, with its stamp), resolved by features/flair. A tier
   * frame or none keeps the tier art; `rewardFrame` is then ignored.
   */
  flairFrame?: FrameRef | null;
  /** On the profile and editor, the surrounding layout displays the rank. */
  portrait?: boolean;
  ballId?: string | null;
  /** `next/image` sizes hint — keep in sync with the width set via
   *  `className`. Defaults to the profile card widths (96px / 160px). */
  sizes?: string;
  className?: string;
}

/**
 * FUT-style rank card matching the Figma 200×320 shield design:
 * avatar in the upper-middle, then a 140×3 yellow divider at y206,
 * tier name (Poppins 600, ~31px @200w) and RP ("1200RP", yellow ~16px).
 *
 * The root is a CSS container, so every label scales with the rendered
 * card width via cqw units — pass any width through `className`
 * (defaults to w-[96px] sm:w-[160px]).
 */
export function RankFrameCard({
  tier,
  tierLabel,
  rpLabel,
  customization,
  caption,
  mirrored = false,
  blurred = false,
  glow = false,
  sizes = "(min-width: 640px) 160px, 96px",
  rewardFrame = false,
  previewFrame = false,
  animation = null,
  animationGap,
  animationStill = false,
  animationHold = false,
  flairFrame = null,
  ballId,
  portrait = false,
  className,
}: RankFrameCardProps) {
  const { t } = useLocale();
  const showPortrait = SEASON_3_ENABLED && (portrait || !tierLabel);
  const frameSrc = getTierFrameSrc(tier);
  const flair = previewFrame && SEASON_3_ENABLED && flairFrame && flairFrame.kind !== "tier" ? flairFrame : null;
  const framePlace = previewFrame && !flair && rewardFrame ? wlFramePlace(customization.frame) : null;
  // Figma shrinks long tier names (e.g. WORLD-CLASS, two-line Georgian names).
  const nameSize =
    tierLabel.length <= 8
      ? "text-[15.4cqw]"
      : tierLabel.length <= 12
        ? "text-[10.5cqw]"
        : "text-[9cqw]";
  // A Weekend League frame's laurels narrow the label zone.
  const framedNameSize =
    tierLabel.length <= 7 ? "text-[12cqw]" : tierLabel.length <= 12 ? "text-[9.5cqw]" : "text-[8cqw]";
  // Single-word names (WORLD-CLASS, STARTING11) must stay on one line per
  // Figma — hyphens would otherwise create a break point. Multi-word names
  // (e.g. Georgian "ახალგაზრდა ტალანტი") are allowed to wrap to two lines.
  const singleWord = !tierLabel.trim().includes(" ");

  return (
    <div
      className={cn(
        "@container relative aspect-[200/320] w-[96px] select-none sm:w-[160px]",
        className,
      )}
    >
      {/* Frame + avatar — blurred together for the "next tier" preview.
          Glow uses a drop-shadow FILTER (not box-shadow) so it hugs the
          shield's alpha outline instead of drawing a rectangular halo. */}
      <div
        className={cn("absolute inset-0", blurred && "blur-[3px] opacity-80")}
        style={
          glow
            ? { filter: `drop-shadow(0 0 14px ${getTierAccent(tier)}66) drop-shadow(0 0 36px ${getTierAccent(tier)}40)` }
            : undefined
        }
      >
        {previewFrame && (flair ? (
          <FlairFrame portrait={showPortrait} playerCard frame={flair} animate={!blurred} words labelled />
        ) : framePlace ? (
          <div className="absolute inset-0"><WlFrameArt place={framePlace} fill /></div>
        ) : (
          <Image
            src={frameSrc}
            alt=""
            fill
            sizes={sizes}
            className="object-contain"
          />
        ))}
        <div className={!previewFrame ? cn(
          "absolute left-1/2 -translate-x-1/2",
          SEASON_3_ENABLED
            ? showPortrait ? "top-0 w-[78%]" : caption ? "top-[6%] w-[51%]" : "-top-[5%] w-[55%]"
            : "top-[6%] w-[91%]",
        ) : showPortrait ? PROFILE_FIGURE : cn(
          "absolute left-1/2 -translate-x-1/2",
          SEASON_3_ENABLED ? "top-[1.25%] w-[49%]" : framePlace ? "top-[8%] w-[62%]" : "top-[11.5%] w-[76%]",
        )}>
          {SEASON_3_ENABLED ? (
            <CardFigure ballId={ballId ?? null} customization={customization} animation={animation} gap={animationGap} still={animationStill} hold={animationHold} className={cn(mirrored && "-scale-x-100")} />
          ) : (
            <AvatarPreview
              customization={customization}
              width="100%"
              fullBody={SEASON_3_ENABLED}
              className={cn(mirrored && "-scale-x-100")}
            />
          )}
        </div>
      </div>

      {/* Label zone — Figma: divider y206, name y216, RP y248. Kept crisp when blurred. */}
      {!showPortrait && (
        <div className={cn("absolute inset-x-0 flex flex-col items-center text-center", framePlace ? "top-[52%]" : PROFILE_FOOTER)}>
          <div className="h-[1.5cqw] min-h-px w-[70%] bg-brand-yellow" />
          <div
            className={cn(
              "mt-[3.5cqw] max-w-[92%] font-poppins font-semibold uppercase leading-none text-white [text-shadow:0_1.9cqw_1cqw_rgba(0,0,0,0.25)]",
              singleWord && "whitespace-nowrap",
              framePlace ? framedNameSize : nameSize,
            )}
          >
            {tierLabel}
          </div>
          {rpLabel ? (
            <div className="mt-[1.5cqw] font-poppins text-[9.5cqw] font-semibold uppercase tabular-nums leading-none text-brand-yellow [text-shadow:0_1.9cqw_1cqw_rgba(0,0,0,0.25)]">
              {rpLabel}
            </div>
          ) : null}
        </div>
      )}

      {framePlace ? (
        <span
          className="absolute inset-x-0 top-[77.5%] flex h-[8.75%] items-center justify-center overflow-hidden whitespace-nowrap font-poppins text-[5.4cqw] font-black uppercase tracking-[0.04em]"
          style={{ color: WL_FRAME_INK[framePlace] }}
        >
          {t(TITLE_KEY[framePlace])}
        </span>
      ) : null}

      {/* Context chip (profile: CURRENT / NEXT / ACHIEVED) */}
      {caption && !showPortrait ? (
        <div className="absolute inset-x-0 top-[3.5%] flex justify-center">
          <span className="rounded-full bg-black/50 px-[5cqw] py-[1.5cqw] font-poppins text-[6.5cqw] font-semibold uppercase tracking-wide leading-none text-white/90">
            {caption}
          </span>
        </div>
      ) : null}
    </div>
  );
}
