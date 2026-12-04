"use client";

import { useCallback, useRef, useState } from "react";

import { useFlairCopy, type FlairCopy } from "@/features/flair/copy";
import { PlayerTitle } from "@/features/flair/PlayerTitle";
import { helplineArt } from "@/features/play-redesign/helplines/helplineDefs";
import { CardFigure } from "@/features/card-animations/CardFigure";
import { RankFrameCard } from "@/features/profile/components/RankFrameCard";
import { useTierLabel } from "@/hooks/useTierLabel";
import { useRankedProfile } from "@/lib/queries/ranked.queries";
import { AvatarFullBody } from "@/features/zone-match/AvatarFullBody";
import { FULL_H, FULL_W } from "@/features/zone-match/zoneMatch.fullBody";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/auth.store";
import type { AvatarCustomization } from "@/types/game";
import { CARD_PATH } from "@/features/flair/cardShape";
import { RoadBadge, RoadFrameArt, StarIcon, TitleGlyph } from "./art/RoadArt";
import art from "./art/roadArt.module.css";
import { RoadBall3D, roadBallImage } from "./art/RoadBall3D";
import type { RoadBallLook } from "./art/roadBallMaterial";
import { RoadStadiumArt } from "./art/RoadStadium";
import { RoadTifo, TIFO_ASPECT } from "./art/RoadTifo";
import { RoadCelebrationFigure } from "./art/RoadCelebration";
import { fill, useRoadCopy, type RoadCopy } from "./copy";
import { badgeMetal, type RoadItemId, type RoadReward } from "./road";

const COIN_ART = "/assets/store/coin_handful.webp";

/** The art's own width ÷ height; null: it fits itself to any box (a celebration scales to its whole move). */
function artAspect(reward: RoadReward): number | null {
  if (reward.kind !== "item") return 1;
  switch (reward.item.id) {
    case "road-finisher-celebration":
    case "road-celebration":
    case "road-celebration-live":
      return null;
    case "road-finisher-look":
    case "road-frame":
    case "road-card-move":
    case "road-card-move-gold":
      return 200 / 320;
    case "road-tifo":
    case "road-tifo-live":
      return TIFO_ASPECT;
    case "road-stadium":
      return 5 / 3;
    case "season-regular":
    case "halfway-hero":
    case "road-finisher":
      return 80 / 48;
    default:
      return 1;
  }
}

/**
 * A solid disc (a coin, a helpline, a ball) reads much heavier than a card or a figure in the same box: drawn smaller so
 * every reward looks about the same size on the row.
 */
const COIN_SCALE = 0.6;
const ROUND_SCALE = 0.76;
/** The Road badge's rays, ribbons and laurels reach past its 64-unit square. */
const BADGE_SCALE = 0.8;

function fitScale(reward: RoadReward): number {
  if (reward.kind === "coins") return COIN_SCALE;
  if (reward.kind === "helpline") return ROUND_SCALE;
  if (reward.kind === "unknown") return 0.7;
  if (reward.item.slot === "ball") return ROUND_SCALE;
  if (reward.item.slot === "badge") return BADGE_SCALE;
  return 1;
}

/**
 * A reward fitted to its box (give the box a size): every type gets the same box, centred, kept to the art's own shape,
 * and clipped to the box, so nothing (a jump, a raised cup, confetti) ever draws outside the tile or the hero.
 * `scale` shrinks the art inside the box (the hero's smaller rewards).
 */
