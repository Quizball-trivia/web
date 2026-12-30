"use client";

import { RoadStadiumArt } from "@/features/season-road/art/RoadStadium";
import { cn } from "@/lib/utils";
import { StadiumArt } from "./art/StadiumArt";
import { isStarItem } from "@/features/star-packs/types";
import type { HomeStadiumId } from "./catalog";
import { StadiumPhoto } from "./StadiumPhoto";

/**
 * Any home stadium as a picture that fills its (relative) box: the drawn scenes, or the Season Road's own stadium,
 * which is drawn without a sky, so it gets a plain one behind it here.
 */
export function StadiumPicture({ id, night = false, animate = false, align, className, title }: {
  id: HomeStadiumId;
  night?: boolean;
  animate?: boolean;
  align?: "xMidYMax" | "xMidYMid" | "xMidYMin";
  className?: string;
  title?: string;
}) {
  if (id === "road") {
    return (
      <div className={cn("absolute inset-0", className)} role={title ? "img" : undefined} aria-label={title} style={{ background: night ? "linear-gradient(#030814, #15264C 70%, #0E2219 70%)" : "linear-gradient(#3A7DC4, #A9D5F2 70%, #5FA86A 70%)" }}>
        <RoadStadiumArt night={night} animate={animate} />
      </div>
    );
  }
  if (isStarItem(id)) return <StadiumPhoto id={id} title={title} className={className} />;
  return <StadiumArt id={id} night={night} animate={animate} align={align} className={className} title={title} />;
}
