"use client";


import Image from "next/image";
import { AvatarLayers } from "./AvatarLayers";
import { AvatarFigure } from "./AvatarFigure";
import { resolveAvatarCustomization } from "@/lib/avatars";
import { getSkinPart } from "@/lib/avatars/parts";
import type { AvatarCustomization } from "@/types/game";

const BODY_ASPECT = "495.25 / 543.03";

interface AvatarPreviewProps {
  customization: AvatarCustomization;
  /** Render at this width (height auto via canonical Figma aspect). Accepts px number or any CSS width (e.g. "100%"). */
  width?: number | string;
  className?: string;
  /** Add shorts, socks and boots below the waist (a taller canvas). */
  fullBody?: boolean;
}

/**
 * Avatar preview at the canonical Figma 495.25×543.03 aspect ratio with all
 * equipped slots layered over the chosen skin; `fullBody` extends it downwards.
 */
export function AvatarPreview({ customization, width = 240, className = "", fullBody = false }: AvatarPreviewProps) {
  const final = resolveAvatarCustomization(customization);

  const skinAsset = getSkinPart(final.skin).asset;
  const body = (
    <>
      <AvatarLayers customization={final} placement="back" />
      <Image
        src={skinAsset}
        alt=""
        fill
        unoptimized
        sizes={typeof width === "number" ? `${width}px` : "240px"}
        className="object-contain"
      />
      <AvatarLayers customization={final} />
    </>
  );

  if (!fullBody) {
    return (
      <div className={`relative shrink-0 ${className}`} style={{ width, aspectRatio: BODY_ASPECT }}>
        {body}
      </div>
    );
  }

  return <AvatarFigure customization={final} width={width} className={className} />;
}