export function RewardFit({ reward, hero = false, moving, playing, scale = 1, className }: { reward: RoadReward; hero?: boolean; moving?: boolean; playing?: boolean; scale?: number; className?: string }) {
  const aspect = artAspect(reward);
  const k = Math.min(1, fitScale(reward) * scale);
  const pct = (100 * k).toFixed(2);
  return (
    <span className={cn("relative block overflow-hidden", className)} style={{ containerType: "size" }} data-reward-fit>
      <span
        className="absolute left-1/2 top-1/2 block -translate-x-1/2 -translate-y-1/2"
        style={aspect === null ? { width: `${pct}%`, height: `${pct}%` } : { width: `min(${pct}cqw, ${(100 * k * aspect).toFixed(2)}cqh)`, aspectRatio: aspect }}
      >
        {playing === undefined ? <RoadRewardArt reward={reward} hero={hero} moving={moving} className="size-full" /> : <RoadRewardInPlace reward={reward} playing={playing} className="size-full" />}
      </span>
    </span>
  );
}

export function rewardName(reward: RoadReward, copy: RoadCopy, flair: FlairCopy, locale: string): string {
  if (reward.kind === "coins") return fill(copy.coins, { n: reward.amount.toLocaleString(locale) });
  if (reward.kind === "helpline") return copy.helplines[reward.id];
  if (reward.kind === "unknown") return reward.slot ? copy.slots[reward.slot] : reward.key;
  return itemName(reward.item.id, copy, flair);
}

export function itemName(id: RoadItemId, copy: RoadCopy, flair: FlairCopy): string {
  switch (id) {
    case "season-regular":
      return flair.titles.season_regular;
    case "road-finisher":
      return flair.titles.road_finisher;
    case "road-badge":
      return flair.badges.season_road;
    default:
      return copy.items[id];
  }
}

/** Engraved stamps are capitals, in the language's own rules; Georgian has no capitals in our font. */
const stampCase = (text: string, locale: string) => (locale === "ka" ? text : text.toLocaleUpperCase(locale));

/** A reward this build has no art for (a newer server): a plain tile. */
function UnknownArt({ className }: { className?: string }) {
  return (
    <span className={cn("flex aspect-square items-center justify-center rounded-[18%] bg-white/[0.07] ring-1 ring-inset ring-white/15", className)} data-road-unknown-art>
      <StarIcon filled={false} className="size-1/2 text-white/45" />
    </span>
  );
}

