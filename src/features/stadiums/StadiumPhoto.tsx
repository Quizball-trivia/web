"use client";

import { cn } from "@/lib/utils";
import type { HomeStadiumId } from "./catalog";

/** Bump with a new set of pictures: they are cached for good under their name (scripts/stadium-shots.mjs). */
const SET = 1;
export const stadiumPhotoSrc = (id: HomeStadiumId, size: "card" | "wide") => `/assets/stadium/shots/${id}-${size}-${SET}.webp`;

/** A home stadium as you play in it: a picture of the 3D ground, filling its (relative) box. */
export function StadiumPhoto({ id, size = "card", title, className }: { id: HomeStadiumId; size?: "card" | "wide"; title?: string; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={stadiumPhotoSrc(id, size)} alt={title ?? ""} loading={size === "card" ? "lazy" : "eager"} decoding="async" draggable={false} className={cn("absolute inset-0 size-full object-cover", className)} data-stadium-photo={id} />;
}
