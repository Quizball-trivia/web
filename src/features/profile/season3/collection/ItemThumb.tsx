"use client";

/* eslint-disable @next/next/no-img-element -- small static item pictures (balls, jerseys) drawn at many sizes */

import { BrandIcon } from "@/components/brand/BrandIcon";
import { FigureItemIcon } from "@/components/AvatarFigure";
import { PREVIEW_PLAY_GAP_S, isCardAnimationId } from "@/features/card-animations/catalog";
import { RankFrameCard } from "@/features/profile/components/RankFrameCard";
import { BadgeMedal } from "@/features/flair/BadgeMedal";
import { FlairFrame, type FrameRef } from "@/features/flair/FlairFrame";
import { GoldMark } from "@/features/flair/PlayerTitle";
import { useFlairCopy } from "@/features/flair/copy";
import { badgeView, frameRefOf, titleView } from "@/features/flair/display";
import { CelebrationFigure } from "@/features/play-redesign/cosmetics/CosmeticsShop";
import { TifoPreview } from "@/features/play-redesign/cosmetics/TifoPreview";
import { usePrefersReducedMotion } from "@/features/card-animations/CardFigure";
import { useClub } from "@/hooks/useClub";
import { seatColors } from "@/features/zone-match/zoneMatch.crowd";
import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { ROAD_BALL_LOOK_BY_ITEM_ID, roadBallImage } from "@/features/season-road/road";
import { StadiumPicture } from "@/features/stadiums/StadiumPicture";
import { STADIUM_BY_ID, type HomeStadiumId } from "@/features/stadiums/catalog";
import { MannequinPreview } from "@/features/store/components/ItemCard";
import { ballImage, type BallStyle } from "@/features/zone-match/zoneMatch.ballSkin";
import { getAvatarPart } from "@/lib/avatars/parts";
import { KIT_PARTS } from "@/lib/avatars/kit";
import { cn } from "@/lib/utils";
import type { AvatarCustomization } from "@/types/game";
import type { CollectionEntry } from "./api";

/** The profile owner's favourite club (their tifo colours), set once by the profile. */
export const OwnerClubContext = createContext<string | null>(null);

/**
 * One collection item's picture. In grids (`still`) nothing uses WebGL and only the one tile `playing` moves: frames,
 * balls, kit and jerseys are flat pictures, card moves hold their own move's key pose, celebrations a telling pose,
 * tifos one drawn frame (only while on screen). Playing: the card does its move, the celebration plays, the ball spins,
 * the tifo and a moving frame animate. The item sheet passes `still={false}`. Looks are the profile owner's.
 */
