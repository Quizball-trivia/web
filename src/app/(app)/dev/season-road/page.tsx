"use client";

import { Suspense } from "react";
import dynamic from "next/dynamic";
import { notFound, useSearchParams } from "next/navigation";

import { StoreOffers } from "@/features/store/PremiumStoreOffer";
import { RoadBall3D } from "@/features/season-road/art/RoadBall3D";

import { openPassSheet } from "@/features/season-road/PassPanel";
import { PassDevUrl } from "@/features/season-road/PassDev";
import { RoadDevPanel } from "@/features/season-road/RoadDevPanel";
import { SeasonRoad } from "@/features/season-road/SeasonRoad";
import { SeasonRoadEntry } from "@/features/season-road/SeasonRoadEntry";

// Both the fixture XP and locale are set in the browser. Mount together so the offer
// doesn't remount under a player who opens the dialog during hydration.
const RoadDevFixture = dynamic(() => import("@/features/season-road/RoadDevPanel").then(m => m.RoadDevFixture), { ssr: false });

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
  const offers = params?.get("offers");
  if (offers === "1" || offers === "premium") return <StoreOffers onPreview={openPassSheet} previewPlans={offers === "premium"} />;
  if (params?.get("banners") !== "1") return null;
  return (
    <div className="space-y-3" data-banner-option="a">
      <SeasonRoadEntry />
      <SeasonRoadEntry previewGuest />
    </div>
  );
}

export default function SeasonRoadDevPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <RoadDevFixture>
      <div className="min-h-screen pb-20">
        <div className="container mx-auto max-w-5xl space-y-10 px-4 py-8 md:px-0">
          <Suspense>
            <BallCaptures />
            <BannerPreview />
          </Suspense>
          <RoadDevPanel />
          <Suspense>
            <SeasonRoad />
            <PassDevUrl />
          </Suspense>
        </div>
      </div>
    </RoadDevFixture>
  );
}
