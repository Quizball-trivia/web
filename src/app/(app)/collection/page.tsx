"use client";

/**
 * /collection: local preview (Season 3 flag, non-production builds), the page the profile Collection tab's "See all"
 * opens. `?collectionLayout=d|a&owner=<id>&group=<slot|family|album>&view=type|source&filter=earned|locked`.
 */

import dynamic from "next/dynamic";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { SEASON_3_ENABLED } from "@/lib/config";

const AllCollectiblesPage = dynamic(() => import("@/features/collection-layouts/AllCollectibles").then((m) => m.AllCollectiblesPage), { ssr: false });

export default function ProfileCollectionPage() {
  if (!SEASON_3_ENABLED) notFound();
  return (
    <Suspense fallback={null}>
      <AllCollectiblesPage />
    </Suspense>
  );
}
