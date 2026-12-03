"use client";

import { Suspense } from "react";
import { notFound, useSearchParams } from "next/navigation";

import { RoadBall3D } from "@/features/season-road/art/RoadBall3D";

import { NextItemLine } from "@/features/season-road/NextItemLine";
import { PassBandGallery } from "@/features/season-road/PassPanel";
import { RoadDevPanel } from "@/features/season-road/RoadDevPanel";
import { SeasonRoad } from "@/features/season-road/SeasonRoad";
import { SeasonRoadEntry } from "@/features/season-road/SeasonRoadEntry";
import { useRoad } from "@/features/season-road/useRoad";

/** Dev: the Road with placeholder XP, the store strip, and the next-item line where Play and the reward sheet will use it. */
function LineMocks() {
  const { progress, xpPerGame } = useRoad();
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div>
        <p className="mb-2 font-poppins text-[11px] uppercase tracking-wide text-white/40">Play strip (mock)</p>
        <div className="rounded-2xl bg-surface-play-card p-3 ring-1 ring-white/10">
          <p className="font-poppins text-[12px] font-bold uppercase text-brand-yellow">Level {progress.level}</p>
          <NextItemLine progress={progress} xpPerGame={xpPerGame} className="mt-1" />
        </div>
      </div>
      <div>
        <p className="mb-2 font-poppins text-[11px] uppercase tracking-wide text-white/40">Reward sheet (mock)</p>
        <div className="rounded-2xl bg-store-card p-4 text-center ring-1 ring-white/10">
          <p className="font-poppins text-[22px] font-extrabold text-white">+60 XP</p>
          <NextItemLine progress={progress} xpPerGame={xpPerGame} className="mt-2 text-left" />
        </div>
      </div>
    </div>
  );
}

/** `?capture=1`: still balls whose canvases a script saves as the tile pictures (public/assets/season-road). */
function BallCaptures() {
  const params = useSearchParams();
  if (params?.get("capture") !== "1") return null;
  return (
    <div className="flex gap-4">
      <div className="size-[256px]" data-capture="floodlight"><RoadBall3D look="floodlight" spin={false} capture /></div>
      <div className="size-[256px]" data-capture="comet"><RoadBall3D look="comet" spin={false} capture /></div>
      <div className="size-[256px]" data-capture="laurel"><RoadBall3D look="laurel" spin={false} capture /></div>
    </div>
  );
}

/** `?banners=1`: the store strip, member and guest. */
function BannerPreview() {
  const params = useSearchParams();
  if (params?.get("banners") !== "1") return null;
  return (
    <div className="space-y-3" data-banner-option="a">
      <SeasonRoadEntry />
      <SeasonRoadEntry previewGuest />
    </div>
  );
}

function BandGallery() {
  const params = useSearchParams();
  return params?.get("bands") === "1" ? <PassBandGallery /> : null;
}

export default function SeasonRoadDevPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <div className="min-h-screen pb-20">
      <div className="container mx-auto max-w-5xl space-y-10 px-4 py-8 md:px-0">
        <Suspense>
          <BandGallery />
        </Suspense>
        <Suspense>
          <BallCaptures />
          <BannerPreview />
        </Suspense>
        <RoadDevPanel />
        <Suspense>
          <SeasonRoad />
        </Suspense>
        <LineMocks />
      </div>
    </div>
  );
}
