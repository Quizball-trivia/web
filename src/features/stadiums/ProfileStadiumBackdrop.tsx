"use client";

import type { ReactNode } from "react";

import { useIdentityLoadout, type Flair } from "@/features/flair/api";
import { useMatchTimeOfDay } from "@/features/stadium/timeOfDay";
import { STADIUM_BY_ID, type HomeStadiumId } from "./catalog";
import { useStadiumPreview } from "./useStadiumPreview";
import { StadiumPicture } from "./StadiumPicture";
import { stadiumLoadout } from "./store/StadiumsStoreSection";

const isStadiumId = (id: unknown): id is HomeStadiumId => typeof id === "string" && id in STADIUM_BY_ID;

/** The home stadium a profile shows: your equipped one, or (another player's) the one their public flair carries. */
export function useHomeStadium(isSelf: boolean, flair: Flair | null | undefined): HomeStadiumId | null {
  const { loadout } = useIdentityLoadout(isSelf);
  const preview = useStadiumPreview(isSelf && loadout?.enabled === false);
  if (isSelf) return (preview ?? stadiumLoadout(loadout)).equipped;
  const other = (flair as { stadium?: string | null } | null | undefined)?.stadium;
  return isStadiumId(other) ? other : null;
}

/**
 * The profile header on its home stadium (owner 12-02, option A): the stadium fills the header's panel, by day, dusk or
 * night from the viewer's clock, under a scrim that keeps the card and the name readable. Without one, the header is
 * exactly as before (no panel).
 */
export function ProfileStadiumBackdrop({ stadium, children }: { stadium: HomeStadiumId | null; children: ReactNode }) {
  const time = useMatchTimeOfDay();
  if (!stadium) return <>{children}</>;
  return (
    <div className="relative overflow-hidden rounded-[20px] bg-surface-play-card px-3 py-4 md:px-6 md:py-6" data-profile-stadium={stadium}>
      <StadiumPicture id={stadium} night={time !== "day"} align="xMidYMax" className="left-[18%] w-[82%] md:left-[34%] md:w-[66%]" />
      <div
        aria-hidden
        className="absolute inset-0 hidden md:block"
        style={{ background: "linear-gradient(90deg, rgba(19,35,43,0.97) 0%, rgba(19,35,43,0.88) 34%, rgba(19,35,43,0.35) 68%, rgba(19,35,43,0.2) 100%), linear-gradient(0deg, rgba(19,35,43,0.55), rgba(19,35,43,0) 45%)" }}
      />
      {/* Phone: the name column runs over the stadium, so the scrim covers most of the width. */}
      <div
        aria-hidden
        className="absolute inset-0 md:hidden"
        style={{ background: "linear-gradient(90deg, rgba(19,35,43,0.97) 0%, rgba(19,35,43,0.9) 55%, rgba(19,35,43,0.6) 82%, rgba(19,35,43,0.4) 100%)" }}
      />
      <div className="relative">{children}</div>
    </div>
  );
}