export function ItemThumb({ entry, owner, still = true, playing = false, className }: {
  entry: CollectionEntry;
  owner: AvatarCustomization | null;
  still?: boolean;
  /** A grid tile's turn to play (one at a time). */
  playing?: boolean;
  className?: string;
}) {
  const { copy, locale } = useFlairCopy();
  const reduced = usePrefersReducedMotion();
  const moving = (!still || playing) && !reduced;
  const club = useContext(OwnerClubContext);
  const clubColor = useClub(club)?.primaryColor;
  const tifoColors = useMemo(() => seatColors({ avatarCustomization: owner, clubColor }), [owner, clubColor]);
  const box = cn("relative flex size-full items-center justify-center", className);
  const fallback = <BrandIcon name="ball" className="size-10 opacity-70" />;

  if (entry.kind === "title" && entry.title) {
    return (
      <div className={cn(box, "px-2")}>
        <TitleChip title={entry.title} large />
      </div>
    );
  }
  if (entry.kind === "badge" && entry.badge) {
    const view = badgeView(entry.badge, copy, locale);
    return <div className={box}>{view ? <BadgeMedal art={view.art} grade={view.grade} size={still ? 64 : 104} locked={!entry.owned} label={view.name} /> : fallback}</div>;
  }

  const id = entry.itemId ?? "";
  switch (entry.slot) {
    case "frame": {
      const kind = id.startsWith("frame_wl_") ? "wl" : id.startsWith("frame_season_") ? "season" : "store";
      const frame: FrameRef | null = frameRefOf({ kind, item: id, stamp: null } as Parameters<typeof frameRefOf>[0], copy, locale);
      if (!frame) return <div className={box}>{fallback}</div>;
      return (
        <div className={box}>
          <div className="relative aspect-[5/7] h-[88%]">
            <FlairFrame frame={frame} animate={moving} words={!still} />
          </div>
        </div>
      );
    }
    case "ball": {
      const road = ROAD_BALL_LOOK_BY_ITEM_ID[id];
      return (
        <div className={box}>
          <img src={road ? roadBallImage(road) : ballImage(id as BallStyle)} alt="" loading="lazy" decoding="async" draggable={false}
            className={cn("aspect-square w-[62%] max-w-[140px] drop-shadow-[0_4px_10px_rgba(0,0,0,0.45)]", moving && "animate-[spin_2.4s_linear_infinite]")} />
        </div>
      );
    }
    case "celebration":
      return (
        <div className={box}>
          <CelebrationFigure id={id} playing={moving} customization={owner} className="h-[92%]" />
        </div>
      );
    case "card_animation":
      // The owner's card: still in grids (every move looks alike at rest), playing the move in the sheet.
      return (
        <div className={box}>
          {owner && isCardAnimationId(id) ? (
            <div className={still ? "relative aspect-[5/7] h-[96%] max-h-[154px]" : "relative w-[104px]"}>
              <RankFrameCard tier="Academy" tierLabel="" customization={owner} animation={id} animationStill={!moving} animationGap={PREVIEW_PLAY_GAP_S}
                className="relative size-full sm:w-full" sizes={still ? "110px" : "104px"} />
            </div>
          ) : fallback}
        </div>
      );
    case "tifo":
      return (
        <div className={box}>
          {!moving ? <TifoStill id={id} colors={tifoColors} /> : <TifoPreview id={id} playing={moving} colors={tifoColors} className="w-full max-w-[220px]" />}
        </div>
      );
    case "stadium": {
      if (!(id in STADIUM_BY_ID)) return <div className={box}>{fallback}</div>;
      return (
        <div className={cn(box, "overflow-hidden rounded-[10px]")}>
          <div className="relative aspect-[400/240] w-full">
            <StadiumPicture id={id as HomeStadiumId} animate={moving} title={entry.name?.en} />
          </div>
        </div>
      );
    }
    case "kit": {
      const part = KIT_PARTS.find((p) => p.id === id);
      return <div className={box}>{part ? <FigureItemIcon garment={part.slot} colors={part.kit} art={part.art} className="max-h-[78%] w-[70%]" /> : fallback}</div>;
    }
    case "jersey": {
      const part = getAvatarPart(id);
      return <div className={box}>{part?.asset ? <img src={part.asset} alt="" loading="lazy" decoding="async" draggable={false} className="max-h-[86%] w-[80%] object-contain" /> : fallback}</div>;
    }
    case "style": {
      const part = getAvatarPart(id);
      return (
        <div className={box}>
          {part ? <div className="relative aspect-square h-[86%]"><MannequinPreview part={part} /></div> : <BrandIcon name="player-silhouette" className="size-12 opacity-70" />}
        </div>
      );
    }
    default:
      return <div className={box}>{fallback}</div>;
  }
}

/** A grid tifo: its crowd is drawn only while the tile is on screen (each one runs a small simulation to draw). */
function TifoStill({ id, colors }: { id: string; colors: [string, string] }) {
  // Drawn once it first comes on screen, then kept (redrawing runs its crowd simulation again).
  const [seen, setSeen] = useState(false);
  const ref = useCallback((el: HTMLDivElement | null) => {
    if (!el || typeof IntersectionObserver === "undefined") {
      if (el) setSeen(true);
      return;
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting) {
        setSeen(true);
        observer.disconnect();
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return (
    <div ref={seen ? undefined : ref} className="flex aspect-[2/1] w-full max-w-[220px] items-center justify-center">
      {seen && <TifoPreview id={id} playing={false} colors={colors} className="w-full" />}
    </div>
  );
}

/** A title as a compact chip: its seal and the words, wrapping to two lines rather than cut. */
export function TitleChip({ title, large = false }: { title: NonNullable<CollectionEntry["title"]>; large?: boolean }) {
  const { copy, locale } = useFlairCopy();
  const view = titleView(title, copy, locale);
  return (
    <span className={cn("inline-flex min-w-0 max-w-full items-center gap-1.5 font-poppins font-extrabold uppercase leading-tight tracking-[0.04em] text-white", large ? "text-[16px]" : "text-[11px] sm:text-[12px]")}
      data-title-chip={title.id}>
      <GoldMark size={large ? 20 : 15} metal={view.seal} className="shrink-0" />
      <span className="line-clamp-2 min-w-0 [overflow-wrap:anywhere]">{view.text}</span>
    </span>
  );
}
