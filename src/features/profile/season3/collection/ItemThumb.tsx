"use client";

/* eslint-disable @next/next/no-img-element -- small static item pictures (balls, jerseys) drawn at many sizes */

import { BrandIcon } from "@/components/brand/BrandIcon";
import { FigureItemIcon } from "@/components/AvatarFigure";
import { PREVIEW_PLAY_GAP_S, isCardAnimationId } from "@/features/card-animations/catalog";
import { RankFrameCard } from "@/features/profile/components/RankFrameCard";
import { BadgeMedal } from "@/features/flair/BadgeMedal";
import { FlairFrame, type FrameRef } from "@/features/flair/FlairFrame";
import { PlayerTitle } from "@/features/flair/PlayerTitle";
import { useFlairCopy } from "@/features/flair/copy";
import { badgeView, frameRefOf, titleView } from "@/features/flair/display";
import { CelebrationFigure } from "@/features/play-redesign/helplines/CosmeticsShop";
import { TifoPreview } from "@/features/play-redesign/helplines/TifoPreview";
import { useOnScreen, usePrefersReducedMotion } from "@/features/card-animations/CardFigure";
import { seatColors } from "@/features/zone-match/zoneMatch.crowd";
import { createContext, useContext, useMemo, useState } from "react";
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
 * One collection item's picture. In grids (`still`) nothing moves and nothing uses WebGL: frames, balls, kit and
 * jerseys are flat pictures, celebrations and card moves a still pose, tifos one drawn frame. The item sheet passes
 * `still={false}` for the one item it shows. Celebrations and card moves wear the profile owner's look.
 */
export function ItemThumb({ entry, owner, still = true, className }: {
  entry: CollectionEntry;
  owner: AvatarCustomization | null;
  still?: boolean;
  className?: string;
}) {
  const { copy, locale } = useFlairCopy();
  const reduced = usePrefersReducedMotion();
  const moving = !still && !reduced;
  const club = useContext(OwnerClubContext);
  const tifoColors = useMemo(() => seatColors({ avatarCustomization: owner, clubId: club }), [owner, club]);
  const box = cn("relative flex size-full items-center justify-center", className);
  const fallback = <BrandIcon name="ball" className="size-10 opacity-70" />;

  if (entry.kind === "title" && entry.title) {
    return (
      <div className={cn(box, "px-2")}>
        <PlayerTitle title={titleView(entry.title, copy, locale)} size="md" className="max-w-full" />
      </div>
    );
  }
  if (entry.kind === "badge" && entry.badge) {
    const view = badgeView(entry.badge, copy, locale);
    return <div className={box}>{view ? <BadgeMedal art={view.art} grade={view.grade} size={still ? 64 : 104} label={view.name} /> : fallback}</div>;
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
          <img src={road ? roadBallImage(road) : ballImage(id as BallStyle)} alt="" loading="lazy" decoding="async" draggable={false} className="aspect-square w-[62%] max-w-[140px] drop-shadow-[0_4px_10px_rgba(0,0,0,0.45)]" />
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
            <RankFrameCard tier="Academy" tierLabel="" customization={owner} animation={moving ? id : null} animationGap={PREVIEW_PLAY_GAP_S}
              className={still ? "w-[58%] max-w-[110px]" : "w-[104px]"} sizes={still ? "110px" : "104px"} />
          ) : fallback}
        </div>
      );
    case "tifo":
      return (
        <div className={box}>
          {still ? <TifoStill id={id} colors={tifoColors} /> : <TifoPreview id={id} playing={moving} colors={tifoColors} className="w-full max-w-[220px]" />}
        </div>
      );
    case "stadium": {
      if (!(id in STADIUM_BY_ID)) return <div className={box}>{fallback}</div>;
      return (
        <div className={cn(box, "overflow-hidden rounded-[10px]")}>
          <div className="relative aspect-[400/240] w-full">
            <StadiumPicture id={id as HomeStadiumId} title={entry.name?.en} />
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
  const [el, setEl] = useState<HTMLDivElement | null>(null);
  const on = useOnScreen(el);
  return (
    <div ref={setEl} className="flex aspect-[2/1] w-full max-w-[220px] items-center justify-center">
      {on && <TifoPreview id={id} playing={false} colors={colors} className="w-full" />}
    </div>
  );
}
