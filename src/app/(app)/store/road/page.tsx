"use client";

import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { useLocale } from "@/contexts/LocaleContext";
import { ChevronIcon } from "@/features/season-road/art/RoadArt";
import { SeasonRoad } from "@/features/season-road/SeasonRoad";
import { SEASON_ROAD_ENABLED } from "@/features/season-road/flag";

/** The Season Road, and the Season Pass's Stripe return: exists whenever Season 3 is on (the pass can be sold). */
export default function SeasonRoadPage() {
  const { t } = useLocale();
  if (!SEASON_ROAD_ENABLED) notFound();
  return (
    <div className="min-h-screen pb-20">
      <div className="container mx-auto max-w-5xl px-4 py-6 md:px-0 md:py-8">
        <Link href="/store" className="mb-4 inline-flex items-center gap-1 font-poppins text-[13px] font-semibold uppercase tracking-wide text-white/70 hover:text-white">
          <ChevronIcon dir="left" className="size-3.5" />
          {t("navigation.store")}
        </Link>
        <Suspense>
          <SeasonRoad />
        </Suspense>
      </div>
    </div>
  );
}
