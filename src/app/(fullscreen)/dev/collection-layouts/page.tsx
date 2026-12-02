"use client";

/**
 * Dev prototype (changelog 4b29): five layouts for the profile's Collection, side by side for the owner to pick one.
 * `?v=a|b|c|d|e`, `?data=fixture`. Guarded by NODE_ENV. Client only: what it shows depends on the session.
 */

import dynamic from "next/dynamic";
import { Suspense } from "react";

const CollectionLayoutsLab = dynamic(() => import("@/features/collection-layouts/CollectionLayoutsLab").then((m) => m.CollectionLayoutsLab), { ssr: false });

export default function DevCollectionLayoutsPage() {
  if (process.env.NODE_ENV !== "development") {
    return <div className="flex min-h-dvh items-center justify-center bg-surface-page font-poppins text-white">Dev only</div>;
  }
  return (
    <Suspense fallback={null}>
      <CollectionLayoutsLab />
    </Suspense>
  );
}