function BallPicture({ look, className }: { look: RoadBallLook; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element -- the ball's static picture (rendered from its 3D canvas)
  return <img src={roadBallImage(look)} alt="" draggable={false} className={cn("aspect-square object-contain", className)} />;
}

function useCustomization() {
  return (useAuthStore((st) => st.user?.avatar_customization) ?? {}) as AvatarCustomization;
}

/**
 * The player's own card in a Road frame. The L50 pair plays the Finisher's Lift inside its Iconic frame, with confetti.
 */
function FramedCard({ look, stamp, celebrate = false, animate = false, effects = true, className }: { look: "road" | "finisher"; stamp: string; celebrate?: boolean; animate?: boolean; effects?: boolean; className?: string }) {
  const customization = useCustomization();
  return (
    <div className={cn("relative aspect-[200/320]", className)}>
      {celebrate && animate && effects && <RayBurst />}
      <svg viewBox="0 0 200 320" className="absolute inset-0 size-full" aria-hidden>
        <defs>
          <radialGradient id="road-card-bg" cx="0.5" cy="0.32" r="0.8">
            <stop offset="0" stopColor={look === "finisher" ? "#3A3A6E" : "#24407F"} />
            <stop offset="1" stopColor="#0A1433" />
          </radialGradient>
        </defs>
        <path d={CARD_PATH} fill="url(#road-card-bg)" />
      </svg>
      <div className="absolute inset-x-[10%] bottom-[12%] top-[14%] flex items-end justify-center">
        {celebrate ? (
          <RoadCelebrationFigure id="iconic" playing={animate} className="size-full" />
        ) : (
          <div className="h-[92%]" style={{ aspectRatio: `${FULL_W} / ${FULL_H}` }}>
            <AvatarFullBody customization={customization} seed={0} style={{ height: "100%" }} />
          </div>
        )}
      </div>
      <RoadFrameArt look={look} stamp={stamp} animate={animate} />
      {celebrate && animate && effects && <Confetti />}
    </div>
  );
}

/** Gold light rays turning slowly behind the Iconic card. */
function RayBurst() {
  return (
    <svg viewBox="-100 -100 200 200" className={cn("pointer-events-none absolute left-1/2 top-1/2 size-[150%] -translate-x-1/2 -translate-y-1/2", art.rays)} aria-hidden>
      <defs>
        <radialGradient id="road-rays-fade">
          <stop offset="0.15" stopColor="#FFE58A" stopOpacity="0.55" />
          <stop offset="1" stopColor="#FFE58A" stopOpacity="0" />
        </radialGradient>
      </defs>
      {Array.from({ length: 16 }, (_, i) => {
        const a = (i * 22.5 * Math.PI) / 180;
        const w = 0.09;
        return <path key={i} d={`M0 0 L${(100 * Math.cos(a - w)).toFixed(1)} ${(100 * Math.sin(a - w)).toFixed(1)} L${(100 * Math.cos(a + w)).toFixed(1)} ${(100 * Math.sin(a + w)).toFixed(1)}Z`} fill="url(#road-rays-fade)" />;
      })}
    </svg>
  );
}

const CONFETTI = ["#FFD23F", "#FFFFFF", "#4C8DFF", "#FFF4C2", "#E3B23C"];
function Confetti() {
  return (
    <svg viewBox="0 0 200 320" className="pointer-events-none absolute inset-0 size-full overflow-visible" aria-hidden>
      {Array.from({ length: 40 }, (_, i) => (
        <rect
          key={i}
          x={i % 2 ? 6 : 194}
          y={250}
          width={i % 3 ? 5 : 3.5}
          height={i % 3 ? 8 : 5}
          rx="1"
          fill={CONFETTI[i % CONFETTI.length]}
          className={art.confetti}
          style={{ animationDelay: `${(i * 0.13) % 2.6}s`, ["--dx" as string]: `${(i % 2 ? 1 : -1) * (30 + ((i * 23) % 100))}px`, ["--dy" as string]: `${-(110 + ((i * 37) % 110))}px`, ["--rot" as string]: `${i % 3 ? 520 : -460}deg` }}
        />
      ))}
    </svg>
  );
}

/** The viewer's own card as the store's card-animation previews draw it: their tier (Academy while unranked). */
function useOwnCard() {
  const tierLabel = useTierLabel();
  const { data: ranked } = useRankedProfile();
  const placed = ranked?.placementStatus === "placed";
  return { tier: placed ? ranked!.tier : "Academy", label: placed ? tierLabel(ranked!.tier) : "", rp: placed ? `${ranked!.rp}RP` : undefined };
}

/** A card animation on the player's own card; the gold move adds a gold glow and sparks rising round the card. */
function CardMove({ id, playing, hold = false, className }: { id: "rainbow-header" | "golden-juggle"; playing: boolean; hold?: boolean; className?: string }) {
  const customization = useCustomization();
  const card = useOwnCard();
  const gold = id === "golden-juggle";
  const [k, setK] = useState(1);
  const observer = useRef<ResizeObserver | null>(null);
  const measure = useCallback((el: HTMLSpanElement | null) => {
    observer.current?.disconnect();
    if (!el) return;
    observer.current = new ResizeObserver(([entry]) => entry && setK(entry.contentRect.width / 200));
    observer.current.observe(el);
  }, []);
  return (
    <div className={cn("relative aspect-[200/320]", gold && !hold && "drop-shadow-[0_0_10px_rgba(255,210,63,0.9)] drop-shadow-[0_0_28px_rgba(255,210,63,0.6)]", className)} data-road-card-move={id}>
      {/* The card lays itself out at its own size: a small box (the pass sheet's grid) gets it scaled down whole. `sm:w-full` beats the card's own desktop width, which would shrink the frame under a full-height figure. */}
      <span ref={measure} className="absolute inset-0 block">
        <span className="absolute left-0 top-0 block h-[320px] w-[200px] origin-top-left" style={{ transform: `scale(${k})` }}>
          <RankFrameCard tier={card.tier} tierLabel={card.label} rpLabel={card.rp} customization={customization} animation={playing || hold ? id : null} animationHold={hold && !playing} animationGap={[0.4, 1]} sizes="400px" className="relative size-full sm:w-full" />
        </span>
      </span>
      {gold && playing && (
        <svg viewBox="0 0 200 320" className="pointer-events-none absolute inset-0 size-full overflow-visible" aria-hidden>
          {Array.from({ length: 14 }, (_, i) => (
            <circle key={i} cx={20 + ((i * 47) % 160)} cy={310} r={i % 3 ? 2 : 3} fill={i % 2 ? "#FFD23F" : "#FFF4C2"} className={art.spark} style={{ animationDelay: `${(i * 0.31) % 4}s`, ["--drift" as string]: `${((i * 31) % 40) - 20}px` }} />
          ))}
        </svg>
      )}
    </div>
  );
}

/** A card move's small picture: the player's figure with the ball on a plain card (no rank plate). */
function CardMoveThumb({ gold, className }: { gold: boolean; className?: string }) {
  const customization = useCustomization();
  return (
    <div className={cn("relative aspect-[200/320]", className)}>
      <svg viewBox="0 0 200 320" className="absolute inset-0 size-full" aria-hidden>
        <path d={CARD_PATH} fill={gold ? "#3A2E10" : "#1B2F66"} stroke={gold ? "#FFD23F" : "rgba(255,255,255,0.45)"} strokeWidth={gold ? 8 : 5} />
      </svg>
      <div className="absolute left-1/2 top-[10%] w-[62%] -translate-x-1/2">
        <CardFigure customization={customization} animation={null} />
      </div>
    </div>
  );
}

/**
 * The same picture still or moving, so hovering a tile starts the motion from what was already on screen (the pass
 * sheet). Items without motion fall back to the plain picture.
 */
function RoadRewardInPlace({ reward, playing, className }: { reward: RoadReward; playing: boolean; className?: string }) {
  const { copy, locale } = useFlairCopy();
  if (reward.kind !== "item") return <RoadRewardArt reward={reward} className={className} />;
  switch (reward.item.id) {
    case "road-ball":
      return <RoadBall3D look="floodlight" spin={playing} className={className} />;
    case "road-ball-live":
      return <RoadBall3D look="comet" spin={playing} className={className} />;
    case "season3-road":
      return <RoadBall3D look="laurel" spin={playing} className={className} />;
    case "road-tifo":
      return <RoadTifo id="rising-star" playing={playing} className={className} />;
    case "road-tifo-live":
      return <RoadTifo id="floodlights-on" playing={playing} className={className} />;
    case "road-celebration":
      return <RoadCelebrationFigure id="slide" playing={playing} className={className} />;
    case "road-celebration-live":
      return <RoadCelebrationFigure id="scissor" playing={playing} className={className} />;
    case "road-finisher-celebration":
      return <RoadCelebrationFigure id="iconic" playing={playing} className={className} />;
    case "road-card-move":
      return <CardMove id="rainbow-header" playing={playing} hold className={className} />;
    case "road-card-move-gold":
      return <CardMove id="golden-juggle" playing={playing} hold className={className} />;
    case "road-finisher-look":
      return <FramedCard look="finisher" stamp={stampCase(copy.titles.road_finisher, locale)} celebrate animate={playing} effects={false} className={className} />;
    case "road-stadium":
      return (
        <div className={cn("relative aspect-[5/3]", className)}>
          <RoadStadiumArt animate={playing} />
        </div>
      );
    default:
      return <RoadRewardArt reward={reward} className={className} />;
  }
}

/**
 * One reward's picture. `hero`: the big render (celebrations and the live tifo move, the ball turns, frames sit on the
 * player's own card); otherwise the tile's still thumbnail.
 */
export function RoadRewardArt({ reward, hero = false, moving = hero, className }: {
  reward: RoadReward;
  hero?: boolean;
  /** Cheap motion outside the hero (the store strip). */
  moving?: boolean;
  className?: string;
}) {
  const { copy, locale } = useFlairCopy();
  const { copy: roadCopy } = useRoadCopy();
  if (reward.kind === "coins") {
    // eslint-disable-next-line @next/next/no-img-element -- the coin's own art, sized by its box
    return <img src={COIN_ART} alt="" draggable={false} className={cn("aspect-square object-contain", className)} />;
  }
  if (reward.kind === "helpline") {
    // eslint-disable-next-line @next/next/no-img-element -- the helpline's own art
    return <img src={helplineArt(reward.id)} alt="" draggable={false} className={cn("aspect-square object-contain", className)} />;
  }
  if (reward.kind === "unknown") return <UnknownArt className={className} />;
  const { item } = reward;
  const stamp = `S3 · ${stampCase(copy.badges.season_road, locale)}`;
  switch (item.id) {
    case "road-ball":
      return hero ? <RoadBall3D look="floodlight" className={className} /> : <BallPicture look="floodlight" className={className} />;
    case "road-ball-live":
      return hero ? (
        <div className={cn("relative", className)}>
          <div className={cn("absolute inset-[-14%] rounded-full bg-[radial-gradient(circle,rgba(255,210,63,0.55)_0%,rgba(255,210,63,0)_68%)]", art.flare)} aria-hidden />
          <RoadBall3D look="comet" className="relative size-full" />
        </div>
      ) : (
        <BallPicture look="comet" className={className} />
      );
    case "season3-road":
      return hero ? <RoadBall3D look="laurel" className={className} /> : <BallPicture look="laurel" className={className} />;
    case "road-tifo":
      return <RoadTifo id="rising-star" playing={hero || moving} className={className} />;
    case "road-tifo-live":
      return <RoadTifo id="floodlights-on" playing={hero || moving} className={className} />;
    case "road-celebration":
      return <RoadCelebrationFigure id="slide" playing={hero} className={className} />;
    case "road-celebration-live":
      return <RoadCelebrationFigure id="scissor" playing={hero} className={className} />;
    case "road-card-move":
      return hero ? <CardMove id="rainbow-header" playing className={className} /> : <CardMoveThumb gold={false} className={className} />;
    case "road-card-move-gold":
      return hero ? <CardMove id="golden-juggle" playing className={className} /> : <CardMoveThumb gold className={className} />;
    case "road-frame":
      return <FramedCard look="road" stamp={stamp} className={className} />;
    case "road-finisher-look":
    case "road-finisher-celebration":
      return hero ? (
        <FramedCard look="finisher" stamp={stampCase(copy.titles.road_finisher, locale)} celebrate animate className={className} />
      ) : item.id === "road-finisher-look" ? (
        <FramedCard look="finisher" stamp={stampCase(copy.titles.road_finisher, locale)} className={className} />
      ) : (
        <RoadCelebrationFigure id="iconic" className={className} />
      );
    case "road-stadium":
      return (
        <div className={cn("relative aspect-[5/3]", className)}>
          <RoadStadiumArt animate={hero} />
        </div>
      );
    case "road-badge":
      return <RoadBadge metal={badgeMetal(item.grade)} className={className} />;
    case "season-regular":
    case "halfway-hero":
    case "road-finisher": {
      const gold = item.id === "road-finisher";
      if (!hero) return <TitleGlyph gold={gold} className={className} />;
      return (
        <span className={cn("flex items-center justify-center rounded-2xl bg-[#0A1433]/80 px-6 py-5 ring-1 ring-white/10", className)}>
          <PlayerTitle title={{ text: itemName(item.id, roadCopy, copy), seal: gold ? "animated" : item.id === "halfway-hero" ? "silver" : "bronze" }} size="lg" fontSize={22} />
        </span>
      );
    }
  }
}
